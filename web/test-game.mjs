import { checkEdition } from './scripts/edition-check.mjs';
import { checkCampaign } from './scripts/campaign-check.mjs';
import { checkFleet } from './scripts/fleet-check.mjs';
import { checkTour, checkCountry, checkRuralCalls, checkCountryRigs } from './scripts/country-check.mjs';
import { buildCountry } from './src/game/countryScene';
import { checkBosco } from './scripts/bosco-check.mjs';
import { checkMonte } from './scripts/monte-check.mjs';
import { checkValle } from './scripts/valle-check.mjs';
import { checkAirport } from './scripts/airport-check.mjs';
import { buildMiraggio } from './src/game/miraggio';
import { checkMiraggio } from './scripts/miraggio-check.mjs';
import { checkAfter } from './scripts/after-check.mjs';
import { checkLaw } from './scripts/law-check.mjs';
import { checkClinic } from './scripts/clinic-check.mjs';
import { checkDamage } from './scripts/damage-check.mjs';
import { checkBackup } from './scripts/backup-check.mjs';
import { checkRescue } from './scripts/rescue-check.mjs';
import { Law } from './src/game/law';
import { buildClinic } from './src/game/clinic';
import { checkDaily } from './scripts/daily-check.mjs';
import { checkInteriors } from './scripts/interior-check.mjs';
import { newDay } from './src/game/daily';
import { offers } from './src/game/work';
import { buildRooms } from './src/game/rooms';
import { checkWork } from './scripts/work-check.mjs';
import { checkExpansion, checkRoutes, checkHighwayViews, checkVisitors } from './scripts/expansion-check.mjs';
import { checkRegionalLife } from './scripts/regional-life-check.mjs';
import { checkStreetLife } from './scripts/street-check.mjs';
import { a1, A1_LENGTH, NX, NZ } from './src/game/region';
import { Passage } from './src/game/passage';
import { platformPoint } from './src/game/services';
import { checkWaterfront } from './scripts/waterfront-check.mjs';
import { checkServiceDoors } from './scripts/service-doors-check.mjs';
import { checkRideView } from './scripts/ride-view-check.mjs';
import { checkDoors } from './scripts/door-check.mjs';
// Integrated simulation checks use the real GLB and the same collisions as the game.
import assert from 'node:assert/strict';
import { stepCity, synchronizeTram } from './src/game/simulation';
import { StreetsWorld, dist, turnBy, clamp } from './src/game/spatial';
import { route, roads } from './src/game/navigation';
import { buildCity } from './src/game/city';
import { buildLandmarks } from './src/game/landmarks';
import { buildStreets } from './src/game/streets';
import { buildHarbor } from './src/game/portGame';
import { createLife } from './src/game/life';
import { createDrive } from './src/game/driver';
import { createHero } from './src/game/hero';
import { Player } from './src/game/player';
import { Journey } from './src/game/journey';
import { checkLandmarks } from './scripts/landmark-check.mjs';
import { checkSaves } from './scripts/save-check.mjs';
import { baseScene } from './scripts/fixture.mjs';

// Texture paint is checked visually in Chromium. The small stub only supplies
// the canvas methods the geometry constructors use when building under Node.
const gradient = { addColorStop() {} };
const ctx = new Proxy(
  { createLinearGradient: () => gradient, measureText: (s) => ({ width: s.length * 9 }) },
  { get: (o, k) => o[k] ?? (() => {}) },
);
globalThis.document = { createElement: () => ({ getContext: () => ctx }) };
const w = new StreetsWorld();
const { model, meta } = baseScene();
const dock = buildHarbor(w, { capabilities: { getMaxAnisotropy: () => 8 } }, meta, model);
buildStreets(w);
w.bounds();
const updateDistricts = buildCity(w);
buildLandmarks(w);
const interiors = buildRooms(w);
buildClinic(w);
buildMiraggio(w);
buildCountry(w);
console.log('Bosco:', checkBosco(w));
checkMonte(w);
checkValle(w);
checkAirport(w);
checkCountry(w);
checkRuralCalls(w);

checkMiraggio(w);
checkClinic(w);
checkLandmarks(w);
checkExpansion(w, updateDistricts);
checkRoutes();
const life = createLife(w, dock.fleet, updateDistricts.map),
  drive = createDrive(w, dock.fleet),
  hero = createHero(w);
const [red, riva, van] = drive.cars;
w.parked = drive.cars;
checkStreetLife(w, life, drive.cars);

