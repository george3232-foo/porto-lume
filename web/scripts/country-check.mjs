import { View } from '../src/game/view';
import { wetSurfaces } from '../src/game/weatherSurfaces';
import assert from 'node:assert/strict';
import { Outing, validOuting, newOuting } from '../src/game/outing';
import {
  countryStops,
  countryLane,
  laneMargin,
  countryRoad,
  countryY,
  countryEdges,
  countryPaving,
} from '../src/game/country';
import { route } from '../src/game/navigation';
import { validGame, Saves, MAX_BACKUP_BYTES } from '../src/game/save';
import { freshAfter } from '../src/game/skyState';
import * as T from 'three';
import { createBackup } from '../src/game/backup';
import { AfterDark } from '../src/game/afterDark';
import { road, turnBy, dist } from '../src/game/spatial';
import { createRescue } from '../src/game/rescue';

export function checkCountry(w) {
  const wetScene = new T.Scene();
  wetSurfaces({ scene: wetScene });
  const film = wetScene.getObjectByName('Via Marina • rain film');
  let wetRays = 0;
  const terrain = w.scene.children.filter((m) => m.name.startsWith('Strade • terra'));
  assert.equal(terrain.length, 10);
  const ray = new T.Raycaster();
  ray.ray.direction.set(0, -1, 0);
  let samples = 0,
    rays = 0,
    support = 0,
    grade = 0,
    km = 0;
  const rayAt = (x, z) => {
    ray.ray.origin.set(x, 81, z);
    const hits = ray.intersectObjects(terrain, false);
    assert(hits.length > 0, `Gap in countryside at ${x},${z}`);
    const h = countryY(x, z);
    const bed = hits.filter((r) => Math.abs(r.point.y - h) < 0.002);
    assert.equal(bed.length, 1, `Ground layers at ${x},${z}`);
    support = Math.max(support, Math.abs(bed[0].point.y - h));
    rays++;
  };
  for (const mesh of terrain) {
    mesh.updateMatrixWorld();
    const normals = mesh.geometry.attributes.normal;
    for (let i = 0; i < normals.count; i++)
      assert(normals.getY(i) > 0.975, 'Reversed or collapsed ground face');
  }
  countryPaving((a, b, c, d) => {
    const x = a.x * 0.5821 + c.x * 0.4179,
      z = (a.z * 0.5821 + d.z * 0.4179) * 0.669 + (b.z * 0.5821 + c.z * 0.4179) * 0.331;
    assert(countryRoad(x, z));
    rayAt(x, z);
    const filmHits = ray.intersectObject(film, false);
    assert.equal(filmHits.length, 1);
    assert(Math.abs(filmHits[0].point.y - countryY(x, z) - 0.004) < 0.00001);
    wetRays++;
  });
  for (const side of [-1, 1]) {
    for (let x = 336.55; x < 1219; x += 6.363) {
      for (const z of [-609.92, -180.08]) assert(w.staticBlocked(x * side, z, 0.27, countryY(x * side, z)));
      for (const z of [-600.64, -496.33, -386.78, -334.37, -191.224]) rayAt(x * side, z);
    }
    for (let z = -609; z < -181; z += 1.45)
      assert(w.staticBlocked(1219.8 * side, z, 0.28, countryY(1220 * side, z)));
  }
  for (const [a, b] of countryEdges) {
    const n = Math.ceil(dist(a, b) * 2.5);
    km += dist(a, b) * 0.001;
    for (let k = 0; k <= n; k++) {
      const x = a.x + ((b.x - a.x) * k) / n,
        z = a.z + ((b.z - a.z) * k) / n;
      const h = countryY(x, z);
      grade = Math.max(grade, Math.abs(countryY(x + 0.1, z) - h) * 10);
      assert(road(x, z) && Math.abs(w.height(x, z) - h) < 0.002, `Broken join at ${x},${z}`);
      const track = (x === -556 || x === 564) && a.x === b.x;
      const offset = track ? 0 : a.x === b.x ? 2.25 : (2.25 * laneMargin(x, z < -409, Math.abs(x))) / 5.4;
      for (const s of [-1, 1]) {
        const px = x + (a.x === b.x ? s * offset : 0),
          pz = z + (a.x === b.x ? 0 : s * offset),
          y = countryY(px, pz);
        assert(road(px, pz) && !w.staticBlocked(px, pz, 1.24, y, y + 3.6), `Obstructed lane at ${px},${pz}`);
        samples++;
      }
    }
  }
  assert(grade < 0.183 && support < 0.002);
  // Both directions, including the centre of the original street network.
  const nodes = [{ x: 32, z: -46 }, ...countryStops.map((d) => d.p)];
  let routes = 0;
  for (const from of nodes)
    for (const to of nodes)
      if (from !== to) {
        const leg = route(from, to);
        assert.deepEqual(leg[0], from);
        assert.deepEqual(leg.at(-1), to);
        for (let i = 1; i < leg.length; i++) {
          const a = leg[i - 1],
            b = leg[i];
          for (let s = 0; s < 1; s += 0.053) {
            const x = a.x + (b.x - a.x) * s,
              z = a.z + (b.z - a.z) * s;
            assert(!w.staticBlocked(x, z, 0.302, w.height(x, z)), `GPS obstruction: ${x},${z}`);
            if (i !== 1 && i !== leg.length - 1) assert(road(x, z), `GPS off road: ${x},${z}`);
          }
        }
        routes++;
      }
  console.log(
    `Regional roads: ${km.toFixed(3)} km, ${samples} lane checks, ${rays} surface rays, ${wetRays} single wet layers, ${(support * 1000).toFixed(3)} mm maximum error, ${(100 * grade).toFixed(2)}% peak grade, ${routes} GPS routes.`,
  );
}

