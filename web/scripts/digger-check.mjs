import assert from 'node:assert/strict';
import * as T from 'three';
import { createDigger, diggerArt, station, west } from '../src/game/diggerDuty';
import { initialClimate } from '../src/game/skyState';

export function checkDigger(w, dock) {
  const rig = createDigger(),
    pose = rig.pose,
    scene = new T.Scene(),
    climate = initialClimate();
  const art = diggerArt({ scene }, dock.fleet, rig),
    pier = scene.children[0];
  const find = (name) => pier.getObjectByName(name);
  const bucket = find('Quarry • bucket'),
    load = find('Bucket • limestone'),
    cab = find('HX 07 • operator station'),
    bin = find('Teal receiving skip');
  const cam = new T.PerspectiveCamera(81, 390 / 844, 0.045, 620);
  let ticks = 0,
    minDeck = Infinity,
    minRim = Infinity,
    maxRadius = 0,
    maxY = 0,
    fallFrames = 0;
  const vertex = new T.Vector3(),
    eye = new T.Vector3(),
    pin = new T.Vector3();
  const verts = bucket.geometry.attributes.position;
  function render(first) {
    const f = rig.frame(),
      { angle, height, reach } = rig.tool;
    cam.position.copy(f.eye);
    cam.rotation.set(f.pitch, -f.yaw, 0, 'YXZ');
    if (!first) {
      cam.fov = 61;
      cam.aspect = 840 / 546;
      const h = f.reach * Math.cos(f.tilt);
      cam.position.set(
        pose.x - h * Math.sin(f.yaw),
        pose.y + f.lift + f.reach * Math.sin(f.tilt),
        pose.z + h * Math.cos(f.yaw),
      );
      cam.lookAt(pose.x, pose.y + f.lift, pose.z);
    } else {
      cam.fov = 81;
      cam.aspect = 390 / 844;
    }
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
    art.draw({ first, active: true, climate, clock: ticks / 60, cam, reduced: first });
    pier.updateMatrixWorld(true);
    assert.equal(cab.visible, first);
    assert.equal(find('Quarry • upper').visible, !first);
    eye.copy(f.eye);
    cab.worldToLocal(eye);
    assert(Math.abs(eye.x + 0.55) < 1e-6 && Math.abs(eye.z - 0.424) < 1e-6 && Math.abs(eye.y - 2.19) < 1e-6);
    const target = station(angle, reach);
    bucket.getWorldPosition(pin);
    assert(Math.hypot(pin.x - target.x, pin.z - target.z, pin.y - west.y - height) < 1e-6);
    if (ticks === 0 || ticks === 130) {
      // Aim at the near cheek, not the wrist pin inside the hydraulic linkage.
      const line = bucket.localToWorld(new T.Vector3(-0.1, -0.32, 0.29)).sub(cam.position);
      const ray = new T.Raycaster(cam.position, line.clone().normalize(), 0, line.length());
      assert(!ray.intersectObject(first ? cab : find('Quarry • upper')).length);
    }
    pin.project(cam);
    assert(Math.abs(pin.x) < 1 && Math.abs(pin.y) < 1 && Math.abs(pin.z) < 1);
    for (let i = 0; i < verts.count; i++) {
      vertex.fromBufferAttribute(verts, i).applyMatrix4(bucket.matrixWorld);
      minDeck = Math.min(minDeck, vertex.y - west.y);
      if (angle > 4) minRim = Math.min(minRim, vertex.y - west.y - 0.75);
      maxRadius = Math.max(maxRadius, Math.hypot(vertex.x - west.x, vertex.z - west.z));
    }
    maxY = Math.max(maxY, find('HX 07 • stick').getWorldPosition(vertex).y);
    const fall = find('Gravel discharge');
    if (fall.visible) {
      fallFrames++;
      bin.worldToLocal(fall.getWorldPosition(vertex));
      assert(Math.abs(vertex.x) < 0.68 && Math.abs(vertex.z) < 0.7 && vertex.y >= 0.109);
    }
  }
  function run(frames, input = {}) {
    const controls = { forward: 0, right: 0, up: 0, brake: false, ...input };
    for (let i = 0; i < frames; i++) {
      rig.step(controls, 1 / 60, ++ticks / 60, climate);
      render(ticks % 2 === 0);
      assert.equal(pose, rig.pose);
      assert.equal(pose.car, null);
      assert.equal(pose.speed, 0);
    }
  }
  // Approach beside the bench; the streetlamp is at (-108.6,15.9).
  for (let z = 7.8; z <= 15.85; z += 0.1) assert(!w.staticBlocked(-112.3, z, 0.35, 0.12));
  for (let x = -112.3; x <= -110; x += 0.1) assert(!w.staticBlocked(x, 15.85, 0.35, 0.12));
  rig.start(0);
  render(false);
  assert(rig.exit && !rig.done);
  const bounds = new T.Box3().setFromObject(pier, true);
  assert(
    bounds.min.x >= -130.001 && bounds.max.x <= -89.999 && bounds.min.z >= 17.499 && bounds.max.z <= 45.001,
  );
  const tracks = find('Quarry • body');
  assert.equal(tracks.material, dock.fleet[5].getObjectByName('v5_body').material);
  assert.equal(bucket.geometry, dock.fleet[5].getObjectByName('v5_bucket').geometry);
  const deck = find('Molo Ovest • breakwater & freight');
  let contacts = 0;
  const pads = tracks.geometry.attributes.position;
  for (let i = 0; i < pads.count; i++) {
    vertex.fromBufferAttribute(pads, i).applyMatrix4(tracks.matrixWorld);
    assert(vertex.y >= west.y - 1e-6);
    if (vertex.y > west.y + 0.00001 || contacts >= 4) continue;
    vertex.y += 0.1;
    const hit = new T.Raycaster(vertex, new T.Vector3(0, -1, 0), 0, 0.11).intersectObject(deck)[0];
    if (hit && Math.abs(hit.distance - 0.1) < 1e-5) contacts++;
  }
  assert.equal(contacts, 4);
  rig.act();
  run(30, { right: 1 });
  assert(rig.exit && rig.tool.angle === 0);
  run(100, { forward: 1 });
  assert(!rig.exit && rig.tool.ready);
  rig.act();
  rig.act();
  run(48, { up: 1 });
  assert(load.visible && rig.tool.phase === 'full' && !rig.done);
  run(30, { right: 1 });
  assert.equal(rig.tool.angle, 0);
  run(96, { up: 1 });
  rig.act();
  assert.equal(rig.tool.phase, 'full');
  Object.assign(climate, { night: 1, rain: 1 });
  run(125, { right: 1 });
  rig.act();
  assert.equal(rig.tool.phase, 'full');
  run(100, { forward: -1, up: -1 });
  assert.equal(rig.tool.height, 1.63);
  assert(!rig.tool.ready);
  run(30, { up: 1 });
  assert(rig.tool.ready);
  rig.act();
  run(55);
  assert(!rig.done && !rig.exit);
  run(35);
  assert(rig.done && !rig.exit && !load.visible && find('Delivered stone').visible && fallFrames > 25);
  run(125, { right: -1 });
  assert(!rig.exit);
  run(96, { up: -1 });
  assert(rig.done && rig.exit);
  assert(minDeck > 0.09 && minRim > 0.16 && maxRadius < 4.85 && maxY < 3.4);
  // Sweep an empty bucket at the minimum unlocked height as well.
  run(70, { up: 1 });
  run(10, { right: 1 });
  run(130, { right: 1, up: -1 });
  assert.equal(rig.tool.angle, 70);
  assert(minRim > 0.18);
  rig.stop();
  render(false);
  assert(!rig.done && rig.exit && !find('Delivered stone').visible);
  console.log('Quarry HX 07 • 60 Hz', { minDeck, minRim, maxRadius, maxElbowY: maxY, fallFrames });
}