for (const c of drive.cars) {
  let bad = 0;
  for (const u of [-0.5, -0.25, 0, 0.25, 0.5])
    for (let v = -0.5; v < 0.51; v += 0.025) {
      const x = c.x + Math.cos(c.yaw) * u * c.width + Math.sin(c.yaw) * v * c.length,
        z = c.z + Math.sin(c.yaw) * u * c.width - Math.cos(c.yaw) * v * c.length;
      if (w.staticBlocked(x, z, 0.001, c.y, c.id === 2 ? 3.1 : 1.57)) bad++;
    }
  assert.equal(bad, 0, `${c.name} parking space overlaps a solid.`);
}

const spawns = drive.cars.map(({ x, y, z, yaw }) => ({ x, y, z, yaw }));
const controls = { yaw: 0, forward: 0, right: 0, down: (k) => k === 'ShiftLeft' };
const player = new Player(
  w,
  drive,
  controls,
  { first: false, reset() {} },
  { knock() {}, note() {} },
  dock.start,
);
const journey = new Journey(
  drive.cars,
  () => {},
  () => {},
);
w.traffic = life.traffic;
checkDamage(w, drive);
checkBackup(w);
checkRescue(w);
const law = new Law(w, journey, player, life, controls, { knock() {}, note() {} }, () => {});
const blank = { copDistance: Infinity, impact: 0, seen: false, nearMiss: false };
const dt = 1 / 60;
let patrolSteps = 0,
  closestOfficer = 999;
function ticks(n = 1) {
  for (let i = 0; i < n; i++) {
    const wanted = journey.wanted;
    const { encounter, respawn } = stepCity(w, dock.tramPosition, player, life, journey, dt);

    if (Math.round(journey.clock * 60) % 6 === 0) hero.draw(player.hero, 0.1);
    if (wanted) {
      patrolSteps++;
      closestOfficer = Math.min(closestOfficer, encounter.copDistance);
    }
    assert.equal(respawn, '');
  }
}
function walk(x, z) {
  const p = player.hero,
    goal = { x, z };
  let n = 0;
  while (dist(p, goal) > 0.045 && n++ < 1500) {
    controls.yaw = Math.atan2(x - p.x, p.z - z);
    controls.forward = clamp(dist(p, goal) * 1.6);
    ticks();
  }
  controls.forward = 0;
  ticks(20);

  assert.ok(dist(p, goal) < 0.25, `Walk blocked en route to ${x},${z} at ${JSON.stringify(p)}`);
}
assert.equal(dock.fleet.length, 11);
assert.equal(life.waterfront.length, 25);
assert.equal(life.traffic.length, 134);
assert.ok(w.solids.length > 650);
for (const s of w.solids)
  assert.ok(Object.values(s).every(Number.isFinite) && s.right >= s.left && s.far >= s.near && s.hi > s.lo);
for (const [a, b] of roads) {
  const steps = Math.ceil(dist(a, b) * 2);
  for (let i = 0; i <= steps; i++) {
    const x = a.x + ((b.x - a.x) * i) / steps,
      z = a.z + ((b.z - a.z) * i) / steps;
    const y = w.height(x, z);
    assert(!w.staticBlocked(x, z, 0.83, y, y + 3.12), `Road obstruction ${x},${z}`);
  }
}
const path = route({ x: -51, z: 3 }, { x: 132, z: -193 });
assert(path.length > 4);
for (let i = 2; i < path.length - 1; i++) assert(path[i].x === path[i - 1].x || path[i].z === path[i - 1].z);

