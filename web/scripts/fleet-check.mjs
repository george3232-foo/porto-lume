import assert from 'node:assert/strict';
import { checkTug } from './tug-check.mjs';
import { checkRail } from './rail-check.mjs';
import { checkDigger } from './digger-check.mjs';
import { checkFork } from './fork-check.mjs';
import { checkPlane } from './plane-check.mjs';
import { checkHeli } from './heli-check.mjs';
import { checkAviation } from './aviation-check.mjs';
import { View } from '../src/game/view';
import { Operators, boarding, gateWalk, gateRoute, validFleet } from '../src/game/operators';
import { fleetScene } from '../src/game/fleetScene';
import { duties, berths } from '../src/game/fleetTypes';
import { clamp, dist, turnBy } from '../src/game/spatial';
import { Saves, validGame } from '../src/game/save';
import { rescueSite } from '../src/game/heliDuty';
import { AfterDark } from '../src/game/afterDark';
import { Outing } from '../src/game/outing';

// The individual simulations exercise mistakes, travel limits and contact.
// Then connect the machines to the real street simulation, player and wallet.
export function checkFleet({
  w,
  dock,
  drive,
  journey: s,
  law,
  player,
  resetForWork,
  walk,
  ticks,
  driveTowards,
  brake: stopCar,
  red,
}) {
  resetForWork();
  for (const check of [checkTug, checkRail, checkFork, checkDigger, checkPlane, checkHeli, checkAviation]) {
    const result = check(w, dock);
    if (result) console.log(check.name, JSON.stringify(result));
  }
  resetForWork();
  const fleet = fleetScene(w, dock),
    saves = new Saves(),
    outing = new Outing(s, () => {}),
    after = new AfterDark(
      w,
      s,
      () => {},
      () => {},
    );
  let latest,
    checks = 0;
  function record() {
    const { x, y, z, yaw } = player.hero;
    const row = {
      version: 1,
      saved: 1,
      seat: -1,
      first: true,
      hero: { x, y, z, yaw },
      story: s.snapshot(),
      daily: structuredClone(s.daily),
      order: law.snapshot(),
      after: after.snapshot(),
      outing: outing.snapshot(),
      fleet: structuredClone(o.book),
      cars: drive.cars.map(({ x, y, z, yaw, id, lights, distance }) => ({
        x,
        y,
        z,
        yaw,
        id,
        lights,
        distance,
      })),
    };
    assert(validGame(row), JSON.stringify(row));
    latest = saves.parseBackup(saves.backup(row));
    assert.deepEqual(latest, row);
    checks++;
  }
  const idle = { forward: 0, right: 0, up: 0, brake: false };
  let input = idle;
  const o = new Operators(s, fleet.rigs, () => input, record);
  after.reset();
  after.setSpeed(0);
  after.setWeather('clear');
  const from = { x: 11.43, z: 5.17 };
  const { innerWidth, innerHeight } = globalThis;
  Object.assign(globalThis, { innerWidth: 840, innerHeight: 546 });
  const views = [false, true].map((first) => {
    const v = new View(w, { down: () => false, aimed: -Infinity });
    v.first = first;
    return v;
  });
  Object.assign(globalThis, { innerWidth, innerHeight });
  let lastCash = 120,
    poses = 0,
    shortest = Infinity;
  // A fresh Free roam spawn. Travel to every duty in the same simulation.
  // The player stays at each gate while operating a vehicle. Handoff clears
  // movement input and preserves this position, exactly as in the game.
  player.reset({ ...from, y: 0, yaw: 1.54 });
  const initialStride = player.hero.stride;
  for (const id of ['rail', 'tug', 'digger', 'fork', 'plane', 'heli']) {
    const b = berths[id],
      path = gateWalk(id),
      trips = gateRoute(from, id);
    assert.deepEqual(trips.at(-1), b);
    assert(trips.every((t) => Number.isFinite(t.x) && Number.isFinite(t.z)));
    assert(o.gps(id) && s.goal(player.target).point === s.manual);
    if (id === 'rail') {
      walk(2.48, 4.1);
      walk(2.48, -3.15);
    } else if (id === 'tug') {
      walk(2.48, 3.35);
      walk(-25, 3.35);
      walk(-26, 9.2);
      walk(-57, 9.2);
    } else if (id === 'digger') {
      walk(-57, 9.2);
      walk(-112.3, 9.2);
    } else if (id === 'fork') {
      walk(-112.3, 9.2);
      walk(-26, 9.2);
      walk(-25, 3.35);
      walk(25, 3.35);
      walk(26, 9.2);
      walk(113, 9.2);
    } else if (id === 'plane') {
      walk(113, 9.2);
      walk(26, 9.2);
      walk(25, 3.35);
      walk(14, 3.35);
      assert.equal(player.nearest(), red);
      assert.equal(player.interact(), '');
      ticks(50);
      assert(player.seated);
      for (const args of [
        [34.25, 2, 5],
        [34.25, -104, 4, 11],
        [34.25, -196, 4, 12],
        [34.25, -297.75, 6],
        [135, -297.75, 6, 11],
        [319, -297.75, 6, 10],
        [564, -297.75, 6, 12],
        [758, -297.75, 6, 12],
        [942, -297.75, 3.3, 9],
      ])
        driveTowards(...args);
      stopCar();
      assert.equal(red.speed, 0);
      assert.equal(player.interact(), '');
      ticks(54);
      walk(942, player.hero.z);
      walk(942, -311);
    }
    for (const point of id === 'heli' ? [b] : path.slice(1)) {
      walk(point.x, point.z);
    }
    assert.equal(boarding(player.target), id);
    assert(!s.manual);
    assert(!w.blocked(player.hero.x, player.hero.z, 0.302, player.hero.y));
    assert(!o.start({ ...player.target, car: drive.cars[0] }));
    assert(!o.start({ ...player.target, y: b.y + 1 }));
    assert(o.start(player.target));
    assert(!o.start(player.target) && !s.enlist(0) && !s.allowToggle && !o.gps('plane') && !outing.start());
    const rig = o.active,
      p = rig.pose;
    assert.equal(rig.id, id);
    const start = s.clock,
      base = { ...latest.hero };
    let n = 0,
      metres = 0;
    for (const view of views) view.reset(p.yaw, true);
    function run(frames, forward = 0, right = 0, up = 0, brake = false) {
      input = { forward, right, up, brake };
      for (let i = 0; i < frames; i++) {
        const x = p.x,
          z = p.z;
        ticks(1);
        n++;
        metres += Math.hypot(x - p.x, z - p.z);
        assert(s.health === 100 && s.money === lastCash && !s.wanted);
        if (!rig.exit) assert(!o.finish());
        if (n % 4 === 0) {
          for (const v of views) {
            v.operate(rig, 4 / 60);
            const cam = v.cam;
            const eye = rig.frame().eye;
            assert(cam.matrixWorld.elements.every(Number.isFinite));
            if (v.first) assert(cam.position.distanceTo(eye) < 1e-5);
            else {
              const len = cam.position.distanceTo(v.focus);
              shortest = Math.min(shortest, len);
              assert(len > 4.5, JSON.stringify([id, p, cam.position, len]));
            }
            poses++;
          }
        }
        if (n % 120 === 1) {
          dock.update(s.clock);
          const v = views[Math.floor(n / 120) % 2];
          fleet.draw(id, { cam: v.cam, first: v.first, clock: s.clock, climate: after.c, reduced: false });
          assert.equal(!!w.scene.userData.airborne, id === 'plane' || id === 'heli');
        }
        if (n === 60) {
          record();
          assert.deepEqual(latest.hero, base);
          assert.equal(latest.fleet[id].runs, 0);
        }
      }
    }
    function until(test, command, max = 6000) {
      let i = 0;
      while (!test() && ++i < max) command();
      assert(test(), JSON.stringify([id, p, rig.status(), n]));
    }
    const brake = () => run(1, 0, 0, 0, true);
    switch (id) {
      case 'tug': {
        const tow = rig.tender,
          home = { x: p.x, z: p.z };
        const steer = (q) => clamp(3 * turnBy(Math.atan2(q.x - p.x, p.z - q.z) - p.yaw), -1, 1);
        until(
          () => dist(p, tow) < 7.45,
          () => run(1, 1, steer(tow)),
          1200,
        );
        run(80, 0, 0, 0, true);
        rig.act();
        assert(rig.towing);
        for (let i = 0; i < 320; i++) run(1, 0, steer(home), 0, true);
        until(
          () => dist(p, home) < 2.8,
          () => run(1, 1, steer(home)),
          1300,
        );
        run(80, 0, 0, 0, true);
        rig.act();
        break;
      }
      case 'rail':
        until(
          () => !rig.waiting,
          () => run(1),
          3000,
        );
        for (const direction of [1, -1]) {
          until(
            () => rig.status().task.includes('Brake now'),
            () => run(1, direction),
            1350,
          );
          until(() => p.speed === 0, brake, 420);
          assert.equal(rig.status().action, 'Doors');
          rig.act();
          run(680);
        }
        break;
      case 'fork':
        run(320, 1);
        run(125, 0, 0, 1);
        run(320, -1);
        run(450, 1, -1);
        run(80, 0, 0, -1);
        run(410, -1);
        run(120, 0, 0, -1);
        break;
      case 'digger':
        run(110, 1);
        rig.act();
        run(160, 0, 0, 1);
        run(125, 0, 1);
        run(100, -1);
        rig.act();
        run(95);
        run(125, 0, -1);
        run(105, 0, 0, -1);
        break;
      case 'plane':
        until(
          () => p.y >= 100,
          () => run(1, 1, 0, 1),
        );
        until(() => rig.status().action === 'Drop', brake, 6800);
        rig.act();
        assert.equal(rig.status().action, 'Land');
        rig.act();
        run(130);
        {
          const bag = w.scene.getObjectByName('Posta aerea • mailbag');
          assert(bag.visible && bag.position.y > 65 && bag.position.y < rig.release.y - 3);
          run(494);
          fleet.draw(id, { cam: views[0].cam, first: false, clock: s.clock, climate: after.c, reduced: false });
          assert(
            bag.visible &&
              dist(bag.position, { x: -566, z: -400 }) < 0.01 &&
              Math.abs(bag.position.y - 5.005) < 0.001,
          );
        }
        until(
          () => rig.exit,
          () => run(1),
          12000,
        );
        break;
      case 'heli':
        for (const dest of [rescueSite, { x: 960, z: -364 }]) {
          rig.act();
          until(
            () => p.y >= 100,
            () => run(1, 0, 0, 1),
            650,
          );
          until(
            () => dist(p, dest) < 3 && p.speed < 2,
            () => run(1),
          );
          until(
            () => (rig.done ? rig.exit : p.y === 14),
            () => run(1, 0, 0, -1),
            1300,
          );
          if (!rig.done)
            until(
              () => rig.done,
              () => run(1),
              500,
            );
        }
        break;
    }
    assert(rig.done && rig.exit, JSON.stringify([id, p, rig.status()]));
    assert(Math.abs(s.clock - start - n / 60) < 1e-6);
    assert(o.finish() && !o.finish());
    lastCash += b.fee;
    assert.equal(s.money, lastCash);
    assert.equal(s.daily.ledger[0].amount, b.fee);
    assert.equal(latest.fleet[id].runs, 1);
    assert.equal(latest.fleet[id].best, Math.round(n / 6));
    assert.deepEqual(latest.hero, base);
    assert.equal(after.c.hour, 10.5);
    console.log(
      `Duty ${id}: ${metres.toFixed(1)} m / ${(n / 60).toFixed(2)} s, paid €${b.fee} once, €${lastCash}`,
    );
    input = idle;
    player.reset(base);
    if (id !== 'plane' && id !== 'heli') for (const q of path.slice(0, -1).reverse()) walk(q.x, q.z);
  }
  const stride = player.hero.stride - initialStride;
  assert(stride > 670 && red.distance > 1190 && s.health === 100);
  console.log(
    'Six connected duties: ' +
      stride.toFixed(1) +
      ' m on foot, ' +
      red.distance.toFixed(1) +
      ' m in the R:TN, ' +
      s.clock.toFixed(1) +
      ' s, health ' +
      s.health,
  );
  const good = structuredClone(latest);
  assert.equal(lastCash, 1660);
  const prior = structuredClone(good);
  for (const k of ['fleet', 'outing', 'after', 'order', 'daily']) {
    delete prior[k];
    assert.deepEqual(saves.parseBackup(JSON.stringify(prior)), prior);
  }
  for (const field of ['daily', 'order', 'after', 'outing']) {
    const bad = { ...good };
    delete bad[field];
    assert(!validGame(bad));
  }
  for (const broken of [
    null,
    [],
    {},
    true,
    0,
    { ...good.fleet, extra: 1 },
    ...[
      { best: 0 },
      { runs: 0 },
      { runs: 1.5 },
      { runs: -1 },
      { best: NaN },
      { best: 0.1 },
      { extra: 0 },
      { best: Number.MAX_SAFE_INTEGER + 1 },
    ].map((patch) => ({ ...good.fleet, rail: { ...good.fleet.rail, ...patch } })),
  ]) {
    assert(!validFleet(broken) && !validGame({ ...good, fleet: broken }));
  }
  o.reset();
  assert.equal(o.book.tug.runs, 0);
  o.reset(good.fleet);
  assert.deepEqual(o.book, good.fleet);
  player.reset({ ...berths.digger, yaw: 0 });
  const p = player.target;
  s.money = Number.MAX_SAFE_INTEGER;
  assert(!o.start(p));
  s.money = lastCash;
  s.wanted = 1;
  assert(!o.start(p));
  s.wanted = 0;
  s.free = false;
  assert(!o.start(p));
  s.free = true;
  assert(outing.start() && !o.start(p));
  outing.cancel();
  assert(o.start(p));
  ticks(15);
  assert(o.finish(true));
  assert.deepEqual(o.book, good.fleet);
  assert.equal(s.money, lastCash);
  assert(o.start(p));
  o.reset(latest.fleet);
  assert(!o.active && !o.finish() && s.money === lastCash);
  console.log(
    `Fleet: ${poses} camera samples, ${shortest.toFixed(2)} m minimum boom, ${checks} portable round trips. Migration, cancellation, wallet, activity locks, invalid records and on-foot recovery passed.`,
  );
}
