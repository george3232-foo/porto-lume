import { countryEdges, countryLane, countryY, dirtTrack, gates, laneMargin, width } from './country';
import type { Spot } from './layout';
import { dist } from './spatial';

const { abs, sin, cos, min, ceil, atan2 } = Math;
export type Lane = { length: number; sample: (s: number) => Spot & { yaw: number; turn: boolean; y?: number } };

// The valley and forest paths are quiet walking routes. Keep opposite streams
// on separate shoulders and leave the mouths of both junctions clear.
export const countryPaths = [
  ...[-557.95, -554.05, 561.5, 566.5, -1116.8, -1107.2, 755.2, 764.8].flatMap((lane) =>
    [
      [-507, -411],
      [-407, -311],
    ].map(([lo, hi]) => ({ horizontal: false, lo, hi, lane })),
  ),
  ...[-304.8, -513.2].flatMap((lane) =>
    [
      [-674, -568],
      [-544, -445],
      [422, 552],
      [576, 682],
    ].map(([lo, hi]) => ({ horizontal: true, lo, hi, lane })),
  ),
  ...[-304.8, -295.2].flatMap((lane) =>
    [
      [869, 938],
      [946, 1030],
      [1036, 1128],
    ].map(([lo, hi]) => ({ horizontal: true, lo, hi, lane })),
  ),
];

// Sample long rural straights as well as the short mountain chords for dispatch.
export const countryApproaches = countryEdges.flatMap(([a, b]) => {
  const n = ceil(dist(a, b) / 9),
    heading = atan2(b.x - a.x, a.z - b.z);
  return Array.from({ length: n }, (_, i) => {
    const t = (i + 0.5) / n,
      x = a.x + (b.x - a.x) * t,
      z = a.z + (b.z - a.z) * t;
    const right = dirtTrack(x, z) ? 0 : 2.25;
    return [-1, 1].map((sign) => ({
      x: x + sign * right * cos(heading),
      z: z + sign * right * sin(heading),
      yaw: heading + (sign < 0 ? Math.PI : 0),
    }));
  }).flat();
});

// Keep the tangent quarter-turns of the city controller at both ends. Measure
// each warped loop once so drivers maintain their speed through switchbacks.
export function countryLoop(base: Lane, side: number): Lane {
  const count = ceil(base.length),
    step = base.length / count;
  function point(s: number) {
    const p = base.sample(s);
    const u = abs(p.x);
    if (!p.turn && u > 345 && u < (side < 0 ? 1090 : 745) && abs(sin(p.yaw)) > 0.99) {
      const north = p.z < -409;
      p.z = countryLane(side, north, u) + ((p.z - gates[+north]) * laneMargin(side, north, u)) / width;
    }
    return p;
  }
  const xs = new Float64Array(count + 1),
    zs = new Float64Array(count + 1),
    metres = new Float64Array(count + 1);
  for (let i = 0; i <= count; i++) {
    const p = point(i === count ? 0 : i * step);
    xs[i] = p.x;
    zs[i] = p.z;
    if (i) metres[i] = metres[i - 1] + Math.hypot(xs[i] - xs[i - 1], zs[i] - zs[i - 1]);
  }
  function sample(s: number) {
    let i = 0,
      j = count;
    while (j - i > 1) {
      const k = (i + j) >> 1;
      if (metres[k] <= s) i = k;
      else j = k;
    }
    const t = (s - metres[i]) / (metres[j] - metres[i]);
    const p = base.sample(min(base.length, (i + t) * step));
    if (side < 0 && p.x < -696 && p.x > -1072) {
      p.z = zs[i] + t * (zs[j] - zs[i]);
      // Average over the wheelbase to avoid a yaw jump at every 4 m station.
      const dx = xs[i + 1] - xs[i - 1],
        dz = zs[i - 1] - zs[i + 1];
      p.yaw = atan2(dx + t * (xs[j + 1] - xs[j - 1] - dx), dz + t * (zs[j - 1] - zs[j + 1] - dz));
    }
    return { ...p, y: countryY(p.x, p.z) };
  }
  return { length: metres[count], sample };
}