journey.clock = 2.37;
synchronizeTram(w, dock.tramPosition, journey.clock);
w.traffic = life.traffic;
life.reset();
walk(2.48, -11.46);
walk(2.48, -3.32);
walk(2.48, 7.93);
assert(player.hero.y < 0.15);
walk(2.48, 1.7);
walk(52, 1.7);
walk(52, -7.7);
walk(52, -25.5);
assert.equal(player.hero.y, 3.52);
assert.equal(journey.chapter, 1);
walk(52, -7.7);
walk(52, -6.4);
walk(37.1, -6.4);
walk(34, -3.5);
walk(34, 4.26);
walk(14, 3.46);
assert.equal(player.nearest(), red);
player.interact();
ticks(49);
assert(player.seated);
assert(!w.staticBlocked(red.x, red.z, 1, 0));
console.log('Station, harbour, furnished apartment and red car: walked', player.hero.stride.toFixed(1), 'm');
// Full mission drive with the real controller, physics and no pose teleport.
const driveTowards = (px, pz, r = 4, speed = 9) => {
  const car = player.car,
    goal = { x: px, z: pz };
  let peakY = 0,
    peakSpeed = 0;
  let frame = 0;
  // A left turn crosses the oncoming lane. Wait on our own side until a
  // moving car has time to pass the mouth of the side street.
  const entering = car.yaw;
  let waiting = journey.free && turnBy(Math.atan2(px - car.x, car.z - pz) - entering) < -1;
  while (dist(car, goal) > r && ++frame < 3700) {
    if (waiting) {
      const approaching = w.traffic.some((c) => {
        const dx = c.x - car.x,
          dz = c.z - car.z;
        const ahead = dx * Math.sin(entering) - dz * Math.cos(entering),
          across = dx * Math.cos(entering) + dz * Math.sin(entering);
        return (
          c.speed > 0.5 &&
          Math.cos(c.yaw - entering) < -0.91 &&
          across < -2.6 &&
          across > -6 &&
          ahead > -0.2 &&
          ahead < 10 + 2.5 * c.speed
        );
      });
      if (approaching) {
        controls.right = 0;
        controls.forward = car.speed > 0.2 ? -1 : 0;
        ticks();
        continue;
      }
      waiting = false;
    }
    // Aim down the lane after a turn. Aiming directly at a goal hundreds of
    // metres away lets the test driver cut across the parking strip.
    let vx = px - car.x,
      vz = car.z - pz;
    if (car.z < -201 && car.z > -602 && Math.abs(car.x) < 324) {
      if (Math.abs(vx) < 8 && NX.some((x) => Math.abs(Math.abs(x - px) - 2.25) < 0.01)) vz = clamp(vz, -9, 9);
      if (Math.abs(vz) < 8 && NZ.some((z) => Math.abs(Math.abs(z - pz) - 2.25) < 0.01)) vx = clamp(vx, -9, 9);
    }
    const d = turnBy(Math.atan2(vx, vz) - car.yaw);
    let cap = Math.min(speed, Math.abs(d) > 0.49 ? 3.65 : car.z < -675 ? 27 : 17, dist(car, goal) * 0.7 + 2.8);
    if (journey.chapter >= 4 || journey.free) {
      // Follow the vehicle ahead at a safe distance. The scripted driver uses
      // only steering, throttle and brake, just like playing with the keyboard.
      const dir = Math.sin(car.yaw),
        north = Math.cos(car.yaw);
      for (const other of w.traffic) {
        const dx = other.x - car.x,
          dz = other.z - car.z;
        if (other.police) continue;
        // Yield to a vehicle already committed to crossing our lane. Evaluate
        // both its current footprint and the next second of travel.
        const angle = other.yaw - car.yaw,
          lateral = dx * north + dz * dir,
          ahead = dx * dir - dz * north;
        if (
          ahead > 0 &&
          ahead < 19 &&
          Math.abs(Math.sin(angle)) > 0.82 &&
          Math.abs(lateral) < (other.length + car.width) / 2 + 0.3 + other.speed * 1.02 &&
          (lateral * Math.sin(angle) < 0 || Math.abs(lateral) < (other.length + car.width) / 2 + 0.13)
        ) {
          cap = Math.min(cap, Math.sqrt(Math.max(0, (ahead - (car.length + other.width) / 2 - 1.75) * 12)));
        }
        if (Math.abs(lateral) > 2.22) continue;
        const lead = dx * dir - dz * north,
          alignment = Math.cos(car.yaw - other.yaw);
        if (lead <= 0 || lead > 24 || alignment < 0.4) continue;
        const gap = lead - (car.length + other.length) * 0.5;
        cap = Math.min(cap, Math.sqrt(Math.max(0, (gap - 1.9) * 12 + Math.pow(other.speed * alignment, 2))));
      }
    }

    controls.right = clamp(d * 2.7, -1, 1);
    controls.forward = car.speed < cap ? 1 : car.speed > cap + 0.4 ? -1 : 0;
    ticks();
    peakY = Math.max(car.y, peakY);
    peakSpeed = Math.max(car.speed, peakSpeed);
  }
  controls.right = controls.forward = 0;

  if (frame >= 3700)
    throw Error(
      `Blocked ${px},${pz} at ${car.x.toFixed(2)},${car.z.toFixed(2)}, yaw ${car.yaw} step ${journey.part}`,
    );
  return { peakY, peakSpeed };
};
function drivePath(goals) {
  for (const [x, z, r, s] of goals) driveTowards(x, z, r, s);
}
function brake() {
  controls.down = (k) => k === 'Space';
  ticks(70);
  controls.down = (k) => k === 'ShiftLeft';
}
// Exit the parking bay to the east, loop around Centrale and find the garage.
drivePath([
  [32, 2, 5],
  [32, -46, 5],
  [-32, -46, 6],
  [-32, 1, 6],
  [-54, 1.7, 5],
  [-54, -17.7, 2.2, 5],
]);
brake();
assert.equal(journey.chapter, 2);
assert.equal(player.interact(), '');
ticks(50);
walk(-54, 3.47);
walk(-66, 3.47);
assert.equal(player.nearest(), van);
player.interact();
ticks(52);
assert.equal(player.car, van);
drivePath([
  [-79.6, 4.88, 4.7],
  [-77.6, -46, 5],
  [-106, -46, 6],
  [-106, -60, 3.2, 4],
]);
brake();
assert.equal(journey.part, 2);
controls.forward = -1;
while (van.z < -46.1 && journey.seconds > 1) ticks();
controls.forward = 0;
brake();

