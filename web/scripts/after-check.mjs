import assert from 'node:assert/strict';
import * as T from 'three';
import { AfterDark, beatsPerSet } from '../src/game/afterDark';
import { createDrive } from '../src/game/driver';
import { Journey } from '../src/game/journey';
import { baseScene } from './fixture.mjs';
import { cruiseFactor } from '../src/game/regionalLife';
import { Saves, validGame, MAX_BACKUP_BYTES } from '../src/game/save';
import { createSky } from '../src/game/sky';
import { bar, club, decks, freshAfter, weathers } from '../src/game/skyState';

const dt = 1 / 60;
const near = (a, b) => assert(Math.abs(a - b) < 1e-7, `${a} expected ${b}`);
const idle = { impact: 0, seen: false, nearMiss: false, copDistance: Infinity };
const noop = () => {};

// Keep the city's supports and collision bins, but isolate dynamic bodies, art and climate.
function fixture(w) {
  const world = Object.assign(Object.create(w), {
    scene: new T.Scene(),
    parked: [],
    traffic: [],
    responders: [],
    player: undefined,
  });
  const { model } = baseScene();
  const fleet = Array.from({ length: 11 }, (_, i) => model.getObjectByName('fleet' + i));
  const drive = createDrive(world, fleet);
  const s = new Journey(drive.cars, noop, noop);
  s.toggle();
  const checkpoints = [];
  const a = new AfterDark(world, s, () => checkpoints.push(a.snapshot()), noop);
  const foot = ({ x, z }) => ({ x, z, y: w.height(x, z), speed: 0, yaw: 0, car: null });
  const dj = foot(decks);
  function ticks(n, p = dj) {
    for (let i = 0; i < n; i++) {
      a.step(dt, p);
      s.step(dt, p, idle, 0);
    }
  }
  return { world, drive, s, a, checkpoints, foot, dj, ticks };
}

function clock({ a, s, ticks, drive, dj }) {
  assert.deepEqual(a.snapshot(), freshAfter());
  assert.equal(a.time, '10:30');
  ticks(60);
  assert.equal(a.time, '10:31');
  a.setSpeed(4);
  ticks(60);
  assert.equal(a.time, '10:35');
  a.setSpeed(0);
  ticks(120);
  near(s.clock, 4);
  assert.equal(a.time, '10:35');
  a.setHour(23 + 59 / 60);
  a.setSpeed(1);
  ticks(59);
  assert.equal(a.r.day, 1);
  assert.equal(a.weather, 'rain');
  ticks(1);
  assert.equal(a.time, '00:00');
  assert.equal(a.r.day, 2);
  assert.equal(a.weather, 'storm');
  assert(!s.night && a.c.night === 1);
  near(s.clock, 5);
  const seen = new Set();
  a.setSpeed(4);
  for (let i = 0; i < 24; i++) {
    seen.add(a.weather);
    ticks(45 * 60);
  }
  assert.deepEqual(seen, new Set(weathers));
  assert.equal(a.r.day, 5);
  near(s.clock, 1085);

  // Resume chapter three in daylight, run the actual race timer, then return to free roam.
  a.setHour(12);
  a.setWeather('fog');
  s.chapter = 3;
  s.toggle();
  assert(s.night && !a.canSetTime);
  a.setHour(7);
  a.setWeather('rain');
  a.setSpeed(0);
  const car = drive.cars[0];
  ticks(1, { ...dj, x: -80, z: 1.7, car });
  assert(s.sprint);
  ticks(120, { ...dj, car });
  near(s.seconds, 163);
  assert.equal(a.time, '23:30');
  assert.equal(a.weather, 'clear');
  assert.equal(a.c.night, 1);
  assert.deepEqual([a.r.hour, a.r.mode, a.r.speed], [12, 'fog', 4]);
  s.retry('Reset timer');
  s.toggle();
  ticks(120);
  assert(!s.night && a.canSetTime && a.c.night === 0);
  assert.equal(a.time, '12:08');
  assert.equal(a.weather, 'fog');
}

function roadTest(drive) {
  return drive.cars.map((car) => {
    const reset = (speed) =>
      Object.assign(car, { x: 0, z: -96, y: 0, yaw: Math.PI / 2, speed, steer: 0, distance: 0 });
    const step = (axis, turn = 0) => assert.equal(drive.step(car, dt, axis, turn, false), 0);
    reset(0);
    for (let i = 0; i < 60; i++) step(1);
    const launch = car.speed;
    reset(14);
    for (let i = 0; i < 180 && car.speed > 0; i++) step(-1);
    assert.equal(car.speed, 0);
    const stop = car.x;
    reset(12);
    for (let i = 0; i < 24; i++) step(0, 0.5);
    return { launch, stop, lateral: car.z + 96 };
  });
}

