import assert from 'node:assert/strict';
import { createPlane } from '../src/game/planeDuty';
import { initialClimate, localLight } from '../src/game/skyState';
import { dist, turnBy } from '../src/game/spatial';

export function checkPlane(w, _dock) {
  const rig = createPlane(),
    p = rig.pose,
    c = initialClimate(),
    base = { ...p };
  const idle = { forward: 0, up: 0, right: 0, brake: false },
    go = { forward: 1 },
    rotate = { forward: 1, up: 1 };
  // Split the merged airport batch into conservative plan rectangles. The
  // Waypost fits inside a 4.27 m circle even at its bounding-box corners.
  const parked = [
    [902.26, 923.35, -405.54, -386.9],
    [973.98, 994.59, -412.29, -393.77],
  ];
  const positions = w?.scene.getObjectByName('Rondine • stands')?.geometry.attributes.position;
  if (w) {
    assert(positions);
    // Verify the three highest landmarks against the protected free-flight floor.
    w.scene.updateMatrixWorld(true);
    const heights = new Map([
      ['Facade', 0],
      ['Monte • calcarenite', 0],
      ['Luci pista', 0],
    ]);
    w.scene.traverse((o) => {
      if (!o.isMesh || !heights.has(o.name)) return;
      const g = o.geometry;
      if (!g.boundingBox) g.computeBoundingBox();
      heights.set(
        o.name,
        Math.max(heights.get(o.name), g.boundingBox.clone().applyMatrix4(o.matrixWorld).max.y),
      );
    });
    for (const [name, y] of heights) assert(y > 40 && y < 90, name + ' ' + y);
    for (let i = 0; i < positions.count; i++) {
      const x = positions.getX(i),
        z = positions.getZ(i);
      assert(parked.some(([a, b, l, r]) => x >= a && x <= b && z >= l && z <= r));
    }
  }
  const results = [];
  for (const storm of [0, 1]) {
    rig.start(0);
    assert.deepEqual(p, base);
    assert(rig.exit && !rig.done);
    c.wind = c.wet = c.rain = storm;
    let ticks = 0,
      metres = 0,
      clearance = [Infinity, Infinity],
      fence = Infinity,
      peak = 0,
      contact = false;
    function step(input = {}) {
      const { x, y, z, yaw } = p,
        t = ++ticks / 60;
      localLight(c, storm ? 23 : 12, storm ? 'storm' : 'clear', t, false);
      rig.step({ ...idle, ...input }, 1 / 60, t, c);
      const d = Math.hypot(p.x - x, p.z - z, p.y - y);
      metres += d;
      assert(
        d < 0.68 && Math.abs(p.y - y) < 0.21 && Math.abs(turnBy(p.yaw - yaw)) < 0.026,
        JSON.stringify([t, p, rig.status()]),
      );
      assert(p.x >= -1170 && p.x <= 1210 && p.z >= -598 && p.z <= -190 && p.y >= 0.025 && p.y <= 135);
      assert(rig.power >= 0 && rig.power <= 1 && Math.abs(rig.roll) < 0.75);
      if (p.y > 0.05 && p.y < 100) assert(p.x >= 400 && Math.abs(p.z + 550) < 0.1);
      if (p.y <= 0.05 && Math.abs(p.z + 550) < 1) assert(p.x >= 804 && p.x <= 1184 && p.y >= 0.036);
      if (y > 0.036 && p.y === 0.036 && p.x === 890) contact = true;
      if (Math.abs(p.x - 788) < 4.3 && Math.abs(p.z + 550) < 5) fence = Math.min(fence, p.y - 3.32);
      peak = Math.max(peak, p.y);
      if (p.y < 8) {
        parked.forEach(([a, b, l, r], j) => {
          const gap = Math.hypot(Math.max(a - p.x, p.x - b, 0), Math.max(l - p.z, p.z - r, 0)) - 4.27;
          clearance[j] = Math.min(gap, clearance[j]);
          assert(gap > 0);
        });
        assert(Math.hypot(p.x - 936, p.z + 376) > 4.64);
        assert(Math.hypot(p.x - 960, p.z + 364) > 12);
      }
      if (ticks % 6 === 0) {
        const { eye, reach, pitch, roll } = rig.frame();
        assert(Math.abs(Math.hypot(eye.x - p.x, eye.z - p.z, eye.y - p.y) - 1.74) < 1e-6 && reach >= 10);
        assert(pitch === rig.pitch && roll === -rig.roll);
        if (w) assert(!w.staticBlocked(p.x, p.z, 4.27, p.y + 0.4, p.y + 3), JSON.stringify(p));
      }
      if (rig.exit || rig.done) {
        assert(rig.exit && rig.done && contact);
        assert.deepEqual(p, base);
      }
    }
    function until(fn, input, seconds) {
      for (let i = 0; i < seconds * 60; i++) {
        if (fn()) return;
        step(input);
      }
      assert.fail(JSON.stringify([p, rig.status()]));
    }
    rig.act();
    assert(!rig.done);
    if (storm) {
      for (let i = 0; i < 120; i++) step(go);
      until(() => p.speed === 0, { brake: true, forward: 1 }, 3);
      until(() => p.z === -550 && p.x < 1050 && p.speed === 0, go, 60);
      assert(p.x > 950 && p.y === 0.036 && !rig.exit);
    }
    until(() => p.y >= 100, rotate, 55);
    rig.act();
    assert(!rig.status().action && !rig.done);
    if (storm) {
      // Deliberately climb, dive and fly through the west limit before recovery.
      until(() => p.y === 135, rotate, 9);
      until(() => p.y === 100, { up: -1, right: 1, forward: -1 }, 15);
      assert(rig.roll > 0.5 && p.speed < 21);
      let west = 0;
      for (let i = 0; i < 6000; i++) {
        const error = turnBy(-Math.PI / 2 - p.yaw);
        step({ forward: 1, right: Math.max(-1, Math.min(1, 2 * error)) });
        west = Math.min(west, p.x);
      }
      assert(west < -1050);
      until(() => rig.status().action === 'Drop', { brake: true }, 110);
    } else {
      // Steer with full A or D taps, reassessing the HUD bearing every 200 ms.
      for (let i = 0; i < 500 && rig.status().action !== 'Drop'; i++) {
        const target = rig.status().point;
        const bearing = turnBy(Math.atan2(target.x - p.x, p.z - target.z) - p.yaw);
        const right = Math.abs(bearing) < 0.12 ? 0 : Math.sign(bearing);
        for (let frame = 0; frame < 12; frame++) step({ right });
      }
      assert.equal(rig.status().action, 'Drop');
    }
    assert(dist(p, rig.status().point) <= 100);
    rig.act();
    assert(rig.status().action === 'Land' && !rig.done && !rig.exit);
    rig.act();
    if (storm) {
      until(() => p.x > 100, {}, 80);
      rig.act();
      assert(rig.status().action === 'Land');
      for (let i = 0; i < 90; i++) step({ right: -1 });
      rig.act();
    }
    until(() => rig.exit, {}, 185);
    assert(rig.done && contact && fence > 10);
    results.push({ storm, seconds: ticks / 60, metres, peak, clearance, fence });
    rig.stop();
    assert(rig.pose === p && rig.exit && !rig.done && rig.power === 0);
  }
  return results;
}
