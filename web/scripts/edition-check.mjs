import assert from 'node:assert/strict';
import { Gamepads, stick } from '../src/game/gamepad';
import {
  Recreation,
  awards,
  newEdition,
  validEdition,
  venues,
  nearby,
  scoreDart,
} from '../src/game/recreation';
import { Saves, validGame } from '../src/game/save';
import { visibleFaces } from '../src/game/visibleFaces';
import * as T from 'three';

function controller() {
  let mode = 'play',
    armed = false,
    driving = false,
    operating = false,
    events = [],
    connections = [],
    buzz = 0;
  const input = { act: (k) => events.push(k), padHeld: new Set(), padX: 0, padY: 0, yaw: 0, pitch: 0 };
  const pad = new Gamepads(
    input,
    () => ({ mode, armed, driving, operating }),
    (v) => connections.push(v),
  );
  const frame = (keys = [], axes = [0, 0, 0, 0], triggers = [0, 0]) =>
    pad.sample(
      {
        index: 0,
        axes,
        buttons: Array.from({ length: 17 }, (_, i) => ({
          pressed: keys.includes(i),
          value: triggers[i - 6] ?? 0,
        })),
        vibrationActuator: {
          playEffect() {
            buzz++;
            return Promise.resolve();
          },
        },
      },
      1 / 60,
    );
  frame();
  frame([0]);
  frame([0]);
  assert.deepEqual(events, ['KeyF']);
  frame();
  frame([2, 3], [0.48, -0.5, 0.6, -0.55]);
  assert(input.padY > 0.3 && input.padX > 0.25 && input.yaw > 0 && input.pitch > 0);
  assert(input.padHeld.has('Space') && events.includes('KeyV'));
  driving = true;
  frame([], [0, 0, 0, 0], [0, 0.5]);
  assert(input.padY > 0.4 && input.padY < 0.5);
  frame([], undefined, [1, 0]);
  assert.equal(input.padY, -1);
  frame([4, 5]);
  assert(input.padHeld.has('KeyH') && input.padHeld.has('KeyL'));
  frame();
  driving = false;
  operating = true;
  frame([4, 5]);
  assert(input.padHeld.has('KeyQ') && input.padHeld.has('KeyX'));
  frame();
  operating = false;
  armed = true;
  frame([6, 7]);
  assert(input.padHeld.has('KeyJ') && input.padHeld.has('Mouse2'));
  mode = 'leisure';
  frame([0]);
  assert(!input.padHeld.size);
  frame();
  frame([0]);
  assert(input.padHeld.has('Space'));
  pad.pulse();
  pad.pulse();
  assert.equal(buzz, 1);
  pad.sample(undefined, 0.016);
  assert.equal(events.at(-1), 'Escape');
  assert(!input.padHeld.size && !input.padX && !input.padY);
  assert.deepEqual(connections, [true, false]);
  assert.deepEqual(stick(0.03, -0.08), [0, 0]);
  assert.equal(Math.hypot(...stick(1, -1)).toFixed(3), '1.000');
}
function indexTest(dock) {
  const town = dock.model.getObjectByName('town');
  const test = town.clone();
  test.geometry = town.geometry.clone();
  test.updateWorldMatrix(true, false);
  const gather = visibleFaces(test),
    g = test.geometry,
    ps = g.attributes.position,
    idx = g.index;
  assert(gather);
  const all = g.drawRange.count;
  const a = new T.Vector3(),
    b = new T.Vector3(),
    n = new T.Vector3(),
    d = new T.Vector3();
  let checked = 0;
  for (const eye of [
    new T.Vector3(0, 1, 1),
    new T.Vector3(-18.01, 6, 5.999),
    new T.Vector3(54, 110, -311),
    new T.Vector3(213, 58, 80),
  ]) {
    gather(eye);
    const camera = new T.PerspectiveCamera();
    camera.position.copy(eye);
    camera.updateMatrixWorld();
    test.onBeforeRender(null, null, camera);
    let j = g.drawRange.start;
    assert(g.drawRange.count < all && j === all);
    for (let i = 0; i < all; i += 3) {
      if (j < all + g.drawRange.count && [0, 1, 2].every((k) => idx.getX(i + k) === idx.getX(j + k))) {
        j += 3;
        continue;
      }
      a.fromBufferAttribute(ps, idx.getX(i));
      b.fromBufferAttribute(ps, idx.getX(i + 1)).sub(a);
      n.fromBufferAttribute(ps, idx.getX(i + 2)).sub(a);
      assert(b.cross(n).dot(d.copy(eye).sub(a)) < 0, 'Visible triangle rejected');
      checked++;
    }
    assert.equal(j, all + g.drawRange.count);
    test.onAfterRender();
    camera.position.x += 100;
    camera.updateMatrixWorld();
    test.onBeforeRender(null, null, camera);
    assert.equal(g.drawRange.count, all);
    assert.equal(g.drawRange.start, 0);
  }
  console.log('Static harbour: confirmed', checked, 'back faces across four poses, complete shadow lists.');
}
export function checkEdition({ w, dock, journey: s, player, resetForWork, drive, law, walk }) {
  controller();
  indexTest(dock);
  resetForWork();
  const c = new Recreation(s, () => {}),
    store = new Saves();
  function record() {
    const { x, y, z, yaw } = player.hero;
    return {
      version: 1,
      saved: 1,
      seat: -1,
      first: false,
      hero: { x, y, z, yaw },
      story: s.snapshot(),
      daily: structuredClone(s.daily),
      order: law.snapshot(),
      after: s.after.snapshot(),
      outing: s.outing.snapshot(),
      fleet: structuredClone(s.operators.book),
      campaign: { ...s.campaign.r },
      edition: { ...c.r },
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
  }
  for (const bad of [
    { rounds: 1, high: 300, bulls: 5 },
    { rounds: 2, high: 50, bulls: 5 },
    { fish: 1 },
    { grams: 900 },
    { rounds: 0, high: 10 },
    { rounds: 1, bulls: 7, high: 300 },
    { rounds: -1 },
    { fish: 1.2 },
    { fish: 1, grams: 3599 },
    { high: 2, rounds: 1, bulls: 1 },
    { extra: 1 },
  ])
    assert(!validGame({ ...record(), edition: { ...newEdition(), ...bad } }));
  assert(!validEdition(null));
  assert(!validEdition(Object.create(newEdition())));
  const legacy = record();
  delete legacy.edition;
  assert(validGame(legacy));
  assert(!c.begin(player.target));
  assert(c.gps('fish'));
  const P = venues.fish;
  player.reset({ x: P.x, z: 8.65, y: 0.12, yaw: Math.PI });
  walk(P.x, P.z);
  assert.equal(nearby(player.target), 'fish');
  assert(c.begin(player.target));
  assert(!s.allowToggle && !s.enlist(1) && !s.operators.available && !s.campaign.start() && !c.gps('fish'));
  c.action();
  c.action();
  assert.equal(c.round.phase, 'result');
  assert.equal(s.money, 120);
  const run = (n, held = false) => {
    for (let j = 0; j < n; j++) c.step(1 / 60, held);
  };
  function freshBite() {
    c.action();
    c.action();
    for (let i = 0; i < 270 && c.round.phase === 'waiting'; i++) run(1);
    assert.equal(c.round.phase, 'bite');
  }
  freshBite();
  run(70);
  assert.equal(c.round.phase, 'result');
  freshBite();
  c.action();
  run(160, true);
  assert(c.round.result.includes('snapped'));
  assert.equal(s.money, 120);
  function fish() {
    freshBite();
    c.action();
    let hold = true;
    for (let i = 0; i < 740 && c.round.phase === 'reel'; i++) {
      if (c.round.tension > 0.74) hold = false;
      if (c.round.tension < 0.24) hold = true;
      run(1, hold);
    }
    assert.equal(c.round.phase, 'result');
  }
  freshBite();
  c.action();
  c.round.tension = 0.9999;
  c.round.landed = 0.9999;
  run(1, true);
  assert(c.round.result.includes('snapped') && s.money === 120 && c.r.fish === 0);
  fish();
  const first = s.money;
  assert(first > 120 && c.r.fish === 1 && c.r.grams >= 2000);
  run(800, true);
  assert.equal(first, s.money);
  fish();
  assert.equal(c.r.fish, 2);
  const second = s.money;
  s.money = Number.MAX_SAFE_INTEGER;
  fish();
  assert.equal(c.r.fish, 2);
  assert.equal(s.money, Number.MAX_SAFE_INTEGER);
  s.money = second;
  c.leave();
  assert(c.gps('darts'));
  player.reset({ x: -254, z: -190, y: 0, yaw: Math.PI });
  walk(-254, -183);
  assert(c.begin(player.target));
  assert.equal(scoreDart(0, -0.6), 60);
  assert.equal(scoreDart(0, -0.98), 40);
  assert.equal(scoreDart(0, 0), 50);
  assert.equal(scoreDart(0.12, 0), 25);
  assert.equal(scoreDart(-1.1, 0.5), 0);
  c.action();
  for (let i = 0; i < 5; i++) {
    for (let j = 0; j < 80 && (!j || c.round.x < -0.04); j++) run(1);
    c.action();
    for (let j = 0; j < 80 && (!j || c.round.y < -0.04); j++) run(1);
    c.action();
  }
  assert.equal(c.r.bulls, 5);
  assert.equal(c.r.high, 250);
  assert.equal(c.r.rounds, 1);
  assert.equal(s.money, second + 83);
  run(500);
  assert.equal(c.r.rounds, 1);
  c.action();
  c.action();
  run(18);
  c.leave();
  assert.equal(c.r.rounds, 1);
  const data = record();
  assert.deepEqual(store.parseBackup(store.backup(data)), data);
  c.reset();
  c.reset(data.edition);
  assert(!c.round && c.r.high === 250);
  const titles = awards(s);
  assert.equal(titles.length, 22);
  assert(titles.slice(-5).every((m) => m.earned));
  const status = s.campaign.r;
  status.endings = 15;
  status.mandate = 3;
  assert(
    awards(s)
      .slice(12, 17)
      .every((m) => m.earned),
  );
  assert(!c.begin({ ...player.target, y: 4 }));
  s.wanted = 1;
  assert(!c.begin(player.target));
  s.wanted = 0;
  console.log(
    'Complete Edition: both walks, controller axes, isolation and rumble, catches, missed bites, tension, wallet, dart scoring, interrupted play, 22 awards and portable save passed.',
  );
}
