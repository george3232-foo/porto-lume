import * as T from 'three';
import { Masonry } from './cityMesh';
import type { UnitKind } from './responseTypes';

const ink = 0x162333,
  navy = 0x173a51,
  blue = 0x1767a6,
  white = 0xfff3d8,
  glass = 0x305972,
  silver = 0xc4d5d3,
  gold = 0xffb338,
  orange = 0xfa5823,
  red = 0xd33126,
  teal = 0x14666a;
const sides = [-1, 1],
  { sin, cos, PI } = Math;
type Point = [number, number, number];
type RoadKind = Exclude<UnitKind, 'barrier' | 'coastguard' | 'helicopter'>;
// Half extents, tyre radius, axle stations, roof height and beacon station.
export const road = {
  patrol: { x: 0.9, z: 2.1, r: 0.32, axles: [-1.34, 1.34], roof: 1.5, bar: 0 },
  tactical: { x: 1.025, z: 2.45, r: 0.405, axles: [-1.55, 1.54], roof: 2.23, bar: -0.7 },
  ambulance: { x: 1.04, z: 2.7, r: 0.37, axles: [-1.76, 1.68], roof: 2.35, bar: -1.34 },
  fire: { x: 1.15, z: 3.2, r: 0.46, axles: [-2.04, 1.95], roof: 2.67, bar: -2.34 },
  tow: { x: 1.09, z: 2.95, r: 0.41, axles: [-1.89, 1.26, 2.18], roof: 2.34, bar: -1.56 },
};
const letters: Record<string, number[]> = {
  '0': [7, 5, 5, 5, 7],
  '1': [2, 6, 2, 2, 7],
  '2': [7, 1, 7, 4, 7],
  '3': [7, 1, 7, 1, 7],
  '4': [5, 5, 7, 1, 1],
  '5': [7, 4, 7, 1, 7],
  '6': [7, 4, 7, 5, 7],
  '7': [7, 1, 2, 2, 2],
  '8': [7, 5, 7, 5, 7],
  '9': [7, 5, 7, 1, 7],
  P: [7, 5, 7, 4, 4],
  L: [4, 4, 4, 4, 7],
  O: [7, 5, 5, 5, 7],
  I: [7, 2, 2, 2, 7],
  Z: [7, 1, 2, 4, 7],
  A: [2, 5, 7, 5, 5],
  V: [5, 5, 5, 5, 2],
  E: [7, 4, 6, 4, 7],
  F: [7, 4, 6, 4, 4],
  G: [7, 4, 5, 5, 7],
  C: [7, 4, 4, 4, 7],
};
class Coachwork extends Masonry {
  // Pixel lettering on either flank; combine adjacent strokes before emitting faces.
  name(text: string, x: number, y: number, z: number, h: number, color: number) {
    this.frame(x, z, x === 0 ? 0 : x > 0 ? 1 : 3);
    const u = h / 5;
    for (let i = 0; i < text.length; i++)
      letters[text[i]].forEach((bits, row) => {
        for (let j = 0; j < 3; j++)
          if (bits & (4 >> j)) {
            const start = j;
            while (j < 2 && bits & (2 >> j)) j++;
            this.panel(
              (4 * i + (start + j) / 2 + 1 - 2 * text.length) * u,
              y + (1.5 - row) * u,
              0,
              (j - start + 1) * u,
              u,
              color,
            );
          }
      });
    this.frame();
  }
  // Sections read from keel to roof. Front and rear widths may differ.
  shell(color: number, low: Section, high: Section) {
    const section = ([y, x, a, b, cut, rear = x]: Section): Point[] => [
      [x - cut, y, a],
      [-x + cut, y, a],
      [-x, y, a + cut],
      [-rear, y, b - cut],
      [-rear + cut, y, b],
      [rear - cut, y, b],
      [rear, y, b - cut],
      [x, y, a + cut],
    ];
    const lo = section(low),
      hi = section(high);
    for (let i = 0; i < 8; i++) {
      const j = (i + 1) % 8;
      this.face(color, lo[i], lo[j], hi[j], hi[i]);
      if (i > 0 && j) {
        this.face(color, hi[0], hi[i], hi[j]);
        this.face(color, lo[0], lo[j], lo[i]);
      }
    }
  }
  rod(c: number, a: Point, b: Point, r: number, end = r, n = 8) {
    const axis = new T.Vector3(...b).sub(new T.Vector3(...a)).normalize(),
      right = new T.Vector3(0, 1, 0);
    if (Math.abs(axis.y) > 0.9) right.set(1, 0, 0);
    right.cross(axis).normalize();
    const up = new T.Vector3().crossVectors(axis, right);
    const rim = (p: Point, radius: number) =>
      Array.from({ length: n }, (_, i) => {
        const t = (2 * PI * i) / n;
        return new T.Vector3(...p)
          .addScaledVector(right, radius * cos(t))
          .addScaledVector(up, radius * sin(t))
          .toArray() as Point;
      });
    const l = rim(a, r),
      h = rim(b, end);
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      this.face(c, l[i], l[j], h[j], h[i]);
      this.face(c, h[i], h[j], b);
      this.face(c, l[j], l[i], a);
    }
  }
}
type Section = [
  height: number,
  halfWidth: number,
  front: number,
  back: number,
  bevel: number,
  rearWidth?: number,
];

