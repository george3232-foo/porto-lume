import { countryY } from './country';
import { plazaVisitors } from './visitors';
import * as T from 'three';
import type { StreetsWorld } from './spatial';
import { X, Z, PARK, type Spot, type Target, type Traffic, type Encounter } from './layout';
import { createDetour, shift, type Detour } from './detour';
import { signalAt, signalised } from './signals';
import { buildStopArt } from './stopArt';
import { createResidents } from './residents';
import { tramDoors } from './serviceDoors';
import { BusSchedule, tramPosition, tramService, platforms } from './services';
import { createRegionalLife, cruiseFactor, regionalPatrol } from './regionalLife';
import { route as directions } from './navigation';
import { makeStreetCast } from './lifeArt';
import type { StreetMap } from './streetLayout';
import { createStreetLife } from './streetLife';

const { sin, cos, PI, abs, min, max, hypot, sqrt } = Math;
const clamp = (x: number, r: number) => max(-r, min(x, r));
const distance = (a: Spot, b: Spot) => hypot(a.x - b.x, a.z - b.z);
const angle = (x: number) => Math.atan2(sin(x), cos(x));
const heading = (a: Spot, b: Spot) => Math.atan2(b.x - a.x, a.z - b.z);
const coast = 2.03;
const nodes = Z.flatMap((z, j) => X.map((x, i) => ({ x, z: j ? z : coast, i, j })));
const nearest = (v: number, lines: number[]) => lines.reduce((a, b) => (abs(v - a) < abs(v - b) ? a : b));

// A circuit is measured in metres, including quarter circles tangent to both lanes.
function circuit(left: number, right: number, south: number, north: number, reverse = false, xs = X, zs = Z) {
  const sign = reverse ? -1 : 1,
    r = reverse ? 3.7 : 6.8;
  const x0 = xs[left] - sign * 2.25,
    x1 = xs[right] + sign * 2.25;
  const bottom = south ? zs[south] + sign * 2.25 : coast,
    top = zs[north] - sign * 2.25;
  const arc = (PI * r) / 2,
    width = x1 - x0 - 2 * r,
    depth = bottom - top - 2 * r;
  const half = width + depth + 2 * arc;
  function sample(s: number) {
    let u = reverse ? 2 * half - s : s;
    const back = u >= half;
    if (back) u -= half;
    let x = x0 + r,
      z = bottom,
      yaw = PI / 2,
      turn = false;
    if (u < width) x += u;
    else if ((u -= width) < arc) {
      x = x1 - r + r * sin(u / r);
      z -= r * (1 - cos(u / r));
      yaw -= u / r;
      turn = true;
    } else if ((u -= arc) < depth) {
      x = x1;
      z -= r + u;
      yaw = 0;
    } else {
      u -= depth;
      x = x1 - r + r * cos(u / r);
      z = top + r - r * sin(u / r);
      yaw = -u / r;
      turn = true;
    }
    if (back) {
      x = x1 + x0 - x;
      z = bottom + top - z;
      yaw -= PI;
    }
    return { x, z, yaw: reverse ? yaw + PI : yaw, turn };
  }
  // Each turn to or from the coastal lane crosses the rails once. The
  // reservation starts before the front bumper can foul either track.
  const tracks = south
    ? []
    : [
        { entry: width - 2.25, west: x1 - r, east: x1 },
        { entry: 2 * half - arc - 3.45, west: x0, east: x0 + r },
      ];
  return { length: 2 * half, sample, tracks };
}

type Body = Spot & { yaw: number; width: number; length: number };
// Distance of a point from the vehicle footprint, including square bumper corners.
function gap(p: Spot, b: Body) {
  const dx = p.x - b.x,
    dz = p.z - b.z,
    c = cos(b.yaw),
    s = sin(b.yaw);
  return hypot(max(0, abs(dx * c + dz * s) - b.width / 2), max(0, abs(dx * s - dz * c) - b.length / 2));
}
export type Resident = Spot & {
  y: number;
  yaw: number;
  phase: number;
  alarm: number;
  walk: number;
  id: number;
};
export type Motor = Traffic & {
  id: number;
  braking: boolean;
  roll: number;
  pitch?: number;
  bank?: number;
  doors?: number;
  waiting?: 'signal' | 'stop';
};

