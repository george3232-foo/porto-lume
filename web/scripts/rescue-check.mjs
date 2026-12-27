import assert from 'node:assert/strict';
import { createRescue } from '../src/game/rescue';
import { a1, A1_LENGTH } from '../src/game/region';
import { dist, road, turnBy } from '../src/game/spatial';

export function checkRescue(w) {
  const service = createRescue(w),
    dt = 1 / 60;
  const original = w.responders;
  const hadPlayer = Object.hasOwn(w, 'player'),
    originalPlayer = w.player;
  const parked = w.parked.map(({ x, y, z, yaw }) => ({ x, y, z, yaw }));
  const sizes = { ambulance: [2.08, 5.4], tow: [2.18, 5.9], fire: [2.3, 6.4] };
  const coast = { x: 14, z: 5.07 },
    inland = { x: -56, z: -440 },
    bridge = a1(A1_LENGTH / 2, 4.5);
  function drive(kind, { x, z }) {
    const caller = { x, z };
    assert(service.request(kind, caller), `${kind} dispatch ${x},${z}`);
    const [u] = service.units,
      [width, length] = sizes[kind];
    caller.x += 50;
    assert.deepEqual(u.target, { x, z });
    assert(!service.request(kind, caller));
    assert.equal(service.units.length, 1);
    assert(u.active && u.beacon && service.status(kind));
    assert(dist(u, u.target) > 20);
    let inbound = 0,
      leaving = 0,
      working = 0,
      turn = 0,
      done = 0;
    const initial = u.yaw;
    for (let i = 0; i < 60 * 32 && service.busy(kind); i++) {
      const prev = { ...u };
      w.responders = [{ ...u, width, length, police: false }];
      const results = service.step(dt);
      const move = dist(prev, u);
      assert(move <= 14 * dt + 1e-6);
      assert(road(u.x, u.z));
      assert.equal(u.y, w.height(u.x, u.z));
      assert(!w.staticBlocked(u.x, u.z, width / 2, u.y, u.y + 3));
      assert(Math.abs(turnBy(prev.yaw - u.yaw)) < 0.2, 'continuous steering');
      if (done) leaving += move;
      else {
        inbound += move;
        turn = Math.max(turn, Math.abs(turnBy(u.yaw - initial)));
      }
      if (u.working) {
        assert.equal(u.speed, 0);
        assert(u.beacon && u.active);
        assert(dist(u, u.target) > 5 && dist(u, u.target) < 11);
        if (working++) assert.equal(move, 0);
      }
      if (results.length) {
        assert.deepEqual(results, [kind]);
        assert(working >= 175 && working <= 245);
        assert(!u.beacon && !u.working);
        assert(i < 60 * 14);
        done++;
      }
    }
    assert.equal(done, 1);
    assert(inbound > 22 && leaving > 20, `${kind}: drove ${inbound} in / ${leaving} out`);
    assert(!u.active && !service.busy(kind) && !service.status(kind));
    assert.deepEqual(service.step(dt), []);
    w.responders = [];
    return turn;
  }
  try {
    w.responders = [];
    w.player = null;
    assert(!service.request('tow', { x: NaN, z: 0 }));
    assert(!service.request('fire', { x: 5000, z: 5000 }));
    drive('fire', coast);
    drive('ambulance', inland);
    drive('tow', bridge);
    assert(drive('fire', a1(60, -6)) > 0.25, 'follow the curved A1 lane');
    assert(service.request('fire', coast));
    assert(service.request('tow', bridge));
    assert(service.request('ambulance', inland));
    assert.equal(service.units.length, 3);
    const cancelled = [...service.units];
    for (let i = 0; i < 60; i++) service.step(dt);
    service.reset();
    assert(!service.units.length && cancelled.every((u) => !u.active && !service.busy(u.kind)));
    for (let i = 0; i < 1200; i++) assert.deepEqual(service.step(dt), []);
    assert(service.request('ambulance', inland));
    const [blocked] = service.units;
    const obstacle = { x: blocked.x + Math.sin(blocked.yaw) * 5, z: blocked.z - Math.cos(blocked.yaw) * 5 };
    w.player = obstacle;
    for (let i = 0; i < 90; i++) service.step(dt);
    assert(dist(obstacle, blocked) > 3.25, 'stop short of player');
    w.player = null;
    w.responders = [
      {
        ...blocked,
        x: blocked.x + Math.sin(blocked.yaw) * 6,
        z: blocked.z - Math.cos(blocked.yaw) * 6,
        width: 4,
        length: 4,
        police: false,
      },
    ];
    for (let i = 0; i < 1100; i++) assert.deepEqual(service.step(dt), []);
    assert(!service.busy('ambulance'), 'obstructed call must expire without treatment');
    assert.deepEqual(
      w.parked.map(({ x, y, z, yaw }) => ({ x, y, z, yaw })),
      parked,
    );
  } finally {
    service.reset();
    w.responders = original;
    if (hadPlayer) w.player = originalPlayer;
    else delete w.player;
  }
  console.log('Rescue: coast, inland and A1 dispatch, work, departure, cancellation and obstruction verified.');
}
