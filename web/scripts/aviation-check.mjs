import assert from 'node:assert/strict';
import * as T from 'three';
import { planeArt, heliArt } from '../src/game/aviationArt';
import { createHeli, rescueSite } from '../src/game/heliDuty';
import { createPlane } from '../src/game/planeDuty';
import { initialClimate } from '../src/game/skyState';
import { berths } from '../src/game/fleetTypes';

export function checkAviation(w, dock) {
  const scene = w.scene,
    existing = new Set(scene.children),
    plane = createPlane(),
    heli = createHeli();
  const a = planeArt(w, dock.fleet, plane),
    b = heliArt(w, dock.fleet, heli);
  const additions = scene.children.filter((o) => !existing.has(o));
  function find(name) {
    const o = additions.map((root) => root.getObjectByName(name)).find(Boolean);
    assert(o, name);
    return o;
  }
  const update = scene.getObjectByName('Aeroporto Internazionale').userData.updateAirport;
  const cam = new T.PerspectiveCamera(73, 840 / 546, 0.045, 620),
    climate = initialClimate();
  cam.position.set(942, 1.64, -352);
  let clock = 0;
  function draw(rig, first = false, reduced = false) {
    const frame = { clock, cam, climate, reduced };
    a.draw({ ...frame, active: rig === plane, first: rig === plane && first });
    b.draw({ ...frame, active: rig === heli, first: rig === heli && first });
  }
  function traffic(reserved) {
    update(climate, { x: 994, z: -500 }, clock, climate.night === 1);
    for (const name of ['AL 208 • Rondine', 'Bagagli'])
      assert.equal(scene.getObjectByName(name).visible, !reserved, name);
    assert.equal(scene.getObjectByName('Rondine • stands').visible, true);
    if (reserved) assert.equal(scene.getObjectByName('Circuito PLM').getObjectByName('Ombra').visible, false);
  }
  draw(null);
  traffic(false);
  const way = find('Waypost • 01'),
    bird = find('Gabbiano • 02'),
    prop = way.getObjectByName('v10_prop'),
    source = dock.fleet[10].getObjectByName('v10_prop');
  assert.notEqual(prop, source);
  assert.equal(prop.geometry, source.geometry);
  assert.equal(prop.material, source.material);
  const support = [];
  for (const [rig, o, g] of [
    [plane, way, berths.plane],
    [heli, bird, berths.heli],
  ]) {
    assert(find(g.name + ' • gate').visible);
    const box = new T.Box3().setFromObject(o, true);
    support.push(+box.min.y.toFixed(4));
    assert(Math.abs(box.min.y - 0.045) < 0.0001);
    assert(box.max.z < -356);
    assert.equal(o.position.x, g.x);
    assert.equal(o.position.z, -364);
    // Rear aisle from the public corridor tested in airport-check.
    for (let i = 0; i <= 180; i++) {
      const x = 942 + ((g.x - 942) * i) / 180;
      assert(!w.staticBlocked(x, g.z, 0.44, w.height(x, g.z), 2), 'Gate aisle ' + x);
    }
  }
  const rotor = find('Gabbiano • rotor'),
    tail = find('Gabbiano • tail rotor');
  const disc = rotor.geometry.getAttribute('position');
  let radius = 0;
  for (let i = 0; i < disc.count; i++) radius = Math.max(radius, Math.hypot(disc.getX(i), disc.getZ(i)));
  assert(radius > 4.48 && radius <= 4.5);
  const base = source.rotation.x;
  for (const [rig, root, name] of [
    [plane, way, 'Waypost'],
    [heli, bird, 'Gabbiano'],
  ]) {
    rig.start(clock);
    clock += 0.1;
    draw(rig);
    traffic(true);
    if (rig === plane) {
      assert(prop.rotation.x !== 0);
      assert.equal(source.rotation.x, base);
    } else assert(rotor.rotation.y !== 0.36 && tail.rotation.z !== 0);
    for (const aspect of [840 / 546, 390 / 844]) {
      clock += 1.3;
      Object.assign(climate, { night: 1, weather: 'storm', mist: 0.7, wind: 0.8, hour: 2 });
      cam.position.copy(rig.frame().eye);
      cam.rotation.set(0.22, -1.14, -0.19, 'YXZ');
      cam.aspect = aspect;
      cam.updateProjectionMatrix();
      draw(rig, true, true);
      traffic(true);
      const cabin = find(name + ' • cockpit');
      assert(cabin.visible && !root.visible);
      const ray = new T.Raycaster();
      ray.setFromCamera({ x: 0, y: 0 }, cam);
      assert.equal(ray.intersectObject(cabin).length, 0);
      ray.setFromCamera({ x: 0, y: -0.63 }, cam);
      assert(ray.intersectObject(cabin).length > 0, 'Missing panel');
    }
    rig.stop();
    draw(null);
    traffic(false);
    assert(root.visible && !find(name + ' • cockpit').visible);
  }
  Object.assign(climate, initialClimate());
  // Follow the real guided rescue at 60 Hz. The cable, basket and passenger
  // must meet at the same deck height, including on the final pickup frame.
  heli.start(clock);
  heli.act();
  let contact = false,
    lifted = false,
    descending = false;
  const basket = find('Gabbiano • basket'),
    person = find('Vela • survivor'),
    wire = find('Gabbiano • cable');
  const input = { forward: 0, right: 0, up: 1, brake: false };
  for (let i = 0; i < 60 * 140 && !heli.done; i++) {
    const p = heli.pose;
    if (Math.hypot(p.x - rescueSite.x, p.z - rescueSite.z) < 3 && p.speed < 2) descending = true;
    input.up = descending ? (p.y > 14.01 ? -1 : 0) : p.y < 100 ? 1 : 0;
    clock += 1 / 60;
    heli.step(input, 1 / 60, clock, climate);
    if (i % 12 && !heli.cable && !heli.done) continue;
    cam.position.copy(heli.frame().eye);
    draw(heli);
    if (wire.visible) {
      assert(Math.abs(wire.position.y - wire.scale.y - basket.position.y) < 1e-5);
      if (Math.abs(basket.position.y - rescueSite.y) < 0.01) contact = true;
      if (contact && person.visible && person.position.y > 2) lifted = true;
    }
  }
  assert(heli.done && contact && lifted, 'Hoist did not complete');
  assert(!person.visible && !wire.visible && !basket.visible);
  heli.stop();
  draw(null);
  assert(!person.visible);
  heli.start(clock);
  draw(heli);
  assert(person.visible);
  heli.stop();
  draw(null);
  clock = 0;
  traffic(false);
  const count = (root) => {
    let triangles = 0;
    root.traverse((o) => {
      if (o.isMesh) triangles += o.geometry.index.count / 3;
    });
    return triangles;
  };
  scene.remove(...additions);
  return {
    support,
    rotorRadius: radius,
    waypostTriangles: count(way),
    gabbianoTriangles: count(bird),
    contact,
    lifted,
  };
}