function motor(id: number, x: number, z: number, yaw: number): Motor {
  return {
    id,
    x,
    z,
    yaw,
    y: 0,
    speed: 0,
    width: id === 0 ? 2.55 : 1.79,
    length: id === 0 ? 6.55 : 4.16,
    police: id < 0,
    braking: false,
    roll: 0,
  };
}

export function createLife(w: StreetsWorld, fleet: T.Group[], map: StreetMap) {
  const traffic: Motor[] = [],
    walkers: ReturnType<typeof makeWalker>[] = [];
  const tram = w.tram,
    bus = new BusSchedule();
  const routes = [
    circuit(0, 5, 0, 2),
    circuit(1, 4, 0, 1),
    circuit(0, 2, 0, 3),
    circuit(3, 5, 0, 4),
    circuit(0, 5, 1, 4, true),
    circuit(1, 3, 1, 3, true),
    circuit(2, 4, 1, 4),
    circuit(0, 4, 2, 3, true),
  ];
  const drivers: {
    car: Motor;
    route: ReturnType<typeof circuit>;
    s: number;
    cruise: number;
    acceleration: number;
    headway: number;
    wait: number;
    detour?: Detour;
  }[] = [];
  const claims = new Map<(typeof nodes)[number], Motor>();
  let previousSpeed = 0,
    tick = 0;
  let cop: Motor | undefined,
    eye: Target | undefined,
    goal: Spot | undefined,
    lastSeen: Spot | undefined,
    nextPlan = 0,
    visible = false,
    cool = 0;
  const art = makeStreetCast(w.scene, fleet[1], w);
  const atStop = buildStopArt(w, platforms),
    locals = createResidents(w),
    doors = tramDoors(fleet[7]);
  const plazas = plazaVisitors();
  const street = createStreetLife(w, map);
  const cast: Resident[] = [];
  function makeWalker(id: number, x: number, z: number, horizontal: boolean, lo: number, hi: number) {
    const dir = id % 2 ? 1 : -1;
    return {
      id,
      x,
      z,
      horizontal,
      lo,
      hi,
      dir,
      lane: horizontal ? z : x,
      y: w.height(x, z, 0),
      reported: false,
      yaw: horizontal ? (dir * PI) / 2 : dir > 0 ? PI : 0,
      pace: 1.02 + ((id * 13) % 17) * 0.034,
      phase: id * 2.4,
      alarm: 0,
      walk: 1,
      pause: 0,
    };
  }
  const regional = createRegionalLife(w, traffic, motor, circuit, gap);
  const waterfront: Motor[] = [];
  function reset(player?: Target) {
    drivers.length = walkers.length = traffic.length = 0;
    claims.clear();
    waterfront.length = 0;
    tick = 0;
    locals.reset();
    street.reset();
    cop = goal = lastSeen = eye = undefined;
    visible = false;
    nextPlan = cool = previousSpeed = 0;
    // Keep initial queues out of junctions, including after loading a saved car position.
    for (let n = 0; n < 25; n++) {
      const route = routes[n % routes.length];
      for (let k = 0; k < 36; k++) {
        const s =
            n === 0 && k === 0
              ? -18.5 - route.sample(0).x
              : route.length * ((0.096 + n * 0.381966 + k * 0.069) % 1),
          p = route.sample(s);
        if (
          nodes.some((q) => distance(q, p) < 10) ||
          traffic.some((q) => distance(q, p) < 12) ||
          w.parked.some((q) => distance(q, p) < 8) ||
          PARK.some((q) => distance(q, p) < 7) ||
          (player && distance(player, p) < 8)
        )
          continue;
        const car = motor(n, p.x, p.z, p.yaw),
          cruise = n ? 6.7 + ((n * 17) % 37) * 0.13 : 7.6;
        if (!n) bus.reset(route.length, route.sample(0).x, s);
        car.speed = cruise * 0.69;
        // Stable driving styles survive a reload. The full-size bus pulls
        // away gently and keeps extra room for standing passengers.
        const acceleration = n ? 2.05 + ((n * 7) % 13) * 0.075 : 1.82;
        const headway = n ? 0.82 + ((n * 5) % 11) * 0.047 : 1.42;
        drivers.push({ car, route, s, cruise, acceleration, headway, wait: 0 });
        traffic.push(car);
        waterfront.push(car);
        break;
      }
    }
    regional.reset(player);
    function pavement(horizontal: boolean, lo: number, hi: number, lane: number, regionalPath = false) {
      const id = walkers.length + (regionalPath ? 500 : 0);
      for (let i = 0; i < 10; i++) {
        const u = lo + (hi - lo) * (0.1 + 0.8 * ((id * 0.617 + i * 0.29 + 0.21) % 1)),
          x = horizontal ? u : lane,
          z = horizontal ? lane : u;
        if (
          (abs(x) < 24.5 && abs(z) < 18) ||
          w.blocked(x, z, 0.34, abs(x) > 336 ? w.height(x, z) : 0.12) ||
          (player && distance(player, { x, z }) < 1.5) ||
          walkers.some((a) => hypot(a.x - x, a.z - z) < 2.1)
        )
          continue;
        walkers.push(makeWalker(id, x, z, horizontal, lo, hi));
        break;
      }
    }
    for (let i = 0; i < X.length - 1; i++)
      for (let j = 0; j < Z.length - 1; j++) {
        const l = X[i] + 6.75,
          r = X[i + 1] - 6.75,
          b = Z[j] - 6.75,
          a = Z[j + 1] + 6.75;
        if (i !== 2 || j) {
          pavement(true, l, r, b);
          pavement(true, l, r, a);
        }
        pavement(false, a, b, l);
        pavement(false, a, b, r);
        if (!j && i !== 2) {
          pavement(true, l, r, 8.65);
          pavement(true, l, r, 9.55);
        }
      }
    const original = walkers.length;
    for (const path of regional.paths) pavement(path.horizontal, path.lo, path.hi, path.lane, true);
    regional.residents.push(...walkers.slice(original));
    for (const path of regional.countryPaths) pavement(path.horizontal, path.lo, path.hi, path.lane, true);
  }
  function stroll(p: Resident & ReturnType<typeof makeWalker>, dt: number, player: Target) {
    const d = distance(player, p),
      car = player.car,
      dx = p.x - player.x,
      dz = p.z - player.z;
    const along = (dx * sin(player.yaw) - dz * cos(player.yaw)) * Math.sign(player.speed);
    const side = dx * cos(player.yaw) + dz * sin(player.yaw);
    const risk =
      (abs(p.x) > 336 ? abs(player.y - p.y) < 1.8 : player.y < 1.8) &&
      (d < (car ? 3.65 : 1.4) ||
        (car && along > 0 && along < min(18, 3 + abs(player.speed) * 1.05) && abs(side) < 2.9));
    if (risk) p.alarm = 1.24;
    else p.alarm = max(0, p.alarm - dt);
    if (!p.alarm && d > 6) p.reported = false;
    const u = p.horizontal ? p.x : p.z,
      v = p.horizontal ? p.z : p.x;
    if (p.dir > 0 ? u > p.hi : u < p.lo) {
      p.dir *= -1;
      p.pause = 0.36;
    }
    p.pause = max(0, p.pause - dt);
    const weather = w.climate;
    const hurry = weather ? 1 + 0.24 * weather.rain - 0.14 * max(0, weather.wind - 0.5) : 1;
    let forward = p.pause ? 0 : p.dir * p.pace * hurry,
      lateral = clamp((p.lane - v) * 2, 1);
    if (p.alarm > 0.68) {
      const escape = Math.sign(side) || 1;
      let vx = dx / (d + 0.01),
        vz = dz / (d + 0.01);
      if (car) {
        vx += 1.7 * escape * cos(player.yaw);
        vz += 1.7 * escape * sin(player.yaw);
      }
      forward = clamp((p.horizontal ? vx : vz) * 2.6, 3.7);
      lateral = clamp((p.horizontal ? vz : vx) * 2.6, 3.7);
      if (forward) p.dir = Math.sign(forward);
    }
    const next = min(p.hi + 0.03, max(p.lo - 0.03, u + forward * dt)),
      across = p.lane + clamp(v + lateral * dt - p.lane, 0.85);
    const x = p.horizontal ? next : across,
      z = p.horizontal ? across : next;
    if (!w.blocked(x, z, 0.25, p.y) && !(abs(x) < 24.4 && abs(z) < 17.8)) {
      if (abs(x - p.x) + abs(z - p.z) > 0.0001) {
        p.yaw += clamp(angle(Math.atan2(x - p.x, p.z - z) - p.yaw), dt * 8);
        p.phase += hypot(x - p.x, z - p.z) * 4.7;
        p.walk = min(1, p.walk + 6 * dt);
      } else p.walk = max(0, p.walk - 6 * dt);
      p.x = x;
      p.z = z;
      p.y = w.height(x, z, p.y);
    } else {
      p.dir *= -1;
      p.pause = 0.21;
      p.walk = 0;
    }
  }

  // Sample ahead along the actual bend, so a parked vehicle in the next lane
  // doesn't stop the queue. One driver at a time reserves a conflicting crossing.
  function drive(d: (typeof drivers)[number], dt: number, player: Target, t: number) {
    const { car: c, route } = d;
    let limit = c.id === 0 ? d.cruise : d.cruise * cruiseFactor(w.climate),
      room = 30;
    const untilStop = c.id === 0 ? bus.step(d.s, route.length, dt) : Infinity;
    c.waiting = undefined;
    if (c.id === 0) {
      c.doors = bus.doors;
      if (bus.at >= 0) {
        c.waiting = 'stop';
        c.speed = 0;
        c.braking = true;
        return;
      }
      limit = min(limit, sqrt(6 * untilStop));
    }
    if (!d.detour && d.wait < 0.1 && c.z < -16) {
      d.detour = createDetour(c, w.parked, traffic, d.s);
    }
    if (d.detour) {
      if (d.s >= d.detour.start + 2 * d.detour.out + d.detour.hold) d.detour = undefined;
      else limit = min(limit, 5.4);
    }
    const predict = (s: number) => {
      const point = route.sample(s % route.length);
      return d.detour ? shift(point, d.detour, s) : point;
    };
    const reach = max(7 + (c.speed * c.speed) / 10, 3 + c.speed * d.headway);
    // Reserve the entire rail crossing, including southbound turns. Sample
    // the shuttle timetable rather than extrapolating its speed at a stop.
    // A slow start from rest takes ~4 s to clear both bumpers. The two
    // outlying bends are beyond the rail ends and turn outside the tram.
    for (const crossing of route.tracks) {
      const ahead = crossing.entry - d.s;
      if (ahead < 0 || ahead > reach || crossing.west < -133 || crossing.east > 133) continue;
      const end = tramPosition(t + 4.8);
      const margin = tram.length * 0.5 + c.width * 0.5 + 0.5;
      if (min(tram.x, end) < crossing.east + margin && max(tram.x, end) > crossing.west - margin)
        room = min(room, ahead);
    }
    const near: Traffic[] = traffic.filter(
      (b) => b !== c && abs(c.x - b.x) < reach + 6 && abs(c.z - b.z) < reach + 6,
    );
    for (const b of w.responders) if (abs(c.x - b.x) < reach + 6 && abs(c.z - b.z) < reach + 6) near.push(b);
    // Follow a moving vehicle at a time gap. Only apply this to the same
    // lane; the swept samples below also catch crossing cars and turns.
    const ux = sin(c.yaw),
      uz = -cos(c.yaw);
    for (const b of near) {
      const dx = b.x - c.x,
        dz = b.z - c.z;
      const align = cos(c.yaw - b.yaw);
      if (align < 0.94 || abs(dx * uz - dz * ux) > (c.width + b.width) * 0.46) continue;
      const lead = dx * ux + dz * uz;
      if (lead <= 0) continue;
      const gap = lead - (c.length + b.length) * 0.5;
      const free = max(0, gap - 1.1);
      limit = min(limit, free / d.headway, sqrt(10 * free + (b.speed * align) ** 2));
    }
    const parked = w.parked.filter(
      (b) => b.y < 1.75 && abs(c.x - b.x) < reach + 6 && abs(c.z - b.z) < reach + 6,
    );
    for (let h = c.length * 0.5; h < reach + 1; h += 0.82) {
      const p = predict(d.s + h);
      if (p.turn && h < 8) limit = min(limit, c.id === 0 ? 4 : 5.7);
      const r = c.width / 2 + 0.14;
      if (
        near.some((b) => gap(p, b) < r) ||
        parked.some((b) => gap(p, b) < r) ||
        locals.crossings.some((walker) => {
          const dx = abs(p.x - walker.x),
            dz = abs(p.z - walker.z);
          if (dx + dz > 14) return false;
          // Reserve the whole zebra for a walker, including the portion they
          // have yet to cross. This covers cars turning onto the exit road.
          return abs(sin(walker.yaw)) > 0.7 ? dx < 11 && dz < r + 0.7 : dz < 11 && dx < r + 0.7;
        }) ||
        (!player.car && player.y < 1.8 && distance(p, player) < r + 0.39) ||
        gap(p, tram) < r
      ) {
        room = min(room, h - c.length * 0.5);
        break;
      }
    }
    for (const q of nodes) {
      const dist = distance(q, c);
      if (dist > 26 || dist < 4 || (q.x - c.x) * sin(c.yaw) - (q.z - c.z) * cos(c.yaw) < 1) continue;
      const horizontal = abs(sin(c.yaw)) > 0.707;
      const toLine = (horizontal ? abs(q.x - c.x) : abs(Z[q.j] - c.z)) - c.length / 2 - 8.08;
      // Brake before the zebra. Keep a driver who has already crossed the
      // line moving, so a change of phase cannot strand it on the crossing.
      if (signalised(q.i, q.j) && toLine >= 0) {
        const state = signalAt(q.i, q.j, horizontal, t);
        if (state === 'red' || (state === 'amber' && toLine >= (c.speed * c.speed) / 12)) {
          room = min(room, toLine + 0.12);
          if (c.speed < 0.12) c.waiting = 'signal';
          continue;
        }
      }
      const owner = claims.get(q);
      // Leave the box clear for a player approaching on a conflicting road.
      // Once committed the turning vehicle must finish the turn, even if the
      // player is still waiting at the stop line on the intersecting street.
      const x = q.x - player.x,
        z = q.z - player.z;
      const ahead = x * sin(player.yaw) - z * cos(player.yaw);
      const cross = x * cos(player.yaw) + z * sin(player.yaw);
      const crossing =
        player.y < 1.8 &&
        abs(cross) < 5.3 &&
        (player.x - c.x) * sin(c.yaw) - (player.z - c.z) * cos(c.yaw) > 0 &&
        ahead > -5.5 &&
        ahead < 7.5 + max(0, player.speed) * 1.75 &&
        (abs(sin(c.yaw - player.yaw)) > 0.45 ||
          abs(ahead) < 6 ||
          route.sample((d.s + dist) % route.length).turn);
      if ((crossing || (owner && owner !== c)) && dist > 6.7 + c.length / 2)
        room = min(room, dist - 7.4 - c.length / 2);
      else if (!owner && dist < 12 && room > dist - 4) claims.set(q, c);
    }
    limit = min(limit, sqrt(max(0, 10 * (room - 0.68))));
    c.braking = c.speed > limit + 0.3 || limit === 0;
    c.speed = max(
      0,
      min(c.speed + d.acceleration * dt, max(limit, c.speed - 7 * dt), max(0, room - 0.26) / dt),
    );
    const ds = min(c.speed * dt, untilStop),
      s = (d.s + ds) % route.length,
      p = predict(s);
    if (ds) {
      const move = w.move(c.x, c.z, p.x - c.x, p.z - c.z, c.width / 2, 0, 'traffic', p.yaw, c.length);
      // A following vehicle can touch our rear bumper after its turn. Let
      // the lead vehicle drive out of the contact instead of locking the queue.
      if (move.hit && move.impact > 0.001) {
        c.speed = 0;
        c.braking = true;
      } else {
        c.x = p.x;
        c.z = p.z;
        c.yaw = p.yaw;
        c.roll += ds;
        d.s = s;
      }
    }
    d.wait = c.speed < 0.1 ? d.wait + dt : 0;
    if (d.wait > 1) for (const [q, b] of claims) if (b === c && distance(q, c) > 5) claims.delete(q);
  }

  function dispatch(p: Target) {
    // Prefer the approach behind the player, on a road with an unobstructed spawn.
    let best = Infinity;
    if (p.z < -201 || abs(p.x) > 150) {
      const spot = regionalPatrol(p, w);
      if (spot) cop = { ...motor(-1, spot.x, spot.z, spot.yaw), y: spot.y };
    }
    if (!cop)
      for (const q of nodes)
        for (const sign of [-1, 1])
          for (const vertical of [true, false]) {
            if (vertical ? q.j === 0 : q.i === 0) continue;
            const a = vertical
              ? { x: q.x + sign * 1.85, z: q.z + 24 }
              : { x: q.x - 24, z: q.j ? q.z + sign * 1.85 : coast };
            const d = distance(a, p),
              score =
                abs(d - 26) +
                0.41 * ((a.x - p.x) * sin(p.yaw) - (a.z - p.z) * cos(p.yaw)) +
                0.48 * (vertical ? abs(a.x - p.x) : abs(a.z - p.z));
            if (
              d < 16 ||
              score >= best ||
              traffic.some((c) => distance(a, c) < 7) ||
              w.parked.some((c) => distance(a, c) < 7) ||
              w.blocked(a.x, a.z, 1, 0)
            )
              continue;
            const yaw = vertical ? (a.z < p.z ? PI : 0) : a.x < p.x ? PI / 2 : -PI / 2;
            cop = motor(-1, a.x, a.z, yaw);
            best = score;
          }
    if (cop) {
      traffic.push(cop);
      cop.speed = 6;
      nextPlan = 0;
    }
  }
  function plan(c: Motor, p: Target) {
    const d = distance(c, p);
    const rural = abs(p.x) > 336 || abs(c.x) > 336;
    visible = d < 36 && abs(c.y - p.y) < (rural ? 3.2 + d * 0.19 : 3.2);
    for (let i = 3; visible && i < d - (p.car ? p.car.length / 2 : 1); i += 1.05) {
      const x = c.x + ((p.x - c.x) * i) / d,
        z = c.z + ((p.z - c.z) * i) / d;
      const y = c.y + ((p.y - c.y) * i) / d + 1.15;
      if ((rural && countryY(x, z) > y) || w.blocked(x, z, 0.13, y, p.car ?? undefined)) visible = false;
    }
    // Outside sight the patrol searches the last observed street. Do not
    // give it the player's position through a block of apartments.
    if (visible || !lastSeen) lastSeen = { x: p.x, z: p.z };
    const known = lastSeen;
    if (min(c.z, known.z) < -201 || max(abs(c.x), abs(known.x)) > 150) {
      return directions(c, known).find((q) => distance(c, q) > 6) ?? known;
    }
    const px = nearest(known.x, X),
      pz = nearest(known.z, Z);
    const end =
      abs(px - known.x) < abs(pz - known.z)
        ? { x: px, z: max(Z[4], min(coast, known.z)) }
        : { x: clamp(known.x, 134), z: pz === Z[0] ? coast : pz };
    const cx = nearest(c.x, X),
      cz = nearest(c.z, Z);
    // Shortcut only along a shared road or across an open junction.
    if (
      (visible && d < 12) ||
      (abs(cx - c.x) < 4 && abs(cx - end.x) < 4) ||
      (abs(cz - c.z) < 4 && abs(cz - end.z) < 4)
    )
      return end;
    let best = Infinity,
      aim: Spot = end;
    for (const q of nodes) {
      const dx = abs(q.x - c.x),
        dz = abs(q.z - c.z);
      if (min(dx, dz) > 4.6 || max(dx, dz) > 66 || max(dx, dz) < 4.3) continue;
      const cost = distance(q, c) + abs(q.x - end.x) + abs(q.z - end.z) + 3 * abs(angle(heading(c, q) - c.yaw));
      if (cost < best) {
        best = cost;
        aim = q;
      }
    }
    return aim;
  }
  function standDown() {
    if (cop) {
      traffic.splice(traffic.indexOf(cop), 1);
      cop = undefined;
    }
    lastSeen = goal = undefined;
    visible = false;
  }
  function pursuit(dt: number, p: Target, wanted: number, out: Encounter, report?: Spot) {
    if (!wanted) {
      if (cop) standDown();
      return;
    }
    if (report) lastSeen = report;
    if (!cop) dispatch(report ? { ...p, ...report, y: w.height(report.x, report.z) } : p);
    const c = cop;
    if (!c) return;
    nextPlan -= dt;
    if (nextPlan <= 0 || !goal) {
      goal = plan(c, p);
      nextPlan = 0.21;
    }
    const d = distance(c, p),
      touch = p.car ? gap(c, p.car) : d;
    out.copDistance = d;
    out.seen = visible && d < 36;
    let yaw = heading(c, goal),
      speed = wanted > 1 ? 12.8 : 11.6;
    if (distance(c, goal) < 10) speed = min(speed, visible ? 6 : distance(c, goal) * 1.4);
    if (visible && d < 10) {
      yaw = heading(c, p);
      speed = min(speed, max(0, (touch - 2.26) * 2.4));
    }
    // A stationary queue can be passed down the centre of a clear street.
    for (const b of [...traffic, ...w.parked]) {
      if (b === c || b === p.car || distance(c, b) > 10) continue;
      const dx = b.x - c.x,
        dz = b.z - c.z,
        lateral = dx * cos(yaw) + dz * sin(yaw);
      if (dx * sin(yaw) - dz * cos(yaw) > 0 && abs(lateral) < 2.2) yaw -= Math.sign(lateral || 1) * 0.47;
    }
    const delta = angle(yaw - c.yaw);
    if (abs(delta) > 0.55) speed = min(speed, 3.2);
    // Slow before a bend or a stopped suspect, including the approach
    // from behind a long delivery truck.
    if (visible) speed = min(speed, sqrt(max(0, 16 * (touch - 2.26)) + p.speed * p.speed));
    c.yaw += clamp(delta, dt * (abs(delta) > 1 ? 2.95 : 1.86));
    c.braking = speed < c.speed;
    c.speed += clamp(speed - c.speed, dt * (c.braking ? 9 : 3.75));
    const ds = c.speed * dt,
      dx = sin(c.yaw) * ds,
      dz = -cos(c.yaw) * ds;
    const nose = { x: c.x + dx + sin(c.yaw) * 1.28, z: c.z + dz - cos(c.yaw) * 1.28 };
    if (
      w.responders.some((b) => gap(nose, b) < 0.92) ||
      traffic.some((b) => b !== c && gap(nose, b) < 0.92) ||
      gap(nose, tram) < 0.98 ||
      touch < 2.28
    )
      c.speed = 0;
    else {
      const m = w.move(c.x, c.z, dx, dz, 0.89, c.y, 'traffic', c.yaw, c.length);
      c.roll += distance(m, c);
      c.x = m.x;
      c.z = m.z;
      c.y = w.height(c.x, c.z, c.y);
      if (m.hit) c.speed *= 0.7;
    }
    if (visible && touch < 2.45 && cool <= 0) {
      const closing = c.speed * cos(c.yaw - heading(c, p)) - p.speed * cos(p.yaw - heading(c, p));
      out.impact = max(0, closing);
      cool = 1.25;
    }
  }
  function step(dt: number, t: number, player: Target, wanted: number, report?: Spot): Encounter {
    eye = player;
    locals.step(dt, t, player);
    cool -= dt;
    const out = { copDistance: Infinity, seen: false, impact: 0, nearMiss: false };

    for (const [q, c] of claims) if (distance(q, c) > 11) claims.delete(q);
    tick++;
    for (const a of walkers) {
      if (abs(a.x - player.x) > 85 || abs(a.z - player.z) > 85) {
        // Distribute off-screen walks over twelve ticks. Their simulation stays
        // live beyond the draw range without testing 108 footpaths per tick.
        if (a.id >= 500 && (tick + a.id) % 12 === 0) stroll(a, dt * 12, player);
        continue;
      }
      if (
        !a.reported &&
        player.car &&
        abs(player.speed) > 5 &&
        gap(a, player.car) < 1.8 &&
        (abs(a.x) > 336 ? abs(player.y - a.y) < 1.8 : player.y < 1.8)
      ) {
        a.reported = true;
        out.nearMiss = true;
      }
      stroll(a, dt, player);
    }
    // The driver has already applied collision response. Recover the lost
    // normal speed at bumper contact for the encounter / wanted system.
    const car = player.car;
    if (car && cool <= 0 && abs(previousSpeed) - abs(player.speed) > 2) {
      const nose = (car.length - car.width) * 0.5 * Math.sign(previousSpeed);
      const point = { x: car.x + nose * sin(car.yaw), z: car.z - nose * cos(car.yaw) };
      for (const c of traffic)
        if (gap(point, c) < car.width * 0.5 + 0.16 && abs(c.y - car.y) < 1.6) {
          out.impact = abs(previousSpeed) - abs(player.speed);
          cool = 1;
          break;
        }
    }
    previousSpeed = car ? player.speed : 0;
    for (const d of drivers) drive(d, dt, player, t);
    regional.step(dt, player);
    pursuit(dt, player, wanted, out, report);
    return out;
  }
  function commuters(t: number, tramState = tramService(tram, t)) {
    return atStop(t, bus.at, bus.elapsed, tramState.at, tramState.elapsed);
  }
  reset();
  return {
    step,
    standDown,
    traffic,
    waterfront,
    regional,
    residents: walkers,
    street,
    plazas,
    commuters,
    bus,
    locals,
    service(line: string, t: number) {
      return line === '03'
        ? tramService(tram, t)
        : { vehicle: traffic[0], at: bus.at, next: bus.next, doors: bus.doors, elapsed: bus.elapsed };
    },
    reset,
    draw(t: number, hideBus = false, focus?: Spot) {
      const service = tramService(w.tram, t);
      doors(service.doors);

      cast.length = 0;
      if (eye) plazas.update(t, eye);
      const listener = focus ?? eye ?? PARK[0];
      street.update(t, listener);
      cast.push(...walkers, ...locals.people, ...commuters(t, service), ...plazas.people, ...street.people);
      art(traffic, cast, listener, t, hideBus, street.parked);
    },
  };
}
