import assert from 'node:assert/strict';
import { validGame, Saves } from '../src/game/save';
import { freshRecord, validRecord } from '../src/game/record';
import { clinic, desk, wharf, freight } from '../src/game/incidents';
import { clearView } from '../src/game/encounters';
import { dist } from '../src/game/spatial';

export function checkLaw({
  w,
  drive,
  journey: s,
  law,
  resetForWork,
  player,
  controls,
  ticks,
  walk,
  driveTowards,
  brake,
}) {
  const [red] = drive.cars;
  const f = law.combat;
  const pin = (x, z, yaw = 0) => {
    player.reset({ x, z, y: w.height(x, z), yaw });
    controls.yaw = yaw;
  };
  const reset = (x = 11.43, z = 5.17, yaw = 0) => {
    resetForWork();
    controls.pitch = 0;
    pin(x, z, yaw);
  };
  const action = () => law.interact(player.target);
  const walkPath = (p) => p.forEach(([x, z]) => walk(x, z));
  const key = (k) => f.key(k, law.r);
  const snap = () => {
    const { x, y, z, yaw } = player.hero;
    return {
      version: 1,
      saved: 1,
      hero: { x, y, z, yaw },
      seat: player.car?.id ?? -1,
      first: false,
      story: s.snapshot(),
      daily: structuredClone(s.daily),
      order: law.snapshot(),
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
  };
  function load(row) {
    assert(validGame(row));
    s.restore(row.story);
    s.daily = structuredClone(row.daily);
    drive.cars.forEach((c, i) => Object.assign(c, row.cars[i], { speed: 0, steer: 0 }));
    player.reset(row.hero, drive.cars.find((c) => c.id === row.seat) ?? null);
    law.reset(row.order);
  }
  // The ledger is playable without using an attack, paying a fine or taking a hit.
  reset(24, 9.7);
  assert(law.start('ledger'));
  assert(!s.allowToggle && !s.enlist(0) && !law.start('seal'));
  walk(wharf.x, wharf.z);
  assert.equal(s.health, 100);
  assert(action());
  assert.equal(law.r.stage, 2);
  const negotiated = snap();
  load(negotiated);
  assert.equal(law.r.stage, 2);
  assert.equal(f.rivals.length, 0);
  walkPath([
    [81, 9.7],
    [81, -53],
    [108, -53],
    [desk.x, desk.z],
  ]);
  assert(action() && !action());
  assert.equal(s.money, 340);
  assert.equal(law.r.wins, 1);
  assert.equal(s.wanted, 0);

  // Replay with the stun device, including aim, ammunition, recovery from a hit,
  // reload, cover, dodge and medical treatment through the physical clinic door.
  reset(43, 10, Math.PI / 2);
  assert(law.start('ledger'));
  ticks();
  assert.equal(law.r.stage, 1);
  f.choose(law.r, 2);
  key('KeyK');
  controls.down = (k) => k === 'KeyJ';
  ticks(127);
  controls.down = () => false;
  assert.equal(law.r.stage, 2);
  assert(f.rivals.every((a) => a.hp === 0));
  assert.equal(law.r.ammo[2], 0);
  assert.equal(s.wanted, 0);
  key('KeyU');
  ticks(76);
  assert(law.r.ammo[2] === 4 && law.r.spare[2] === 12);
  key('KeyQ');
  ticks(11);
  assert(f.pose.dodge > 0);
  ticks(39);
  assert.equal(f.dodge, -1);
  pin(278, -197, Math.PI);
  assert(!clearView(w, player.target, { x: 276.3, z: -177.9, y: 0, yaw: 0 }), 'A clinic wall blocks sight.');
  s.health = 72;
  walkPath([
    [278, -188.8],
    [clinic.x, clinic.z],
  ]);
  assert(law.prompt(player.target).startsWith('Clinic'));
  assert(action() && s.health === 100 && s.money === 110);
  law.cancel();
  assert.equal(law.r.active, null);
  console.log(
    'The harbour ledger: negotiation and two reversible knockdowns, reload, dodge and clinic recovery verified.',
  );

  // Start the run at the waterfront, use normal boarding, throttle and steering,
  // evade around city blocks and finish on foot. Poses stay live between actions.
  reset(11.43, 5.17, 1.54);
  assert(law.start('seal'));
  walkPath([
    [11.4, 3.39],
    [34.2, 3.39],
    [35, 10.1],
  ]);
  assert(action() && s.wanted === 1);
  const hot = snap(),
    bad = structuredClone(hot);
  bad.order.vehicle = 3;
  assert(!validGame(bad));
  bad.order.vehicle = -1;
  bad.order.held = [0, 0];
  assert(!validGame(bad));
  bad.order.held = [];
  bad.order.capture = 100;
  assert(!validGame(bad));
  const importCopy = new Saves().parseBackup(JSON.stringify(hot));
  assert.deepEqual(importCopy, hot);
  // Check portable pursuit separately so the continuous run keeps its live traffic.
  const oldRecord = structuredClone(law.r);
  assert(validRecord(oldRecord));
  assert.equal(hot.order.active, 'seal');
  walkPath([
    [34.2, 3.4],
    [14, 3.4],
  ]);
  assert.equal(player.interact(), '');
  ticks(48);
  for (const a of [
    [82, 4, 5, 13],
    [84, -44, 5, 13],
    [108, -44, 5, 12],
    [134, -44, 5, 12],
    [136, -148, 5, 14],
    [32, -148, 5, 15],
    [29.75, -95, 5, 15],
    [-82, -98.3, 5, 15],
  ])
    driveTowards(...a);
  assert.equal(s.wanted, 5);
  assert.equal(law.r.stage, 4);
  for (const kind of ['patrol', 'barrier', 'tactical', 'helicopter', 'coastguard'])
    assert(
      law.units.some((u) => u.active && u.kind === kind),
      kind,
    );
  assert(!law.canRecover && law.r.known && law.r.vehicle === red.id);
  for (const a of [
    [-132, -98, 5, 14],
    [-132, -43, 5, 14],
    [-82, -43, 5, 13],
    [-82, 3.8, 5, 14],
    [-100, 4.5, 3, 9],
  ])
    driveTowards(...a);
  brake();
  let current = s.wanted,
    steps = 0;
  for (let i = 0; i < 2400 && s.wanted; i++) {
    ticks();
    if (s.wanted !== current) {
      assert.equal(current - s.wanted, 1);
      current = s.wanted;
      steps++;
    }
  }
  assert(!s.wanted && steps > 0 && law.r.escapes >= 1 && law.r.arrests === 0);
  assert.equal(player.interact(), '');
  ticks(50);
  walk(freight[4].x, freight[4].z);
  assert(action() && !action());
  assert.equal(s.money, 700);
  assert.equal(law.r.wins, 1);
  assert(red.distance > 700 && s.health === 100);
  console.log(
    `Red seal: ${red.distance.toFixed(1)} m driven, five stars, ${law.r.escapes} pursuits cleared, €580 paid once.`,
  );

  reset();
  assert(law.start('aid'));
  walkPath([
    [11.3, 3.5],
    [-32, 3.4],
    [-33, 9.7],
    [-43.7, 10.1],
  ]);
  assert(action() && law.r.stage === 1);
  const pending = snap();
  assert(validGame(pending));
  load(pending);
  assert.equal(law.r.stage, 1);
  let arrival = false;
  for (let i = 0; i < 1250 && law.r.stage === 1; i++) {
    ticks();
    arrival ||= law.units.some((u) => u.kind === 'ambulance' && u.working);
  }
  assert(arrival && law.r.stage === 2);
  assert(action() && !action());
  assert.equal(s.money, 260);
  console.log('Signal 112: foot approach, ambulance route, arrival after reload and €140 handoff verified.');

  // Repeatable offence, per-star traffic response and a visible arrest by a real officer.
  reset(49, 10);
  f.choose(law.r, 3);
  for (let level = 1; level <= 5; level++) {
    key('KeyJ');
    ticks(58);
    assert.equal(s.wanted, level);
    assert.equal(
      law.units.some((u) => u.active && u.kind === 'patrol'),
      level > 1,
    );
  }
  assert(law.r.capture > 0 && law.r.arrests === 0);
  const inPursuit = snap();
  assert(inPursuit.order.known && validGame(inPursuit));
  ticks(380);
  assert.equal(law.r.arrests, 1);
  assert.equal(s.wanted, 0);
  assert.equal(s.money, 0);
  assert(dist(player.target, desk) < 0.3);
  // Restore a search around the last known place and demonstrate the stop/arrest
  // rule does not apply to a player sheltered elsewhere on that same map.
  reset(-200, -371);
  const hidden = snap();
  hidden.story.wanted = 5;
  hidden.story.money = 300;
  hidden.order = { ...freshRecord(), known: { x: 45, z: 10 }, vehicle: red.id, pursuit: 3 };
  load(hidden);
  const remaining = [];
  for (let i = 0; i < 4200 && s.wanted; i++) {
    if (remaining.at(-1) !== s.wanted) remaining.push(s.wanted);
    ticks();
    assert(dist(player.target, hidden.hero) < 0.1);
  }
  assert.deepEqual(remaining, [5, 4, 3, 2, 1]);
  assert.equal(law.r.escapes, 1);
  load(hidden);
  law.surrender();
  assert.equal(s.money, 150);
  assert.equal(law.r.fines, 150);
  assert.equal(law.r.arrests, 1);
  assert(law.r.held.includes(red.id));
  assert(law.unavailable(red));
  const impounded = snap();
  s.money = 0;
  impounded.story.money = 0;
  load(impounded);
  assert(action());
  assert.equal(law.r.held.length, 0);
  assert.equal(law.unavailable(red), '');
  console.log(
    'Street enforcement: five escalating responses, visible arrest, five timed search reductions, €150 surrender fine, saved impound and €0 release.',
  );

  // Real impact brings a worn motor to failure. On the outskirts the truck can
  // still get to it. Start a separate recovery at the kerb to check delivery.
  reset(14, 3.36);
  assert.equal(player.interact(), '');
  ticks(51);
  red.damage = 91;
  controls.forward = 1;
  for (let i = 0; i < 2400 && !red.burning; i++) ticks();
  controls.forward = 0;
  assert(red.burning && s.health < 100);
  assert.equal(red.speed, 0);
  assert.equal(red.damage, 100);
  assert.equal(law.r.calls[1].car, red.id);
  const wreck = snap();
  load(wreck);
  assert(red.burning && red.damage === 100);
  assert(law.r.calls[1] && law.support.rescue.busy('fire'));
  assert(!law.canRecover);
  reset(21, 9.7);
  red.damage = 100;
  red.burning = true;
  let doused = false,
    hooked = false;
  for (let i = 0; i < 2200 && red.damage === 100; i++) {
    ticks();
    doused ||= law.units.some((u) => u.kind === 'fire' && u.working);
    hooked ||= law.units.some((u) => u.kind === 'tow' && u.working);
  }
  assert(doused && hooked && !red.burning && red.damage === 24 && red.x === -54);
  assert.equal(s.money, 62);
  assert.match(law.support.repair(red), /^Repaired/);
  assert.equal(red.damage, 0);
  reset(-44, 10);
  s.health = 38;
  assert.match(law.call('ambulance'), /^Ambulance sent/);
  for (let i = 0; i < 1250 && s.health < 100; i++) ticks();
  assert(s.health === 100 && s.money === 108);
  s.health = 0;
  ticks();
  assert(s.health === 100 && dist(player.target, clinic) < 0.01);
  assert.equal(s.money, 90);
  console.log(
    'Damage and dispatch: actual disabling impact, pending fire reload, fire suppression, tow delivery, full repair, ambulance billing and clinic recovery.',
  );
}