drivePath([
  [-80, -43.6, 4],
  [32, -43.6, 5],
]);
assert.equal(journey.chapter, 3);
drivePath([
  [80, -43.6, 6],
  [80, 4.65, 6],
  [26, 4.65, 5],
  [20, 4.4, 4],
  [-5, 4.75, 4],
  [-12, 4.76, 4],
  [-31, 4.68, 4],
  [-80, 4.68, 4],
]);
assert.equal(journey.part, 1);

const race = [
  [-132, 4.61],
  [-132, -94],
  [-78, -94],
  [-78, -144],
  [30, -144],
  [30, -94],
  [78.2, -94],
  [78.2, 4.6],
  [24, 4.6],
  [15, 4.5],
  [-6, 4.73],
  [-11, 4.78],
  [-32, 4.5],
  [-80, 4.5],
];
for (const [x, z] of race) {
  driveTowards(x, z, 5.2, 10.1);
}
assert.equal(journey.chapter, 4);
drivePath([
  [-134, 4.53, 5],
  [-132, -43.65, 5],
  [45, -43.65, 6],
]);
drivePath([[108, -43.65, 5]]);
assert.equal(journey.wanted, 2);
drivePath([
  [133, -43.7, 6],
  [136, -198, 5, 17],
  [32, -198, 5, 16],
  [29.75, -145, 5, 14],
  [-82, -148, 5, 17],
  [-82, -93.75, 5, 14],
  [80, -93.75, 5, 16],
  [80, 4.3, 5, 14],
  [94, 4.7, 2, 6],
]);
brake();
assert(!journey.wanted);
assert.equal(player.interact(), '');
ticks(46);

walk(99, player.hero.z);
walk(99, 9.7);
walk(94, 9.7);
ticks(2);
assert.equal(journey.chapter, 5);
assert(closestOfficer < 10 && patrolSteps > 360);
assert.equal(journey.money, 1735);
console.log(
  'Story with traffic: 5/5, €' +
    journey.money +
    ', time trial ' +
    journey.best.toFixed(2) +
    ' s, pursuit ' +
    (patrolSteps / 60).toFixed(2) +
    ' s.',
);
// Interactions in live traffic. Test a resident's observable evasive action.
life.reset();
w.traffic = life.traffic;
const tr = life.traffic[0];
assert(w.blocked(tr.x, tr.z, 0.3, 0));
const alert = life.residents.find((a) => a.x < -28 && a.z > -30);
assert(alert, 'No coastal walkers');
const proximity = { x: alert.x - 3, z: alert.z, y: 0, yaw: Math.PI / 2, speed: 7, car: red };
const observed = life.step(dt, 0, proximity, 0);
assert(alert.alarm > 0);
assert(observed.nearMiss || alert.alarm > 1);
const block = life.traffic[1];
const residual = w.move(
  block.x + Math.cos(block.yaw) * 3,
  block.z + Math.sin(block.yaw) * 3,
  -3 * Math.cos(block.yaw),
  -3 * Math.sin(block.yaw),
  0.31,
  0,
  'player',
);
assert(residual.hit);
assert(w.blocked(w.tram.x, w.tram.z, 0.3, 0));
// The first vehicle is also capable of a closed street circuit and all three rigs can reverse, stop and be boarded again.
life.reset();
// A new test run starts with undamaged vehicles. The preceding live delivery can scrape the Relay.
law.reset();
w.traffic = [];
w.tram.x = -118;
for (const [i, c] of drive.cars.entries()) Object.assign(c, spawns[i], { speed: 0, steer: 0, distance: 0 });
player.reset(red, red);
journey.restore({
  chapter: 1,
  part: 0,
  money: 195,
  health: 100,
  seconds: 0,
  clock: 0,
  wanted: 0,
  best: 0,
  free: false,
  night: false,
  manual: null,
});
// A steering controller drives a real, connected, four-corner loop on cleared
// streets. The same drive.step, bicycle steering and support code run in play.
function driveTo(c, x, z, turnDistance = 5, cruise = 8) {
  const goal = { x, z };
  let n = 0;
  while (dist(c, goal) > turnDistance && n++ < 1700) {
    const d = turnBy(Math.atan2(x - c.x, c.z - z) - c.yaw);
    const limit = Math.min(cruise, abs(d) > 0.46 ? 4.2 : 8.5, dist(c, goal) * 0.8 + 3.2);
    drive.step(c, dt, c.speed < limit ? 1 : c.speed > limit + 1 ? -1 : 0, clamp(d * 2.8, -1, 1), false);
  }
  assert(n < 1700, `Drive blocked approaching ${x},${z} from ${c.x},${c.z}`);
}
const { abs } = Math;
for (const [x, z] of [
  [32, 2],
  [32, -46],
  [-32, -46],
  [-32, 1.7],
  [32, 1.7],
])
  driveTo(red, x, z);
