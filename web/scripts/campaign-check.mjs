import assert from 'node:assert/strict';
import { Campaign, validCampaign } from '../src/game/campaign';
import { beat, blankCampaign, choices, fees, finish, resolutions, trust, crewPlan } from '../src/game/plot';
import { Saves, validGame } from '../src/game/save';
import { countryY } from '../src/game/country';
import { route } from '../src/game/navigation';

// Use the actual collision world, vehicles, wallet and pursuit, placing the
// player at each encounter. Long continuous drives are tested separately.
export function checkCampaign({
  w,
  journey: s,
  law,
  player,
  drive,
  red,
  resetForWork,
  ticks,
  walk,
  driveTowards,
}) {
  resetForWork();
  const c = new Campaign(s, () => {}),
    store = new Saves();
  let stops = 0,
    saves = 0,
    gates = 0,
    last;
  function record() {
    const { x, y, z, yaw } = player.hero;
    const data = {
      version: 1,
      saved: 1,
      seat: player.car?.id ?? -1,
      first: true,
      hero: { x, y, z, yaw },
      story: s.snapshot(),
      daily: structuredClone(s.daily),
      order: law.snapshot(),
      after: s.after.snapshot(),
      outing: s.outing.snapshot(),
      fleet: structuredClone(s.operators.book),
      campaign: { ...c.r },
      cars: drive.cars.map(({ id, x, y, z, yaw, lights, distance }) => ({
        id,
        x,
        y,
        z,
        yaw,
        lights,
        distance,
      })),
    };
    assert(validGame(data), JSON.stringify(data));
    const copy = store.parseBackup(store.backup(data));
    assert.deepEqual(data, copy);
    saves++;
    c.reset(copy.campaign);
    last = copy;
  }
  function visit() {
    const b = c.current,
      { x, z } = b.point,
      y = w.height(x, z, countryY(x, z)),
      yaw = 0;
    assert(Math.abs(y - countryY(x, z)) < 0.6, `${b.task}: ground ${y}`);
    assert(!w.staticBlocked(x, z, b.mode === 'foot' ? 0.28 : 0.8, y), `Blocked: ${b.task} at ${x} ${y} ${z}`);
    const path = route({ x: 11.43, z: 5.17 }, b.point);
    assert(path.length > 1, `No route: ${b.task}`);
    if (b.mode === 'foot') player.reset({ x, y, z, yaw });
    else {
      Object.assign(red, { x, y, z, yaw, speed: 0 });
      player.reset({ x, y, z, yaw }, red);
    }
    assert(!c.canAct({ ...player.target, y: y + 4 }));
    assert(!c.canAct({ ...player.target, car: b.mode === 'foot' ? red : null }));
    if (b.mode === 'park') assert(!c.canAct({ ...player.target, speed: 1 }));
    if (b.mode !== 'gate') assert(c.canAct(player.target), b.task);
    stops++;
    return player.target;
  }
  function freeSearch() {
    assert(s.wanted);
    assert(!c.suspend());
    record();
    player.reset({ x: -1128, z: -404, y: 61.06, yaw: 0 });
    for (let i = 0; s.wanted && i < 2200; i++) ticks();
    assert.equal(s.wanted, 0);
    record();
  }
  assert(!validCampaign(null));
  assert(!validCampaign([]));
  const fresh = blankCampaign();
  for (const patch of [
    { step: 1.5 },
    { step: -1 },
    { step: 6 },
    { step: 25 },
    { crew: 3 },
    { verdict: 0 },
    { dock: 2 },
    { step: 12, dock: 0 },
    { step: 13, dock: 1 },
    { step: 17, dock: 0, witness: 3, crew: 2 },
    { step: 23, dock: 0, witness: 3, crew: 0, verdict: 1 },
    { step: 24, dock: 0, witness: 3, crew: 0, verdict: 0 },
    { remaining: 1 },
    { active: 1 },
    { unused: null },
    { endings: 16 },
    { mandate: 2 },
  ])
    assert(!validCampaign({ ...fresh, ...patch }), JSON.stringify(patch));
  const payout = fees.reduce((a, b) => a + b);
  assert.equal(payout, 3430);
  let mask = 0;
  for (const run of [0, 2, 1, 3]) {
    const dock = run === 0 || run === 1 ? 0 : 2,
      witness = run === 3 || run === 0 ? 3 : 1;
    const answer = { 12: dock, 14: witness, 16: run, 22: run };
    const money = s.money;
    assert(c.start(!!mask) && !c.start());
    assert(!s.allowToggle && !law.start('seal') && !s.outing.start() && !s.operators.available && !s.enlist(1));
    assert(c.suspend() && c.start());
    if (!mask) {
      player.reset({ x: 58.75, y: 0, z: -22, yaw: 0 });
      walk(58.75, -28.6);
      assert(c.canAct(player.target));
      record();
      const old = structuredClone(last);
      delete old.campaign;
      assert(validGame(old));
      for (const bad of [
        { story: { ...last.story, manual: { x: 1, z: 1 } } },
        { story: { ...last.story, free: false } },
        { daily: { ...last.daily, shift: { job: 1, leg: 0 } } },
        { fleet: undefined },
        { campaign: { ...last.campaign, step: 9 } },
      ])
        assert(!validGame({ ...last, ...bad }));
    }
    for (let i = 0; i < finish; i++) {
      assert.equal(c.r.step, i);
      const b = beat(c.r),
        p = visit();
      record();
      if (i === 1) {
        const before = s.money;
        s.money = Number.MAX_SAFE_INTEGER;
        assert.equal(c.act(p), 'full');
        assert.equal(c.r.step, 1);
        s.money = before;
      }
      if (i === 5) {
        assert.equal(c.act(p), 'ok');
        c.step(91, p);
        assert.equal(c.r.step, 5);
        assert.equal(c.act(p), 'ok');
        assert(c.suspend() && c.r.step === 5 && c.start());
      }
      if (b.mode === 'gate') {
        assert.equal(c.act(p), 'blocked');
        c.step(1 / 60, p);
        gates++;
      } else if (b.puzzle) {
        assert.equal(c.act(p, -1, 2), 'wrong');
        assert.equal(c.act(p), 'blocked');
        const solve = () => {
          for (let k = 1; k <= b.puzzle.length; k++)
            assert.equal(c.act(p, -1, k), k === b.puzzle.length ? 'ok' : 'more');
        };
        solve();
        assert.equal(s.wanted, i === 11 ? 1 : crewPlan[run].heat);
        freeSearch();
      } else {
        if (answer[i] !== undefined) {
          assert.equal(c.act(p, 9), 'blocked');
          for (const item of choices(c.r).filter((x) => !x.enabled)) assert.equal(c.act(p, item.id), 'blocked');
        }
        assert.equal(c.act(p, answer[i]), 'ok', `step ${i}`);
      }
      assert.equal(c.r.step, i + 1);
      assert.equal(c.act(p), 'blocked');
      record();
    }
    mask |= 1 << run;
    assert(c.complete && !c.active && s.allowToggle);
    assert.equal(c.r.endings, mask);
    assert.equal(c.r.mandate, run);
    assert.equal(c.bonus(resolutions[run].job), 50);
    assert.equal(s.money, money + payout);
    assert(trust(c.r)[run] >= 5);
  }
  assert.equal(s.money, 13840);
  const outcome = structuredClone(c.r);
  assert(c.start(true));
  c.reset({ ...fresh, step: 11, active: true });
  const p = visit();
  for (let i = 1; i <= 3; i++) c.act(p, -1, i);
  assert(s.wanted);
  law.surrender();
  assert(!s.wanted && c.r.step === 11);
  record();
  c.reset(outcome);
  assert(s.enlist(4));
  const before = s.money;
  for (const z of [-463.6, -409.6]) assert(s.handoff({ x: 57, y: 0.12, z, yaw: 0, speed: 0, car: null }));
  assert.equal(s.money - before, 115);
  assert.equal(s.daily.earnings, 115);
  // Run the Costa circuit continuously, with the live traffic and signals
  // used by the real city. No staging between checkpoints.
  resetForWork();
  c.reset({ ...blankCampaign(), active: true, step: 5 });
  Object.assign(red, { x: -80, y: 0, z: -194.1, yaw: Math.PI / 2, speed: 0, steer: 0 });
  player.reset(red, red);
  assert.equal(c.act(player.target), 'ok');
  const raceStart = s.clock;
  for (const [x, z, radius] of [
    [-33.5, -194, 3.7],
    [-34.2, -97, 3.6],
    [32, -94, 5],
    [80, -94, 3],
    [79.75, 1.7, 4],
  ])
    driveTowards(x, z, radius, 10);
  assert.equal(c.r.step, 11);
  assert.equal(s.money, 360);
  console.log(
    `Costa circuit: ${red.distance.toFixed(1)} m in ${(s.clock - raceStart).toFixed(1)} s. Health ${s.health}.`,
  );
  resetForWork();
  c.reset();
  console.log(
    `Under the Sun: ${stops} site checks, ${gates} gates, ${saves} portable round trips, 4 crews, 8 searches, all endings (€${payout} each). Recovery, branch locks, trust, wallet, timers and migration passed.`,
  );
}
