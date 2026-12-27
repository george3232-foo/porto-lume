import { inCountry } from './country';
import { HALF, X, type Spot } from './layout';

// Keep waterfront indices stable: the tram, signal timers and route 08 use them.
export const NX = [-318, -226, ...X, 226, 318];
export const NZ = [-196, -248, -300, -370, -440, -518, -598];
export type Block = { i: number; j: number; x: number; z: number; w: number; d: number };
export const blocks: Block[] = [];
export const avenues: [Spot, Spot][] = [];
for (const [j, z] of NZ.entries()) {
  for (const [i, x] of NX.entries()) {
    const right = NX[i + 1],
      north = NZ[j + 1];
    if (right !== undefined && (j > 0 || x < X[0] || x >= X[X.length - 1]))
      avenues.push([
        { x, z },
        { x: right, z },
      ]);
    if (north !== undefined)
      avenues.push([
        { x, z },
        { x, z: north },
      ]);
    if (right !== undefined && north !== undefined)
      blocks.push({ i, j, x: (x + right) / 2, z: (z + north) / 2, w: right - x, d: z - north });
  }
}

const ramp = 42,
  bend = (50 * Math.PI) / 2;
export const A1_LENGTH = 2 * (ramp + bend + 268);
const ease = (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
// Both entries flare from a standard two-lane avenue into divided carriageways.
export const flare = (s: number) => ease((Math.min(s, A1_LENGTH - s) - 8) / 34);
export const deckHalf = (s: number) => HALF + (9.7 - HALF) * flare(s);
export const deckY = (x: number) => 6.2 * ease((255 - Math.abs(x)) / 156);

// Chainage increases west to east. Offsets follow the right normal to the curve.
export function a1(s: number, offset = 0) {
  const east = s > A1_LENGTH / 2,
    side = east ? 1 : -1;
  const u = east ? A1_LENGTH - s : s,
    theta = Math.max(0, Math.min(Math.PI / 2, (u - ramp) / 50));
  const yaw = east ? Math.PI - theta : theta,
    r = 50 - offset * (0.5 + 0.5 * flare(s));
  const x = side * (268 + r * Math.cos(theta) - Math.max(0, u - ramp - bend)),
    z = -640 + Math.max(0, ramp - u) - r * Math.sin(theta);
  return { x, z, y: deckY(x), yaw };
}

// Horizontal distance from the centre of the A1. Used by terrain and save validation.
export function onHighway(x: number, z: number, padding = 0) {
  if (z > -598 || z < -700 - padding) return false;
  const ax = Math.abs(x);
  if (z >= -640) return Math.abs(ax - 318) <= deckHalf(-598 - z) + padding;
  const r = ax > 268 ? Math.hypot(ax - 268, z + 640) : -640 - z;
  return Math.abs(r - 50) <= 9.7 + padding;
}
export function onAvenue(x: number, z: number) {
  if (z < -598 - HALF) return onHighway(x, z);
  if (z > -196 + HALF || Math.abs(x) > 318 + HALF) return false;
  return NX.some((i) => Math.abs(x - i) < HALF) || NZ.some((j) => Math.abs(z - j) < HALF);
}
export function inRegion(x: number, z: number) {
  return (
    (Math.abs(x) <= 150 && z >= -214 && z <= 35.5) ||
    (Math.abs(x) <= 336 && z >= -611 && z <= -180) ||
    inCountry(x, z) ||
    onHighway(x, z, 1)
  );
}

// Split the two directed lanes into chords; every shared node is a common point.
export const highway: [Spot, Spot][] = [];
for (const way of [1, -1]) {
  const n = Math.ceil(A1_LENGTH / 5);
  let previous: Spot = { x: -318 * way, z: -598 };
  for (let i = 1; i <= n; i++) {
    const u = i / n;
    const { x, z } = a1(
      A1_LENGTH * (way > 0 ? u : 1 - u),
      way * 4.5 * ease((Math.min(u, 1 - u) * A1_LENGTH) / 12),
    );
    const next = i === n ? { x: 318 * way, z: -598 } : { x, z };
    highway.push([previous, next]);
    previous = next;
  }
}
