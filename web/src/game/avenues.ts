import { countryY, gates, retaining } from './country';
import { HALF as H, X, type World } from './layout';
import { NX, NZ } from './region';
import type { GuideSigns } from './signs';

type Vertex = [number, number, number];
type Kit = {
  slab: (left: number, right: number, north: number, south: number, paint?: number, y?: number) => void;
  edge: (horizontal: boolean, a: number, b: number, fixed: number, side: number) => void;
  road: (horizontal: boolean, axis: number, a: number, b: number) => void;
  box: (x: number, y: number, z: number, w: number, h: number, d: number, c: number, angle?: number) => void;
  mark: (x: number, z: number, w: number, d: number, c?: number, y?: number, angle?: number) => void;
  quad: (a: Vertex, b: Vertex, c: Vertex, d: Vertex, color: number) => void;
  lamp: (x: number, z: number, dx: number, dz: number) => void;
  hydrant: (x: number, z: number) => void;
  palm: (x: number, z: number, height: number) => void;
  flush: (shadow?: boolean) => void;
  rnd: () => number;
};
const stone = 0xb3a796,
  trim = 0xe5d6ba,
  asphalt = 0x545866,
  sides = [-1, 1];

export function buildAvenues(w: World, kit: Kit, signs: GuideSigns) {
  const { slab, edge, road, box, mark, quad, lamp, hydrant, palm, flush, rnd } = kit;
  // Cut the backing at the exact outer edge of the previous grid. Square
  // corner returns make the two wider western and eastern streets continuous.
  slab(-336, 336, -598 - H, -196 - H, asphalt, 0);
  for (const s of sides) {
    const a = s === 1 ? 150 : -336,
      b = s === 1 ? 336 : -150;
    slab(a, b, -196 - H, -180, asphalt, 0);
    slab(a, b, -196 + H, -180);
    edge(true, a, b, -196 + H, 1);
  }
  flush(false);
  for (const [j, z] of NZ.entries()) {
    for (const [i, x] of NX.entries()) {
      const x1 = NX[i + 1],
        z1 = NZ[j + 1];
      if (x1 && (j || x < X[0] || x >= X[X.length - 1])) road(true, z, x + H, x1 - H);
      if (!z1) continue;
      road(false, x, z1 + H, z - H);
      if (!x1) continue;
      const a = x + H,
        b = x1 - H,
        n = z1 + H,
        t = z - H;
      const tint = j < 2 ? 0xd2bb9f : j < 4 ? 0xb8b7ac : 0xd2c5ad;
      slab(a, b, n, t, tint);
      for (const side of sides) {
        edge(true, a, b, side < 0 ? t : n, side);
        edge(false, n + 2.4, t - 2.4, side < 0 ? b : a, side);
      }
      if (j < 2) {
        // Running bond along the two old-town footways.
        for (const side of sides) {
          for (let p = n + 3.8; p < t - 3; p += 1.55)
            mark((side > 0 ? a : b) + 1.82 * side, p, 1, 0.021, 0xad976f, 0.127);
          for (let p = a + 0.78; p < b; p += 1.55)
            mark(p, (side > 0 ? n : t) + 1.82 * side, 0.02, 1, 0xad976f, 0.127);
        }
      }
      if (j >= 4) {
        // Narrow verges, with open corners and an uninterrupted footpath.
        for (const side of sides) {
          mark((a + b) / 2, (side > 0 ? n : t) + 0.78 * side, b - a - 6, 0.98, 0x8fa960, 0.128);
          mark((side > 0 ? a : b) + 0.78 * side, (n + t) / 2, 0.98, t - n - 6, 0x91ad62, 0.128);
        }
      }
    }
    flush(false);
  }
  // Retaining walls and planted edges. North of the last street there are
  // exactly two openings in the rail, leading to the divided highway.
  for (const side of sides) {
    const a = side === 1 ? 318 + H : -336,
      b = side === 1 ? 336 : -318 - H;
    const kerb = side > 0 ? a : b;
    for (const [from, to] of retaining) {
      const north = Math.max(from, -598 - H),
        south = Math.min(to, -196 + H);
      slab(a, b, north, south, 0xb6ae99);
      edge(false, north, south, kerb, side);
      box(335.84 * side, 0, (from + to) / 2, 0.49, 1.67, to - from, stone);
      box(335.84 * side, 1.67, (from + to) / 2, 0.58, 0.17, to - from, trim);
    }
    slab(a, b, -610, -598 - H);
    for (const z of gates) {
      edge(true, a, b, z - H, -1);
      edge(true, a, b, z + H, 1);
      mark(330 * side, z, 10, 0.135, 0xffefd9);
      for (const s of sides) mark(330 * side, z + 4.85 * s, 10, 0.11, 0xf7dfac);
    }
    box(side * 243, 0, -180.05, 186, 1.39, 0.43, stone);
    box(side * 243, 1.39, -180.05, 186, 0.16, 0.5, trim);
    box(side * 329.7, 0, -609.84, 12.7, 1.15, 0.36, stone);
    for (const z of NZ)
      if (!gates.includes(z))
        for (let k = -4; k <= 4; k++)
          box(side * 335.57, 0.55, z + k, 0.08, 0.44, 0.99, k % 2 ? 0x234052 : 0xf7b648);
  }
  slab(-318 + H, 318 - H, -610, -598 - H, 0xc1bf9f);
  edge(true, -318 + H, 318 - H, -598 - H, -1);
  box(0, 0, -609.86, 625.2, 0.8, 0.32, stone);
  box(0, 0.8, -609.86, 625.2, 0.12, 0.4, trim);
  for (const y of [1.08, 1.36]) box(0, y, -609.86, 625.2, 0.055, 0.067, 0x1b4b4d);
  for (let k = -104; k <= 104; k++) box(3 * k, 0.92, -609.86, 0.11, 0.5, 0.12, 0x183749);
  flush();

  // Vary the silhouette along the verges. Each trunk sits inside the
  // kerbside strip, leaving the walking line at 7.65 m clear.
  function cypress(x: number, z: number, h: number) {
    box(x, 0.12, z, 0.24, 1.62, 0.24, 0x845835);
    w.box(x, z, 0.4, 0.4, 0, h + 0.96);
    const r = 0.68 + rnd() * 0.23;
    for (let i = 0; i < 7; i++) {
      const a = (i * Math.PI * 2) / 7,
        b = ((i + 1) * Math.PI * 2) / 7;
      const p = (a: number, y: number, d: number): Vertex => [x + Math.sin(a) * d, y, z + Math.cos(a) * d];
      quad(p(a, 1.18, 0.36), p(b, 1.18, 0.36), p(b, 1.92, r), p(a, 1.92, r), 0x2b634f);
      quad(
        p(a, 1.92, r),
        p(b, 1.92, r),
        p(b, h + 0.8, 0.042),
        p(a, h + 0.8, 0.042),
        [0x2e7053, 0x3c7c4d, 0x346648][i % 3],
      );
    }
  }
  for (const [j, z] of NZ.entries()) {
    const z1 = NZ[j + 1];
    for (const [i, x] of NX.entries()) {
      const x1 = NX[i + 1],
        side = (i + j) % 2 ? 1 : -1;
      if (z1) {
        const mid = (z + z1) / 2;
        lamp(x + side * 6.18, mid, -side, 0);
        if (j === 2 || j === 3) palm(x - side * 6.25, mid - 2, 5.8 + rnd() * 1.6);
        else cypress(x - side * 6.23, mid - 4, 3.65 + rnd() * 2.1);
        if (j >= 4) for (const d of sides) cypress(x + side * 6.23, mid + 16 * d, 4 + rnd() * 1.6);
      }
      if (!x1 || (!j && i > 1 && i < 7)) continue;
      const mid = (x + x1) / 2;
      lamp(mid + 8, z + side * 6.19, 0, -side);
      hydrant(x + 11, z - side * 6.1);
      // Leave a break in the palm line at the upper clinic windows.
      if (j < 4) palm(mid === 272 && z === -196 ? 253 : mid - 5, z - side * 6.25, 5 + rnd());
      else cypress(mid - 5, z - side * 6.23, 4.5 + rnd());
    }
    flush();
  }
  for (const x of X) signs.gantry(x, -210, 1, 0);
  for (const x of [-134, 32, 134]) signs.gantry(x, -314, 2, 1);
  for (const x of [-80, 82]) signs.gantry(x, -454, 3, 2);
  for (const s of sides) {
    signs.gantry(s * 318, -572, 4, 3);
    signs.gantry(s * 318, -260, 8 + (s < 0 ? 1 : 0), 0);
    signs.gantry(s * 110, -598, s < 0 ? 9 : 4, s < 0 ? 4 : 8, 6.22, 0.12, true);
  }
  horizon(kit);
}

