import type { Spot } from './layout';

// Run the road mesh, elevation probes, pathfinder and street paint off the
// same 4 m stations. No third coordinate or travel time is stored in a GPS fix.
export const limit = 1220;
export const gates = [-300, -518];
export const width = 5.4;
export const retaining = [
  [-610, -518 - width],
  [-518 + width, -300 - width],
  [-300 + width, -180],
];
export const countryStops = [
  { name: 'Cascata Azzurra', district: 'Bosco', p: { x: -566, z: -400 }, color: '#75dada' },
  { name: 'Belvedere', district: 'Monte Alto', p: { x: -1128, z: -404 }, color: '#ffb287' },
  { name: 'Cooperativa Verde', district: 'Valle Verde', p: { x: 548, z: -386 }, color: '#bfdf8d' },
  { name: 'Partenze', district: 'Aeroporto', p: { x: 942, z: -312 }, color: '#80cfff' },
];
export function inCountry(x: number, z: number) {
  return Math.abs(x) >= 336 && Math.abs(x) <= limit && z >= -610 && z <= -180;
}
export function countryName(x: number, _z: number): string {
  return x < 0
    ? x < -688
      ? 'Monte Alto'
      : 'Bosco National Park'
    : x >= 760
      ? 'Aeroporto Internazionale'
      : 'Valle Verde';
}
// Cubic easing of a constant grade at the foot and crest avoids a bumper
// catching at a sudden break in slope. West climbs 56 m in 384 horizontal m.
function ramp(u: number, a: number, b: number) {
  const d = b - a,
    k = d * 0.2,
    s = u - a;
  if (s <= 0) return 0;
  if (s >= d) return 1;
  if (s < k) return (s * s) / (2 * k * (d - k));
  if (s > d - k) return 1 - ((d - s) * (d - s)) / (2 * k * (d - k));
  return (s - k / 2) / (d - k);
}
function height(x: number) {
  return x < 0
    ? 5 * ramp(-x, 356, 432) + 56 * ramp(-x, 688, 1072)
    : 3 * (ramp(x, 356, 408) - ramp(x, 700, 752));
}
export function countryY(x: number, _z: number) {
  const l = Math.floor(x / 4) * 4;
  return height(l) + (height(l + 4) - height(l)) * (x - l) * 0.25;
}
const bend = (u: number) => {
  if (u <= 704 || u >= 1064) return 0;
  const s = (u - 704) / 360;
  return 42 * Math.sin(4 * Math.PI * s) * Math.sin(Math.PI * s);
};
export function countryLane(side: number, north: boolean, u: number) {
  const l = Math.floor(u / 4) * 4;
  return (
    gates[+north] + (side > 0 ? 0 : (north ? -0.86 : 1) * (bend(l) + (bend(l + 4) - bend(l)) * (u - l) * 0.25))
  );
}
export function laneMargin(side: number, north: boolean, u: number) {
  if (side > 0 || u < 700 || u > 1068) return width;
  const slope = (countryLane(side, north, u + 4) - countryLane(side, north, u - 4)) / 8;
  return width * Math.sqrt(1 + slope * slope);
}
export const countryEdges: [Spot, Spot][] = [];
const connect = (x: number, z: number, u: number, v: number) =>
  countryEdges.push([
    { x, z },
    { x: u, z: v },
  ]);
for (const side of [-1, 1])
  for (const north of [false, true]) {
    const stations =
      side < 0
        ? [318, 556, ...Array.from({ length: 91 }, (_, i) => 704 + i * 4), 1112]
        : north
          ? [318, 564, 760]
          : [318, 564, 760, 856, 1140];
    for (let i = 1; i < stations.length; i++) {
      const a = stations[i - 1],
        b = stations[i];
      connect(side * a, countryLane(side, north, a), side * b, countryLane(side, north, b));
    }
  }
for (const x of [-1112, -556, 564, 760]) connect(x, -300, x, -518);
connect(856, -300, 856, -236);
connect(856, -236, 1140, -236);
connect(1140, -236, 1140, -300);
export function dirtTrack(x: number, z: number) {
  return z < -305.4 && z > -512.6 && (Math.abs(x + 556) <= 2.5 || Math.abs(x - 564) <= 3.2);
}
export function countryRoad(x: number, z: number) {
  const u = Math.abs(x);
  if (u < 318 || z < -566 || z > -230) return false;
  if ((x < 0 && u <= 1112 + width) || (x > 0 && u <= 1140 + width)) {
    if ((x <= 760 + width || z > -350) && Math.abs(countryLane(x, false, u) - z) <= laneMargin(x, false, u))
      return true;
    if (x <= 760 + width && Math.abs(countryLane(x, true, u) - z) <= laneMargin(x, true, u)) return true;
  }
  return (
    dirtTrack(x, z) ||
    (z >= -518 && z <= -300 && (Math.abs(x + 1112) <= width || Math.abs(x - 760) <= width)) ||
    (z >= -300 && z <= -236 && (Math.abs(x - 856) <= width || Math.abs(x - 1140) <= width)) ||
    (x >= 856 - width && x <= 1140 + width && Math.abs(z + 236) <= width)
  );
}
export type Paver = (a: Spot, b: Spot, c: Spot, d: Spot, dirt: boolean) => void;
export function countryPaving(draw: Paver) {
  const strip = (x: number, u: number, n: number, s: number, v = n, t = s, dirt = false) =>
    draw({ x, z: n }, { x, z: s }, { x: u, z: t }, { x: u, z: v }, dirt);
  for (const side of [-1, 1])
    for (const north of [false, true]) {
      const end = (side < 0 ? 1112 : north ? 760 : 1140) + width;
      const point = (u: number, k: number) => countryLane(side, north, u) + k * laneMargin(side, north, u);
      for (let i = 336; i < end; i += 4) {
        const a = side < 0 ? Math.min(end, i + 4) : i,
          b = side < 0 ? i : Math.min(end, i + 4);
        strip(side * a, side * b, point(a, -1), point(a, 1), point(b, -1), point(b, 1));
      }
    }
  for (const [x, h] of [
    [-1112, width],
    [-556, 2.5],
    [564, 3.2],
    [760, width],
  ])
    strip(x - h, x + h, -518 + width, -300 - width, undefined, undefined, h < width);
  for (const x of [856, 1140]) strip(x - width, x + width, -300 + width, -236 - width);
  strip(856 - width, 1140 + width, -236 - width, -236 + width);
}
