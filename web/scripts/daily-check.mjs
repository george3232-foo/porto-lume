import assert from 'node:assert/strict';
import { buyMeal, buyOnce, dress, eat, newDay, post, transfer, validDaily } from '../src/game/daily';
import { Journey } from '../src/game/journey';
import { Passage } from '../src/game/passage';
import { Saves, validGame } from '../src/game/save';
import { offers } from '../src/game/work';
import { platformPoint } from '../src/game/services';

export function checkDaily(w, drive, hero) {
  const cars = drive.cars;
  let checkpoints = 0;
  const s = new Journey(
    cars,
    () => {},
    () => checkpoints++,
  );
  const saves = new Saves();
  const pack = () => ({
    version: 1,
    saved: 200,
    daily: structuredClone(s.daily),
    story: s.snapshot(),
    hero: { x: 58.75, z: -28.6, y: 0.16, yaw: 0.1 },
    seat: -1,
    first: true,
    cars: cars.map(({ x, y, z, yaw, id, lights, distance }) => ({ x, y, z, yaw, id, lights, distance })),
  });
  assert(validGame(pack()));
  assert(!s.enlist(0));
  s.toggle();
  assert(!s.enlist(-1));
  const { daily } = s;
  s.money = 0;
  assert(!s.pay(-100));
  assert(!s.pay(1));
  assert(!s.pay(NaN));
  assert(!transfer(s, -1));
  assert(!transfer(s, 1));
  assert(!buyOnce(s, 'pass'));
  assert(!buyMeal(s, 'pizza'));
  assert(!dress(s, 1, true));
  assert.deepEqual(daily, newDay());
  assert.equal(s.money, 0);
  let earned = 0,
    completed = 0;
  for (let j = 0; j < offers.length; j++) {
    const o = offers[j];
    assert(s.enlist(j));
    assert(!s.enlist(0));
    assert(!s.allowToggle);
    s.toggle();
    assert(s.free);
    for (const [leg, stop] of o.stops.entries()) {
      const p = {
        ...stop.point,
        y: o.vehicle ? 0 : 0.16,
        yaw: 0,
        car: cars.find((c) => c.id === o.vehicle?.id) ?? null,
        speed: 0,
      };
      assert.equal(s.money, earned);
      assert(!s.handoff({ ...p, x: p.x + 13 }));
      assert(!s.handoff({ ...p, car: o.vehicle ? null : cars[0] }));
      if (o.vehicle) assert(!s.handoff({ ...p, speed: 2 }));
      assert.equal(s.workPrompt(p), stop.action);
      const before = pack();
      assert.deepEqual(saves.parseBackup(saves.backup(before)), before);
      assert(!validGame({ ...before, story: { ...before.story, free: false } }));
      assert(!validGame({ ...before, story: { ...before.story, manual: { x: 12, z: 1.7 } } }));
      assert(s.handoff(p));
      assert(!s.handoff(p));
      if (leg === o.stops.length - 1) {
        earned += o.pay;
        completed++;
        assert.equal(daily.shift, null);
      }
    }
    assert.equal(s.money, earned);
    assert.equal(daily.completed, completed);
    assert.equal(daily.earnings, earned);
  }
  assert(s.enlist(1));
  s.leaveShift();
  assert.equal(s.money, earned);
  assert.equal(daily.shift, null);
  assert(s.enlist(0));
  s.chase();
  assert(!s.handoff({ ...offers[0].stops[0].point, y: 0.16, car: null, speed: 0 }));
  s.retry('Back on the street');
  s.leaveShift();
  assert(transfer(s, 510));
  assert(!transfer(s, -511));
  assert(!transfer(s, 1.2));
  assert(transfer(s, -510));
  assert.equal(s.money, earned);
  assert(!dress(s, 3));
  assert(dress(s, 3, true));
  assert(dress(s, 0));
  assert(dress(s, 3, true));
  assert.equal(s.money, earned - 90);
  const color = w.scene.getObjectByName('Sea-glass blouson').geometry.attributes.color.array;
  const original = color.slice();
  hero.wear(3);
  assert.notDeepEqual(color, original);
  hero.wear(0);
  assert.deepEqual(color, original);
  for (let k = 0; k < 5; k++) assert(buyMeal(s, 'bakery'));
  assert(!buyMeal(s, 'pizza'));
  assert(!eat(s, 'bakery'));
  assert.equal(daily.bakery, 5);
  s.health = 17;
  assert(eat(s, 'bakery'));
  assert.equal(s.health, 37);
  assert(buyMeal(s, 'pizza'));
  assert(eat(s, 'pizza'));
  assert.equal(s.health, 82);
  assert(buyOnce(s, 'pass'));
  assert(!buyOnce(s, 'pass'));
  const balance = s.money;
  assert.equal(balance, earned - 90 - 5 * 4 - 8 - 45);
  // Use an actual platform and boarding code with a service held at the stop.
  const point = platformPoint(1),
    player = { hero: { ...point, y: 0.14, grounded: true }, reset() {} },
    service = { at: 1, next: 2, doors: 1 };
  const ride = new Passage(
    w,
    { service: () => service },
    player,
    s,
    () => {},
    () => {},
    () => {},
  );
  assert(ride.prompt().includes('Pass'));
  assert(ride.interact() && ride.aboard === '08');
  assert.equal(s.money, balance);
  assert(!buyOnce(s, 'villa'));
  assert(post(s, 1600, 'Property test'));
  assert(buyOnce(s, 'villa'));
  assert(!buyOnce(s, 'villa'));
  assert.equal(s.money, balance + 100);
  for (let i = 0; i < 30; i++) {
    assert(transfer(s, 1));
    assert(transfer(s, -1));
  }
  assert.equal(s.daily.ledger.length, 18);
  assert(validDaily(s.daily));
  const copy = pack();
  assert.deepEqual(saves.parseBackup(saves.backup(copy)), copy);
  const { daily: extension, ...legacy } = copy;
  assert(validGame(legacy));
  for (const change of [
    { shift: { job: 8, leg: 0 } },
    { shift: { job: 0, leg: -1 } },
    { shift: { job: 0, leg: 99 } },
    { shift: { job: 0, leg: 1, amount: 123 } },
    { jacket: 1, wardrobe: 1 },
    { jacket: -1 },
    { bank: -1 },
    { bank: Infinity },
    { earnings: 2.2 },
    { pizza: 5, bakery: 1 },
    { pass: 1 },
    { villa: 'no' },
    { history: [] },
    { ledger: [{ label: '<element>', amount: 1 }] },
    { ledger: [{ label: 'credit', amount: Infinity }] },
    { ledger: Array(19).fill({ label: 'ok', amount: 1 }) },
  ]) {
    assert(!validGame({ ...copy, daily: { ...extension, ...change } }));
  }
  assert(checkpoints >= 20);
  console.log(
    `Daily life: ${completed} shifts, €${earned} earned, purchases, pass boarding, changing clothes, property, transfers, old and new backups passed.`,
  );
}
