import { countryY, dirtTrack } from './country';
import type { Pose, Spot, Target } from './layout';
import { roads, route, snap } from './navigation';
import type { Unit, UnitKind } from './responseTypes';
import { clamp, dist, road, turnBy, type StreetsWorld } from './spatial';

const { sin, cos, abs, min, max, hypot } = Math;
const heading = (a: Spot, b: Spot) => Math.atan2(b.x - a.x, a.z - b.z);
const offset = (p: Spot, yaw: number, forward: number, right = 0) => ({
  x: p.x + sin(yaw) * forward + cos(yaw) * right,
  z: p.z - cos(yaw) * forward + sin(yaw) * right,
});
const body = (kind: UnitKind): Unit => ({
  kind,
  x: 0,
  y: 0,
  z: 0,
  yaw: 0,
  speed: 0,
  active: false,
  beacon: false,
});
const sizes = { patrol: [1.8, 4.2], tactical: [2.05, 4.9], barrier: [3.8, 0.6] } as const;
type Ground = keyof typeof sizes;

// Separating axes of both footprints. A transverse gate has a shorter length than width.
function overlaps(a: Pose, w: number, l: number, b: Pose, bw: number, bl: number) {
  const x = b.x - a.x,
    z = b.z - a.z;
  if (abs(x) > 8 || abs(z) > 8 || abs(a.y - b.y) > 3) return false;
  const c = abs(cos(a.yaw - b.yaw)),
    s = abs(sin(a.yaw - b.yaw));
  return (
    2 * abs(x * cos(a.yaw) + z * sin(a.yaw)) < w + bw * c + bl * s &&
    2 * abs(x * sin(a.yaw) - z * cos(a.yaw)) < l + bl * c + bw * s &&
    2 * abs(x * cos(b.yaw) + z * sin(b.yaw)) < bw + w * c + l * s &&
    2 * abs(x * sin(b.yaw) - z * cos(b.yaw)) < bl + l * c + w * s
  );
}

// Sample ordinary streets away from junctions and the directed A1 at chord midpoints.
const approaches = roads.flatMap(([a, b]) => {
  const length = dist(a, b),
    yaw = heading(a, b),
    divided = min(a.z, b.z) < -598;
  const count = divided ? 1 : max(1, Math.floor((length - 10) / 8));
  return Array.from({ length: count }, (_, i) => ({
    ...offset(a, yaw, divided ? length / 2 : 6 + ((length - 12) * (0.5 + i)) / count),
    yaw,
    divided,
  }));
});

