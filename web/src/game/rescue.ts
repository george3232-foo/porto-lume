import type { Car, Pose, Spot, Traffic } from './layout';
import { roads, route, snap } from './navigation';
import { highway } from './region';
import type { Unit } from './responseTypes';
import { clamp, dist, road, turnBy, type StreetsWorld } from './spatial';

export type Service = 'ambulance' | 'fire' | 'tow';
const specs = {
  ambulance: { width: 2.08, length: 5.4, work: 3 },
  fire: { width: 2.3, length: 6.4, work: 3.5 },
  tow: { width: 2.18, length: 5.9, work: 4 },
};
const { sin, cos, abs, min, max } = Math;
const heading = (a: Spot, b: Spot) => Math.atan2(b.x - a.x, a.z - b.z);
const mix = (a: Spot, b: Spot, t: number) => ({ x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t });
type Point = Pose & { s: number };
type Run = { path: Point[]; stop: number; reverse: boolean };
type Call = Run & {
  unit: Unit;
  kind: Service;
  target: Spot;
  phase: 'inbound' | 'working' | 'leaving';
  s: number;
  time: number;
  wait: number;
};

// Continue through the scene, preferring the straight exit at junctions.
// The last group of roads are directed A1 chords, including both ramps.
function extend(path: Spot[], edge: number) {
  let p = path.at(-1)!;
  for (let left = 55; left > 0;) {
    const yaw = heading(path.at(-2)!, p);
    let next: Spot | undefined,
      best = -0.01;
    function consider(q: Spot) {
      if (dist(p, q) < 0.001) return;
      const score = cos(heading(p, q) - yaw);
      if (score > best) {
        best = score;
        next = q;
      }
    }
    for (let i = 0; i < roads.length; i++) {
      const [a, b] = roads[i];
      if (i === edge || dist(p, a) < 0.001) consider(b);
      if (i < roads.length - highway.length && (i === edge || dist(p, b) < 0.001)) consider(a);
    }
    if (!next) return;
    left -= dist(p, next);
    path.push(next);
    p = next;
    edge = -1;
  }
}

// Filter metre samples over a truck-length either side to round corners.
// Measure the resulting lane so neither bends nor offsets change speed.
function lane(w: StreetsWorld, points: Spot[], offset: number) {
  const raw: Spot[] = [points[0]];
  let carry = 1;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1],
      b = points[i],
      d = dist(a, b);
    for (; carry <= d; carry++) raw.push(mix(a, b, carry / d));
    carry -= d;
  }
  const path: Point[] = [];
  for (let i = 6; i < raw.length - 6; i++) {
    let x = 0,
      z = 0;
    for (let j = i - 6; j <= i + 6; j++) {
      x += raw[j].x;
      z += raw[j].z;
    }
    const yaw = heading(raw[i - 6], raw[i + 6]);
    // Merge from the avenue's right lane into the A1 passing lane as the ramps widen.
    const side =
      abs(x / 13) > 300 && z / 13 < -590 && offset < 0
        ? offset + (2.25 - offset) * clamp((z / 13 + 633) / 30)
        : offset;
    x = x / 13 + side * cos(yaw);
    z = z / 13 + side * sin(yaw);
    const prev = path.at(-1);
    const s = prev ? prev.s + dist(prev, { x, z }) : 0;
    path.push({ x, z, yaw, s, y: w.height(x, z) });
  }
  for (let i = 0; i < path.length; i++)
    path[i].yaw = heading(path[max(i - 1, 0)], path[min(i + 1, path.length - 1)]);
  return path;
}
function sample(w: StreetsWorld, path: Point[], s: number) {
  let i = 1;
  while (i < path.length - 1 && path[i].s < s) i++;
  const a = path[i - 1],
    b = path[i],
    t = clamp((s - a.s) / (b.s - a.s));
  const { x, z } = mix(a, b, t);
  return { x, z, y: w.height(x, z), yaw: turnBy(a.yaw + t * turnBy(b.yaw - a.yaw)) };
}

