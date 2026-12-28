import assert from 'node:assert/strict';
import { dist } from '../src/game/spatial';
import { synchronizeTram } from '../src/game/simulation';
import { blocks } from '../src/game/region';

export function checkRegionalLife(w, life, dock) {
  const { traffic: cars, residents: walkers } = life.regional;
  const dt = 1 / 60,
    idle = { x: 11, y: 0.12, z: 5, yaw: 0, speed: 0, car: null };
  const previousTraffic = w.traffic,
    tram = { ...w.tram };
  w.traffic = life.traffic;
  life.reset();
  assert.equal(life.waterfront.length, 25);
  assert.equal(cars.length, 91);
  assert.equal(walkers.length, 108);
  assert.equal(new Set(life.traffic.map((c) => c.id)).size, 134);
  for (const b of blocks) {
    const residents = walkers.filter((p) => Math.abs(p.x - b.x) < b.w / 2 && Math.abs(p.z - b.z) < b.d / 2);
    assert.equal(residents.length, 2);
    for (const p of residents) {
      assert(
        Math.abs((p.horizontal ? b.d / 2 - Math.abs(p.z - b.z) : b.w / 2 - Math.abs(p.x - b.x)) - 7.65) < 0.001,
      );
      for (let u = p.lo; u <= p.hi; u += 0.25) {
        const x = p.horizontal ? u : p.lane,
          z = p.horizontal ? p.lane : u;
        assert(!w.staticBlocked(x, z, 0.32, p.y), `Furniture on walk ${p.id} at ${x},${z}`);
      }
    }
  }
  const phases = walkers.map((p) => p.phase);
  const from = cars.map((c) => ({ ...c }));
  const directions = new Set(),
    districts = new Set();
  // First use the complete fixed-step simulation, then run the same regional
  // controller directly to cover a long journey without replaying all jobs.
  for (let i = 0; i < 60 * 120; i++) {
    if (i < 120) {
      synchronizeTram(w, dock.tramPosition, i * dt);
      life.step(dt, i * dt, idle, 0);
    } else life.regional.step(dt, idle);
    for (let j = 0; j < cars.length; j++) {
      const c = cars[j],
        p = from[j];
      assert((p.x - c.x) ** 2 + (p.z - c.z) ** 2 < 0.36 ** 2 && c.z < -196, `Jump by ${c.id}`);
      p.x = c.x;
      p.z = c.z;
      if (i % 6) continue;
      assert(Math.abs(w.height(c.x, c.z, c.y) - c.y) < 0.02);
      for (const sign of [-1, 0, 1]) {
        const u = ((c.length - c.width) / 2) * sign;
        assert(!w.staticBlocked(c.x + Math.sin(c.yaw) * u, c.z - Math.cos(c.yaw) * u, c.width / 2, c.y));
      }
      if (c.y > 6 && c.speed > 12) {
        const sign = Math.sign(Math.sin(c.yaw));
        assert(Math.abs(c.z + 690 - sign * 6.35) < 0.01);
        directions.add(sign);
      }
      if (c.z >= -598 && c.speed > 5) districts.add(c.z < -440 ? 2 : c.z < -300 ? 1 : 0);
      for (let k = 0; k < j; k++) {
        const b = cars[k];
        if (Math.abs(c.x - b.x) > 5 || Math.abs(c.z - b.z) > 5) continue;
        // Separating axis test on both oriented bodies, including corners.
        const separated = [c, b].some((a) => {
          const b = a === c ? cars[k] : c;
          const sin = Math.sin(a.yaw),
            cos = Math.cos(a.yaw),
            dx = b.x - a.x,
            dz = b.z - a.z;
          const s = Math.abs(Math.sin(b.yaw - a.yaw)),
            t = Math.abs(Math.cos(b.yaw - a.yaw));
          return (
            2 * Math.abs(dx * cos + dz * sin) > a.width + t * b.width + s * b.length ||
            2 * Math.abs(dx * sin - dz * cos) > a.length + t * b.length + s * b.width
          );
        });
        assert(separated, `Traffic ${c.id} and ${b.id} at ${i / 60}s`);
      }
    }
  }
  assert.equal(directions.size, 2);
  assert.equal(districts.size, 3);
  assert(walkers.every((p, i) => p.phase > phases[i]));
  const minimum = Math.floor(Math.min(...cars.map((c) => c.roll)));
  assert(minimum > 450, `Stationary regional queue: ${minimum} m`);
  life.reset();
  const saved = { ...cars.find((c) => c.y > 6), car: null, speed: 0 };
  const parked = { ...w.parked[0], ...cars.find((c) => c.y > 2 && dist(c, saved) > 40), speed: 0 };
  w.parked.push(parked);
  try {
    life.reset(saved);
    assert.equal(cars.length, 91);
    assert(cars.every((c) => dist(c, saved) >= 8 && dist(c, parked) >= 8));
  } finally {
    w.parked.pop();
  }
  for (const driving of [false, true]) {
    life.reset();
    const c = cars.find((c) => c.y > 6),
      block = { ...idle, x: c.x + 14 * Math.sin(c.yaw), y: c.y, z: c.z, yaw: c.yaw };
    if (driving) block.car = { ...w.parked[0], ...block };
    for (let i = 0; i < 180; i++) life.regional.step(dt, block);
    assert(c.braking && c.speed < 0.1 && dist(c, block) > (driving ? 4.1 : 2.5));
    for (let i = 0; i < 60; i++) life.regional.step(dt, idle);
    assert(c.speed > 1);
  }
  life.reset();
  const walker = walkers[0],
    risk = { ...idle, x: walker.x - 1, z: walker.z, speed: 8, yaw: Math.PI / 2 };
  risk.car = { ...w.parked[0], ...risk };
  assert(life.step(dt, 0, risk, 0).nearMiss && walker.alarm > 0);
  // Check the actual instance transforms on the incline. Wheels on both
  // axles must touch the sloping deck, with distant cars excluded.
  life.reset();
  const climbing = cars.find((c) => c.pitch > 0.04);
  assert(climbing);
  const observer = { ...idle, x: climbing.x, z: climbing.z + 4, y: climbing.y };
  life.step(dt, 0, observer, 0);
  life.draw(0);
  const wheels = w.scene.getObjectByName('Street life • wheels');
  let tyres = 0;
  for (let i = 0; i < wheels.count; i++) {
    const m = wheels.instanceMatrix.array.subarray(i * 16, i * 16 + 16);
    assert(Math.hypot(m[12] - observer.x, m[14] - observer.z) < 115);
    if (Math.hypot(m[12] - climbing.x, m[14] - climbing.z) > 2 || Math.abs(m[0]) + Math.abs(m[2]) < 0.1)
      continue;
    assert(Math.abs(m[13] - 0.33 - w.height(m[12], m[14], m[13])) < 0.012);
    tyres++;
  }
  assert.equal(tyres, 4);
  const suspect = { ...idle, x: 0, z: -685.5, y: 6.2, yaw: Math.PI / 2 };
  life.reset(suspect);
  const first = life.step(dt, 0, suspect, 2);
  life.draw(0);
  assert(first.seen && first.copDistance > 15);
  for (let i = 1; i < 120; i++) life.step(dt, i * dt, suspect, 2);
  const patrol = life.traffic.find((c) => c.police);
  assert(patrol.y > 6 && dist(patrol, suspect) < first.copDistance - 5);
  life.reset();
  w.traffic = previousTraffic;
  Object.assign(w.tram, tram);
  console.log(
    `Regional life: ${cars.length} drivers, both bridge directions, ≥${minimum} m in 120 s; ${walkers.length} walkers across ${blocks.length} blocks.`,
  );
}
