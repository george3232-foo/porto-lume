import * as T from 'three';
import { cityLoader } from '../cityLoader';
import { animatePort, type Meta } from '../port';
import { mod, service, STOP, traveller, coaches } from '../routes';
import { tramPosition as tram } from './services';
import type { World, Car, Traffic } from './layout';
import type { StreetsWorld } from './spatial';
import { stationExit } from './portGameStation';
import { harborCollision } from './portGameCollision';

// Preserve dwell and door timing; stretch the running section to 432 m.
function timetable(t: number) {
  const s = mod(t, 48);
  return Math.floor(t / 48) * 24 + Math.min(s, 9.15) + (Math.max(0, s - 9.15) * 14.85) / 38.85;
}
function train(t: number) {
  const rail = service(timetable(t));
  rail.distance *= 9;
  rail.x = mod(STOP - rail.distance + 216, 432) - 216;
  return rail;
}
function passenger(i: number, t: number) {
  const clock = timetable(t),
    p = traveller(i, clock);
  if (!p.leaving && mod(clock, 24) > 9.15) p.x = train(t).x + coaches[p.coach];
  return p;
}
// Only the train and its four travellers run on railway time. The other
// animations, including tram stops and pedestrians, stay on the city clock.
const dwell = 9.15;
function railway() {
  let shift = 0,
    departure = Infinity,
    last = -Infinity;
  let x = STOP,
    doorsAt = dwell,
    lap = 0,
    returning = false;
  // A relinquished train closes its doors and runs to Centrale before
  // rejoining the timetable. Keep two seconds of history for chimney steam.
  let recovery: {
    from: number;
    until: number;
    start: number;
    end: number;
    phase: number;
    back: boolean;
    cycle: number;
    nextCycle: number;
  } | null = null;
  const samples = new Float64Array(150);
  let head = 0;
  function state(t: number) {
    if (t >= departure) {
      const age = Math.min(149, Math.max(0, Math.round((last - t) * 60)));
      return { at: samples[mod(head - age, samples.length)], u: doorsAt, back: returning, cycle: lap };
    }
    if (recovery && t >= recovery.start && t < recovery.end) {
      const r = recovery,
        u = Math.max(0, (t - r.until) / (r.end - r.until));
      return {
        at: r.from + (STOP - r.from) * u * u * (3 - 2 * u),
        u: Math.min(dwell, r.phase + t - r.start),
        back: r.back,
        // Smoke samples may straddle the instant the timetable resumes.
        cycle: last >= r.end ? r.nextCycle : r.cycle,
      };
    }
    return null;
  }
  function route(t: number) {
    const s = state(t);
    if (!s) return train(t + shift);
    const result = service(s.cycle * 24 + s.u);
    result.distance = s.cycle * 432 + STOP - s.at;
    result.x = s.at;
    return result;
  }
  function rider(i: number, t: number) {
    const s = state(t);
    if (!s) return passenger(i, t + shift);
    const p = traveller(i, s.cycle * 24 + dwell);
    if (s.back) return traveller(i, (s.cycle + 1) * 24 + s.u);
    // The pair who got off at Centrale stay there. The excursion riders
    // step out on the lookout platform, then board the same coaches again.
    if (p.leaving) return p;
    const q = traveller(i, (s.cycle + Number(s.u < 4.45)) * 24 + s.u);
    q.x += s.at - STOP;
    return q;
  }
  function reset(t: number) {
    if (t < last - 0.1 && departure === Infinity) {
      shift = 0;
      recovery = null;
    }
    last = t;
  }
  return {
    route,
    rider,
    reset,
    hold(t: number) {
      reset(t);
      const start = Math.max(t, recovery?.end ?? -Infinity);
      const u = mod(start + shift, 48);
      lap = Math.floor((start + shift) / 48) + Number(u > dwell + 1e-8);
      departure = lap * 48 + dwell - shift;
      x = STOP;
      doorsAt = dwell;
      returning = false;
      samples.fill(STOP);
      return departure;
    },
    move(t: number, at: number, phase: number, back: boolean) {
      last = t;
      x = at;
      doorsAt = phase;
      returning = back;
      head = (head + 1) % samples.length;
      samples[head] = x;
    },
    release() {
      if (last >= departure) {
        const until = last + dwell - doorsAt;
        const end = until + (x === STOP ? 0 : Math.max(2, Math.abs(x - STOP) / 8));
        const nextCycle = lap + Number(returning || x !== STOP);
        recovery = { from: x, start: last, until, end, phase: doorsAt, back: returning, cycle: lap, nextCycle };
        shift = nextCycle * 48 + (x === STOP ? dwell : 0) - end;
      }
      departure = Infinity;
    },
  };
}
function removeBase(model: T.Group) {
  // Enamel, brass, backing and plaque are batched with the streets. The
  // highest vertex on this trim is -0.889 m. Preserve vertical quay faces.
  const g = (model.getObjectByName('town') as T.Mesh).geometry;
  const p = g.getAttribute('position'),
    idx = g.getIndex()!;
  let n = 0;
  for (let k = 0; k < idx.count; k += 3) {
    const a = idx.getX(k),
      b = idx.getX(k + 1),
      c = idx.getX(k + 2);
    if (Math.max(p.getY(a), p.getY(b), p.getY(c)) < -0.88) continue;
    idx.setX(n++, a);
    idx.setX(n++, b);
    idx.setX(n++, c);
  }
  g.setDrawRange(0, n);
}
export async function loadHarbor(w: World, renderer: T.WebGLRenderer, progress: (n: number) => void) {
  const url = (file: string) => new URL('../' + file, document.baseURI).href;
  const [meta, asset] = await Promise.all([
    fetch(url('motion.json')).then((r) => {
      if (!r.ok) throw Error(`Cannot load waterfront motion data (${r.status})`);
      return r.json() as Promise<Meta>;
    }),
    cityLoader(renderer).loadAsync(url('Porto-Lume.glb'), (e) =>
      progress(Math.min(0.94, (0.94 * e.loaded) / (e.total || 30897600))),
    ),
  ]);
  const result = buildHarbor(w, renderer, meta, asset.scene);
  progress(1);
  return result;
}
export function buildHarbor(w: World, renderer: T.WebGLRenderer, meta: Meta, model: T.Group) {
  const rail = railway();
  const port = animatePort(model, meta, renderer, {
    service: rail.route,
    tram,
    // Leave the bus boarding zone and station exit clear.
    crowd: {
      passenger: rail.rider,
      yieldToTraffic: harborYield(w),
      offsets: { 20: [-0.59, 0.48], 21: [-0.55, 0.92], 22: [0.76, 0] },
    },
  });
  removeBase(model);
  const { fleet } = port;
  // Keep these visible but detached for traffic clones and the player garage.
  for (const i of [0, 1, 2, 8]) fleet[i].removeFromParent();
  w.scene.add(model);
  const start = stationExit(w);
  harborCollision(w);
  // The four clock faces were modelled at roughly 10:10. The separately
  // pivoted long and short hands need their original angles subtracted.
  const hands = Array.from({ length: 8 }, (_, i) => {
    const face = i >> 1,
      short = i % 2,
      angle = (face * Math.PI) / 2;
    return {
      mesh: model.getObjectByName(`clock${face}_${short}`)!,
      axis: new T.Vector3(Math.sin(angle), 0, Math.cos(angle)),
      start: short ? Math.atan2(-0.411, 0.29) : Math.atan2(0.563, 0.314),
      period: short ? 12 : 1,
    };
  });
  const update = (time: number) => {
    const c = w.climate;
    rail.reset(time);
    port.update(time, c ? 0.58 + 1.43 * c.wind : 0.78);
    if (c)
      for (const hand of hands)
        hand.mesh.quaternion.setFromAxisAngle(hand.axis, hand.start - (c.hour * 2 * Math.PI) / hand.period);
  };
  update(0);
  return { rail, fleet, update, start, tramPosition: tram, model };
}

