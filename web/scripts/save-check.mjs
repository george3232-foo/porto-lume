import assert from 'node:assert/strict';
import { Saves, validGame } from '../src/game/save.ts';
import { PARK } from '../src/game/layout.ts';
import { Journey } from '../src/game/journey.ts';

export async function checkSaves() {
  const cars = PARK.map(({ id, x, z, yaw }) => ({ id, x, z, yaw, y: 0, lights: id === 8, distance: -3.5 }));
  const story = new Journey(
    cars,
    () => {},
    () => {},
  ).snapshot();
  const game = {
    version: 1,
    saved: 100,
    hero: { x: 2, y: 5.218, z: -13, yaw: 0 },
    first: true,
    seat: 8,
    cars,
    story,
  };
  const withStory = (patch) => ({ ...game, story: { ...story, ...patch } });
  for (const patch of [
    {},
    { chapter: 0, part: 1, manual: { x: 32, z: -46 } },
    { chapter: 1, free: true, wanted: 2 },
    { chapter: 2, part: 2, seconds: 32.1 },
    { chapter: 3, part: 10, night: true, seconds: 1.2 },
    { chapter: 4, part: 1, best: 90, wanted: 2 },
    { chapter: 5, best: 90 },
  ])
    assert(validGame(withStory(patch)));
  for (const patch of [
    { chapter: 1, part: 1 },
    { chapter: 2, part: 1 },
    { chapter: 3, night: true, part: 11, seconds: 1 },
    { chapter: 3 },
    { chapter: 5, best: 90, free: true },
    { wanted: 2 },
    { health: 101 },
    { clock: Infinity },
    { money: -1 },
    { manual: { x: 1, z: NaN } },
    { seconds: '0' },
    { restore: false },
    JSON.parse('{"__proto__":{}}'),
  ]) {
    assert(!validGame(withStory(patch)));
  }
  for (const patch of [
    { saved: NaN },
    { first: 1 },
    { seat: 1 },
    { hero: null },
    { cars: {} },
    { cars: [cars[0], cars[0], cars[2]] },
  ]) {
    assert(!validGame({ ...game, ...patch }));
  }
  for (const patch of [
    { id: 1 },
    { distance: Infinity },
    { lights: 0 },
    { root: {} },
    { z: 90 },
    { yaw: null },
  ]) {
    assert(!validGame({ ...game, cars: [{ ...cars[0], ...patch }, ...cars.slice(1)] }));
  }
  for (const [x, z, y] of [
    [-304, -410, 0.12],
    [57, -370, 0],
    [-56, -455, 0.12],
    [-318, -619, 0],
    [0, -685.5, 6.2],
    [185, -694.5, 2.3],
  ]) {
    const local = {
      ...game,
      hero: { x, z, y, yaw: 0 },
      cars: [{ ...cars[0], x, z, y }, ...cars.slice(1)],
      story: { ...story, manual: { x, z } },
    };
    assert(validGame(local));
  }
  for (const [x, z] of [
    [152, -36],
    [-210, -169],
    [2, -630],
    [0, -704],
    [350, -380],
    [-336, -675],
    [Infinity, 0],
  ]) {
    assert(!validGame({ ...game, hero: { ...game.hero, x, z } }));
    assert(!validGame(withStory({ manual: { x, z } })));
  }
  for (const path of [[], ['story'], ['cars', 0], ['hero']]) {
    for (const field of Object.keys(path.reduce((a, k) => a[k], game))) {
      const copy = structuredClone(game);
      delete path.reduce((a, k) => a[k], copy)[field];
      assert(!validGame(copy), `missing ${field}`);
    }
  }

  const originals = ['localStorage', 'indexedDB'].map((k) => [
    k,
    Object.getOwnPropertyDescriptor(globalThis, k),
  ]);
  let local = null,
    remote,
    quota = false,
    disabled = false;
  function request(result) {
    const r = { result };
    queueMicrotask(() => r.onsuccess());
    return r;
  }
  const store = {
    get: () => request(remote),
    put: (v) => {
      remote = structuredClone(v);
    },
  };
  const db = { transaction: () => ({ objectStore: () => store }) };
  const open = async () => {
    const s = new Saves();
    await s.open();
    return s;
  };
  try {
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      value: {
        getItem: () => local,
        setItem: (_, v) => {
          if (quota) throw Error('quota');
          local = v;
        },
      },
    });
    Object.defineProperty(globalThis, 'indexedDB', {
      configurable: true,
      value: {
        open() {
          if (disabled) throw Error('disabled');
          return request(db);
        },
      },
    });
    const s = await open();
    assert.equal(s.slot, undefined);
    const copy = structuredClone(game);
    assert(s.write(copy));
    copy.story.money = 0;
    assert.deepEqual(s.slot, game);
    assert.deepEqual(remote, game);
    assert.deepEqual(JSON.parse(local), game);
    assert(!s.write(withStory({ save: 0 })));
    assert.deepEqual(s.slot, game);
    quota = true;
    assert(s.write({ ...game, saved: 101 }));
    assert.equal((await open()).slot.saved, 101);
    local = '{';
    assert.equal((await open()).slot.saved, 101);
    local = JSON.stringify({ ...game, saved: 102 });
    assert.equal((await open()).slot.saved, 102);
    remote = { ...game, saved: 103, story: { ...story, cars: [] } };
    assert.equal((await open()).slot.saved, 102);
    disabled = true;
    quota = false;
    const single = await open();
    assert(single.write(game));
    assert.deepEqual((await open()).slot, game);
    quota = true;
    assert(!single.write({ ...game, saved: 104 }));
    assert.equal(single.slot.saved, 104);
  } finally {
    for (const [k, d] of originals)
      if (d) Object.defineProperty(globalThis, k, d);
      else delete globalThis[k];
  }
}
