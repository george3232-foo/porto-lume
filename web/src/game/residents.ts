import { HALF, X, Z, type Target } from './layout';
import type { Resident } from './life';
import { signalAt, signalTimeLeft } from './signals';
import { clamp, easeAngle, type StreetsWorld } from './spatial';

export type Local = Resident & {
  activity?: 'shopping' | 'talking' | 'seated' | 'walking';
  gesture?: number;
  phone?: number;
};

// Junction, walking axis and arm. Paint spans 5.73..7.57; stay on
// its outer half to clear the signal bases at 6.08 on both approaches.
const routes: [number, number, boolean, number][] = [
  [2, 1, true, 1],
  [3, 1, false, -1],
  [1, 2, false, 1],
  [2, 2, true, -1],
  [3, 2, false, 1],
  [4, 2, true, 1],
  [2, 3, false, -1],
  [3, 3, true, -1],
];
const kerb = HALF + 0.55;
const cycle = 26;

export function createResidents(w: StreetsWorld) {
  const people: Local[] = [],
    crossings: Resident[] = [];
  function add(activity: Local['activity'], x: number, z: number, yaw: number): Local {
    const id = 100 + people.length;
    const a = { id, x, z, yaw, activity, y: 0.12, phase: id * 2.4, alarm: 0, walk: 0 };
    people.push(a);
    return a;
  }
  const walkers = routes.map(([i, j, horizontal, arm], k) => {
    const x = X[i] + (horizontal ? 0 : arm * 7.14);
    const z = Z[j] + (horizontal ? arm * 7.14 : 0);
    const a = add(k % 3 === 1 ? 'shopping' : 'walking', x, z, 0);
    return { a, i, j, horizontal, x, z, missed: 0, checked: -Infinity, held: false };
  });
  // Existing timber seats face the sea. The back ends at z=14.395,
  // the front slat at 14.934. Keep heels beyond the front edge.
  for (const side of [-1, 1]) {
    for (const index of [0, 3, 6]) add('seated', side * (35 + 12.6 * index), 14.65, Math.PI);
    for (const x of [38, 76]) {
      add('talking', side * x - 0.65, 12.38, Math.PI / 2);
      add('talking', side * x + 0.65, 12.38, -Math.PI / 2);
    }
  }
  const shoppers = [-61, -39, 43, 66].map((x) => ({ x, a: add('shopping', x, 10.95, 0) }));
  let previous = -Infinity;

  function move(a: Local, x: number, z: number, yaw: number, dt: number, restore: boolean) {
    const distance = Math.hypot(x - a.x, z - a.z);
    a.phase = restore ? a.id * 2.4 : a.phase + distance * 4.7;
    a.walk = restore ? 0 : clamp(a.walk + (distance > 0.00001 ? 1 : -1) * dt * 7);
    a.x = x;
    a.z = z;
    a.y = w.height(x, z);
    a.yaw = restore ? yaw : easeAngle(a.yaw, yaw, 12, dt);
  }
  function step(dt: number, t: number, p: Target) {
    const restore = Math.abs(t - previous - dt) > 0.1;
    previous = t;
    crossings.length = 0;
    for (const r of walkers) {
      const { a, i, j, horizontal, x, z } = r;
      const light = signalAt(i, j, horizontal, t);
      const end = light === 'green' ? 10 : light === 'amber' ? 11.8 : cycle;
      const elapsed = end - signalTimeLeft(i, j, horizontal, t);
      const epoch = Math.round((t - elapsed) / cycle);
      const start = 1.25 + (a.id % 4) * 0.14;
      const duration = 7.1 + (a.id % 3) * 0.27;
      if (restore) {
        r.missed = 0;
        r.checked = -Infinity;
        r.held = false;
      }
      // Skip a turn if a bumper still occupies the stripes. Once committed,
      // continue across even if another vehicle enters the junction.
      if (r.checked !== epoch) r.held = false;
      if (elapsed >= start && r.checked !== epoch) {
        r.checked = epoch;
        if (!restore || elapsed - start < dt) {
          for (let u = -HALF; u <= HALF + 0.01; u += 0.4) {
            const px = horizontal ? x + u : x,
              pz = horizontal ? z : z + u;
            if (w.blocked(px, pz, 0.4, 0) || (p.y < 1.8 && Math.hypot(px - p.x, pz - p.z) < 0.73)) {
              r.missed++;
              r.held = true;
              break;
            }
          }
        }
      }
      const dir = (epoch + a.id + r.missed) % 2 ? -1 : 1;
      const time = elapsed - start;
      const committed = time >= 0 && time < duration && !r.held;
      const after = time - duration;
      const reach = 2.6 + (a.id % 4) * 0.32;
      const excursion = r.held ? 0 : Math.min(reach, Math.max(0, Math.min(after, 13 - after)) * 1.19);
      const u = dir * (r.held ? kerb : (2 * clamp(time / duration) - 1) * kerb + excursion);
      const heading = horizontal ? Math.PI / 2 : Math.PI;
      const returning = after > 6.5 || r.held;
      const look = !committed && excursion === 0 ? 0.56 * Math.sin(2.6 * t + a.id) : 0;
      move(
        a,
        horizontal ? x + u : x,
        horizontal ? z : z + u,
        heading + (dir < 0 !== returning ? Math.PI : 0) + look,
        dt,
        restore,
      );
      if (committed) crossings.push(a);
    }
    for (const { a, x } of shoppers) {
      const time = (t + a.id * 7) % 36;
      const leg = time % 18;
      const direction = time < 18 ? 1 : -1;
      const next = x + direction * (Math.min(leg, 12) - 6) * 1.2;
      a.phone = clamp(Math.min(leg - 12, 17.8 - leg) * 2);
      const dodge = p.y < 1.8 ? clamp(1.7 - Math.abs(p.x - next)) * clamp(1.6 - Math.abs(p.z - 10.95)) : 0;
      const z = 10.95 + dodge * (p.z > 10.95 ? -0.8 : 0.8);
      move(
        a,
        next,
        restore ? z : a.z + clamp(z - a.z, -2 * dt, 2 * dt),
        leg < 12 ? (direction * Math.PI) / 2 : 0,
        dt,
        restore,
      );
    }
    for (const a of people) {
      if (a.activity === 'talking') {
        const beat = t * 1.65 + Math.round(a.x) * 0.1;
        a.gesture = Math.max(0, Math.sin(beat) * Math.sign(a.yaw)) * (0.8 + 0.2 * Math.cos(t * 7));
      }
      if (a.activity === 'seated') a.phone = clamp(0.65 + Math.sin(t * 0.49 + a.id));
      const dx = a.x - p.x,
        dz = a.z - p.z;
      const along = (dx * Math.sin(p.yaw) - dz * Math.cos(p.yaw)) * Math.sign(p.speed);
      const risk =
        p.car &&
        p.y < 1.8 &&
        Math.abs(p.speed) > 1 &&
        along > 0 &&
        along < Math.min(16, 3 + Math.abs(p.speed)) &&
        Math.abs(dx * Math.cos(p.yaw) + dz * Math.sin(p.yaw)) < 2.6;
      a.alarm = risk ? 0.9 : restore ? 0 : Math.max(0, a.alarm - dt);
    }
  }
  function reset() {
    previous = -Infinity;
    step(0, 0, { x: 0, y: 0, z: 0, yaw: 0, speed: 0, car: null });
  }
  reset();
  return { people, crossings, reset, step };
}