assert(red.distance > 193);
console.log('Driving loop:', red.distance.toFixed(1), 'm');
for (const c of drive.cars) {
  Object.assign(c, { x: 0, y: 0, z: -96, yaw: Math.PI / 2, speed: 0, steer: 0 });
  for (let j = 0; j < 90; j++) drive.step(c, dt, 1, j > 65 ? 0.22 : 0, false);
  assert(c.speed > 4 && c.x > 3 && c.yaw > Math.PI / 2);
  for (let j = 0; j < 120; j++) drive.step(c, dt, 0, 0, true);
  assert.equal(c.speed, 0);
  drive.step(c, dt, -1, 0, false);
  assert(c.speed < 0);
  drive.draw(c, 0.016, true, true, 1, 100);
  const eye = drive.seat(c);
  assert(eye.y > 1.2 && eye.y < 2.3);
  Object.assign(c, spawns[drive.cars.indexOf(c)], { speed: 0 });
  player.reset(c, c);
  assert.equal(player.interact(), '');
  ticks(47);
  assert(!player.car);
  assert.equal(player.nearest(), c);
  player.interact();
  ticks(47);
  assert(player.seated);
}
// Exercise each remaining objective and timer at its real destination, plus
// restore mid-race, failing a deadline, line of sight, arrest and free roam.
function atGoal(car) {
  const p = journey.goal({ ...player.target, car }).point;
  assert(p);
  assert(!w.staticBlocked(p.x, p.z, car ? car.width * 0.5 : 0.31, 0), `Goal obstructed ${JSON.stringify(p)}`);
  journey.step(dt, { ...p, y: 0, yaw: 0, speed: 0, car }, blank, 0);
}
atGoal(red);
assert.equal(journey.chapter, 2);
atGoal(van);
assert.equal(journey.seconds, 100);
journey.step(101, player.target, blank, 0);
assert.equal(journey.part, 0);
assert(!journey.delivering);
atGoal(van);
atGoal(van);
atGoal(van);
assert.equal(journey.chapter, 3);
assert(journey.night);
atGoal(red);
atGoal(red);
assert(journey.sprint);
const restored = JSON.parse(JSON.stringify(journey.snapshot()));
journey.retry('reset');
journey.restore(restored);
assert.equal(journey.part, 2);
for (let i = 2; i <= 10; i++) atGoal(red);
assert.equal(journey.chapter, 4);
atGoal(red);
assert.equal(journey.wanted, 2);
const suspect = { x: 108, z: -46, yaw: Math.PI / 2, y: 0, car: red, speed: 8 };
w.traffic = life.traffic;
let closest = 999;
for (let i = 0; i < 300; i++) {
  const e = life.step(dt, i * dt, suspect, 2);
  closest = Math.min(closest, e.copDistance);
}
assert(closest < 38);
assert(life.traffic.some((c) => c.police));
journey.step(6, suspect, { ...blank, copDistance: 20, seen: true }, 0);
assert.equal(journey.wanted, 2);
journey.step(7, suspect, blank, 0);
assert.equal(journey.wanted, 0);
// Check the scripted detention rule while its mission is still active.
const beforeDetention = journey.snapshot();
journey.chase();
assert.match(
  journey.step(7, { ...suspect, speed: 0 }, { ...blank, copDistance: 2, seen: true }, 0),
  /Detained/,
);
journey.restore(beforeDetention);
atGoal(null);
assert.equal(journey.chapter, 5);
assert(journey.money > 1200);
await checkSaves();
life.step(dt, 0, player.target, 0);
assert(!life.traffic.some((c) => c.police));
// Test both approaches to the platform and each landing at walking speed,
// then run and jump on a clear section of promenade.
for (let i = 0; i <= 26; i++) {
  const z = -10.552 + (7.232 * i) / 26;
  const level = w.height(2.48, z, 5.218);
  assert(Math.abs(level - 5.218 * (1 - i / 26)) < 0.002);
  assert(!w.staticBlocked(2.48, z, 0.302, level));
}
player.reset({ x: 44, y: 0.12, z: 11.5, yaw: Math.PI / 2 });
controls.yaw = Math.PI / 2;
controls.forward = 1;
for (const [key, speed] of [
  ['KeyB', 1.48],
  ['', 3.27],
  ['ShiftLeft', 6.64],
]) {
  controls.down = (k) => k === key;
  for (let i = 0; i < 45; i++) player.step(dt, i * dt);
  assert(Math.abs(player.hero.speed - speed) < 0.04, `Expected ${speed}, measured ${player.hero.speed}`);
}
player.jump();
let high = 0;
for (let i = 0; i < 65; i++) {
  player.step(dt, i * dt);
  high = Math.max(high, player.hero.y);
}
assert(high > 1 && player.hero.grounded && Math.abs(player.hero.y - 0.12) < 0.001);
// A driver must be able to pull away after side contact, including the first
// fraction of a second when the accelerator produces very little speed.
Object.assign(van, { x: 24, z: -96, y: 0, yaw: Math.PI / 2, speed: 0, steer: 0 });
const offset = van.width / 2 + red.width / 2 - 0.008;
Object.assign(red, { x: 24, z: -96 + offset, y: 0, yaw: Math.PI / 2, speed: 0, steer: 0 });
for (let i = 0; i < 50; i++) drive.step(van, dt, 1, 0, false);
assert(van.x > 25.5 && van.speed > 3.5);
console.log('Platform, courtyard, parking, walk, run, sprint, jump and side-contact recovery OK.');
console.log('5 mission transitions, 3 vehicle rigs, deadline, save, pursuit, clearance and arrest OK.');