// Keep the original walkers' authored routes, but let them step clear of a
// driver or tram before it crosses their path. The escape side is sticky
// during an encounter so the walker never jumps across a moving vehicle.
export function harborYield(w: World) {
  const state = Array.from({ length: 70 }, () => ({
    x: 0,
    z: 0,
    last: -1,
    side: 0,
    agent: null as Traffic | Car | null,
  }));
  return (index: number, x: number, z: number, time: number) => {
    const s = state[index];
    const dt = Math.min(0.12, Math.max(0, time - s.last));
    if (time < s.last || time - s.last > 1) {
      s.x = s.z = 0;
      s.agent = null;
    }
    s.last = time;
    let dx = 0,
      dz = 0,
      best = 0,
      who: Traffic | Car | null = null,
      sign = 0;
    function avoid(car: Car | Traffic) {
      if (car.y > 1.72 || Math.abs(car.x - x) > 21 || Math.abs(car.z - z) > 21) return;
      const c = Math.cos(car.yaw),
        f = Math.sin(car.yaw),
        u = (x - car.x) * c + (z - car.z) * f;
      const v = ((x - car.x) * f - (z - car.z) * c) * Math.sign(car.speed || 1),
        half = car.length * 0.5;
      const edge = car.width * 0.5 + 0.61,
        horizon = half + Math.min(17, Math.abs(car.speed) * 1.07);
      if (Math.abs(u) > edge + 0.14 || v < -half - 0.65 || v > horizon + 0.9) return;
      const dir = car === s.agent ? s.side : Math.sign(u) || (index % 2 ? 1 : -1);
      const walk = (edge * dir - u) * Math.min(1, Math.max(0, horizon + 0.9 - v));
      if (Math.abs(walk) <= best) return;
      dx = c * walk;
      dz = f * walk;
      best = Math.abs(walk);
      who = car;
      sign = dir;
    }
    for (const car of w.parked) avoid(car);
    if ('traffic' in w) for (const car of (w as StreetsWorld).traffic) avoid(car);
    if ('tram' in w) avoid((w as StreetsWorld).tram);
    s.agent = who;
    s.side = sign;
    const diff = Math.hypot(dx - s.x, dz - s.z);
    if (diff > 0.0001) {
      const rate = Math.min(1, ((best ? 4.15 : 1.6) * dt) / diff);
      s.x += (dx - s.x) * rate;
      s.z += (dz - s.z) * rate;
    }
    return s;
  };
}