export function createBackup(w: StreetsWorld) {
  const drivers = ([3, 4, 5] as const).map((level) => ({
    level,
    u: body(level === 4 ? 'tactical' : 'patrol'),
    timer: 0,
    blocked: 0,
    reverse: 0,
    path: [] as Spot[],
  }));
  const gate = body('barrier'),
    air = body('helicopter'),
    boat = body('coastguard');
  const ground = [...drivers.map((d) => d.u), gate],
    units = [...ground, air, boat];
  const towers = w.solids.filter((b) => b.hi > 21);
  let clock = 0,
    lost = 0,
    previous: Spot | undefined,
    vx = 0,
    vz = 0,
    nextGate = 0,
    seaDirection = 1;
  function reset() {
    for (const u of units) {
      u.active = u.beacon = false;
      u.speed = 0;
      delete u.target;
    }
    for (const d of drivers) {
      d.timer = d.reverse = d.blocked = 0;
      d.path = [];
    }
    clock = lost = vx = vz = nextGate = 0;
    previous = undefined;
  }
  function clear(u: Unit, q: Pose, p: Target) {
    const [width, length] = sizes[u.kind as Ground];
    if (!road(q.x, q.z) || overlaps(q, width, length, p, p.car?.width ?? 0.85, p.car?.length ?? 0.85))
      return false;
    for (const b of ground)
      if (b !== u && b.active) {
        const [bw, bl] = sizes[b.kind as Ground];
        if (overlaps(q, width, length, b, bw, bl)) return false;
      }
    for (const b of w.responders)
      if (
        !ground.some((a) => a.active && dist(a, b) < 0.01) &&
        overlaps(q, width, length, b, b.width, b.length)
      )
        return false;
    for (const cars of [w.traffic, w.parked])
      for (const b of cars) if (overlaps(q, width, length, b, b.width, b.length)) return false;
    if (overlaps(q, width, length, w.tram, w.tram.width, w.tram.length)) return false;
    // A row of circumscribed discs covers the corners, including during turns.
    const across = u === gate,
      half = max(width, length) / 2,
      r = hypot(min(width, length) / 2, half / 5);
    for (let i = -2; i <= 2; i++) {
      const t = i * half * 0.4,
        b = offset(q, q.yaw, across ? 0 : t, across ? t : 0);
      if (w.staticBlocked(b.x, b.z, r, q.y, q.y + (u.kind === 'tactical' ? 2.55 : 1.72))) return false;
    }
    return across || !w.move(q.x, q.z, 0, 0, width / 2, q.y, 'traffic', q.yaw, length).hit;
  }
  function deploy(u: Unit, p: Target, known: Spot, radius: number) {
    const { q: end, edge } = snap(known);
    const axis = heading(...roads[edge]);
    const candidates = [];
    for (const a of approaches) {
      const d = dist(a, end);
      if (
        d < radius - 8 ||
        d > radius + 40 ||
        dist(a, p) < 27 ||
        ground.some((b) => b.active && dist(a, b) < 16)
      )
        continue;
      if (u === gate && ((a.z > -10 && a.z < 1.69) || (a.divided && a.z > -640))) continue;
      const lead = ((a.x - end.x) * vx + (a.z - end.z) * vz) / max(1, hypot(vx, vz));
      candidates.push({
        a,
        score:
          abs(d - radius) +
          (u === gate && !a.divided
            ? 12 * abs(sin(axis - a.yaw)) + 0.65 * abs((a.x - end.x) * cos(a.yaw) + (a.z - end.z) * sin(a.yaw))
            : 0) +
          (u === gate || u.kind === 'tactical' ? -0.35 : 0.22) * lead,
      });
    }
    candidates.sort((a, b) => a.score - b.score);
    for (const { a } of candidates) {
      const path = u === gate ? route(end, a).reverse() : route(a, end),
        next = path.find((b) => dist(a, b) > 2);
      if (!next || path.reduce((sum, b, i) => sum + (i ? dist(b, path[i - 1]) : 0), 0) > radius * 2.5) continue;
      const yaw = a.divided ? a.yaw : u === gate ? heading(next, a) : heading(a, next);
      // On Via Marina the north half is also a live tramway.
      const side =
        u === gate
          ? dirtTrack(a.x, a.z)
            ? 0
            : a.z > 1.69 && sin(yaw) < 0
              ? -2.25
              : 2.25
          : a.divided
            ? -1.35
            : 0;
      const b = offset(a, yaw, 0, side),
        q = { ...b, yaw, y: w.height(b.x, b.z) };
      if (!clear(u, q, p)) continue;
      Object.assign(u, q, { active: true, beacon: true, speed: u === gate ? 0 : 6 });
      return;
    }
  }
  function drive(d: (typeof drivers)[number], dt: number, p: Target, known: Spot) {
    const { u, level } = d;
    d.timer -= dt;
    if (d.timer <= 0) {
      d.timer = 0.32;
      if (!u.active) deploy(u, p, known, 40 + (level - 3) * 11);
      if (!u.active) return;
      // Predict the intercept only from confirmed movement. Fan out after a lost sighting.
      let end = known;
      if (lost > 2.5) {
        const angle = level * 2.1 + Math.floor((lost - 2.5) / 5) * 1.7;
        end = offset(known, angle, 32);
      } else if (!lost && level === 4) end = { x: known.x + vx * 1.4, z: known.z + vz * 1.4 };
      d.path = route(u, snap(end).q).slice(1);
    }
    if (!u.active) return;
    const end = d.path[d.path.length - 1],
      gap = dist(u, end);
    const aim = d.path.find((b) => dist(b, u) > 5) ?? end;
    let yaw = heading(u, aim);
    // Steer into a free passing lane before reaching a queue or the blocked half-lane.
    for (const cars of [ground, w.traffic, w.parked])
      for (const b of cars) {
        if (b === u || ('active' in b && !b.active) || dist(b, u) > 12) continue;
        const x = b.x - u.x,
          z = b.z - u.z,
          side = x * cos(yaw) + z * sin(yaw),
          ahead = x * sin(yaw) - z * cos(yaw);
        if (ahead > 1 && abs(side) < ('kind' in b && b.kind === 'barrier' ? 3.15 : 2.25)) {
          yaw -= Math.sign(side || 1) * 0.43;
          break;
        }
      }
    const delta = turnBy(yaw - u.yaw),
      stop = lost ? 1 : 4.2;
    let speed = min(level === 4 ? 17 : 15, Math.sqrt(16 * max(0, gap - stop)));
    for (let i = 1; i < d.path.length; i++) {
      const a = d.path[i - 1],
        b = d.path[i],
        r = dist(u, a);
      if (r > 20) break;
      if (r > 4 && dist(a, b) > 1 && abs(turnBy(heading(a, b) - u.yaw)) > 0.6)
        speed = min(speed, Math.sqrt(16 * (r - 4) + 16));
    }
    if (abs(delta) > 0.52) speed = min(speed, 3.3);
    if (d.reverse <= 0) u.speed += clamp(speed - u.speed, -dt * 10, dt * 4.5);
    if (d.reverse <= 0 && u.speed < 0.01) {
      u.speed = 0;
      return;
    }
    // Back out of a blocked turn rather than stamping a new pose onto the route.
    if (d.reverse > 0) {
      d.reverse -= dt;
      u.speed = -min(3, abs(u.speed) + dt * 8);
    }
    const turn = d.reverse > 0 ? 0 : clamp(delta, -2 * dt, 2 * dt),
      angle = u.yaw + turn;
    const b = offset(u, angle, dt * u.speed),
      q = { ...b, yaw: angle, y: w.height(b.x, b.z, u.y) };
    if (abs(q.y - u.y) < 0.35 && clear(u, q, p)) {
      Object.assign(u, q);
      d.blocked = 0;
    } else {
      u.speed = 0;
      if (d.reverse <= 0 && gap > 8 && (d.blocked += dt) > 0.65) {
        d.blocked = 0;
        d.reverse = 0.85;
      }
    }
  }
  function clearRay(u: Unit, p: Spot, from: number, to: number) {
    const steps = Math.ceil(hypot(dist(u, p), from - to) / 0.3);
    for (let i = 1; i < steps; i++) {
      const t = i / steps,
        x = u.x + (p.x - u.x) * t,
        z = u.z + (p.z - u.z) * t,
        y = from + (to - from) * t;
      if ((abs(x) > 336 && countryY(x, z) > y) || w.staticBlocked(x, z, 0.16, y - 0.22, y + 0.17)) return false;
    }
    return true;
  }
  function sight(u: Unit, p: Target, range: number, eye: number) {
    const distance = dist(u, p);
    const from = u.y + eye,
      to = p.y + (p.car ? 1.25 : 1.52);
    if (distance > range || !clearRay(u, p, from, to)) return false;
    // Vehicles count as cover; test their oriented bounds once per ray.
    for (const cars of [w.parked, w.traffic, w.responders, [w.tram]])
      for (const b of cars) {
        if (b === p.car || dist(b, u) < 0.1 || dist(b, p) > distance + 5) continue;
        const dx = p.x - u.x,
          dz = p.z - u.z;
        const t = clamp(((b.x - u.x) * dx + (b.z - u.z) * dz) / max(0.001, distance * distance));
        const x = u.x + t * dx - b.x,
          z = u.z + t * dz - b.z,
          y = from + t * (to - from);
        if (y < b.y || y > b.y + (b.length > 5 ? 2.9 : 1.65)) continue;
        if (
          abs(x * cos(b.yaw) + z * sin(b.yaw)) < b.width / 2 &&
          abs(x * sin(b.yaw) - z * cos(b.yaw)) < b.length / 2
        )
          return false;
      }
    return true;
  }
  function altitude(a: Spot) {
    let y = 26 + countryY(a.x, a.z);
    for (const b of towers) {
      const reach = (b.hi + 10 - y) / 0.4;
      if (
        reach <= 0 ||
        a.x < b.left - reach ||
        a.x > b.right + reach ||
        a.z < b.near - reach ||
        a.z > b.far + reach
      )
        continue;
      const d = hypot(a.x - clamp(a.x, b.left, b.right), a.z - clamp(a.z, b.near, b.far));
      y = max(y, b.hi + 10 - 0.4 * d);
    }
    return y;
  }
  function fly(dt: number, known: Spot) {
    if (!air.active) {
      const b = offset(known, 2.3, 62);
      Object.assign(air, b, { y: altitude(b), yaw: heading(b, known), active: true, beacon: true, speed: 13 });
    }
    const aim = offset(known, clock * 0.45, 20),
      yaw = heading(air, aim);
    air.yaw += clamp(turnBy(yaw - air.yaw), -dt * 1.5, dt * 1.5);
    air.speed += clamp(min(23, dist(aim, air) * 0.85) - air.speed, -dt * 9, dt * 6);
    Object.assign(air, offset(air, air.yaw, air.speed * dt));
    air.y = altitude(air);
    // Break the light between sweeps and when a roof cuts off the pool of light.
    const focus = offset(known, clock * 0.72, min(29, lost * 4));
    if (
      clock % 8 < 4.6 &&
      dist(air, focus) < 65 &&
      clearRay(air, focus, air.y, w.height(focus.x, focus.z, 10) + 0.25)
    )
      air.target = focus;
    else delete air.target;
  }
  function sail(dt: number, known: Spot) {
    const center = clamp(known.x, -130, 130);
    if (!boat.active) {
      seaDirection = center > 0 ? 1 : -1;
      Object.assign(boat, {
        x: center - 55 * seaDirection,
        z: 30,
        y: -0.925,
        yaw: (seaDirection * Math.PI) / 2,
        speed: 10,
        active: true,
        beacon: true,
      });
    }
    if ((boat.x - center) * seaDirection > 36) seaDirection *= -1;
    const goal = { x: center + seaDirection * 40, z: 31 };
    boat.yaw += clamp(turnBy(heading(boat, goal) - boat.yaw), -dt * 1.2, dt * 1.2);
    boat.speed += clamp(
      (abs(turnBy(heading(boat, goal) - boat.yaw)) > 0.45 ? 3 : 10) - boat.speed,
      -dt * 8,
      dt * 4,
    );
    Object.assign(boat, offset(boat, boat.yaw, boat.speed * dt));
  }
  function step(dt: number, p: Target, level: number, known: Spot, visible: boolean) {
    if (level < 3) {
      if (clock) reset();
      previous = level === 2 && visible ? { x: known.x, z: known.z } : undefined;
      return false;
    }
    clock += dt;
    lost = visible ? 0 : lost + dt;
    if (previous && visible && dt > 0) {
      vx += clamp(dt * 4) * (clamp((known.x - previous.x) / dt, -22, 22) - vx);
      vz += clamp(dt * 4) * (clamp((known.z - previous.z) / dt, -22, 22) - vz);
    } else vx = vz = 0;
    previous = visible ? { x: known.x, z: known.z } : undefined;
    if (!gate.active && clock >= nextGate) {
      deploy(gate, p, known, 52);
      nextGate = clock + 1;
    }
    for (const d of drivers) {
      if (level >= d.level) drive(d, dt, p, known);
      else {
        d.u.active = d.u.beacon = false;
        d.u.speed = d.timer = d.reverse = d.blocked = 0;
      }
    }
    if (level >= 4) fly(dt, known);
    else {
      air.active = air.beacon = false;
      air.speed = 0;
      delete air.target;
    }
    if (level >= 5) sail(dt, known);
    else {
      boat.active = boat.beacon = false;
      boat.speed = 0;
    }
    return (
      drivers.some(({ u }) => u.active && sight(u, p, 34, 1.42)) ||
      (!!air.target && dist(air.target, p) < 4.4 && sight(air, p, 48, 0)) ||
      (boat.active && p.z > -9 && sight(boat, p, 51, 4.9))
    );
  }
  return { units, step, reset };
}