function horizon({ box, quad, rnd, flush }: Kit) {
  // Retain the harbour frontage and its original seeded southern skyline.
  for (const s of sides) {
    box(s * 273, -5, -80, 246, 4.91, 199, 0x879862);
    box(s * 486, -5, -92.5, 300, 4.9, 155, 0x839360);
  }
  for (let i = 0; i < 28; i++) {
    const s = i % 2 === 0 ? 1 : -1;
    const x = s * (168 + 44 * rnd()),
      z = -30 - rnd() * 144;
    const h = 5 + rnd() * 16,
      sx = 6 + 9 * rnd();
    box(x, -3, z, sx, h + 3, 10, [0xe4c59f, 0xd49b7b, 0x9ab4ae, 0xd5c6a9][i % 4]);
    box(x, h, z, sx + 0.6, 0.7, 10.6, 0xb96b54);
    box(x, h + 0.7, z, sx * 0.51, 2, 6, 0xe6d4b8);
    for (let y = 4; y < h - 1; y += 3.4) box(x, y, z, sx + 0.05, 0.89, 10.05, 0x647c83);
  }
  flush(false);
  // Advance over the four random draws for each former inland building.
  for (let i = 28; i < 136; i++) for (let j = 0; j < 4; j++) rnd();
  for (let k = 0; k < 20; k++) {
    const s = k % 2 ? 1 : -1;
    const x = s * (443 + 95 * rnd()),
      z = 144 - 20 * Math.floor(k / 2);
    const h = 26 + 82 * rnd(),
      b = 73 + rnd() * 28;
    for (let i = 0; i < 9; i++) {
      const edge = (j: number, y: number, r: number): Vertex => [
        x + r * Math.cos((j * 2 * Math.PI) / 9),
        y,
        z + r * Math.sin((j * 2 * Math.PI) / 9),
      ];
      quad(
        edge(i, -6, b),
        edge(i + 1, -6, b),
        edge(i + 1, h, 2),
        edge(i, h, 2),
        [0x72968b, 0x779692, 0x819e94, 0x94aa93][(k + i) % 4],
      );
    }
  }
  flush(false);
  // The two banks start below the deck. Leave the river bed open all the
  // way to the upstream end of the water in highway.ts.
  for (const s of sides) box(s * 208.5, -5, -660, 255, 4.88, 100, 0x87a75f);
  box(0, -5, -614.5, 162, 4.88, 9, 0x87a75f);
  box(0, -5, -870, 162, 4.88, 10, 0x87a75f);
  box(0, -0.18, -865.6, 162, 0.55, 1.2, 0x829256);
  flush(false);

  // One continuous surface behind the A1 and the north wall of both wings. Warp the
  // sample positions as well as the elevations to break up regular ridges.
  const { sin, cos, abs } = Math;
  const ramp = (d: number) => Math.min(1, Math.max(0, d));
  function point(i: number, j: number): Vertex {
    let x = i * 16,
      z = -710 - j * 15;
    if (abs(i) === 5) x = Math.sign(i) * 81;
    else if (abs(i) !== 21) x += 4 * sin(i * 6.8 + j * 3.4);
    if (j === -7) z = -610;
    else if (j !== 0 && j !== 11) z += 4 * cos(j * 7.5 - i * 2.1);
    const d = Math.hypot(Math.min(205, Math.max(0, abs(x) - 336)), Math.max(0, -710 - z));
    const river = ramp(Math.max(abs(x) - 84, -875 - z) / 87);
    const fold = sin(x / 41 + z / 59) + cos(z / 32 - x / 64) + 0.5 * sin((x + z) / 17);
    const rise = 0.31 * d + fold * Math.min(8, d * 0.108) + Math.min(1, d / 64) * 4 * sin(x / 11 - z / 12);
    const crest = 34 * sin((x - z) / 51) + 20 * cos(z / 28 + x / 55) + 6 * sin((z + x) / 9);
    const h = Math.max(d * 0.06, rise + ramp((d - 98) / 84) * crest);
    const foot = countryY(x, z);
    return [x, foot - 0.12 + h * river * ramp((-610 - z) / 135) * (x > 336 ? 0.72 : 1), z];
  }
  // Sample the same diagonal as streets.quad, including on steep faces.
  function ground(x: number, z: number) {
    const i = Math.round(x / 16),
      j = Math.round((-710 - z) / 15);
    for (let a = i - 1; a <= i; a++)
      for (let b = j - 1; b <= j; b++) {
        const p = point(a, b),
          q = point(a + 1, b + 1);
        for (const r of [point(a + 1, b), point(a, b + 1)]) {
          const u = q[0] - p[0],
            v = q[2] - p[2],
            s = r[0] - p[0],
            t = r[2] - p[2],
            det = u * t - v * s;
          const f = ((x - p[0]) * t - (z - p[2]) * s) / det,
            g = ((z - p[2]) * u - (x - p[0]) * v) / det;
          if (f >= -1e-6 && g >= -1e-6 && f + g <= 1.000001)
            return p[1] + f * (q[1] - p[1]) + g * (r[1] - p[1]);
        }
      }
    throw new Error('Planting outside hillside');
  }
  function slope(left: number, right: number, start: number, end: number) {
    for (let i = left; i < right; i++)
      for (let j = start; j < end; j++) {
        if (abs(i + 0.5) < 5 && j < 11) continue;
        const p = point(i, j),
          [x, y, z] = p;
        const patch = sin(x / 43 + z / 29) + cos(z / 19 - x / 31) + 0.6 * rnd();
        const c =
          y > 65 + patch * 8
            ? patch > 0
              ? 0x71928b
              : 0x63888a
            : y > 32 + patch * 7
              ? patch > 0
                ? 0x62865e
                : 0x4e7961
              : patch > 1.3
                ? 0xb7b767
                : patch > 0
                  ? 0x94a956
                  : patch > -0.9
                    ? 0x789947
                    : 0x60874a;
        quad(p, point(i + 1, j), point(i + 1, j + 1), point(i, j + 1), c);
      }
    flush(false);
  }
  for (const s of sides) {
    for (let i = 21; i < 89; i += 17) slope(s > 0 ? i : -i - 17, s > 0 ? i + 17 : -i, -7, 22);
    slope(s < 0 ? -21 : 0, s < 0 ? 0 : 21, 0, 22);
  }

  function tree(x: number, z: number, oak: boolean, y = ground(x, z)) {
    const h = oak ? 6 + rnd() * 5 : 8 + rnd() * 8,
      r = h * (oak ? 0.41 : 0.112);
    const color = oak ? (rnd() < 0.5 ? 0x719238 : 0x537e3d) : rnd() < 0.5 ? 0x245940 : 0x31704d;
    for (const a of [0, Math.PI / 2]) {
      const u = 0.24 * sin(a),
        v = 0.24 * cos(a);
      quad(
        [x - u, y - 1, z - v],
        [x + u, y - 1, z + v],
        [x + u, y + h * 0.53, z + v],
        [x - u, y + h * 0.53, z - v],
        0x654936,
      );
    }
    const phase = rnd() * 6;
    function leaf(i: number, level: number, radius: number): Vertex {
      const a = phase + (i * Math.PI) / 3;
      return [x + sin(a) * radius * r, y + h * level, z + cos(a) * radius * r];
    }
    const base = (i: number) => leaf(i, oak ? 0.32 : 0.1, 0.21),
      mid = (i: number) => leaf(i, oak ? 0.56 : 0.32, 1),
      top = (i: number) => leaf(i, 1, oak ? 0.49 : 0.045);
    for (let i = 0; i < 6; i++) {
      quad(base(i), base(i + 1), mid(i + 1), mid(i), oak ? 0x3f693c : 0x214d40);
      quad(mid(i), mid(i + 1), top(i + 1), top(i), color);
    }
    for (const i of [0, 3]) quad(top(i), top(i + 1), top(i + 2), top(i + 3), color);
  }

  function villa(x: number, z: number, tower: boolean) {
    const y = ground(x, z) + 8 + rnd() * 4,
      wall = [0xf6dca6, 0xe7a079, 0xffedc2, 0xe7c18d][Math.floor(rnd() * 4)];
    box(x, y - 23, z, 14, 23, 10, wall);
    function roof(x: number, y: number, w: number, d: number, h: number) {
      for (const s of sides) {
        quad(
          [x - w, y, z + s * d],
          [x + w, y, z + s * d],
          [x + w - d + 0.2, y + h, z + s * 0.2],
          [x - w + d - 0.2, y + h, z + s * 0.2],
          0xc95f3d,
        );
        quad(
          [x + s * w, y, z - d],
          [x + s * w, y, z + d],
          [x + s * (w - d + 0.2), y + h, z + 0.2],
          [x + s * (w - d + 0.2), y + h, z - 0.2],
          0xa84531,
        );
      }
      quad(
        [x - w + d - 0.2, y + h, z - 0.2],
        [x + w - d + 0.2, y + h, z - 0.2],
        [x + w - d + 0.2, y + h, z + 0.2],
        [x - w + d - 0.2, y + h, z + 0.2],
        0xe08952,
      );
    }
    roof(x, y, 7.6, 5.6, 2.6);
    for (const s of sides)
      for (const u of [-4, 0, 4]) {
        const f = z + s * 5.04,
          b = x + s * 7.04;
        quad(
          [x + u - 0.86, y - 3.5, f],
          [x + u + 0.86, y - 3.5, f],
          [x + u + 0.86, y - 1, f],
          [x + u - 0.86, y - 1, f],
          0x244f51,
        );
        const t = z + u * 0.76;
        quad(
          [b, y - 3.5, t - 0.78],
          [b, y - 3.5, t + 0.78],
          [b, y - 1, t + 0.78],
          [b, y - 1, t - 0.78],
          0x244f51,
        );
      }
    if (!tower) {
      box(x + 4, y, z - 2, 1.15, 3.7, 1.25, wall);
      return;
    }
    const a = x + 8.8;
    box(a, y - 23, z, 5, 34, 5, 0xffde99);
    box(a, y + 10.9, z, 5.8, 0.7, 5.8, 0xffefca);
    box(a, y + 5, z, 5.3, 0.48, 5.3, 0xffefca);
    for (const s of sides) {
      box(a + s * 1.02, y + 6.4, z, 1.31, 3.28, 5.09, 0x473e36);
      box(a, y + 6.4, z + s * 1.02, 5.09, 3.28, 1.31, 0x473e36);
    }
    roof(a, y + 11.6, 3, 3, 6);
    box(a, y + 17, z, 0.35, 2, 0.35, 0xffb338);
  }
  for (const s of sides) {
    // A clipped hedge at the wall, with irregular gaps between groups.
    for (let k = 0; k < 24; k++) {
      rnd();
      rnd();
      box(s * (89 + k * 9), -0.24, -613, 8.75, 1.55 + rnd(), 3, 0x547936);
      if (k % 2 === 0) tree(s * (89 + k * 9), -614, false, -0.12);
    }
    flush(false);
    // Only keep the farms beyond the A1 embankment.
    for (let i = 0; i < 16; i++) tree(s * (88 + rnd() * 8), -718 - i * 9, i % 3 === 0);
    for (let k = 0; k < 9; k++) {
      if (k === 4) flush(false);
      const x = s * (111 + 34 * k);
      villa(x, -768 - rnd() * 40, k === 5 && s === -1);
      for (let i = 0; i < 7; i++) tree(x + s * (i - 3) * 4.8, -718 - rnd() * 30, rnd() < 0.5);
      for (let i = 0; i < 3; i++) tree(x + s * (i * 4 + 11), -782 - rnd() * 42, false);
    }
    for (let i = 0; i < 24; i++) tree(s * (344 + rnd() * 37), -706 - rnd() * 49, rnd() < 0.58);
    flush(false);
  }
}
