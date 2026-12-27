import assert from 'node:assert/strict';
import { createHeli, rescueSite } from '../src/game/heliDuty';
import { initialClimate, localLight } from '../src/game/skyState';
import { dist } from '../src/game/spatial';

export function checkHeli(w, dock) {
  const h = createHeli(),
    p = h.pose,
    pad = { x: 960, y: 0.045, z: -364 },
    c = initialClimate();
  let tick = 0,
    metres = 0,
    peak = 0,
    contact = 0;
  const idle = { forward: 0, right: 0, up: 0, brake: false };
  function fly(input = {}, frames = 1) {
    const controls = { ...idle, ...input };
    for (let i = 0; i < frames; i++) {
      const { x, y, z } = p;
      localLight(c, c.rain ? 23 : 12, c.rain ? 'storm' : 'clear', tick / 60, false);
      h.step(controls, 1 / 60, ++tick / 60, c);
      const d = Math.hypot(p.x - x, p.z - z);
      metres += d;
      peak = Math.max(peak, h.cable);
      assert(d < 0.82 && Math.abs(p.y - y) < 0.26);
      assert(p.x >= -1170 && p.x <= 1200 && p.z >= -594 && p.z <= 420 && (p.z <= -190 || Math.abs(p.x) <= 130));
      assert(
        p.y <= 124 &&
          p.y >= pad.y &&
          (p.y >= 100 || dist(p, pad) < 0.2 || (dist(p, rescueSite) < 0.2 && p.y >= 14)),
      );
      assert(h.power >= 0 && h.power <= 1 && Math.abs(h.pitch) <= 0.28 && Math.abs(h.roll) <= 0.3);
      // Bound the tilted rotor disc and include the aft anti-torque rotor in the sweep.
      const normalY = Math.cos(h.pitch) * Math.cos(h.roll);
      const halfRise = 4.5 * Math.sqrt(1 - normalY ** 2);
      assert(p.y + 3.4 * normalY + halfRise < 130 && 3.4 * normalY - halfRise > 0.8);
      assert(h.cable >= 0 && h.cable <= p.y + 0.75 - rescueSite.y + 1e-6);
      if (h.cable && Math.abs(p.y + 0.75 - h.cable - rescueSite.y) < 0.001) contact++;
      if (h.exit) assert(dist(p, pad) < 0.01 && p.y === pad.y);
      if (tick % 12 === 0) {
        const frame = h.frame();
        assert(Number.isFinite(frame.eye.x + frame.eye.z) && frame.eye.y > p.y + 1.4 && frame.reach > 10);
        if (w)
          assert(!w.staticBlocked(p.x, p.z, 6.5, p.y + 0.8, p.y + 6), `Rotor blocked at ${JSON.stringify(p)}`);
      }
    }
  }
  function until(condition, input, seconds) {
    for (let i = 0; i < seconds * 60; i++) {
      if (condition()) return;
      fly(input);
    }
    assert.fail(JSON.stringify([p, h.status()]));
  }
  h.start(0);
  assert(h.exit && !h.done && h.frame().eye.z === -365);
  c.wind = 0;
  fly({ forward: 1, right: 1 }, 120);
  assert(h.exit && !dist(p, pad));
  fly({ up: 1, forward: 1 }, 16 * 60);
  assert(p.y === 124 && p.z < -593 && !h.exit);
  fly({ up: -1, forward: -1 }, 240);
  assert(p.y === 100 && p.z > -560 && h.pitch > 0);
  fly({ brake: true }, 120);
  fly({ right: 1 }, 55);
  assert(p.yaw > 1 && h.roll > 0);
  fly({ brake: true }, 120);
  assert(p.speed < 0.01);
  c.wind = 1;
  fly({}, 120);
  assert(p.speed > 1);
  h.stop();
  assert(h.exit && !h.done && h.pose === p && h.power === 0);
  const results = [];
  for (const storm of [0, 1]) {
    c.wind = c.rain = storm;
    tick = metres = peak = contact = 0;
    h.start(0);
    h.act();
    until(() => p.y >= 100, { up: 1 }, 10);
    until(() => dist(p, rescueSite) < 3 && p.speed < 2, {}, 60);
    assert(!h.exit && !h.done && !h.cable);
    until(() => p.y === 14, { up: -1 }, 16);
    if (storm) {
      fly({ up: -1 }, 60);
      assert(!h.cable && !h.done);
      fly({}, 130);
      assert(h.cable > 10 && !h.done);
      fly({ right: 1 }, 120);
      assert(!h.cable && !h.done);
    }
    until(() => h.done, {}, 8);
    assert(!h.exit && !h.cable && contact >= 55 && Math.abs(peak - 14.3) < 0.001);
    h.act();
    until(() => p.y >= 100, { up: 1 }, 10);
    until(() => dist(p, pad) < 3 && p.speed < 2, {}, 60);
    assert(!h.exit);
    until(() => h.exit, { up: -1 }, 18);
    assert(h.done && Math.abs(p.yaw) < 0.02);
    results.push({ storm, seconds: tick / 60, metres, peak, contact });
    h.stop();
    assert(h.exit && !h.done && p === h.pose);
  }
  return results;
}
