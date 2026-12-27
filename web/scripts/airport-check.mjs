import assert from 'node:assert/strict';
import * as T from 'three';
import { initialClimate } from '../src/game/skyState';
import { circuitSeconds } from '../src/game/airportFlight';

// [eye, target], world metres. At t=0 the active aircraft is on the centreline.
export const airportCameras = {
  curb: [
    [934, 2.1, -296],
    [943, 4, -318],
  ],
  hall: [
    [942, 1.68, -321],
    [942, 2.1, -336],
  ],
  counter: [
    [940, 1.61, -333.2],
    [940, 1.49, -337.12],
  ],
  panorama: [
    [943.5, 1.68, -352.8],
    [956, 2.7, -400],
  ],
  apron: [
    [1000, 22, -336],
    [944, 4, -410],
  ],
  runway: [
    [1039, 8, -523],
    [994, 2.5, -550],
  ],
};

export function checkAirport(w) {
  const find = (name) => {
    const item = w.scene.getObjectByName(name);
    assert(item, `Missing ${name}`);
    return item;
  };
  const root = find('Aeroporto Internazionale'),
    flight = find('Circuito PLM'),
    update = root.userData.updateAirport;
  const eye = { x: 942, z: -312 },
    c = initialClimate();
  update(c, eye, 0, false);
  root.updateMatrixWorld(true);
  flight.updateMatrixWorld(true);
  // Probe the scene as well as the collision bins. This catches a slat,
  // misplaced ceiling or unregistered furnishing in the public aisle.
  const ray = new T.Raycaster(new T.Vector3(), new T.Vector3(0, 0, -1), 0, 34.8);
  for (const x of [941, 942, 943])
    for (const y of [0.17, 1.1, 1.74, 3.59]) {
      ray.ray.origin.set(x, y, -300);
      const hit = ray.intersectObject(root, true)[0];
      assert(!hit, `Aisle hit ${hit?.object.name} at ${hit?.point.z}`);
    }
  let walks = 0,
    level = 0;
  function walk(x, z, u, v, r = 0.44) {
    const steps = Math.ceil(Math.hypot(u - x, v - z) * 10);
    for (let i = 0; i <= steps; i++) {
      const a = x + ((u - x) * i) / steps,
        b = z + ((v - z) * i) / steps,
        h = w.height(a, b);
      assert(h >= 0 && h <= 0.16, `Threshold ${h} at ${a},${b}`);
      level = Math.max(h, level);
      assert(!w.staticBlocked(a, b, r, h, 3.6), `Blocked at ${a},${b}`);
      walks++;
    }
  }
  for (const x of [941, 942, 943]) walk(x, -300, x, -334.8);
  for (const s of [-1, 1]) {
    const x = 942 + s * 7;
    walk(942, -334.8, x, -334.8);
    walk(x, -334.8, x, -342);
    walk(x, -342, 942, -342);
  }
  walk(942, -342, 942, -353.28);
  assert(!w.staticBlocked(942, -312, 2, 0, 3.6));
  for (const [x, z] of [
    [940, -336],
    [944, -336],
    [932, -328],
    [955, -345],
    [942, -354],
    [1015, -371],
  ])
    assert(w.staticBlocked(x, z, 0.1, 0));
  let perimeter = 0;
  function closed(x, z) {
    assert(w.staticBlocked(x, z, 0.12, 0.12, 1.8), `Airside gap at ${x},${z}`);
    perimeter++;
  }
  for (let i = 788; i <= 1200; i += 0.25) {
    closed(i, -354);
    closed(i, -594);
  }
  for (let i = -594; i <= -354; i += 0.25) {
    closed(788, i);
    closed(1200, i);
  }
  const runway = find('Pista 09 / 27').geometry.getAttribute('position');
  const strip = new T.Box3();
  for (let i = 0; i < 4; i++) strip.expandByPoint(new T.Vector3().fromBufferAttribute(runway, i));
  assert.equal(strip.max.x - strip.min.x, 380);
  assert.equal(strip.max.z - strip.min.z, 36);
  assert.equal(strip.min.z + strip.max.z, -1100);
  const plane = find('AL 208 • Rondine'),
    gear = find('Carrello'),
    nose = find('Ruotino'),
    prop = find('Elica'),
    tug = find('Bagagli'),
    lamp = find('Luci pista'),
    beacon = find('Faro rotante'),
    sock = find('Manica a vento');
  const origin = plane.position.clone(),
    day = lamp.material.color.r,
    rot = beacon.rotation.y,
    angle = prop.rotation.x;
  const last = origin.clone(),
    bounds = new T.Box3(),
    tow = new T.Box3(),
    tugPath = new T.Box3();
  let high = 0,
    low = Infinity,
    delta = 0,
    contacts = 0,
    fenceClearance = Infinity;
  const frames = Math.ceil(circuitSeconds * 60);
  for (let i = 0; i <= frames; i++) {
    const t = (i * circuitSeconds) / frames;
    update(c, eye, t, false);
    plane.updateMatrixWorld(true);
    high = Math.max(high, plane.position.y);
    delta = Math.max(delta, plane.position.distanceTo(last));
    last.copy(plane.position);
    if (plane.position.y < 0.04) assert(gear.visible && nose.visible);
    if (plane.position.y > 18) assert(!gear.visible && !nose.visible);
    if (gear.visible) {
      for (const part of [gear, nose]) {
        bounds.setFromObject(part, true);
        low = Math.min(low, bounds.min.y);
        if (plane.position.y < 0.03601) {
          assert(Math.abs(bounds.min.y - strip.max.y) < 0.001);
          contacts++;
        }
      }
    }
    if (plane.position.z < -530 && Math.abs(Math.abs(plane.position.x - 994) - 206) < 11) {
      bounds.setFromObject(plane, true);
      fenceClearance = Math.min(fenceClearance, bounds.min.y - 3.32);
    }
  }
  assert(
    contacts > 1100 &&
      low >= strip.max.y - 0.001 &&
      delta < 0.53 &&
      high > 70 &&
      Number.isFinite(fenceClearance) &&
      fenceClearance > 5,
  );
  assert(plane.position.distanceTo(origin) < 1e-6);
  for (let i = 0; i <= 3100; i++) {
    update(c, eye, i / 30, false);
    tug.updateMatrixWorld(true);
    tugPath.union(tow.setFromObject(tug, true));
  }
  assert(tugPath.max.z < -428 && tugPath.min.z > -475 && tugPath.min.x > 804 && tugPath.max.x < 1184);
  update({ ...c, night: 1, wind: 1 }, eye, 0.5, false);
  assert(lamp.material.color.r > day * 2 && beacon.rotation.y !== rot && prop.rotation.x !== angle);
  assert(!find('Anticollisione').visible);
  const wind = sock.rotation.z;
  update({ ...c, wind: 0 }, eye, 0.5, true);
  assert(find('Anticollisione').visible && wind > sock.rotation.z + 0.5);
  const budget = () => {
    let draws = 0,
      triangles = 0;
    for (const g of [root, flight])
      g.traverseVisible((o) => {
        if (!o.isMesh) return;
        draws++;
        triangles += o.geometry.index.count / 3;
        assert(o.geometry.attributes.position.count <= 60000 && o.geometry.index.count <= 90000);
      });
    return { draws, triangles };
  };
  const near = budget();
  update(c, { x: 498, z: -354 }, 0, false);
  const far = budget();
  assert(near.draws <= 38 && far.draws < 8);
  update(c, eye, 0, false);
  const report = {
    walks,
    level,
    perimeter,
    frames,
    high,
    low,
    delta,
    contacts,
    fenceClearance,
    tugZ: [tugPath.min.z, tugPath.max.z],
    near,
    far,
  };
  console.log('Aeroporto:', report);
  return report;
}
