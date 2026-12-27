import assert from 'node:assert/strict';
import { createBackup } from '../src/game/backup';
import { StreetsWorld, dist, turnBy, road } from '../src/game/spatial';
import { a1, A1_LENGTH } from '../src/game/region';
import { snap } from '../src/game/navigation';

const dt = 1 / 60;
const target = (x, z, y = 0) => ({ x, y, z, yaw: 0, speed: 0, car: null });
export function checkBackup(w) {
  const B = createBackup(w),
    active = () => B.units.filter((u) => u.active);
  const initial = [...w.parked, ...w.traffic].map(({ x, y, z, yaw, speed }) => [x, y, z, yaw, speed]);
  const mid = a1(A1_LENGTH / 2, 4.5),
    bridge = target(mid.x, mid.z, mid.y);
  for (const p of [target(0, -96), bridge, target(14, 1.7)]) {
    B.reset();
    for (const [level, n] of [0, 0, 0, 2, 4, 6].entries()) {
      B.step(dt, p, level, p, true);
      assert.equal(active().length, n, 'backup escalation at ' + level);
    }
    const gate = active().find((u) => u.kind === 'barrier'),
      launch = active().find((u) => u.kind === 'coastguard');
    const air = active().find((u) => u.kind === 'helicopter');
    const fleet = active().filter((u) => u.kind === 'patrol' || u.kind === 'tactical');
    const start = active().map((u) => ({ ...u }));
    assert.ok(
      active().every((u) => dist(u, p) > 24),
      'safe dispatch distance',
    );
    assert.ok(Math.abs(dist(gate, snap(gate).q) - 2.25) < 0.12, 'one lane remains open');
    if (p === bridge)
      assert.ok(gate.x > p.x && fleet.every((u) => u.x < p.x), 'respect divided traffic direction');
    let spotted = false,
      dark = false;
    for (let i = 0; i < 540; i++) {
      const before = active().map((u) => ({ ...u }));
      if (B.step(dt, p, 5, p, true)) spotted = true;
      if (!air.target) dark = true;
      assert.ok(launch.z > 22 && launch.z < 43 && launch.y === -0.925, 'offshore waterline');
      assert.ok(air.y >= 26 && !w.staticBlocked(air.x, air.z, 6, air.y, air.y + 4));
      for (const [j, u] of active().entries()) {
        assert.ok(
          dist(u, before[j]) <= 24 * dt && Math.abs(turnBy(u.yaw - before[j].yaw)) < 2.1 * dt,
          'continuous movement',
        );
        if (u === air || u === launch) continue;
        assert.ok(road(u.x, u.z) && u.y === w.height(u.x, u.z, u.y));
        if (p === bridge) assert.equal(u.y, 6.2);
        assert.ok(!w.staticBlocked(u.x, u.z, 0.4, u.y));
      }
      for (const a of fleet)
        for (const b of fleet) if (a !== b) assert.ok(dist(a, b) >= 1.8, 'separate cruisers');
    }
    assert.ok(spotted && dark, 'detection and intermittent beam');
    assert.ok(
      fleet.some((u) => dist(u, p) < 10),
      'pursuit closes on known street',
    );
    assert.ok(active().every((u, i) => (u === gate ? dist(u, start[i]) === 0 : dist(u, start[i]) > 10)));
    B.step(dt, p, 2, p, false);
    assert.equal(active().length, 0);
  }
  assert.deepEqual(
    [...w.parked, ...w.traffic].map(({ x, y, z, yaw, speed }) => [x, y, z, yaw, speed]),
    initial,
  );
  // Dispatch ahead of a confirmed eastbound runner and converge from a side street.
  const downtown = createBackup(new StreetsWorld());
  const runner = { ...target(-85, -370), speed: 7.8, yaw: Math.PI / 2 };
  downtown.step(dt, runner, 2, runner, true);
  const tactical = downtown.units.find((u) => u.kind === 'tactical');
  for (let i = 0; i < 600; i++) {
    runner.x += runner.speed * dt;
    downtown.step(dt, runner, 5, runner, true);
    if (i === 0) assert.ok(downtown.units.find((u) => u.kind === 'barrier').x > runner.x, 'roadblock ahead');
    if (dist(tactical, runner) < 6) break;
  }
  assert.ok(dist(tactical, runner) < 6, 'moving intercept');
  // Two different concealed positions must produce the same search trajectory.
  const other = createBackup(w),
    last = target(32, -248);
  for (let i = 0; i < 480; i++) {
    assert.equal(B.step(dt, target(-226, -518), 5, last, false), false);
    assert.equal(other.step(dt, target(226, -518), 5, last, false), false);
  }
  assert.deepEqual(B.units, other.units);
  B.reset();
  assert.ok(B.units.every((u) => !u.active && !u.target && !u.speed));
  // In a walled courtyard only the aircraft can acquire the player. A roof interrupts it.
  const world = new StreetsWorld(),
    squad = createBackup(world),
    point = target(0, -96);
  for (const side of [-1, 1]) {
    world.box(5 * side, -96, 0.12, 10, 0, 3);
    world.box(0, -96 + 5 * side, 10, 0.12, 0, 3);
  }
  let seen = 0;
  for (let i = 0; i < 270; i++) if (squad.step(dt, point, 4, point, true)) seen++;
  assert.ok(seen > 60, 'overhead detection');
  world.box(0, -96, 10, 10, 3, 3.2);
  for (let i = 0; i < 380; i++)
    assert.equal(squad.step(dt, point, 4, point, true), false, 'roof and walls break sight');
  // With the street screened off and the beam dark, the launch is the only observer.
  const shore = new StreetsWorld(),
    patrol = createBackup(shore),
    quay = target(0, 10);
  shore.box(0, 5, 250, 0.3, 0, 3);
  seen = 0;
  for (let i = 0; i < 480; i++)
    if (patrol.step(dt, quay, 5, quay, true) && !patrol.units.find((u) => u.kind === 'helicopter').target)
      seen++;
  assert.ok(seen > 60, 'coastguard detection');
}
