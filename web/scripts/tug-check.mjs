import assert from 'node:assert/strict';
import * as T from 'three';
import { createTug, tugArt } from '../src/game/tugDuty';
import { berths } from '../src/game/fleetTypes';
import { initialClimate } from '../src/game/skyState';
import { sails } from '../src/game/seaTraffic';
import { dist, turnBy, clamp } from '../src/game/spatial';

export function checkTug(w, dock) {
  const r = createTug(),
    p = r.pose,
    home = { ...p },
    t = r.tender,
    gate = berths.tug;
  for (let i = 0; i <= 161; i++) assert.equal(w.blocked(gate.x, gate.z - i * 0.05, 0.36, gate.y), false);
  const art = tugArt(w, dock.fleet, r),
    root = w.scene.getObjectByName('West quay • marine service');
  const cam = new T.PerspectiveCamera(),
    climate = initialClimate();
  let clock = 0,
    clearance = Infinity,
    peak = 0;
  const draw = (first = false, reduced = false) => {
    cam.position.copy(r.frame().eye);
    art.draw({ active: true, first, cam, clock, climate, reduced });
    root.updateMatrixWorld(true);
  };
  const part = (name) => root.getObjectByName('Mira • ' + name);
  const tick = (forward = 0, right = 0, brake = false) => {
    const prev = { ...p },
      last = { ...t };
    clock += 1 / 60;
    r.step({ forward, right, brake, up: 0 }, 1 / 60, clock, climate);
    assert.ok(dist(prev, p) < 0.16 && dist(last, t) < 0.16);
    assert.ok(dist(p, t) >= 4.92999 && (!r.towing || dist(p, t) <= 7.50001));
    peak = Math.max(peak, p.speed);
    for (const s of sails) {
      const gap = Math.hypot(
        Math.max(0, Math.abs(p.x - s.x) - s.h * 0.435),
        Math.max(0, Math.abs(p.z - s.z) - s.h * 0.12),
      );
      assert.ok(gap >= 3.05);
      clearance = Math.min(clearance, gap);
    }
  };
  const brake = () => {
    for (let j = 0; j < 80; j++) tick(0, 0, true);
  };
  r.start(0);
  assert.ok(r.exit && !r.done);
  r.act();
  assert.ok(!r.towing);
  draw();
  assert.equal(part('painted hull').children[0].geometry, dock.fleet[9].children[0].geometry);
  const tug = part('harbour tow');
  const a = new T.Vector3(),
    b = a.clone(),
    c = a.clone();
  root.traverse((o) => {
    if (!o.isMesh) return;
    const {
      index,
      attributes: { position },
    } = o.geometry;
    for (let k = 0; k < index.count; k += 3) {
      a.fromBufferAttribute(position, index.getX(k));
      b.fromBufferAttribute(position, index.getX(k + 1));
      c.fromBufferAttribute(position, index.getX(k + 2));
      const area = b.sub(a).cross(c.sub(a)).lengthSq();
      assert.ok(Number.isFinite(area) && area > 1e-17);
    }
  });
  for (let i = 0; i < 120; i++) tick(-1);
  assert.ok(p.z >= 22.81 && p.z < 22.9 && p.speed === 0);
  r.stop();
  assert.deepEqual(p, home);
  // Exercise both work decks, the sail and the skerry by deliberately starting
  // a few metres outside each exclusion. The paying runs below never reposition.
  for (const [x, z, yaw, stop] of [
    [-110, 53, 0, 48.15],
    [110, 53, 0, 48.15],
    [-46, 95, Math.PI, 100.75],
    [sails[3].x, 60, Math.PI, sails[3].z - sails[3].h * 0.12 - 3.05],
    [0, 190, Math.PI, 196.95],
  ]) {
    r.start(clock);
    Object.assign(p, { x, z, yaw });
    for (let i = 0; i < 210; i++) tick(1);
    assert.ok(Math.abs(p.z - stop) < 0.025 && !p.speed && !r.exit && !r.done, JSON.stringify(p));
    for (let i = 0; i < 45; i++) tick(-1);
    assert.ok(p.speed < 0 && Math.abs(p.z - stop) > 0.3);
  }
  const times = [];
  for (const storm of [false, true]) {
    Object.assign(climate, {
      night: storm ? 1 : 0,
      wind: storm ? 0.94 : 0.14,
      weather: storm ? 'storm' : 'clear',
    });
    r.start(clock);
    const start = clock;
    clearance = Infinity;
    function steer(to) {
      return clamp(3 * turnBy(Math.atan2(to.x - p.x, p.z - to.z) - p.yaw), -1, 1);
    }
    for (let i = 0; i < 1200 && dist(p, t) > 7.45; i++) tick(1, steer(t));
    assert.ok(p.speed > 7 && dist(p, t) <= 7.5 && !r.exit);
    r.act();
    assert.ok(!r.towing);
    draw();
    assert.ok(part('wash').visible && part('painted hull').visible);
    draw(true);
    assert.ok(part('helm').visible && !part('painted hull').visible);
    const ray = new T.Raycaster(cam.position, new T.Vector3(Math.sin(p.yaw), 0, -Math.cos(p.yaw)), 0.045, 2.9);
    assert.equal(ray.intersectObject(part('helm')).length, 0);
    ray.ray.direction.y = -Math.tan(0.09);
    ray.ray.direction.normalize();
    assert.equal(ray.intersectObject(part('helm')).length, 0);
    const y = tug.position.y;
    draw(true, true);
    assert.equal(tug.position.y, p.y);
    assert.equal(tug.rotation.z, 0);
    assert.notEqual(y, p.y);
    brake();
    r.act();
    assert.ok(r.towing && !r.done && !r.exit);
    r.act();
    assert.ok(!r.done);
    for (let i = 0; i < 320; i++) tick(0, steer(home), true);
    assert.ok(Math.cos(p.yaw) > 0.999);
    for (let i = 0; i < 1300 && dist(p, home) > 2.8; i++) tick(1, steer(home));
    assert.ok(p.speed > 5 && dist(p, home) < 3 && !r.exit, JSON.stringify({ p, t, storm }));
    r.act();
    assert.ok(!r.done);
    draw();
    assert.ok(part('hawser').visible && part('hawser').scale.y > 3.5);
    brake();
    assert.ok(r.exit && !r.done && dist(home, t) < 10.5);
    r.act();
    assert.ok(r.exit && r.done);
    const end = { ...p };
    tick(1, 1);
    assert.deepEqual(p, end);
    times.push({
      weather: climate.weather,
      seconds: +(clock - start).toFixed(2),
      sailGap: +clearance.toFixed(2),
      home: +dist(p, home).toFixed(2),
      tow: +dist(t, home).toFixed(2),
    });
    r.stop();
    assert.ok(!r.towing && !r.done && r.pose === p && r.exit);
    assert.equal(t.z, 94);
  }
  root.removeFromParent();
  return { peak, times };
}