function chassis(m: Coachwork, k: RoadKind) {
  const { x, z, r, roof, bar, axles } = road[k],
    car = k === 'patrol',
    tactical = k === 'tactical',
    van = k === 'ambulance',
    fire = k === 'fire',
    tow = k === 'tow',
    color = car ? blue : tactical ? navy : van ? white : fire ? red : gold,
    stripe = van ? orange : tow ? teal : white,
    belt = car ? 0.93 : tactical ? 1.32 : fire ? 1.52 : 1.36,
    hood = car ? 0.98 : tactical ? 0.89 : fire ? 0.055 : 0.44,
    back = car ? 1.48 : tactical ? z - 0.06 : fire ? -1.04 : -0.59,
    front = -z + hood,
    top = front + (car ? 0.67 : tactical ? 0.42 : 0.32),
    rear = back - (car ? 0.52 : 0.055),
    pane = x - (car ? 0.19 : 0.105),
    base = x - 0.055;
  m.box(0, r * 0.63, 0, x * 1.46, r * 0.95, 2 * z - 0.28, ink);
  // Recess the sill between wheel arches.
  let start = -z + 0.1;
  for (const axle of [...axles, z + r - 0.065]) {
    const stop = axle - r * 1.09;
    if (stop > start) m.box(0, r * 0.87, (stop + start) / 2, 2 * x - 0.075, r * 1.24, stop - start, color);
    start = axle + r * 1.09;
  }
  m.shell(
    color,
    [r * 1.38, x - 0.04, -z + 0.075, z - 0.075, 0.14],
    [tow ? 0.92 : belt, x, -z + 0.04, z - 0.04, 0.12],
  );
  if (tow) m.box(0, 0.9, -1.73, 2 * x - 0.035, belt - 0.9, 2.3, color);
  m.shell(glass, [belt + 0.002, base, front, back, 0.13], [roof - 0.065, pane, top, rear, 0.1]);
  m.shell(color, [roof - 0.066, pane + 0.04, top - 0.045, rear + 0.045, 0.095], [roof, pane, top, rear, 0.11]);
  // Sky glint and a pair of wiper blades on the sloped windscreen.
  const wind = (x: number, t: number): Point => [
    x,
    belt + 0.002 + (roof - 0.067 - belt) * t,
    front + (top - front) * t - 0.009,
  ];
  m.face(
    0x456e86,
    wind(pane * 0.54, 0.08),
    wind(pane * 0.32, 0.08),
    wind(-pane * 0.32, 0.96),
    wind(-pane * 0.1, 0.96),
  );
  m.face(
    0x456e86,
    wind(pane * 0.67, 0.08),
    wind(pane * 0.61, 0.08),
    wind(-pane * 0.03, 0.96),
    wind(pane * 0.03, 0.96),
  );
  for (const s of sides) {
    m.rod(ink, wind(s * pane * 0.13, 0.07), wind(s * pane * 0.77, 0.11), 0.015);
    m.rod(ink, wind(s * pane * 0.12, 0.012), wind(s * pane * 0.51, 0.096), 0.013);
  }
  if (car || tactical) {
    // Porto Lume shield, with the gold harbour beacon on a dark field.
    m.deck(0, belt + 0.032, front - 0.49, 0.366, 0.341, navy);
    m.deck(0, belt + 0.035, front - 0.49, 0.067, 0.252, gold);
    m.deck(0, belt + 0.037, front - 0.54, 0.228, 0.06, gold);
    m.name('POLIZIA', 0, belt - 0.161, z - 0.019, 0.102, navy);
    m.box(0, belt - 0.076, z - 0.05, 0.362, 0.045, 0.053, ink);
    if (tactical) {
      m.box(0, belt, z - 0.051, 0.067, 0.856, 0.097, navy);
      for (let i = 0; i < 4; i++) m.box(0, belt + 0.171 + i * 0.179, z - 0.054, 1.756, 0.036, 0.087, ink);
    }
  }
  if (hood > 0.1) m.box(0, belt, -z + hood * 0.5, x * 1.58, 0.029, hood - 0.1, color);
  for (const s of sides) {
    for (const [a, b] of [
      [front + 0.1, top + 0.08],
      [back - 0.1, rear - 0.08],
      ...(car || tactical ? [[0.16, 0.16]] : []),
    ])
      m.rod(color, [s * (base - 0.025), belt, a], [s * (pane - 0.015), roof - 0.03, b], car ? 0.05 : 0.085);
    m.box(s * x, belt - 0.07, front + 0.31, 0.27, 0.06, 0.08, ink);
    m.box(s * (x + 0.1), belt - 0.035, front + 0.29, 0.146, car ? 0.12 : 0.265, 0.135, navy);
    m.box(s * (x + 0.1), belt - 0.025, front + 0.362, 0.108, car ? 0.072 : 0.204, 0.01, silver);
    const end = tow ? back : z - 0.2;
    m.box(s * (x - 0.012), belt - 0.322, (end - z + 0.2) / 2, 0.034, 0.291, end + z - 0.2, stripe);
    m.box(
      s * (x - 0.012),
      belt - 0.375,
      (end - z + 0.2) / 2,
      0.037,
      0.036,
      end + z - 0.2,
      tow ? gold : van ? teal : gold,
    );
    m.box(s * base, belt, (back + front) / 2, 0.038, 0.044, back - front - 0.25, ink);
    m.box(s * (x - 0.01), belt - 0.086, car ? -0.02 : front + 0.95, 0.05, 0.045, 0.206, ink);
    m.name(
      car ? 'POLIZIA' : tactical ? 'P04' : van ? '118' : fire ? '115' : 'VELA',
      s * (x + 0.009),
      belt - 0.212,
      car ? -0.12 : tactical ? -0.61 : front + 0.84,
      0.154,
      tow || van ? white : navy,
    );
    for (const a of axles) {
      m.rod(ink, [s * x * 0.63, r, a], [s * (x - 0.076), r, a], r * 0.991, r * 0.991, 16);
      for (let i = 0; i < 6; i++) {
        const edge = (j: number): Point => [
          s * (x - 0.046),
          r + 0.043 + r * 1.017 * sin((j * PI) / 6),
          a + r * 1.066 * cos((j * PI) / 6),
        ];
        m.rod(tactical ? ink : color, edge(i), edge(i + 1), 0.052);
      }
    }
    if (tactical) {
      m.box(s * (x - 0.062), belt, 1.26, 0.115, roof - belt - 0.037, 2.16, navy);
      m.box(s * x, 1.61, 1.29, 0.04, 0.34, 1.68, ink);
      for (let i = 0; i < 3; i++) m.box(s * (x + 0.022), 1.664, 0.75 + i * 0.54, 0.016, 0.19, 0.436, glass);
      m.name('POLIZIA', s * x, 2.02, 1.23, 0.215, white);
      m.box(s * x, 0.273, 0, 0.115, 0.086, 2.09, silver);
    }
    if (car) m.name('12', s * (x + 0.01), 0.762, 1.53, 0.145, blue);
    m.box(s * x * 0.7, belt - 0.242, -z + 0.055, x * 0.524, 0.21, 0.124, ink);
    m.box(s * x * 0.879, r * 1.14, z - 0.043, 0.164, 0.205, 0.09, ink);
    if (!tow) {
      m.box(s * x * 0.782, belt - 0.331, z - 0.025, 0.263, 0.19, 0.072, ink);
      m.box(s * x * 0.782, belt - 0.304, z + 0.013, 0.208, 0.041, 0.018, gold);
    }
    m.box(s * 0.45, roof, bar, 0.092, 0.069, 0.133, ink);
  }
  m.box(0, roof + 0.053, bar, 1.35, 0.053, 0.277, ink);
  m.box(0, roof + 0.106, bar, 1.26, 0.075, 0.208, silver);
  for (const sign of sides) {
    m.box(0, r * 0.85, sign * (z - 0.085), x * 1.92, 0.176, 0.19, ink);
    m.box(0, r * 0.92, sign * (z + 0.015), 0.416, 0.098, 0.02, white);
    m.box(0, r * 0.92 + 0.036, sign * (z + 0.027), 0.282, 0.031, 0.009, navy);
  }
  m.box(0, r * 1.4, -z + 0.04, x * 0.829, belt - r * 1.4 - 0.12, 0.126, ink);
  for (let j = 0; j < (car ? 2 : 4); j++)
    m.box(0, belt - 0.196 - j * 0.083, -z - 0.026, x * 0.77, 0.022, 0.018, silver);
  m.box(0, belt - 0.286, -z - 0.047, 0.107, 0.093, 0.029, gold);
  if (car || tactical) {
    m.box(0, belt - 0.237, z - 0.046, x * 1.59, 0.145, 0.041, white);
    m.rod(ink, [0.42, roof, bar + 0.39], [0.42, roof + 0.38, bar + 0.52], 0.018, 0.008);
    if (tactical) {
      for (const s of sides) m.box(s * 0.694, roof, -0.02, 0.076, 0.065, 3.6, ink);
      for (let i = 0; i < 4; i++) m.box(0, roof + 0.06, 0.21 + i * 0.51, 1.576, 0.051, 0.077, silver);
      for (const s of sides) m.box(s * 0.44, 0.36, -z - 0.07, 0.088, 0.61, 0.088, ink);
      m.box(0, 0.848, -z - 0.079, 1.355, 0.07, 0.097, ink);
    }
  }
}
function ambulance(m: Coachwork) {
  m.box(0, 1.32, 0.981, 2.06, 1.369, 3.282, white);
  m.shell(white, [2.68, 1.03, -0.66, 2.622, 0.08], [2.782, 0.94, -0.57, 2.55, 0.08]);
  m.box(0, 2.78, 1.21, 0.92, 0.113, 0.71, silver);
  m.box(0, 0.706, 2.604, 1.834, 1.864, 0.093, navy);
  m.box(0, 0.902, 2.654, 1.62, 1.501, 0.024, teal);
  m.box(0, 0.341, 2.712, 1.446, 0.071, 0.194, silver);
  m.box(0, 0.771, 2.669, 1.576, 0.156, 0.055, silver);
  m.box(0.363, 1.061, 2.661, 0.474, 0.367, 0.042, white);
  m.box(0.363, 1.102, 2.689, 0.093, 0.257, 0.03, orange);
  m.box(0.363, 1.184, 2.689, 0.257, 0.093, 0.03, orange);
  for (let i = 0; i < 3; i++) m.box(-0.326, 1.07 + 0.218 * i, 2.669, 0.625, 0.044, 0.051, silver);
  for (const s of sides) {
    m.box(1.036 * s, 2.428, 1, 0.018, 0.121, 3.174, teal);
    m.box(1.036 * s, 1.295, 1, 0.02, 0.126, 3.178, orange);
    m.name('118', 1.048 * s, 1.916, 1.743, 0.42, teal);
    for (let i = 0; i < 3; i++) {
      const a = (i * PI) / 3,
        y = 0.413 * sin(a),
        z = 0.413 * cos(a);
      m.rod(teal, [s * 1.036, 1.929 - y, 0.223 - z], [s * 1.036, 1.929 + y, 0.223 + z], 0.091);
    }
    m.rod(white, [s * 1.121, 1.637, 0.223], [s * 1.121, 2.22, 0.223], 0.022);
    m.box(0.985 * s, 2.545, 2.551, 0.125, 0.131, 0.131, orange);
  }
}
function fireEngine(m: Coachwork) {
  m.box(0, 1.43, 1.018, 2.284, 1.062, 4.228, red);
  m.box(0, 2.49, 1.012, 2.282, 0.06, 4.256, silver);
  m.name('115', 0, 0.871, 3.177, 0.226, white);
  m.box(0, 1.52, 3.142, 2.08, 0.794, 0.055, ink);
  for (const s of sides) {
    for (let j = 0; j < 3; j++) {
      const z = -0.371 + 1.361 * j;
      m.box(s * 1.144, 1.42, z, 0.032, 0.926, 1.234, silver);
      for (let i = 0; i < 6; i++) m.box(s * 1.162, 1.474 + 0.142 * i, z, 0.013, 0.018, 1.218, 0x79909a);
      m.box(s * 1.177, 1.499, z, 0.031, 0.058, 0.436, ink);
    }
    m.box(s * 1.147, 0.806, 0.944, 0.024, 0.105, 4.147, gold);
    m.box(s * 1.148, 2.351, 1, 0.022, 0.054, 4.17, white);
    m.box(0.59 + s * 0.225, 2.604, 0.579, 0.056, 0.12, 3.496, silver);
    m.box(0.744 * s, 1.547, 3.176, 0.041, 0.919, 0.054, silver);
    m.rod(red, [0.446 * s, 1.237, 3.153], [0.446 * s, 1.237, 3.209], 0.264, 0.264, 12);
    m.rod(gold, [0.446 * s, 1.237, 3.211], [0.446 * s, 1.237, 3.229], 0.144);
    m.rod(ink, [0.446 * s, 1.237, 3.229], [0.446 * s, 1.237, 3.246], 0.097);
    for (let j = 0; j < 3; j++)
      m.rod(
        j === 1 ? red : white,
        [s * (0.213 + 0.164 * j), 1.858, 3.162],
        [s * (0.213 + 0.164 * j), 1.858, 3.193],
        0.063,
      );
  }
  for (let j = 0; j < 11; j++) m.box(0.59, 2.643, -0.996 + j * 0.302, 0.435, 0.046, 0.052, navy);
  for (let i = 0; i < 3; i++) {
    const x = -0.919 + i * 0.146;
    m.rod(gold, [x, 2.564, -0.76], [x, 2.564, 2.15], 0.061);
    m.rod(ink, [x, 2.564, 2.074], [x, 2.564, 2.156], 0.071);
  }
  for (const z of [-0.892, 1.948]) m.box(0.59, 2.536, z, 0.518, 0.081, 0.082, ink);
  m.box(0, 2.54, -0.28, 0.42, 0.054, 0.42, red);
  m.rod(ink, [0, 2.551, 2.133], [0, 2.665, 0.397], 0.065);
  m.rod(ink, [0, 2.665, 0.397], [0, 2.607, -0.171], 0.065);
  m.ring(0, 2.536, 2.116, 0.098, 0.127, 0.098, gold);
  m.ring(0, 2.55, -0.28, 0.291, 0.133, 0.239, red);
  m.ring(0, 2.68, -0.28, 0.111, 0.24, 0.12, silver);
  // Twin hose reels behind the roll-up lockers, with contrasting flanges.
  for (const side of sides) {
    const x = 0.648 * side;
    m.rod(ink, [x - 0.234, 2.766, 2.66], [x + 0.234, 2.766, 2.66], 0.247);
    for (let j = 0; j < 5; j++)
      m.rod(gold, [x - 0.172 + 0.07 * j, 2.766, 2.66], [x - 0.109 + 0.07 * j, 2.766, 2.66], 0.254, 0.254, 12);
    for (const end of sides)
      m.rod(red, [x + 0.178 * end, 2.766, 2.66], [x + 0.218 * end, 2.766, 2.66], 0.289, 0.289, 12);
  }
}
function recovery(m: Coachwork) {
  m.box(0, 0.91, 1.129, 2.14, 0.129, 3.509, navy);
  for (const s of sides) {
    m.box(0.837 * s, 1.028, 0.07, 0.442, 0.49, 1.099, teal);
    m.box(0.837 * s, 1.518, 0.07, 0.464, 0.056, 1.111, silver);
    m.box(0.884 * s, 1.024, -0.423, 0.104, 1.144, 0.107, ink);
    for (let i = 0; i < 6; i++)
      m.rod(
        i % 2 ? gold : ink,
        [s * 1.05, 0.641, 0.757 + i * 0.337],
        [s * 1.05, 0.87, 0.953 + i * 0.337],
        0.068,
      );
    m.rod(gold, [s * 0.61, 1.029, -0.381], [0, 1.739, 0.57], 0.081);
  }
  m.box(0, 2.069, -0.418, 1.84, 0.111, 0.11, teal);
  m.name('07', 0, 0.737, 2.933, 0.19, teal);
  m.ring(0, 1.023, 0.565, 0.413, 0.278, 0.402, teal);
  m.ring(0, 1.293, 0.565, 0.142, 0.444, 0.112, ink);
}
function barricade(m: Coachwork) {
  for (const s of sides) {
    m.box(s * 1.519, 0, 0, 0.26, 0.104, 0.587, ink);
    m.box(s * 1.519, 0.104, 0, 0.106, 0.988, 0.097, navy);
    m.ring(s * 1.519, 1.091, 0, 0.117, 0.068, 0.116, ink);
    m.box(s * 1.55, 0.202, 0, 0.212, 0.128, 0.242, gold);
  }
  m.box(0, 0.403, 0, 3.8, 0.642, 0.168, navy);
  m.box(0, 0.461, 0, 3.74, 0.521, 0.186, white);
  for (const s of sides) {
    m.frame(0, 0, s < 0 ? 2 : 0);
    for (let j = -5; j < 6; j++) {
      const x = j * 0.32,
        d = Math.sign(x) * 0.17;
      if (j)
        m.face(
          orange,
          [x - 0.08, 0.469, 0.096],
          [x + 0.08, 0.469, 0.096],
          [x + d + 0.08, 0.974, 0.096],
          [x + d - 0.08, 0.974, 0.096],
        );
    }
    m.panel(0, 0.485, 0.097, 0.417, 0.473, blue);
    m.panel(0, 0.696, 0.099, 0.298, 0.072, white);
  }
  m.frame();
}
function helicopter(m: Coachwork) {
  m.shell(navy, [0, 0.54, -1.845, 1.422, 0.311], [0.44, 1.031, -2.742, 1.996, 0.562]);
  m.shell(white, [0.441, 1.031, -2.742, 1.996, 0.562], [0.765, 1.11, -2.784, 1.843, 0.614]);
  m.shell(glass, [0.766, 1.11, -2.784, 1.843, 0.614], [1.795, 0.859, -1.728, 1.455, 0.452]);
  m.shell(blue, [1.796, 0.859, -1.728, 1.455, 0.452], [2.059, 0.699, -1.404, 1.326, 0.312]);
  m.rod(navy, [0, 0.711, -2.785], [0, 1.834, -1.708], 0.051);
  m.rod(blue, [0, 0.98, 1.322], [0, 1.96, 6.659], 0.621, 0.156);
  m.rod(white, [0, 1.621, 4.833], [0, 1.788, 5.743], 0.328, 0.25);
  m.rod(gold, [0, 1.72, 5.352], [0, 1.758, 5.544], 0.295, 0.272);
  m.rod(navy, [0, 1.778, 6.026], [0, 3.114, 6.742], 0.346, 0.161, 5);
  m.box(0, 1.731, 5.74, 2.435, 0.082, 0.449, blue);
  m.ring(0, 2.048, 0, 0.283, 0.369, 0.231, ink);
  m.ring(0, 2.407, 0, 0.097, 0.316, 0.099, silver);
  m.rod(silver, [-0.471, 2.201, 6.322], [0.482, 2.201, 6.322], 0.092);
  m.rod(ink, [0, 0.173, -1.838], [0, -0.149, -1.838], 0.169);
  for (const s of sides) {
    m.rod(ink, [s * 1.11, -0.492, -1.721], [s * 1.11, -0.492, 1.638], 0.066);
    m.rod(ink, [s * 1.11, -0.492, -1.721], [s * 1.11, -0.258, -2.015], 0.064);
    for (const a of [-1, 0.942]) m.rod(silver, [s * 0.543, 0.122, a], [s * 1.11, -0.49, a], 0.062);
    for (const z of [-1.014, 0.18, 1.05]) m.rod(blue, [s * 1.117, 0.728, z], [s * 0.85, 1.887, z], 0.062);
    m.rod(navy, [s * 0.452, 2.026, -0.665], [s * 0.452, 2.026, 1.365], 0.247, 0.203);
    m.rod(ink, [s * 0.452, 2.029, 1.352], [s * 0.452, 2.029, 1.54], 0.155);
    m.name('PL04', s * 1.11, 0.599, -0.427, 0.207, navy);
    m.box(s * 1.126, 1.686, 5.741, 0.152, 0.145, 0.456, gold);
    m.box(s * 1.126, 1.83, 5.741, 0.127, 0.04, 0.171, navy);
  }
}
function launch(m: Coachwork) {
  m.shell(navy, [-0.471, 0.082, -3.367, 3.358, 0.073, 0.889], [0.36, 0.238, -4.504, 3.523, 0.168, 1.291]);
  m.shell(white, [0.364, 0.238, -4.504, 3.523, 0.168, 1.291], [0.754, 0.329, -4.525, 3.613, 0.214, 1.427]);
  m.shell(ink, [0.755, 0.357, -4.57, 3.644, 0.224, 1.461], [0.873, 0.358, -4.575, 3.644, 0.225, 1.466]);
  m.shell(white, [0.875, 0.337, -4.506, 3.586, 0.215, 1.411], [0.93, 0.337, -4.506, 3.586, 0.215, 1.411]);
  m.shell(white, [0.921, 0.6, -1.688, 1.809, 0.161, 0.956], [1.597, 0.686, -1.568, 1.667, 0.157, 0.981]);
  m.shell(glass, [1.599, 0.657, -1.527, 1.554, 0.14, 0.952], [2.339, 0.665, -1.679, 1.419, 0.16, 0.845]);
  m.box(0, 2.33, -0.115, 1.872, 0.112, 3.355, orange);
  m.box(0, 2.44, 0.645, 0.12, 1.144, 0.138, navy);
  m.box(0, 3.474, 0.645, 1.339, 0.126, 0.166, white);
  m.ring(0, 2.439, -0.42, 0.32, 0.205, 0.266, silver);
  m.rod(white, [0, 1.585, -1.537], [0, 2.359, -1.703], 0.042);
  for (const s of sides) {
    m.box(s * 0.917, 1.099, 1.048, 0.09, 0.346, 0.719, white);
    m.name('CG05', s * 0.968, 1.277, 1.048, 0.193, blue);
    m.rod(white, [s * 0.795, 1.586, -0.026], [s * 0.765, 2.359, -0.026], 0.068);
    m.box(s * 0.535, 0.004, 3.761, 0.547, 1.17, 0.532, navy);
    m.box(s * 0.535, 0.876, 3.774, 0.556, 0.079, 0.537, orange);
    m.rod(orange, [s * 0.748, 0.366, -0.939], [s * 0.856, 0.75, -0.829], 0.136);
    m.rod(silver, [s * 0.492, 1.016, 1.691], [s * 0.492, 1.016, 2.241], 0.114);
    m.box(0.492 * s, 0.93, 2.315, 0.378, 0.319, 0.436, navy);
    const rail: Point[] = [
      [s * 0.25, 1.404, -4.19],
      [s * 0.63, 1.367, -2.137],
      [s * 1.119, 1.349, 1.86],
      [s * 1.267, 1.328, 3.242],
    ];
    rail.forEach(([x, y, z], i) => {
      m.rod(silver, [x, 0.917, z], [x, y, z], 0.029);
      if (i) m.rod(silver, rail[i - 1], rail[i], 0.031);
    });
    for (let j = 0; j < 12; j++) {
      const p = (i: number): Point => [
        s * 1.123,
        1.245 + 0.268 * cos((i * PI) / 6),
        2.174 + 0.268 * sin((i * PI) / 6),
      ];
      m.rod(j % 3 ? orange : white, p(j), p(j + 1), 0.077);
    }
  }
}
export type Assembly = UnitKind | 'wheel' | 'rotor' | 'door' | 'hook';
export function modelKit(material: T.Material) {
  const m = new Coachwork();
  return (part: Assembly) => {
    switch (part) {
      case 'barrier':
        barricade(m);
        break;
      case 'coastguard':
        launch(m);
        break;
      case 'helicopter':
        helicopter(m);
        break;
      case 'wheel': {
        m.rod(ink, [-0.312, 0, 0], [0.255, 0, 0], 1, 1, 16);
        m.rod(0x26333c, [0.253, 0, 0], [0.322, 0, 0], 1, 0.89, 16);
        m.rod(silver, [0.321, 0, 0], [0.342, 0, 0], 0.64, 0.598, 12);
        m.rod(navy, [0.341, 0, 0], [0.354, 0, 0], 0.508, 0.508, 12);
        for (let i = 0; i < 6; i++)
          m.rod(
            silver,
            [0.355, 0, 0],
            [0.355, 0.537 * cos((i * PI) / 3), 0.537 * sin((i * PI) / 3)],
            0.109,
            0.061,
            4,
          );
        m.rod(gold, [0.351, 0, 0], [0.423, 0, 0], 0.209, 0.171);
        break;
      }
      case 'rotor': {
        for (const s of sides) {
          m.box(2.34 * s, -0.033, 0, 4.665, 0.066, 0.201, ink);
          m.box(4.866 * s, -0.035, 0, 0.392, 0.07, 0.21, gold);
          m.box(0, -0.041, 2.34 * s, 0.201, 0.066, 4.665, ink);
          m.box(0, -0.042, 4.866 * s, 0.21, 0.07, 0.392, gold);
        }
        m.ring(0, -0.084, 0, 0.267, 0.207, 0.202, silver);
        break;
      }
      case 'door': {
        m.box(0.439, 0, 0, 0.871, 1.823, 0.081, white);
        for (const s of sides) {
          m.box(0.439, 0.908, s * 0.045, 0.689, 0.679, 0.021, navy);
          m.box(0.439, 0.954, s * 0.057, 0.598, 0.59, 0.016, glass);
          m.box(0.439, 0.294, s * 0.042, 0.87, 0.185, 0.014, orange);
          m.box(0.439, 0.475, s * 0.042, 0.87, 0.048, 0.014, teal);
          m.box(0.774, 0.727, s * 0.046, 0.054, 0.162, 0.036, ink);
        }
        break;
      }
      case 'hook': {
        m.rod(ink, [0, 0, 0], [0, -0.21, 0], 0.087, 0.102);
        for (let i = 0; i < 5; i++) {
          const p = (j: number): Point => [
            0.147 - 0.147 * cos((j * PI) / 4),
            -0.201 - 0.147 * sin((j * PI) / 4),
            0,
          ];
          m.rod(gold, p(i), p(i + 1), 0.052);
        }
        break;
      }
      default:
        chassis(m, part);
        if (part === 'fire') fireEngine(m);
        if (part === 'ambulance') ambulance(m);
        if (part === 'tow') recovery(m);
    }
    return m.mesh(material).geometry;
  };
}