function forecast({ a, s, world, ticks, drive, dj }) {
  a.reset();
  assert(!drive.cars[0].lights, 'Automatically switched lights remain on when leaving the car');
  a.setSpeed(0);
  const sky = createSky(world, {}),
    camera = new T.PerspectiveCamera();
  function density() {
    sky.update(camera, camera.position, a.c, s.clock, dt, a.reduced);
    return world.scene.fog.density;
  }
  assert.equal(a.c.wet, 0);
  assert.equal(cruiseFactor(a.c), 1);
  const clear = density(),
    dry = roadTest(drive);
  a.setWeather('storm');
  ticks(1);
  assert(a.c.rain > 0 && a.c.rain < 0.1 && a.c.wet < a.c.rain);
  ticks(600);
  assert(a.c.wet > 0.99 && density() > clear && cruiseFactor(a.c) < 0.9);
  const wet = roadTest(drive);
  for (const [i, d] of dry.entries()) {
    assert(wet[i].launch < d.launch && wet[i].launch > 0);
    assert(wet[i].stop > d.stop * 1.1 && d.stop > 0);
    assert(wet[i].lateral < d.lateral && wet[i].lateral > 0);
  }
  for (const reduced of [false, true]) {
    a.reduced = reduced;
    let peak = 0;
    for (let i = 0; i < 14 * 60; i++) {
      ticks(1);
      peak = Math.max(peak, a.c.flash);
    }
    assert(reduced ? peak === 0 : peak > 0.9);
  }
  a.reduced = false;
  const driver = { ...dj, car: drive.cars[0] };
  a.setWeather('mist');
  ticks(240, driver);
  const mist = density();
  assert(mist > clear && a.c.rain === 0 && a.c.wet > 0.5 && driver.car.lights);
  a.setWeather('fog');
  ticks(240, driver);
  assert(density() > mist && cruiseFactor(a.c) < 0.9);
  a.setWeather('auto');
  ticks(180 * 60, driver);
  assert.equal(a.weather, 'clear');
  near(density(), clear);
  assert(a.c.wet < 0.001 && !driver.car.lights);
  console.log(
    'After Dark · stopping from 14 m/s, dry / storm (m):',
    dry.map((m, i) => [+m.stop.toFixed(2), +wet[i].stop.toFixed(2)]),
  );
}