for (const [i, c] of drive.cars.entries()) Object.assign(c, spawns[i], { speed: 0, steer: 0, distance: 0 });
checkRegionalLife(w, life, dock);
checkVisitors(w, life, dock);
checkHighwayViews(w, drive);
checkCountryRigs(w, drive, life);
checkWaterfront(w, life, dock, player, journey);
checkServiceDoors(w, life, dock);
checkRideView(w, life, dock);
// Second continuous run: approach each platform from the street, take both
// services and walk off at Centrale to reclaim the red hatchback.
function checkInterchange() {
  const ride = new Passage(
    w,
    life,
    player,
    journey,
    () => {},
    () => {},
    () => {},
  );
  journey.restore({
    chapter: 0,
    part: 0,
    clock: 2.37,
    free: false,
    money: 120,
    health: 100,
    seconds: 0,
    wanted: 0,
    best: 0,
    manual: null,
    night: false,
  });
  player.reset(dock.start);
  controls.forward = controls.right = 0;
  controls.down = (k) => k === 'ShiftLeft';
  life.reset();
  w.traffic = life.traffic;
  synchronizeTram(w, dock.tramPosition, journey.clock);
  function take(line, stop) {
    assert(ride.interact());
    let requested = false;
    for (let f = 0; ride.active && f < 60 * 400; f++) {
      const { respawn } = stepCity(w, dock.tramPosition, player, life, journey, dt, ride);
      assert.equal(respawn, '');
      if (ride.aboard && ride.service.at < 0 && ride.service.next === stop && !requested) {
        assert.equal(ride.aboard, line);
        ride.interact();
        requested = true;
      }
    }
    assert(requested && !ride.active);
    assert(dist(player.hero, platformPoint(stop)) < 0.02);
  }
  walk(2.48, -11.46);
  walk(2.48, -3.32);
  walk(2.48, 6.62);
  walk(5.56, 6.34);
  take('08', 2);
  walk(101.3, 8.43);
  walk(101.3, 6.13);
  walk(101.3, -4.46);
  walk(122, -4.9);
  walk(125.544, -5.04);
  walk(125.544, -4.32);
  take('03', 6);
  walk(10.855, -2.45);
  walk(10.855, 4.73);
  walk(11.43, 5.17);
  assert.equal(player.nearest(), red);
  assert.equal(player.interact(), '');
  ticks(50);
  assert(player.seated);
  assert.equal(journey.money, 116);
  assert.equal(journey.chapter, 0);
  console.log('Platform 1 → Bus 08 → Molo Tre → Costa Bella → Tram 03 → Centrale → R:TN; €4 paid.');
}
checkInterchange();
// Continue immediately after the interchange: the courier is still in the
// original R:TN at Centrale. No resets, clock skips or pose changes en route.
function explore() {
  let metres = 0;
  function visit(x, z) {
    brake();
    assert.equal(red.speed, 0);
    assert.equal(player.interact(), '');
    ticks(50);
    const { hero } = player;
    assert(!player.car && hero.grounded);
    const start = hero.stride;
    // The driver's door faces south when heading west. Round the front of
    // the car to reach the near pavement before entering the pedestrian axis.
    if (hero.z > red.z) {
      walk(red.x - 3, hero.z);
      walk(red.x - 3, red.z - 3.1);
    }
    walk(x, red.z - 4.5);
    walk(x, z);
    assert(hero.y >= 0.115 && hero.grounded);
    walk(x, red.z - 5.7);
    walk(red.x, red.z - 1.67);
    assert.equal(player.nearest(), red);
    metres += hero.stride - start;
    assert.equal(player.interact(), '');
    ticks(50);
    assert(player.seated);
  }
  journey.toggle();
  const time = journey.clock,
    start = red.distance;
  assert(journey.free && player.seated && player.car === red && w.traffic.length === 134);
  drivePath([
    [34.25, 2, 5],
    [34.25, -104, 4, 11],
    [34.25, -196, 4, 12],
    [34.25, -250.25, 6],
    [0, -250.25, 3.2],
  ]);
  assert(dist(red, { x: 0, z: -248 }) < 6);
  visit(0, -274);
  drivePath([
    [-29.75, -250.25, 6],
    [-29.75, -367.75, 6, 12],
    [57, -367.75, 3.4, 10],
  ]);
  assert(dist(red, { x: 57, z: -370 }) < 6);
  visit(57, -391);
  drivePath([
    [84.25, -367.75, 6],
    [84.25, -442.25, 6, 12],
    [-56, -442.25, 4, 11],
  ]);
  assert(dist(red, { x: -56, z: -440 }) < 6);
  visit(-56, -474);
  drivePath([
    [-315.75, -442.25, 6, 12],
    [-315.75, -602, 3, 13],
  ]);
  let peak = 0,
    speed = 0;
  for (let s = 13; s < A1_LENGTH - 5; s += 13) {
    if (s > 145 && s < 605) continue;
    const p = a1(s, s < 26 || s > A1_LENGTH - 26 ? 4.5 : 2.65);
    const { peakY, peakSpeed } = driveTowards(p.x, p.z, 6.6, 26);
    assert(Math.abs(w.height(red.x, red.z) - red.y) < 0.001);
    assert(!w.staticBlocked(red.x, red.z, 0.97, red.y));
    peak = Math.max(peak, peakY);
    speed = Math.max(speed, peakSpeed);
  }
  assert(peak >= 6.19 && speed > 23, `peak ${peak} speed ${speed}`);
  drivePath([
    [315.75, -420, 4, 14],
    [315.75, -198.25, 6, 13],
    [131.75, -198.25, 6, 12],
    [131.75, -148.25, 6],
    [112, -148.25, 2.6, 5],
  ]);
  brake();
  assert.equal(red.speed, 0);
  assert.equal(player.interact(), '');
  ticks(50);
  assert(!player.car && player.hero.grounded && player.hero.z > -190);
  assert(journey.money === 116 && journey.health === 100);
  assert(red.distance - start > 2500 && metres > 150);
  console.log(
    `Centrale → Piazza dell’Orologio → Torre Aurora → Parco degli Aranci → A1 → waterfront on foot: ${(red.distance - start).toFixed(1)} m driven and ${metres.toFixed(1)} m walked in ${(journey.clock - time).toFixed(1)} s, deck ${peak.toFixed(2)} m, top A1 speed ${(speed * 3.6).toFixed(1)} km/h, health ${journey.health}.`,
  );
}
explore();

