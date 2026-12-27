import type { Car, Traffic, Spot } from './layout';
import { X, Z, HALF } from './layout';
import { clamp, turnBy } from './spatial';

// A stopped personal vehicle can otherwise hold an entire loop. A local
// detour has two smooth lane changes and a parallel straight in the middle.
export type Detour = { start: number; out: number; hold: number; offset: number };
export function createDetour(car: Traffic, blockers: Car[], traffic: Traffic[], distance: number) {
  if (car.z > -16 || car.length > 6) return;
  const horizontal = Math.abs(Math.sin(car.yaw)) > 0.999;
  if (!horizontal && Math.abs(Math.cos(car.yaw)) < 0.999) return;
  const lines = horizontal ? X : Z,
    along = horizontal ? car.x : car.z;
  const f = Math.sin(car.yaw),
    c = Math.cos(car.yaw);
  const forward = (b: Spot) => (b.x - car.x) * f - (b.z - car.z) * c;
  const right = (b: Spot) => (b.x - car.x) * c + (b.z - car.z) * f;
  for (const block of blockers) {
    const gap = forward(block),
      lateral = right(block);
    if (gap < 7.5 || gap > 15 || Math.abs(lateral) > 1.98 || Math.abs(block.speed) > 0.1) continue;
    const yaw = turnBy(block.yaw - car.yaw),
      width = Math.abs(Math.cos(yaw)) * block.width + Math.abs(Math.sin(yaw)) * block.length;
    const size = Math.abs(Math.sin(yaw)) * block.width + Math.abs(Math.cos(yaw)) * block.length;
    const radius = (width + car.width) * 0.5 + 0.34;
    const out = Math.min(7, gap - size * 0.5 - 1.55);
    if (out < 4.25) continue;
    const hold = gap + size * 0.5 + 1.75 - out,
      travel = out + hold + out;
    // A turn, zebra, or second obstruction cancels the pass before it starts.
    const sign = horizontal ? f : -c;
    if (
      lines.some((k) => {
        const u = (k - along) * sign;
        return u >= -8 && u <= travel + 9;
      })
    )
      continue;
    for (const offset of [lateral + radius, lateral - radius]) {
      if (Math.abs(2.25 + offset) + car.width * 0.5 > HALF - 0.16 || Math.abs(offset) > 3.1) continue;
      const clear = (b: Traffic | Car) => {
        if (b === car || b === block) return true;
        const opposite = Math.cos(b.yaw - car.yaw) < -0.4;
        const u = forward(b),
          v = right(b),
          margin = (car.width + b.width) * 0.5 + 0.37;
        return (
          u < -6 ||
          u > travel + 6 + (opposite ? Math.max(0, b.speed) * 4 : 0) ||
          v < Math.min(0, offset) - margin ||
          v > Math.max(0, offset) + margin
        );
      };
      if (traffic.every(clear) && blockers.every(clear)) return { start: distance, out, hold, offset };
    }
  }
}
export function shift<T extends Spot & { yaw: number }>(p: T, plan: Detour, metres: number) {
  const u = metres - plan.start,
    end = plan.out * 2 + plan.hold;
  const v = clamp(Math.min(u, end - u) / plan.out),
    side = plan.offset * v * v * (3 - 2 * v);
  const tangent = (plan.offset * 6 * v * (1 - v) * (u < plan.out ? 1 : -1)) / plan.out;
  p.x += side * Math.cos(p.yaw);
  p.z += side * Math.sin(p.yaw);
  p.yaw += Math.atan(tangent);
  return p;
}