function venue({ a, s, ticks, dj, foot, drive, checkpoints }) {
  const counter = foot(bar);
  const at = (hour) => {
    a.setHour(hour);
    ticks(60);
  };
  s.health = 75;
  const balance = s.money;
  assert(a.interact(counter) && a.interact(dj));
  assert(!a.mix && !a.volumeAt(dj));
  assert.equal(s.money, balance);
  at(18);
  assert(a.shelter(dj));
  const door = foot({ ...club, z: -189 }),
    street = foot({ ...club, z: -201 });
  assert(a.volumeAt(dj) > a.volumeAt(door) && a.volumeAt(door) > a.volumeAt(street) && a.volumeAt(street) > 0);
  assert.equal(a.volumeAt(foot({ ...club, z: -220 })), 0);
  assert(a.volumeAt({ ...door, car: drive.cars[0] }) < a.volumeAt(door));
  assert(!a.interact({ ...dj, car: drive.cars[0] }) && !a.interact(street));
  s.money = 7;
  a.interact(counter);
  assert.deepEqual([s.money, s.health], [7, 75]);
  s.money = balance;
  s.chase();
  a.interact(counter);
  a.interact(dj);
  assert(!a.mix && s.money === balance && s.health === 75);
  s.wanted = 0;
  a.interact(counter);
  a.interact(counter);
  assert.deepEqual([s.money, s.health], [balance - 8, 100]);
  assert.equal(s.daily.ledger[0].amount, -8);
  const start = s.money;
  s.toggle();
  a.interact(dj);
  assert(!a.mix);
  s.toggle();
  assert(s.enlist(0));
  a.interact(dj);
  assert(!a.mix);
  s.leaveShift();
  at(4);
  assert(!a.c.open);
  at(3.9);
  a.setSpeed(1);
  a.interact(dj);
  assert(!a.mix, 'Last call must leave enough time for the full set');
  a.setSpeed(0);
  at(22);
  function begin() {
    assert(a.interact(dj) && a.mix && !a.canSetTime);
    a.setHour(10);
    assert.equal(a.r.hour, 22);
  }
  begin();
  ticks(Math.round((a.mix.start - s.clock) * 60));
  a.tap();
  a.tap();
  assert.equal(a.mix.hits, 1);
  assert(a.mix.penalty > 0 && !a.mix.streak);
  a.interact(dj);
  assert(!a.mix);
  begin();
  ticks(1, street);
  assert(!a.mix);
  begin();
  s.chase();
  ticks(1);
  assert(!a.mix);
  s.wanted = 0;
  begin();
  s.health = 0;
  ticks(1);
  s.health = 100;
  assert(!a.mix && !a.r.sets && s.money === start);
  begin();
  ticks(180);
  assert.equal(a.mix.grade, 'Miss');
  ticks(480);
  assert(!a.mix && a.r.sets === 1 && !a.r.best && !a.r.earnings && s.money === start);
  assert.equal(beatsPerSet, 16);
  for (const [hits, pay] of [
    [16, 150],
    [12, 90],
    [8, 50],
  ]) {
    const before = s.money;
    begin();
    ticks(Math.round((a.mix.start - s.clock) * 60));
    for (let i = 0; i < hits; i++) {
      a.tap();
      assert.equal(a.mix.streak, i + 1);
      ticks(30);
    }
    ticks(60 + (16 - hits) * 30);
    assert(!a.mix && a.canSetTime);
    assert.equal(s.money, before + pay);
    assert.equal(s.daily.ledger[0].amount, pay);
    assert.equal(a.r.best, 100);
    assert.equal(a.r.earnings, s.money - start);
    assert.deepEqual(checkpoints.at(-1), a.snapshot());
  }
  assert.equal(a.r.sets, 4);
  assert.deepEqual(
    s.daily.ledger.map((e) => e.amount),
    [50, 90, 150, -8],
  );
}

function records({ a, ticks, dj }, save) {
  const row = structuredClone(save),
    slots = new Saves();
  delete row.after;
  assert(validGame(row));
  const legacy = slots.parseBackup(slots.backup(row));
  assert.deepEqual(legacy, JSON.parse(JSON.stringify(row)));
  a.tune(6);
  a.setVolume(0.37);
  a.setWeather('rain');
  ticks(60);
  assert(a.interact(dj) && a.mix);
  row.after = a.snapshot();
  assert(validGame(row));
  const json = slots.backup(row);
  assert.deepEqual(slots.parseBackup(json).after, row.after);
  assert.equal(slots.parseBackup(json.padEnd(MAX_BACKUP_BYTES + 1)), undefined);
  a.tune(2);
  assert.equal(row.after.station, 6);
  a.reset(row.after);
  assert(!a.mix && a.weather === 'rain' && a.r.volume === 0.37);
  assert.deepEqual(a.snapshot(), row.after);
  a.setVolume(0);
  assert.equal(row.after.volume, 0.37);
  for (const [field, value] of Object.entries({
    day: 0,
    hour: 24,
    speed: 2,
    mode: 'snow',
    station: 7,
    volume: 1.01,
    best: 101,
    sets: 1.5,
    earnings: 601,
    cloud: -1,
    rain: NaN,
    wet: '1',
    mist: null,
    wind: Infinity,
    mix: {},
  })) {
    assert(!validGame({ ...row, after: { ...row.after, [field]: value } }), `Accepted invalid after.${field}`);
  }
  for (const key of ['daily', 'order', 'after.hour']) {
    const bad = structuredClone(row);
    if (key === 'after.hour') delete bad.after.hour;
    else delete bad[key];
    assert(!validGame(bad), `Accepted missing ${key}`);
  }
  a.reset(legacy.after);
  assert.deepEqual(a.snapshot(), freshAfter());
  assert(!('after' in legacy));
}

export function checkAfter(w, save) {
  const f = fixture(w);
  clock(f);
  forecast(f);
  venue(f);
  records(f, save);
  console.log(
    'After Dark verified: local days, forecasts, Midnight Run, lights, wet handling, shelter, club hours, drinks, scoring, payments, replay and saves.',
  );
}