export function checkRuralCalls(w) {
  const profile = [
    [-556, -400],
    [-1112, -404],
    [-838, countryLane(-1, true, 838)],
    [-852, countryLane(-1, false, 852)],
    [564, -386],
    [760, -425],
    [942, -300],
  ];
  const B = createBackup(w),
    service = createRescue(w);
  let dispatches = 0,
    pursuits = 0;
  for (const [x, z] of profile) {
    const y = w.height(x, z),
      p = { x, z, y, yaw: 0, speed: 0, car: null };
    for (const kind of ['ambulance', 'tow', 'fire']) {
      assert(service.request(kind, { x, z }), `${kind} at ${x},${z}`);
      const unit = service.units[0];
      let complete = 0;
      for (let i = 0; i < 2400 && service.busy(kind); i++) {
        const prev = { ...unit };
        complete += service.step(1 / 60).length;
        assert(Math.abs(turnBy(unit.yaw - prev.yaw)) < 0.2 && dist(unit, prev) < 0.234);
        assert(road(unit.x, unit.z) && Math.abs(unit.y - w.height(unit.x, unit.z)) < 0.002);
        assert(!w.staticBlocked(unit.x, unit.z, 1.15, unit.y, unit.y + 3.45));
      }
      assert(complete === 1 && !service.busy(kind), `${kind} incomplete at ${x},${z}`);
      dispatches++;
    }
    B.reset();
    let closest = Infinity;
    for (let i = 0; i < 650; i++) {
      B.step(1 / 60, p, 5, p, true);
      for (const u of B.units)
        if (u.active) {
          if (u.kind === 'helicopter') assert(u.y >= countryY(u.x, u.z) + 15, 'Low over terrain');
          if (u.kind === 'patrol' || u.kind === 'tactical') {
            assert(Math.abs(u.y - w.height(u.x, u.z)) < 0.002);
            closest = Math.min(closest, dist(u, p));
          }
        }
    }
    assert(closest < 12, `Patrol distance ${closest} at ${x},${z}`);
    pursuits++;
  }
  console.log(
    `Country dispatch: ${dispatches} ambulance, recovery and fire runs; ${pursuits} five-star pursuits.`,
  );
}

