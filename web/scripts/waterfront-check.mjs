import assert from 'node:assert/strict';
import { X, Z } from '../src/game/layout';
import { dist } from '../src/game/spatial';
import { signalAt, signalTimeLeft, signalised } from '../src/game/signals';
import { platforms, platformPoint } from '../src/game/services';
import { Passage } from '../src/game/passage';
import { synchronizeTram } from '../src/game/simulation';
import { createDetour } from '../src/game/detour';

function gap(p, b) {
  const c = Math.cos(b.yaw),
    s = Math.sin(b.yaw),
    x = p.x - b.x,
    z = p.z - b.z;
  return Math.hypot(
    Math.max(0, Math.abs(x * c + z * s) - b.width / 2),
    Math.max(0, Math.abs(x * s - z * c) - b.length / 2),
  );
}

export function checkWaterfront(w, life, dock, player, story) {
  let lights = 0;
  for (const j of Z.keys())
    for (const i of X.keys())
      if (signalised(i, j)) {
        lights++;
        const states = new Set();
        for (let frame = 0; frame < 26 * 60; frame++) {
          const t = frame / 60,
            h = signalAt(i, j, true, t),
            v = signalAt(i, j, false, t);
          assert(h === 'red' || v === 'red');
          assert(signalTimeLeft(i, j, true, t) > 0);
          states.add(h + '/' + v);
        }
        assert.equal(states.size, 5);
      }
  assert.equal(lights, 18);
  for (const i of platforms.keys()) {
    const { x, z } = platformPoint(i),
      y = w.height(x, z);
    assert(y > 0.02 && !w.staticBlocked(x, z, 0.35, y), `Unsafe platform ${i}`);
  }
  const dt = 1 / 60,
    idle = { ...dock.start, car: null, speed: 0 };
  const previous = new Map(),
    still = new Map(),
    red = new Set(),
    released = new Set(),
    served = new Set(),
    exchanges = new Set(),
    crossed = new Set();
  let longest = 0,
    closest = Infinity,
    maxTravel = 0;
  // Compare the leading bumper to the paint, independently of the driver's
  // choice of junction, approach and stopping distance.
  const junctions = Z.flatMap((z, j) => X.map((x, i) => ({ x, z, i, j }))).filter((q) => signalised(q.i, q.j));
  let lines = 0;
  function checkLines(c, last, t) {
    const sin = Math.sin(c.yaw),
      cos = Math.cos(c.yaw),
      horizontal = Math.abs(sin) > 0.999;
    if (!last || c.speed < 0.01 || (!horizontal && Math.abs(cos) <= 0.999)) return;
    for (const { x, z, i, j } of junctions) {
      if (Math.abs(horizontal ? z - c.z : x - c.x) > 4) continue;
      const toLine = (q) => (horizontal ? (x - q.x) * sin : (q.z - z) * cos) - 8.08 - c.length * 0.5;
      if (toLine(last) >= 0 && toLine(c) < 0) {
        lines++;
        assert.notEqual(
          signalAt(i, j, horizontal, t),
          'red',
          `Vehicle ${c.id} crossed red at ${i},${j}, t=${t}`,
        );
      }
    }
  }
  const accelerations = new Set();
  // A second start reproduces a tram meeting a southbound turning car
  // after loading a save with the 96-second timetable already in progress.
  for (const [start, frames] of [
    [0, 14400],
    [268.3, 5100],
  ]) {
    life.reset();
    w.traffic = life.traffic;
    previous.clear();
    still.clear();
    red.clear();
    for (let frame = 0; frame < frames; frame++) {
      const t = start + frame * dt;
      synchronizeTram(w, dock.tramPosition, t);
      life.step(dt, t, idle, 0);
      if (frame % 60 === 0) life.draw(t);
      for (const name of ['08', '03']) {
        const s = life.service(name, t),
          v = s.vehicle;
        assert(s.doors >= 0 && s.doors <= 1);
        if (s.at < 0) {
          assert.equal(s.doors, 0);
          continue;
        }
        const stop = platforms[s.at];
        // Lido uses the eastern vestibule. Centrale and Costa Bella use the western one.
        const offset = name === '03' ? (s.at === 5 ? 2.456 : -2.456) : Math.sin(v.yaw) * 0.866;
        const x = v.x + offset;
        assert.equal(stop.line, name);
        assert(Math.abs(x - stop.x) < 0.012, `Platform ${s.at}: door at ${x}`);
        if (s.doors > 0.05) assert(Math.abs(v.speed) < 0.01);
        if (s.doors > 0.985) served.add(s.at);
      }
      for (const p of life.commuters(t)) {
        const index = (p.id - 180) % 8,
          stop = platforms[index];
        assert(!w.staticBlocked(p.x, p.z, 0.255, p.y), `Commuter at ${stop.name} intersects street furniture`);
        assert(dist(p, platformPoint(index)) > 0.78, `Crowded landing at ${stop.name}`);
        if (!p.walk) continue;
        const state = life.service(stop.line, t);
        assert.equal(state.at, index);
        assert(state.doors > 0.1, `Moving passenger at closed doors at ${stop.name}`);
        if (p.y > 0.15) exchanges.add(index);
      }
      for (const p of life.locals.crossings) {
        assert(!w.staticBlocked(p.x, p.z, 0.25, p.y));
        if (p.y < 0.04) crossed.add(p.id);
        for (const v of life.traffic) closest = Math.min(closest, gap(p, v));
      }
      for (const c of life.waterfront) {
        const last = previous.get(c.id);
        if (last) maxTravel = Math.max(maxTravel, dist(c, last));
        checkLines(c, last, t);
        if (last && c.speed > last.speed + 0.01)
          accelerations.add(Math.round(((c.speed - last.speed) / dt) * 100));
        previous.set(c.id, { x: c.x, z: c.z, speed: c.speed });
        const n = c.speed < 0.05 ? (still.get(c.id) ?? 0) + 1 : 0;
        still.set(c.id, n);
        longest = Math.max(longest, n);
        if (c.waiting === 'signal' && c.speed < 0.05) red.add(c.id);
        if (c.speed > 2 && red.has(c.id)) released.add(c.id);
        if (Math.abs(c.z - w.tram.z) > 6) continue;
        for (const side of [-1, 0, 1]) {
          const half = side * (c.length - c.width) * 0.5;
          const p = { x: c.x + half * Math.sin(c.yaw), z: c.z - half * Math.cos(c.yaw) };
          assert(gap(p, w.tram) > c.width / 2 - 0.05, `Tram collision at t=${t}, vehicle ${c.id}`);
        }
      }
    }
  }
  assert(accelerations.size >= 10 && lines > 400);
  assert.equal(served.size, 8);
  assert.equal(exchanges.size, 8);
  assert.equal(crossed.size, 8);
  assert(closest > 0.9);
  assert.equal(released.size, 25);
  assert(maxTravel < 0.21);
  assert(longest * dt < 30);
  console.log(
    `${lights} junctions, ${lines} stop lines crossed legally, ${released.size} drivers stopped and restarted, longest wait ${(longest * dt).toFixed(2)} s, ${crossed.size} crossings, min gap ${closest.toFixed(2)} m, ${served.size} working stops, ${exchanges.size} passenger exchanges.`,
  );

  // A stationary car on the long boulevard leaves room to go around.
  life.reset();
  const actor = life.traffic.find((v) => v.id === 9),
    car = w.parked[0];
  const saved = { x: car.x, z: car.z, y: car.y, yaw: car.yaw };
  Object.assign(car, { x: actor.x - 12.2, z: actor.z, y: 0, yaw: actor.yaw, speed: 0 });
  assert(createDetour(actor, w.parked, [actor], 0));
  assert(
    !createDetour(
      actor,
      w.parked,
      [actor, { ...actor, x: actor.x - 14, z: actor.z + 2.2, yaw: Math.PI / 2 }],
      0,
    ),
  );
  let offset = 0;
  for (let i = 0; i < 270; i++) {
    synchronizeTram(w, dock.tramPosition, i * dt);
    life.step(dt, i * dt, idle, 0);
    offset = Math.max(offset, Math.abs(actor.z - car.z));
    assert(gap(actor, car) > 0.89);
  }
  assert(offset > 2 && actor.x < car.x - 6 && Math.abs(actor.z - car.z) < 0.05);
  Object.assign(car, saved);

  // Take both real services, check normal fares, walk-away cancellation,
  // guarded missions, requests, saved platform positions and safe exits.
  let saves = 0;
  const ride = new Passage(
    w,
    life,
    player,
    story,
    () => {},
    () => {},
    () => {
      saves++;
      assert(!w.blocked(player.hero.x, player.hero.z, 0.32, player.hero.y));
    },
  );
  const start = story.snapshot();
  function reset(index) {
    const p = platformPoint(index);
    ride.reset();
    life.reset();
    synchronizeTram(w, dock.tramPosition, 0);
    player.reset({ ...p, y: w.height(p.x, p.z), yaw: 0 });
    story.restore({
      ...start,
      chapter: 0,
      part: 0,
      money: 10,
      clock: 0,
      free: true,
      seconds: 0,
      health: 100,
      wanted: 0,
      best: 0,
      manual: null,
      night: false,
    });
  }
  function until(f) {
    for (let i = 0; i < 6000; i++) {
      if (f()) return;
      story.clock += dt;
      synchronizeTram(w, dock.tramPosition, story.clock);
      life.step(dt, story.clock, ride.aboard ? { ...ride.target, y: 5 } : player.target, 0);
      ride.step();
    }
    assert.fail(`Transit timed out: ${JSON.stringify(ride.info())}`);
  }
  reset(1);
  story.money = 1;
  ride.interact();
  assert(!ride.active);
  assert.equal(story.money, 1);
  reset(1);
  story.wanted = 2;
  assert(!ride.interact());
  story.wanted = 0;
  assert(ride.interact());
  assert(ride.active);
  ride.interact();
  assert(!ride.active);
  ride.interact();
  player.reset(dock.start);
  ride.step();
  assert(!ride.active);
  assert.equal(story.money, 10);
  for (const [from, to] of [
    [1, 2],
    [6, 5],
  ]) {
    reset(from);
    const old = saves;
    assert(ride.interact());
    until(() => !!ride.aboard);
    assert.equal(story.money, 8);
    assert.equal(ride.aboard, platforms[from].line);
    until(() => ride.service.at < 0 && ride.target.speed > 1);
    ride.interact();
    assert(ride.requested);
    ride.interact();
    assert(!ride.requested);
    ride.interact();
    until(() => !ride.active);
    assert.equal(story.money, 8);
    assert(dist(player.hero, platformPoint(to)) < 0.03);
    assert(saves >= old + 2);
  }
  // A transit waypoint must stay visible on the station steps, in the road,
  // or while driving past the stop. Only the actual kerb counts as arrival.
  reset(6);
  const quiet = { impact: 0, seen: false, copDistance: Infinity, nearMiss: false };
  story.manual = platformPoint(6);
  for (const posed of [{ y: 4.9 }, { y: 0, z: -2.1 }, { car }]) {
    story.step(dt, { ...player.target, ...posed }, quiet, 0);
    assert(story.manual);
  }
  story.step(dt, player.target, quiet, 0);
  assert.equal(story.manual, null);
  for (const chapter of [2, 3]) {
    reset(1);
    story.restore({ ...story.snapshot(), chapter, part: 1, seconds: 45, free: false });
    assert(!ride.interact());
    assert(!ride.active);
  }
  // A truck blocking the pavement must not trigger a second fare or leave
  // the passenger on the tracks. Their request carries to the next stop.
  reset(6);
  ride.interact();
  assert.equal(ride.aboard, '03');
  const truck = w.parked[2];
  const pose = { x: truck.x, z: truck.z, y: truck.y, yaw: truck.yaw };
  Object.assign(truck, platformPoint(5), { y: 0.12, yaw: Math.PI / 2 });
  until(() => ride.service.at < 0);
  ride.interact();
  until(() => ride.service?.at === 5 && ride.service.doors > 0.9);
  assert(ride.requested && ride.aboard === '03');
  assert(dist(player.hero, platformPoint(6)) < 0.01);
  Object.assign(truck, pose);
  until(() => !ride.active);
  assert.equal(story.money, 8);
  assert(dist(player.hero, platformPoint(6)) < 0.01);
  // Continue beyond the first stop, save there, then leave immediately
  // through the doors at Costa Bella without a pre-booked request.
  reset(6);
  ride.interact();
  until(() => ride.service.at === 5 && ride.service.doors > 0.9);
  assert(dist(player.hero, platformPoint(5)) < 0.01);
  until(() => ride.service.at === 7 && ride.service.doors > 0.9);
  assert(ride.prompt().includes('Costa Bella'));
  ride.interact();
  assert.equal(story.money, 8);
  assert(!ride.active);
  assert(dist(player.hero, platformPoint(7)) < 0.01);
  console.log(
    'Bus 08 and tram 03: fare, cancellation, pickup, request, safe checkpoint and alighting OK. Parked-car pass OK.',
  );
}
