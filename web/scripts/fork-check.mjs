import assert from 'node:assert/strict';
import * as T from 'three';
import { createFork, forkArt, home, pickup, bed, bedHeight, reach } from '../src/game/forkDuty';
import { initialClimate } from '../src/game/skyState';
import { dist } from '../src/game/spatial';

export function checkFork(w, dock) {
  // The bench is directly north of the gate. Walk around its east end.
  for (let i = 0; i <= 100; i++) {
    assert(!w.staticBlocked(113, 8 + i * 0.0785, 0.34, 0.12));
    assert(!w.staticBlocked(113 - i * 0.03, 15.85, 0.34, 0.12));
  }
  assert(w.staticBlocked(110, 17.05, 0.34, 0.12));
  const rig = createFork(),
    p = rig.pose,
    climate = initialClimate(),
    cam = new T.PerspectiveCamera(73, 1.4, 0.045, 620);
  const original = dock.fleet[4].getObjectByName('v4_body').geometry;
  const count = original.index.count;
  const art = forkArt(w, dock.fleet, rig);
  const root = w.scene.children.at(-1),
    truck = root.getObjectByName('Quay 25 · Servizio'),
    load = root.getObjectByName('Freight 01 · Ligurian citrus'),
    driver = truck.getObjectByName('Stevedore'),
    fork = truck.getObjectByName('v4_fork'),
    front = truck.getObjectByName('v4_wheel0'),
    rear = truck.getObjectByName('v4_wheel1');
  assert.equal(original.index.count, count);
  assert.equal(
    count,
    truck.getObjectByName('v4_body').geometry.index.count +
      front.children[0].geometry.index.count +
      rear.children[0].geometry.index.count,
  );
  let clock = 0;
  function draw(first = false) {
    cam.position.copy(rig.frame().eye);
    art.draw({ active: true, first, cam, clock, climate, reduced: true });
    root.updateMatrixWorld(true);
    assert.equal(driver.visible, !first);
    assert.equal(fork.position.y, rig.lift);
  }
  function run(n, forward = 0, right = 0, up = 0) {
    for (let i = 0; i < n; i++) {
      rig.step({ forward, right, up, brake: false }, 1 / 60, clock, climate);
      clock += 1 / 60;
      assert(p.x > 94 && p.x < 129 && p.z > 19 && p.z < 44);
      if (i % 12 === 0 && rig.carrying) {
        draw(true);
        const center = truck.localToWorld(new T.Vector3(-reach, rig.lift - 0.02, 0));
        assert(center.distanceTo(load.position) < 1e-6);
      }
    }
    draw();
  }
  rig.start(0);
  draw(true);
  assert(rig.exit && !rig.done);
  // Measure actual rotated tread vertices, excluding unused source attributes.
  for (const axle of [front, rear]) {
    const tread = axle.children[0],
      g = tread.geometry;
    let bottom = Infinity;
    for (let i = 0; i < g.index.count; i++) {
      const point = new T.Vector3().fromBufferAttribute(g.attributes.position, g.index.getX(i));
      bottom = Math.min(bottom, tread.localToWorld(point).y);
    }
    assert(Math.abs(bottom - 0.12) < 0.0001);
  }
  const tips = new T.Box3().setFromObject(fork, true);
  assert(Math.abs(tips.max.z - home.z - 1.978) < 1e-5 && Math.abs(tips.min.y - 0.2185) < 1e-5);
  run(300, -1);
  assert(p.z > 21.3 && p.speed === 0 && !rig.exit);
  rig.start(clock);
  run(70, 1, 1);
  assert(p.x < 109.9);
  rig.act();
  assert(!rig.carrying && !rig.done);
  rig.start(clock);
  run(80, 0, 0, 1);
  run(280, 1);
  assert(!rig.carrying && p.z < 37.5 && p.speed === 0);
  run(120, 0, 0, -1);
  run(110, 1);
  assert.equal(p.z, pickup.z - reach);
  assert(!rig.carrying && !rig.exit);
  assert(Math.abs(front.rotation.z - rig.distance / 0.354) < 1e-6);
  run(12, 0, 0, 1);
  assert(rig.carrying && !rig.done);
  run(280, -1);
  assert(dist(p, home) < 0.001 && !rig.exit);
  run(45, 1);
  assert(dist(p, home) < 0.001, 'driver must initiate turn');
  run(440, 1, -1);
  assert(p.x < 121.06 && p.speed === 0 && !rig.done, 'low load must stop before bed');
  climate.night = climate.rain = 1;
  run(130, 0, 0, 1);
  run(160, 1);
  assert(dist(load.position, bed) < 0.002 && rig.lift === 0.86 && !rig.done);
  run(60, 0, 0, -1);
  assert(rig.done && !rig.exit);
  assert.equal(load.position.y, 0.12 + bedHeight);
  assert.equal(rig.lift, bedHeight);
  run(390, -1);
  assert(!rig.exit && dist(p, home) < 1);
  run(120, 0, 0, -1);
  assert(rig.done && rig.exit);
  assert(dist(load.position, bed) < 0.001);
  rig.stop();
  draw();
  assert(!rig.done && rig.exit && dist(load.position, pickup) < 0.001);
  root.removeFromParent();
  return 'Quay 25: 650 mm pockets, 860 mm stroke, 720 mm bed; steering, low-load stop, return and reset';
}
