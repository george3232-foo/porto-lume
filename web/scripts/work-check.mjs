import assert from 'node:assert/strict';
import { route, snap } from '../src/game/navigation';
import { dist, road } from '../src/game/spatial';
import { counter, serviceAt } from '../src/game/venues';
import { offers, validShift, workAction, workGoal, nextShift } from '../src/game/work';

function checkKerb(w, point, car) {
  const { q } = snap(point);
  assert.equal(point.x, q.x);
  assert(dist(q, point) > 3.5 && road(point.x, point.z));
  // Sweep the full vehicle footprint into and out of the stop from the westbound lane.
  // Static tests keep this independent of the current phase of moving traffic.
  for (let i = -10; i <= 10; i += 0.25) {
    const z = point.z + ((q.z - 2.25 - point.z) * Math.abs(i)) / 10;
    for (const offset of [-1, 0, 1]) {
      const x = point.x + i + (offset * (car.length - car.width)) / 2;
      assert.equal(w.height(x, z), 0);
      assert(
        !w.staticBlocked(x, z, car.width / 2, 0, car.id === 2 ? 3.1 : 1.6),
        `${car.name} approach blocked at ${x},${z}`,
      );
    }
  }
}

export function checkWork(w, cars) {
  assert.equal(offers.length, 5);
  for (const bad of [null, [], {}, { job: 0, leg: 0, paid: true }, { job: 0 }, { job: offers.length, leg: 0 }])
    assert(!validShift(bad));
  for (const n of [-1, 0.5, '0', NaN, Infinity, null]) {
    assert(!validShift({ job: n, leg: 0 }));
    assert(!validShift({ job: 0, leg: n }));
  }
  const foot = { x: 0, z: 0, y: 0, yaw: 0, speed: 0, car: null };
  assert.deepEqual(workGoal({ job: 0, leg: 0 }, foot, cars).point, counter('bakery'));
  assert.deepEqual(workGoal({ job: 0, leg: 1 }, foot, cars).point, counter('tailor'));
  assert.deepEqual(
    offers.map((o) => o.vehicle?.id ?? null),
    [null, 8, 2, 0, null],
  );
  assert(offers[2].stops.length >= 3);
  for (const [job, offer] of offers.entries()) {
    assert(Number.isInteger(offer.pay) && offer.pay >= 65 && offer.pay <= 400);
    assert(offer.stops.length >= 2);
    const car = offer.vehicle ? cars.find((c) => c.id === offer.vehicle.id) : null;
    assert.notEqual(car, undefined);
    const wrong = cars.find((c) => c !== car);
    let previous = offer.vehicle;
    for (let leg = 0; leg < offer.stops.length; leg++) {
      const shift = Object.freeze({ job, leg });
      assert(validShift(JSON.parse(JSON.stringify(shift))));
      const { point, task, radius } = workGoal(shift, { ...foot, car }, cars);
      assert(point && task.includes(offer.stops[leg].place));
      const p = { ...foot, ...point, y: w.height(point.x, point.z), car };
      const action = workAction(shift, p);
      assert(action && task.includes(action));
      assert.equal(workAction(shift, { ...p, y: 3.6 }), '');
      assert.equal(workAction(shift, { ...p, x: p.x + radius + 0.01 }), '');
      assert.equal(workAction(shift, { ...p, car: wrong }), '');
      const redirect = workGoal(shift, { ...p, car: wrong }, cars);
      if (car) {
        assert.equal(redirect.point, car);
        assert.equal(workGoal(shift, foot, cars).point, car);
        assert.equal(workAction(shift, { ...p, car: null }), '');
        for (const speed of [-1, 1]) assert.equal(workAction(shift, { ...p, speed }), '');
        assert(workAction(shift, { ...p, x: p.x + 4.4 }));
        assert(!workAction(shift, { ...p, z: p.z + 2.5 }));
        checkKerb(w, point, car);
      } else {
        assert.match(redirect.task, /walk/i);
        assert(serviceAt(point) && radius <= 1.6);
        for (let z = point.z; z < point.z + 3.8; z += 0.15)
          assert(!w.staticBlocked(point.x, z, 0.31, w.height(point.x, z)), `Blocked aisle at ${point.x},${z}`);
      }
      if (previous) {
        assert(dist(previous, point) > 40);
        const path = route(previous, point);
        assert(path.length >= 4 && path.at(-1) === point);
        for (let i = 2; i < path.length - 1; i++)
          assert(path[i].x === path[i - 1].x || path[i].z === path[i - 1].z);
      }
      const next = nextShift(shift);
      assert.deepEqual(next, leg + 1 === offer.stops.length ? null : { job, leg: leg + 1 });
      if (next) assert.equal(workAction(next, p), '');
      previous = point;
    }
    assert(!validShift({ job, leg: offer.stops.length }));
  }
  console.log(
    'Work: five replayable shifts, counter aisles, kerb approaches, GPS, transport and save guards passed.',
  );
}