checkWork(w, drive.cars);
checkDoors(drive);

checkDaily(w, drive, hero);
checkInteriors(w, interiors);
function resetForWork() {
  for (const [i, c] of drive.cars.entries()) Object.assign(c, spawns[i], { distance: 0, steer: 0, speed: 0 });
  journey.restore({
    chapter: 0,
    part: 0,
    clock: 0,
    free: true,
    money: 120,
    health: 100,
    seconds: 0,
    wanted: 0,
    best: 0,
    manual: null,
    night: false,
  });
  journey.daily = newDay();
  law.reset();
  controls.forward = controls.right = 0;
  controls.down = (k) => k === 'ShiftLeft';
  life.reset();
  w.traffic = life.traffic;
  synchronizeTram(w, dock.tramPosition, 0);
}
// Two independent paid walks, each using the game's movement, 60 Hz street
// traffic and sliding doors throughout. No repositioning after starting work.
function workWalk(job, start, path, expected) {
  resetForWork();
  player.reset({ ...start, y: w.height(start.x, start.z), yaw: 0 });
  const stride = player.hero.stride;
  assert(journey.enlist(job));
  const stops = offers[job].stops;
  for (const [k, stop] of stops.entries()) {
    if (k) for (const [x, z] of path) walk(x, z);
    walk(stop.point.x, stop.point.z);
    assert.equal(journey.workPrompt(player.target), stop.action);
    assert(journey.handoff(player.target));
    assert(!journey.handoff(player.target));
    assert.equal(journey.money, k ? 120 + offers[job].pay : 120);
  }
  const walked = player.hero.stride - stride;
  assert(walked > expected && journey.daily.completed === 1 && journey.health === 100);
  console.log(
    `${offers[job].name}: ${walked.toFixed(1)} m on foot in ${journey.clock.toFixed(1)} s, €${journey.money}, health ${journey.health}.`,
  );
}
workWalk(
  0,
  { x: 58.75, z: -14 },
  [
    [58.75, -6.42],
    [37, -6.42],
    [37, -40],
    [37, -195],
    [37, -203],
    [-13, -203],
  ],
  300,
);
workWalk(
  4,
  { x: 57, z: -448.2 },
  [
    [57, -447.6],
    [74.4, -447.6],
    [74.4, -377.6],
    [57, -377.6],
  ],
  132,
);
// Approach each commercial loading point from the westbound lane. Full live
// traffic; no vehicle or player pose edits between collection and payout.
function driveShift(job, legs) {
  const offer = offers[job];
  const car = drive.cars.find((c) => c.id === offer.vehicle.id);
  resetForWork();
  const z = car.z + (car.id === 8 ? -1.13 : car.id === 0 ? -1.64 : 1.63);
  player.reset({ x: car.x, z, y: w.height(car.x, z), yaw: 0 });
  assert(journey.enlist(job));
  assert.equal(journey.goal(player.target).point, car);
  assert.equal(player.interact(), '');
  ticks(50);
  assert(player.seated);
  for (const [k, path] of legs.entries()) {
    const { point, action } = offer.stops[k];
    drivePath(path);
    driveTowards(point.x, point.z, 1.45, 6);
    brake();
    assert(player.hero.grounded);
    assert.equal(
      journey.workPrompt(player.target),
      action,
      JSON.stringify({
        job,
        k,
        action,
        x: car.x,
        z: car.z,
        speed: car.speed,
        health: journey.health,
        wanted: journey.wanted,
      }),
    );
    assert(journey.handoff(player.target));
  }
  assert.equal(journey.money, 120 + offer.pay);
  assert.equal(journey.daily.shift, null);
  assert.equal(journey.health, 100);
  console.log(
    `${offer.name}: ${car.distance.toFixed(1)} m in ${car.name} in ${journey.clock.toFixed(1)} s, €${journey.money}, health ${journey.health}.`,
  );
}
const bankLoop = [
  [-29.75, -198.25, 6],
  [-29.75, -437.75, 6, 12],
  [79.75, -437.75, 6],
  [79.75, -372.25, 6],
];
driveShift(3, [
  [
    [34.25, 3, 5],
    [34.25, -198.25, 6, 12],
  ],
  bankLoop,
  [
    [29.75, -372.25, 6],
    [29.75, -198.25, 6, 12],
  ],
]);
driveShift(1, [
  [
    [-29.75, 2, 5],
    [-29.75, -245.75, 5, 11],
    [29.75, -245.75, 5],
    [29.75, -198.25, 5],
  ],
  bankLoop,
]);
driveShift(2, [
  [
    [-77.75, 1, 6],
    [-77.75, -48.25, 6],
  ],
  [
    [-131.75, -48.25, 6],
    [-131.75, -245.75, 6, 9.5],
    [29.75, -245.75, 6, 9.5],
    [29.75, -198.25, 6],
  ],
  [
    [-29.75, -198.25, 6],
    [-29.75, -515.75, 6, 9.5],
    [79.75, -515.75, 6],
    [79.75, -442.25, 6],
  ],
  [
    [-82.25, -442.25, 6],
    [-82.25, -48.25, 6, 9.5],
  ],
]);
console.log('Life in Porto Lume verification complete.');
checkLaw({ w, drive, journey, law, resetForWork, player, controls, ticks, walk, driveTowards, brake });
console.log('Law and Disorder verification complete.');

resetForWork();
checkAfter(w, {
  version: 1,
  saved: 1,
  seat: -1,
  first: false,
  hero: { x: 11.43, z: 5.17, y: 0, yaw: 1.54 },
  story: journey.snapshot(),
  daily: structuredClone(journey.daily),
  order: law.snapshot(),
  cars: drive.cars.map(({ x, y, z, yaw, id, lights, distance }) => ({ x, y, z, yaw, id, lights, distance })),
});
checkTour({ w, red, drive, journey, law, resetForWork, player, ticks, walk, driveTowards, brake });

checkFleet({ w, dock, drive, journey, law, player, resetForWork, walk, ticks, driveTowards, brake, red });
checkCampaign({ w, journey, law, player, drive, red, resetForWork, ticks, walk, driveTowards });

checkEdition({ w, dock, journey, player, resetForWork, drive, law, walk });
