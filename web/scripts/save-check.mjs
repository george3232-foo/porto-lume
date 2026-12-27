import assert from 'node:assert/strict';
import { Saves, validGame, MAX_BACKUP_BYTES } from '../src/game/save.ts';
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
    [1221, -380],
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
  const local = new Map(),
    remote = new Map(),
    key = 'portolume.firstStreets.v1';
  let quota = false,
    disabled = false;
  function request(result) {
    const r = { result };
    queueMicrotask(() => r.onsuccess());
    return r;
  }
  const store = {
    get: (k) => request(structuredClone(remote.get(k))),
    put: (v, k) => {
      remote.set(k, structuredClone(v));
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
        getItem: (k) => local.get(k) ?? null,
        setItem: (k, v) => {
          if (quota) throw Error('quota');
          local.set(k, v);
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
    assert.deepEqual(remote.get('current'), game);
    assert.deepEqual(JSON.parse(local.get(key)), game);
    const json = s.backup(game);
    assert.deepEqual(s.parseBackup(json), game);
    assert.equal(s.backup(withStory({ money: -1 })), '');
    for (const text of [
      null,
      '',
      '{',
      'null',
      '[]',
      json + json,
      ' '.repeat(MAX_BACKUP_BYTES) + json,
      json.replace('"version"', '"__proto__":{},"version"'),
      JSON.stringify({ ...game, extra: 1 }),
      JSON.stringify({ ...game, version: 2 }),
      JSON.stringify({ ...game, daily: null }),
      JSON.stringify({ ...game, daily: { shift: null, script: '<script>' } }),
      JSON.stringify(withStory({ money: '100' })),
      JSON.stringify({ ...game, hero: { ...game.hero, html: '<img>' } }),
      JSON.stringify({ ...game, cars: cars.map((c) => ({ ...c, constructor: 0 })) }),
    ])
      assert.equal(s.parseBackup(text), undefined);
    assert(!validGame({ ...game, daily: undefined }));
    assert(!validGame({ ...game, cars: Object.assign([...cars], { extra: true }) }));
    assert.deepEqual(s.manual, [undefined, undefined, undefined]);
    const slots = [110, 120, 130].map((saved) => ({ ...game, saved }));
    for (const [i, g] of slots.entries()) {
      const input = structuredClone(g);
      assert(s.writeManual(i, input));
      input.story.money++;
    }
    for (const i of [-1, 3, 1.5, '0', NaN]) assert(!s.writeManual(i, game));
    assert(!s.writeManual(0, withStory({ health: 0 })));
    assert.deepEqual(s.manual, slots);
    assert.deepEqual(s.slot, game);
    assert.deepEqual((await open()).manual, slots);
    assert.equal(local.size, 4);
    assert.equal(remote.size, 4);
    const newer = { ...game, saved: 140 };
    quota = true;
    assert(s.writeManual(0, newer));
    quota = false;
    disabled = true;
    const offline = await open();
    assert.deepEqual(offline.manual, slots);
    assert(offline.writeManual(1, newer));
    disabled = false;
    local.set(key + '.manual2', '{');
    remote.set('manual1', { ...game, saved: 200, unexpected: true });
    const mixed = await open();
    assert.deepEqual(mixed.manual, [newer, newer, slots[2]]);
    local.set(key + '.manual1', JSON.stringify({ ...game, saved: 150 }));
    remote.set('manual2', { ...game, saved: 160 });
    await mixed.open();
    assert.deepEqual(
      mixed.manual.map((v) => v.saved),
      [140, 150, 160],
    );
    quota = true;
    assert(!offline.writeManual(0, newer));
    assert.deepEqual(offline.manual[0], slots[0]);
    const transaction = db.transaction;
    const aborted = { objectStore: () => ({ put() {} }) };
    db.transaction = () => aborted;
    assert(mixed.writeManual(2, { ...game, saved: 170 }));
    aborted.onabort();
    assert.equal(mixed.manual[2].saved, 160);
    db.transaction = transaction;
    quota = false;
    assert(!s.write(withStory({ save: 0 })));
    assert.deepEqual(s.slot, game);
    quota = true;
    assert(s.write({ ...game, saved: 101 }));
    assert.equal((await open()).slot.saved, 101);
    local.set(key, '{');
    assert.equal((await open()).slot.saved, 101);
    local.set(key, JSON.stringify({ ...game, saved: 102 }));
    assert.equal((await open()).slot.saved, 102);
    remote.set('current', { ...game, saved: 103, story: { ...story, cars: [] } });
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