export function createRescue(w: StreetsWorld & { player?: Spot | null }) {
  const units: Unit[] = [];
  const calls = new Map<Service, Call>();
  function clear(p: Pose, kind: Service, target: Spot, self?: Unit) {
    const { length, width } = specs[kind];
    const radius = Math.hypot(width / 2, length / 10);
    const c = cos(p.yaw),
      s = sin(p.yaw);
    function near(q: Spot, r: number) {
      const x = q.x - p.x,
        z = q.z - p.z;
      return abs(x * c + z * s) < width / 2 + r && abs(x * s - z * c) < length / 2 + r;
    }
    if (!road(p.x, p.z) || near(target, 1.15) || (w.player && near(w.player, 0.65))) return false;
    // Via Marina carries the shuttle just north of the only through lane.
    // Cross its tracks at junctions but never run along them.
    if (abs(p.x) < 132 && abs(p.z - w.tram.z) < 2.4 && abs(c) < 0.15) return false;
    for (let i = -2; i <= 2; i++) {
      const d = (i * length) / 5;
      if (w.staticBlocked(p.x + d * s, p.z - d * c, radius, p.y, p.y + 3.1)) return false;
    }
    function overlap(b: Car | Traffic | Unit) {
      if (abs(p.x - b.x) > 10 || abs(p.z - b.z) > 10 || abs(p.y - b.y) > 3) return false;
      const dims = 'width' in b ? b : specs[b.kind as Service];
      const u = cos(b.yaw),
        v = sin(b.yaw),
        dx = b.x - p.x,
        dz = b.z - p.z;
      const dot = abs(c * u + s * v),
        cross = abs(c * v - s * u);
      // Separating axes of both rectangles, including square bumper corners.
      return (
        abs(dx * c + dz * s) * 2 < width + dims.width * dot + dims.length * cross + 0.25 &&
        abs(dx * s - dz * c) * 2 < length + dims.length * dot + dims.width * cross + 0.25 &&
        abs(dx * u + dz * v) * 2 < dims.width + width * dot + length * cross + 0.25 &&
        abs(dx * v - dz * u) * 2 < dims.length + length * dot + width * cross + 0.25
      );
    }
    return (
      !overlap(w.tram) &&
      !w.parked.some(overlap) &&
      !w.traffic.some(overlap) &&
      !units.some((b) => b.active && b !== self && overlap(b)) &&
      !w.responders.some((b) => (!self || dist(self, b) > 0.6) && overlap(b))
    );
  }
  function plan(kind: Service, target: Spot): Run | undefined {
    const { q, edge } = snap(target);
    if (dist(q, target) > 48) return;
    const starts: Spot[] = [];
    for (const [a, b] of roads) {
      const n = Math.ceil(dist(a, b) / 14);
      for (let i = 0; i < n; i++) {
        const p = mix(a, b, (i + 0.5) / n),
          d = dist(p, q);
        if (d >= 33 && d <= 70) starts.push(p);
      }
    }
    const options = starts
      .map((p) => {
        const points = route(p, q).filter((x, i, list) => !i || dist(x, list[i - 1]) > 0.001);
        const length = points.reduce((sum, x, i) => (i ? sum + dist(x, points[i - 1]) : sum), 0);
        return { points, length };
      })
      .filter(
        ({ points, length }) =>
          length < 88 &&
          !points.some(
            (p, i) =>
              i > 0 &&
              i < points.length - 1 &&
              cos(heading(points[i - 1], p) - heading(p, points[i + 1])) < -0.4,
          ),
      )
      .sort((a, b) => abs(a.length - 52) - abs(b.length - 52));
    let fallback: Run | undefined;
    let score = Infinity;
    for (const { points } of options) {
      extend(points, edge);
      for (const offset of q.z < -610 ? [-2.4, -1.7, 2.4, 0] : [2.7, 0, -2.7]) {
        const path = lane(w, points, offset);
        let passed = false;
        let stop = 0,
          best = Infinity;
        for (let i = 0; i < path.length; i++) {
          const p = path[i];
          if (
            !clear(p, kind, target) ||
            (i > 0 &&
              !clear(
                { ...mix(path[i - 1], p, 0.5), y: p.y, yaw: p.yaw + turnBy(path[i - 1].yaw - p.yaw) / 2 },
                kind,
                target,
              ))
          ) {
            path.length = i;
            break;
          }
          const d = dist(p, target);
          if (d < 6.6) passed = true;
          if (
            !passed &&
            d < best &&
            p.s > 22 &&
            (abs(p.x) > 132 || abs(p.z - w.tram.z) > 1.25 + 3.2 * abs(cos(p.yaw)) + 1.15 * abs(sin(p.yaw)))
          ) {
            best = d;
            stop = p.s;
          }
          if (best < Infinity && d > best + 2 && p.s - stop >= 44) {
            path.length = i + 1;
            break;
          }
        }
        if (!stop || best > Math.max(10, dist(q, target) + 4)) continue;
        const reverse = path.at(-1)!.s - stop < 27;
        const run = { path, stop, reverse };
        // Westbound approaches share Via Marina with the eastbound bus.
        // Prefer a side street or a kerbside lane when available.
        const oncoming = path.filter((p) => p.s <= stop && abs(p.z - 2.03) < 2.3 && sin(p.yaw) < -0.8).length;
        const inLane = path.some((p) => p.s === stop && abs(p.z - 2.03) < 2.3 && abs(p.x) < 132);
        if (!reverse && !oncoming && !inLane) return run;
        const cost = oncoming * 0.8 + (inLane ? 10 : 0) + (reverse ? 5 : 0) + best + stop * 0.08;
        if (cost < score) {
          score = cost;
          fallback = run;
        }
      }
    }
    return fallback;
  }
  function request(kind: Service, p: Spot) {
    if (calls.has(kind) || !Number.isFinite(p.x) || !Number.isFinite(p.z)) return false;
    const target = { x: p.x, z: p.z },
      run = plan(kind, target);
    if (!run) return false;
    const unit: Unit = {
      ...sample(w, run.path, 0),
      kind,
      target,
      active: true,
      working: false,
      speed: 5,
      beacon: true,
    };
    units.push(unit);
    calls.set(kind, { ...run, target, unit, kind, s: 0, phase: 'inbound', time: 0, wait: 0 });
    return true;
  }
  function finish(c: Call) {
    c.unit.active = c.unit.beacon = c.unit.working = false;
    c.unit.speed = 0;
    calls.delete(c.kind);
    units.splice(units.indexOf(c.unit), 1);
  }
  function step(dt: number) {
    const done: Service[] = [];
    for (const c of calls.values()) {
      const { unit, kind, path } = c;
      c.time += dt;
      if (c.phase === 'working') {
        if (c.time >= specs[kind].work) {
          done.push(kind);
          unit.working = unit.beacon = false;
          c.phase = 'leaving';
          c.time = c.wait = 0;
        }
        continue;
      }
      const arriving = c.phase === 'inbound',
        back = !arriving && c.reverse;
      const goal = arriving ? c.stop : back ? max(0, c.stop - 32) : path.at(-1)!.s;
      const left = abs(goal - c.s);
      const bend = abs(turnBy(sample(w, path, c.s + (back ? -6 : 6)).yaw - unit.yaw));
      const speed = min(back ? 5.5 : bend > 0.35 ? 6 : 14, abs(unit.speed) + 5 * dt, Math.sqrt(12 * left));
      const next = c.s + (back ? -1 : 1) * min(left, speed * dt);
      const p = sample(w, path, next);
      // Hold behind the tram line if the exit of a crossing is occupied.
      const crossing =
        abs(p.x) < 132 &&
        abs(p.z - w.tram.z) < 6 &&
        abs(cos(p.yaw)) > 0.55 &&
        (p.z - w.tram.z) * cos(p.yaw) * (back ? -1 : 1) > 0;
      const exit = crossing && sample(w, path, c.s + (back ? -1 : 1) * min(left, 7));
      if ((!exit || clear(exit, kind, c.target, unit)) && clear(p, kind, c.target, unit)) {
        Object.assign(unit, p);
        unit.speed = back ? -speed : speed;
        c.s = next;
        c.wait = 0;
      } else {
        unit.speed = 0;
        c.wait += dt;
      }
      if (arriving && (abs(c.s - goal) < 0.001 || (c.wait > 0.45 && dist(unit, c.target) < 11))) {
        unit.working = true;
        unit.speed = 0;
        c.phase = 'working';
        c.time = 0;
      } else if ((!arriving && (abs(c.s - goal) < 0.001 || c.wait > 1.5)) || c.time > 16) finish(c);
    }
    return done;
  }
  function status(kind: Service) {
    const c = calls.get(kind);
    if (!c) return '';
    if (c.phase === 'working') return 'On scene';
    return c.phase === 'leaving' ? 'Leaving' : `En route · ${Math.ceil(c.stop - c.s)} m`;
  }
  function reset() {
    for (const c of calls.values()) finish(c);
  }
  return { units, request, step, reset, status, busy: (kind: Service) => calls.has(kind) };
}