// Start on Via Marina and travel via both sides of the mountain. Use the
// same key axes, boarding animation, 60 Hz traffic and physics as in play.
export function checkTour({
  w,
  red,
  drive,
  journey,
  law,
  resetForWork,
  player,
  ticks,
  walk,
  driveTowards,
  brake,
}) {
  resetForWork();
  player.reset({ x: 11.43, z: 5.17, y: 0, yaw: 1.54 });
  const saves = new Saves();
  let records = 0,
    last;
  function record() {
    const { x, y, z, yaw } = player.hero;
    const row = {
      version: 1,
      saved: 1,
      seat: player.car?.id ?? -1,
      first: false,
      hero: { x, y, z, yaw },
      story: journey.snapshot(),
      daily: structuredClone(journey.daily),
      order: law.snapshot(),
      after: freshAfter(),
      outing: outing.snapshot(),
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
    const backup = saves.backup(row);
    assert(backup && backup.length < MAX_BACKUP_BYTES);
    last = JSON.parse(backup);
    assert.deepEqual(last, row);
    records++;
  }
  const outing = new Outing(journey, record);
  assert(outing.start());
  assert(!outing.start() && !journey.enlist(0) && !law.start('aid'));
  assert(!journey.allowToggle);
  assert(outing.choose(1));
  assert(!outing.choose(4));
  assert.equal(player.interact(), '');
  ticks(50);
  assert(player.seated && player.car === red);
  let metres = 0,
    peak = 0;
  function go(...args) {
    const { peakY } = driveTowards(...args);
    peak = Math.max(peak, peakY);
    assert.equal(player.car, red);
    assert(Math.abs(w.height(red.x, red.z) - red.y) < 0.004);
  }
  function hills(north) {
    for (let i = 0; i <= 90; i++) {
      const u = north ? 704 + i * 4 : 1064 - i * 4;
      go(-u, countryLane(-1, north, u) + (north ? -1 : 1) * laneMargin(-1, north, u) * 0.412, 4.6, 9);
    }
  }
  function collect(i) {
    brake();
    assert.equal(red.speed, 0);
    assert(!outing.interact(player.target));
    assert.equal(player.interact(), '');
    ticks(50);
    const h = player.hero;
    assert(!player.car && h.grounded);
    const { p, name } = countryStops[i],
      stride = h.stride;
    if (i === 1 && h.x > red.x) {
      walk(h.x, red.z + 3.6);
      walk(red.x - 2.2, red.z + 3.6);
    }
    if (i === 3) {
      walk(p.x, h.z);
      walk(p.x, p.z);
    } else walk(p.x, p.z);
    assert(outing.prompt(player.target), name);
    assert(outing.interact(player.target));
    assert(!outing.interact(player.target));
    assert(!outing.prompt(player.target));
    if (i !== 3) {
      assert(!outing.choose(i));
      assert.equal(journey.money, 120);
      assert.equal(outing.r.mask, (2 << i) - 1);
      walk(red.x - 1.78, red.z);
      assert.equal(player.nearest(), red);
      assert.equal(player.interact(), '');
      ticks(50);
      assert(player.seated);
    } else {
      for (const [x, z] of [
        [942, -334.8],
        [949, -334.8],
        [949, -342],
        [942, -342],
        [942, -353.24],
      ])
        walk(x, z);
      assert(!player.car && h.grounded);
    }
    metres += h.stride - stride;
    console.log(
      name,
      Math.round(red.distance) + ' m',
      Math.round(journey.clock) + ' s',
      'health',
      journey.health,
      'cash',
      journey.money,
    );
  }
  go(34.25, 2, 5);
  go(34.25, -104, 4, 11);
  go(34.25, -196, 4, 12);
  go(34.25, -302.25, 6);
  go(-135, -302.25, 6, 11);
  go(-316, -302.25, 6, 11);
  go(-556, -302.25, 5, 12);
  go(-556, -400, 3, 8);
  collect(0);
  go(-556, -520.25, 5, 9);
  hills(true);
  go(-1114.25, -520.25, 6, 10);
  go(-1114.25, -404, 3.2, 8);
  collect(1);
  go(-1114.25, -297.75, 6, 10);
  hills(false);
  go(-470, -297.75, 6, 14);
  go(-316, -297.75, 6, 12);
  go(-132, -297.75, 6, 10);
  go(106, -297.75, 6, 11);
  go(319, -297.75, 6, 10);
  go(564, -297.75, 6, 13);
  go(564, -386, 3.2, 8);
  collect(2);
  go(564, -520.25, 6, 9);
  go(757.75, -520.25, 6, 12);
  go(757.75, -297.75, 6, 11);
  go(942, -297.75, 3.3, 9);
  collect(3);
  assert.equal(peak, 61);
  assert.equal(journey.money, 520);
  assert(journey.allowToggle && !outing.r.active);
  const { best } = outing.r;
  assert(Math.abs(best - last.story.clock) < 0.01 && best > 200);
  assert.equal(last.outing.completed, 1);
  assert.equal(last.story.money, 520);
  console.log(
    `Postcards: ${red.distance.toFixed(1)} m driven, ${metres.toFixed(1)} m walked, ${peak} m summit, ${best.toFixed(1)} s, ${records} save round trips, €400 once. Reached the airside windows.`,
  );
  // Verify migration through each strict v1 extension, including the game
  // before a phone existed, and reject impossible progress or mixed contracts.
  const previous = structuredClone(last);
  for (const key of ['outing', 'after', 'order', 'daily']) {
    delete previous[key];
    assert.deepEqual(saves.parseBackup(JSON.stringify(previous)), previous);
  }
  for (const delta of [
    { best: 0 },
    { completed: -1 },
    { completed: 0.1 },
    { completed: 0 },
    { mask: 2 },
    { elapsed: 3 },
    { active: true },
    { selected: 2 },
    { extra: true },
    { best: Infinity },
  ]) {
    assert(!validGame({ ...last, outing: { ...last.outing, ...delta } }));
  }
  const paid = structuredClone(last);
  assert(outing.start());
  for (const delta of [
    { mask: 15 },
    { mask: 1 },
    { mask: 16 },
    { mask: -1 },
    { elapsed: -1 },
    { elapsed: NaN },
    { selected: 4 },
    { selected: 2.1 },
    { active: 1 },
  ])
    assert(!validOuting({ ...last.outing, ...delta }));
  assert(!validGame({ ...last, story: { ...last.story, manual: countryStops[0].p } }));
  assert(!validGame({ ...last, story: { ...last.story, free: false } }));
  assert(!validGame({ ...last, daily: { ...last.daily, shift: { job: 0, leg: 0 } } }));
  assert(!validGame({ ...last, order: { ...last.order, active: 'ledger' } }));
  for (const [x, z, y] of [
    [1221, -320, 0],
    [-550, -105, 5],
    [-918, -700, 38],
    [-1128, -404, 0],
    [942, -312, 61],
  ])
    assert(!validGame({ ...last, hero: { x, y, z, yaw: 1 } }));
  const target = (i) => {
    const { x, z } = countryStops[i].p;
    return { x, z, y: w.height(x, z), car: null, yaw: 0, speed: 0 };
  };
  journey.wanted = 1;
  assert(!outing.interact(target(2)) && !outing.choose(3));
  journey.wanted = 0;
  assert(!outing.interact({ ...target(2), car: red }) && !outing.interact({ ...target(1), y: 0 }));
  outing.step(50);
  assert(outing.interact(target(3)));
  const state = outing.snapshot();
  outing.reset();
  assert.deepEqual(outing.snapshot(), newOuting());
  outing.reset(state);
  assert(outing.r.mask === 8);
  outing.cancel();
  assert.deepEqual(outing.r, paid.outing);
  assert.equal(journey.money, 520);
  assert(outing.start());
  outing.step(best + 12);
  for (const i of [2, 3, 1, 0]) assert(outing.interact(target(i)));
  assert.equal(outing.r.completed, 2);
  assert.equal(journey.money, 920);
  assert.equal(outing.r.best, best);
  assert(outing.start());
  outing.step(342);
  for (const i of [3, 2, 1]) assert(outing.interact(target(i)));
  journey.money = Number.MAX_SAFE_INTEGER;
  assert(outing.interact(target(0)));
  assert.equal(outing.r.mask, 14);
  journey.money = 920;
  assert(outing.interact(target(0)));
  assert.equal(outing.r.best, 342);
  assert.equal(journey.money, 1320);
  assert.equal(outing.r.completed, 3);
  assert(outing.choose(1));
  assert.deepEqual(journey.manual, countryStops[1].p);
  const climate = new AfterDark(
    w,
    journey,
    () => {},
    () => {},
  );
  for (const x of [907, 918, 933, 942, 966, 977]) assert(climate.shelter({ ...target(3), x, z: -326 }));
  assert(!climate.shelter({ ...target(3), z: -300 }));
  console.log(
    'Outings: all four earlier save shapes, invalid records, wallet limit, cancellation, out-of-order replay, best times, summit GPS and terminal shelter passed.',
  );
}

export function checkCountryRigs(w, drive, life) {
  const { innerWidth, innerHeight } = globalThis;
  Object.assign(globalThis, { innerWidth: 1440, innerHeight: 900 });
  const oldWeather = w.climate,
    traffic = w.traffic;
  const wheels = new T.Vector3(),
    dt = 1 / 60;
  const follow = new View(w, { down: () => false, aimed: -Infinity }),
    cab = new View(w, { down: () => false, aimed: -Infinity });
  cab.first = true;
  let minBoom = Infinity,
    maxStep = 0,
    samples = 0,
    tyres = 0,
    maxError = 0;
  const stops = [];
  assert.equal(life.regional.countryTraffic.length, 18);
  assert.equal(life.residents.filter((p) => Math.abs(p.x) > 336).length, 30);
  try {
    w.traffic = [];
    for (const car of drive.cars) {
      const saved = { ...car };
      const hubs = car.root.children
        .filter((o) => o.children[0]?.name.startsWith(`v${car.id}_wheel`))
        .map((node) => ({ node, r: node.position.y }));
      assert.equal(hubs.length, car.id === 8 ? 2 : 4);
      for (const way of [-1, 1])
        for (const north of [false, true]) {
          let prev;
          for (let k = 0; k <= 2064; k++) {
            const u = way < 0 ? 628 + k * 0.25 : 1144 - k * 0.25;
            if (u > 1105) continue;
            const lane = (u) => countryLane(-1, north, u) + way * 0.416 * laneMargin(-1, north, u);
            const x = -u,
              z = lane(u),
              y = w.height(x, z);
            const yaw = Math.atan2(way * 5, lane(u + way * 2.5) - lane(u - way * 2.5));
            Object.assign(car, { x, y, z, yaw, speed: 15, damage: 0 });
            drive.draw(car, dt, true, true, 1, k * dt);
            car.root.updateMatrixWorld(true);
            for (const { node, r } of hubs) {
              wheels.set(0, -r, 0).applyMatrix4(node.matrixWorld);
              maxError = Math.max(maxError, Math.abs(wheels.y - w.height(wheels.x, wheels.z, car.y) - 0.002));
              tyres++;
            }
            const target = { x, y, z, yaw, car, speed: 15 },
              pose = { x, y, z, grounded: true, entry: 1, time: k * dt };
            for (const v of [follow, cab]) {
              if (!prev) v.reset(yaw, true);
              v.set(target, pose, true, drive.seat, dt);
              const eye = v.cam.position;
              assert(
                eye.y > w.height(eye.x, eye.z) + 0.6 &&
                  !w.staticBlocked(eye.x, eye.z, 0.12, eye.y - 0.18, eye.y + 0.15),
                `Obstructed camera at ${x},${z}`,
              );
              samples++;
            }
            const eye = follow.cam.position;
            minBoom = Math.min(minBoom, follow.focus.distanceTo(eye));
            if (prev) maxStep = Math.max(maxStep, eye.distanceTo(prev));
            prev = eye.clone();
          }
        }
      function stop(x, z, wet) {
        w.climate = { ...oldWeather, wet };
        Object.assign(car, { x, y: w.height(x, z), z, yaw: 0, speed: 14, steer: 0, distance: 0 });
        for (let i = 0; i < 180 && car.speed > 0; i++) assert.equal(drive.step(car, dt, -1, 0, false), 0);
        assert.equal(car.speed, 0);
        return z - car.z;
      }
      const distances = [stop(-1112, -417, 0), stop(-1112, -417, 1), stop(564, -436, 0), stop(564, -436, 1)];
      assert(
        distances[0] < distances[1] &&
          distances[0] < distances[2] &&
          distances[3] > distances[1] &&
          distances[3] > distances[2],
      );
      stops.push(distances.map((n) => +n.toFixed(2)));
      Object.assign(car, saved);
      drive.draw(car, dt, false, false, 0, 0);
    }
  } finally {
    w.climate = oldWeather;
    w.traffic = traffic;
    Object.assign(globalThis, { innerWidth, innerHeight });
  }
  console.log(
    `Pass: ${samples} camera checks, ${minBoom.toFixed(2)} m minimum boom, ${maxStep.toFixed(2)} m maximum step. ${tyres} tyre checks: ${(maxError * 1e3).toFixed(2)} mm maximum error from 2 mm offset.`,
  );
  console.log('Rural braking from 14 m/s, asphalt dry / wet, farm track dry / wet (m):', stops);
  assert(minBoom > 4 && maxStep < 0.84 && maxError < 0.006);
}
