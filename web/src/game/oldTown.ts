import { shell } from './shells';
import type { StreetBlock } from './streetLayout';
import type { World } from './layout';
import type { Block } from './region';
import type { Masonry } from './cityMesh';
import { dial, storefront, enamel, label, roof, stone, windowArt } from './cityPaint';

const cream = 0xffedc2,
  white = 0xffffff,
  sand = 0xdab78b,
  ink = 0x173a51,
  green = 0x205755,
  gold = 0xffb338,
  clay = 0xbd5440,
  umber = 0x803d31;
const stucco = [0xe38a63, 0xeeb45a, 0x95b49a, 0xffd492, 0xca6954, 0xf4ab88, 0xffe3ac, 0x87b4b1];
const dx = [0, 1, 0, -1],
  dz = [1, 0, -1, 0];
type Point = [number, number, number];
// Centre, footprint, upper storeys, plaster, entrance (S/E/N/W), atlas sign, loggia.
type House = [number, number, number, number, number, number, number, number, boolean?];
// Plot the alleys explicitly: paired houses can share a laundry line, and the
// central cut through the southern row frames the clock from Via Marina.
const streets: House[][] = [
  [
    [-27, 0, 17, 31, 2, 2, 3, 24],
    [-6, 9, 17, 13, 3, 0, 0, 19],
    [17, 9, 21, 13, 2, 3, 0, 1],
    [-5, -9, 19, 13, 2, 6, 2, 20],
    [22, -9, 27, 13, 3, 4, 2, 7],
  ],
  [
    [-26, 8, 19, 15, 2, 1, 0, 8],
    [-26, -10, 19, 11, 3, 5, 3, 16],
    [0, -10, 26, 11, 2, 4, 0, 26, true],
    [26, -8, 18, 15, 3, 2, 2, 29],
    [26, 10, 18, 11, 2, 6, 1, 14],
  ],
  [
    [-10, 0, 13, 31, 3, 4, 3, 9],
    [9, 8, 15, 15, 2, 3, 0, 1],
    [9, -10, 15, 11, 3, 7, 2, 15],
  ],
  [
    [0, 9, 28, 13, 2, 5, 0, 18],
    [-7.5, -9, 11, 13, 3, 2, 3, 6],
    [8, -9, 12, 13, 2, 1, 2, 20],
  ],
  [
    [-13, 9, 17, 13, 2, 1, 0, 25],
    [13, 9, 17, 13, 3, 4, 0, 30],
    [-13, -9, 17, 13, 3, 2, 1, 8, true],
    [13, -9, 17, 13, 2, 6, 2, 3],
  ],
  [
    [-9, 0, 11, 31, 2, 6, 3, 13],
    [7, -9, 15, 13, 3, 0, 2, 21],
    [7, 9, 15, 13, 2, 2, 0, 24],
  ],
  [
    [-8, 8, 15, 15, 3, 1, 0, 22],
    [10, 8, 11, 15, 2, 5, 1, 4],
    [0, -10, 31, 11, 2, 4, 0, 28, true],
  ],
  [
    [-27, 0, 17, 31, 3, 7, 3, 11],
    [-6, -9, 16, 13, 2, 0, 2, 9],
    [21, -9, 29, 13, 2, 1, 2, 17],
    [25, 9, 21, 13, 3, 2, 0, 20],
    [-2, 10, 23, 11, 2, 6, 0, 12],
  ],
  [
    [-25, -9, 21, 13, 2, 4, 2, 1],
    [0, -9, 20, 13, 3, 6, 2, 14],
    [25, -9, 21, 13, 2, 2, 1, 16],
    [-24, 9, 23, 13, 3, 3, 0, 3],
    [11, 9, 38, 13, 2, 0, 0, 19],
  ],
  [
    [-24, -9, 23, 13, 2, 6, 2, 15],
    [-24, 9, 23, 13, 3, 0, 3, 11],
    [3, -9, 22, 13, 3, 3, 2, 4],
    [27, 0, 17, 31, 2, 2, 1, 29],
    [3, 9, 22, 13, 2, 4, 0, 17],
  ],
  [
    [-28, 0, 15, 31, 3, 4, 1, 21, true],
    [28, 0, 15, 31, 2, 3, 3, 25, true],
    [0, 10, 29, 11, 2, 2, 0, 7],
    [0, -11, 28, 9, 3, 0, 2, 8],
  ],
  [
    [0, -8, 33, 15, 3, 1, 2, 13],
    [-10, 10, 13, 11, 2, 7, 3, 14],
    [9, 10, 15, 11, 2, 4, 0, 24],
  ],
  [
    [-7.5, 0, 11, 31, 2, 3, 3, 1],
    [8, 9, 12, 13, 3, 0, 0, 9],
    [8, -9, 12, 13, 2, 2, 2, 20],
  ],
  [
    [-16.5, 0, 10, 31, 3, 4, 1, 25, true],
    [16.5, 0, 10, 31, 2, 1, 3, 21, true],
  ],
  [
    [0, -10, 29, 11, 3, 5, 0, 27, true],
    [-8, 10, 13, 11, 2, 2, 0, 15],
    [9, 10, 11, 11, 3, 3, 1, 4],
  ],
  [
    [-9, -9, 13, 13, 3, 0, 2, 17],
    [-9, 9, 13, 13, 2, 6, 0, 8],
    [9, 0, 13, 31, 3, 7, 1, 11],
  ],
  [
    [-27, 0, 17, 31, 2, 1, 1, 28, true],
    [27, 0, 17, 31, 3, 0, 3, 19, true],
    [0, -10, 27, 11, 2, 6, 2, 29],
    [0, 10, 26, 11, 2, 4, 0, 18],
  ],
  [
    [-26, -9, 19, 13, 3, 2, 2, 4],
    [-26, 9, 19, 13, 2, 6, 0, 15],
    [0, -10, 24, 11, 2, 4, 0, 13, true],
    [26, 0, 19, 31, 3, 1, 1, 7],
    [0, 10, 24, 11, 3, 5, 0, 30],
  ],
];

export function buildOldTown(w: World, b: Block, m: Masonry, fine: Masonry, street: StreetBlock) {
  const lot = b.i + 9 * b.j;
  function frame(x = 0, z = 0, s = 0) {
    m.frame(x, z, s);
    fine.frame(x, z, s);
  }
  function solid(x: number, z: number, width: number, depth: number, h: number, y = 0) {
    w.box(b.x + x, b.z + z, width, depth, y, h);
  }
  // Piecewise elliptical soffit, with a contrasting voussoir course on the street face.
  function arch(x: number, y: number, r: number, rise: number, top: number, z: number, depth: number) {
    const at = (i: number, d: number): Point => [
      x - r * Math.cos((i * Math.PI) / 10),
      y + rise * Math.sin((i * Math.PI) / 10),
      d,
    ];
    for (let i = 0; i < 10; i++) {
      const a = at(i, z),
        c = at(i + 1, z),
        p = at(i, z - depth),
        q = at(i + 1, z - depth);
      m.face(sand, a, c, [c[0], top, z], [a[0], top, z]);
      m.face(sand, q, p, [p[0], top, p[2]], [q[0], top, q[2]]);
      m.face(0xb68665, a, p, q, c);
      fine.face(
        i % 2 ? cream : 0xf4d4a4,
        [a[0], a[1], z + 0.02],
        [c[0], c[1], z + 0.02],
        [c[0], c[1] + 0.24, z + 0.02],
        [a[0], a[1] + 0.24, z + 0.02],
      );
    }
    fine.box(x, y + rise - 0.09, z + 0.03, 0.29, 0.42, 0.12, cream);
  }
  function gallery(x: number, z: number, s: number, span: number) {
    const bays = Math.round(span / 4),
      pitch = (span - 0.7) / bays;
    const collider = (u: number, v: number, width: number, d: number, h: number, y = 0) =>
      solid(x + u * dz[s] + v * dx[s], z - u * dx[s] + v * dz[s], s % 2 ? d : width, s % 2 ? width : d, h, y);
    collider(0, 1.45, span, 2.9, 4.32, 4);
    m.box(0, 3.99, 1.45, span, 0.23, 2.9, cream);
    m.box(0, 4.22, 1.45, span + 0.12, 0.1, 3, clay);
    for (let i = 0; i <= bays; i++) {
      const u = (i - bays / 2) * pitch;
      collider(u, 2.5, 0.69, 0.69, 4);
      m.box(u, 0.12, 2.5, 0.68, 0.38, 0.68, sand);
      m.box(u, 0.5, 2.5, 0.47, 3.5, 0.47, cream);
      m.box(u, 2.33, 2.5, 0.69, 0.18, 0.67, cream);
      fine.box(u, 2.22, 2.5, 0.56, 0.11, 0.56, sand);
      if (i === bays) break;
      arch(u + pitch / 2, 2.51, (pitch - 0.47) / 2, 1.12, 4, 2.735, 0.47);
      fine.box(u + pitch / 2, 3.6, 1.35, 0.05, 0.4, 0.05, ink);
      fine.box(u + pitch / 2, 3.32, 1.35, 0.23, 0.28, 0.23, gold);
      fine.box(u + pitch / 2, 3.6, 1.35, 0.32, 0.06, 0.32, ink);
      fine.deck(u + pitch / 2, 0.133, 1.32, pitch - 0.1, 1.8, white, stone);
    }
  }
  function awning(x: number, width: number, color: number) {
    for (let i = 0; i < 9; i++) {
      const a = x + (i / 9 - 0.5) * width,
        c = a + width / 9,
        col = i % 2 ? cream : color;
      const p: Point = [a, 2.62, 1.22],
        q: Point = [c, 2.62, 1.22],
        r: Point = [c, 3.14, 0.045],
        t: Point = [a, 3.14, 0.045];
      m.face(col, p, q, r, t);
      fine.face(col, t, r, q, p);
      m.panel((a + c) / 2, 2.43, 1.22, width / 9, 0.19, col);
      fine.face(col, [a, 2.43, 1.22], [(a + c) / 2, 2.33, 1.22], [c, 2.43, 1.22]);
    }
  }
  function balcony(x: number, y: number) {
    m.box(x, y, 0.41, 2.52, 0.15, 0.9, cream);
    fine.box(x, y + 0.98, 0.83, 2.52, 0.07, 0.07, ink);
    for (const k of [-1, 1]) {
      fine.box(x + k * 1.22, y + 0.98, 0.41, 0.07, 0.07, 0.82, ink);
      fine.box(x + k * 0.87, y - 0.24, 0.22, 0.16, 0.24, 0.46, sand);
    }
    for (let i = -6; i <= 6; i++) fine.panel(x + i * 0.202, y + 0.15, 0.84, 0.04, 0.83, ink);
    fine.box(x, y + 0.62, 0.95, 1.19, 0.21, 0.25, clay);
    fine.box(x, y + 0.83, 0.95, 1.27, 0.16, 0.32, 0x568446);
    for (let i = -2; i <= 2; i++)
      fine.panel(x + i * 0.23, y + 0.88 + 0.05 * (i % 2), 1.12, 0.14, 0.14, i % 2 ? 0xf74842 : 0xffc5a8);
  }
  function house([x, z, width, depth, levels, tint, front, shop, arcade]: House) {
    const h = 4.38 + levels * 3.13;
    const open = lot === 4 && front === 0;
    // Keep the original shutter pattern upstairs when the shop changes tenants.
    const retail = open && x < 0 ? 9 : shop;
    frame();
    if (open) {
      shell(m, solid, x, z, width, depth, h, stucco[tint]);
      solid(x, z, width + 0.61, depth + 0.61, h + 0.19, h);
    } else {
      solid(x, z, width + 0.16, depth + 0.16, h + 0.2);
      m.box(x, 0.12, z, width, h - 0.12, depth, stucco[tint]);
    }
    frame(x, z);
    m.box(0, 4, 0, width + 0.22, 0.19, depth + 0.22, cream);
    m.box(0, h - 0.31, 0, width + 0.28, 0.31, depth + 0.28, sand);
    m.box(0, h, 0, width + 0.61, 0.19, depth + 0.61, cream);
    frame(x, z, width >= depth ? 0 : 1);
    const a = Math.max(width, depth) / 2 + 0.32,
      d = Math.min(width, depth) / 2 + 0.32,
      ridge = a - 0.77 * d,
      e = h + 0.19,
      peak = e + d * 0.36;
    for (const k of [-1, 1]) {
      m.face(white, [-k * a, e, k * d], [k * a, e, k * d], [k * ridge, peak, 0], [-k * ridge, peak, 0], roof);
      m.face(white, [k * a, e, k * d], [k * a, e, -k * d], [k * ridge, peak, 0], undefined, roof);
    }
    m.box(0, peak - 0.06, 0, ridge * 2 + 0.12, 0.17, 0.21, clay);
    m.box(a * 0.54, e, d * 0.52, 0.58, peak - e + 0.52, 0.62, umber);
    m.box(a * 0.54, peak + 0.52, d * 0.52, 0.77, 0.15, 0.79, sand);
    for (let s = 0; s < 4; s++) {
      const span = s % 2 ? depth : width,
        cx = x + (dx[s] * width) / 2,
        cz = z + (dz[s] * depth) / 2;
      frame(cx, cz, s);
      const n = Math.max(3, Math.floor(span / 3.22)),
        pitch = span / n,
        main = s === front,
        door = Math.floor(n / 2),
        shade = (tint + lot) % 4;
      if (open && main) {
        const run = span / 2 - 1.02;
        for (const k of [-1, 1]) m.panel(k * (1.02 + run / 2), 0.12, 0.012, run, 0.65, white, stone);
      } else m.panel(0, 0.12, 0.012, span, 0.65, white, stone);
      for (const k of [-1, 1]) {
        const u = k * (span / 2 - 0.19);
        m.panel(u, 0.12, 0.025, 0.38, h - 0.45, sand);
        for (let j = 0; j < 8; j++) fine.panel(u, 0.15 + j * 0.48, 0.04, 0.375, 0.43, cream);
      }
      for (let i = 0; i < n; i++) {
        const u = (i + 0.5 - n / 2) * pitch,
          seed = i + 3 * s + shop + lot;
        if (i === door && (s + front) % 2 === 0) {
          street.bay(cx, cz, s, u, pitch, 'door');
          if (!(open && main)) {
            m.panel(u, 0.12, 0.035, 2.03, 3, cream);
            m.panel(u, 0.12, 0.052, 1.7, 2.84, ink);
            for (const k of [-1, 1]) {
              fine.panel(u + k * 0.41, 0.17, 0.069, 0.78, 2.31, shade % 2 ? umber : green);
              for (const y of [0.34, 1.37]) {
                fine.panel(u + k * 0.41, y, 0.08, 0.61, 0.92, ink);
                fine.panel(u + k * 0.41, y + 0.05, 0.095, 0.52, 0.82, shade % 2 ? umber : green);
              }
              fine.box(u + k * 0.11, 1.06, 0.12, 0.06, 0.25, 0.09, gold);
            }
            fine.panel(u, 2.55, 0.068, 1.53, 0.32, 0x7199a5);
          }
          fine.box(u, 3, 0.08, 2.18, 0.14, 0.29, cream);
        } else if (main) {
          m.panel(u, 0.35, 0.04, pitch - 0.67, 2.53, white, storefront(retail, i));
          fine.box(u, 0.27, 0.09, pitch - 0.59, 0.13, 0.27, cream);
          if (!arcade) awning(u, pitch - 0.5, enamel[retail % 8]);
        } else {
          street.bay(cx, cz, s, u, pitch, 'window', seed % 6 === 0);
          m.panel(u, 0.96, 0.04, 1.58, 1.98, white, windowArt(4 + shade));
          fine.box(u, 0.84, 0.07, 1.79, 0.13, 0.26, cream);
          fine.panel(u, 2.99, 0.048, 1.8, 0.15, cream);
        }
        for (let j = 0; j < levels; j++) {
          const y = 4.38 + j * 3.13,
            rail = j === 0 && ((main && i === door) || (!main && seed % 6 === 0)),
            closed = !rail && (seed + j * 3) % 5 === 0;
          m.panel(
            u,
            y + (rail ? 0.15 : 0.54),
            0.04,
            1.4,
            rail ? 2.36 : 1.97,
            white,
            windowArt(closed ? 4 + shade : (seed + j) % 4),
          );
          if (!closed)
            for (const k of [-1, 1])
              m.panel(u + k * 0.96, y + 0.54, 0.064, 0.48, 1.97, white, windowArt(4 + shade));
          if (rail) balcony(u, y);
          else fine.panel(u, y + 0.42, 0.075, 1.7, 0.13, cream);
          if (j === 0) {
            fine.panel(u, y + 2.55, 0.055, 1.84, 0.13, cream);
            if (tint % 2)
              fine.face(cream, [u - 0.9, y + 2.68, 0.055], [u + 0.9, y + 2.68, 0.055], [u, y + 2.98, 0.055]);
          }
        }
      }
      if (main) {
        m.panel(0, 3.2, 0.063, 4.48, 0.75, white, label(retail));
        if (arcade) gallery(cx, cz, s, span);
      }
    }
  }
  // A four-sided campanile. The clock is low enough to read through the
  // southern street; the bronze bell hangs inside an open lantern above it.
  function tower() {
    frame(0, -10);
    solid(0, -10, 8.5, 8.5, 20);
    m.box(0, 0.12, 0, 8.4, 5.73, 8.4, sand);
    m.box(0, 5.85, 0, 7.6, 13.95, 7.6, clay);
    for (const y of [5.71, 6.12, 12.43, 19.22, 19.7, 25.48]) {
      const size = y < 6 ? 8.88 : y === 12.43 ? 7.99 : 8.36;
      m.box(0, y, 0, size, 0.31, size, cream);
    }
    for (let s = 0; s < 4; s++) {
      frame(0, -10, s);
      m.panel(0, 0.14, 4.22, 7.85, 5.46, white, stone);
      m.panel(0, 0.14, 4.24, 3.72, 4.28, umber);
      m.panel(0, 0.14, 4.26, 3.24, 4.08, ink);
      for (const k of [-1, 1]) {
        if (k === 1) m.box(3.48, 6.43, 3.48, 0.84, 12.79, 0.84, sand);
        m.panel(k * 0.78, 0.18, 4.29, 1.5, 3.4, green);
        for (const y of [0.41, 1.99]) {
          fine.panel(k * 0.78, y, 4.32, 1.17, 1.37, ink);
          fine.panel(k * 0.78, y + 0.07, 4.34, 1.04, 1.23, green);
        }
        fine.box(k * 0.22, 1.52, 4.42, 0.1, 0.43, 0.19, gold);
        m.box(k * 1.96, 0.12, 4.39, 0.45, 4.13, 0.48, cream);
        m.box(k * 1.96, 3.86, 4.4, 0.67, 0.28, 0.65, sand);
      }
      m.box(0, 4.25, 4.4, 4.98, 0.24, 0.72, cream);
      m.panel(0, 4.58, 4.28, 4.79, 0.87, white, label(10));
      for (let i = -1; i <= 1; i++) {
        m.panel(i * 1.84, 7.49, 3.84, 1.39, 3.52, white, windowArt(1));
        m.box(i * 1.84, 7.28, 3.92, 1.56, 0.21, 0.37, cream);
        m.face(cream, [i * 1.84 - 0.8, 11.03, 3.86], [i * 1.84 + 0.8, 11.03, 3.86], [i * 1.84, 11.69, 3.86]);
      }
      m.panel(0, 13.03, 3.84, 5.91, 5.91, ink);
      m.panel(0, 13.15, 3.86, 5.67, 5.67, gold);
      m.panel(0, 13.24, 3.88, 5.49, 5.49, white, dial);
      m.box(3.22, 20.01, 3.22, 0.84, 5.47, 0.84, cream);
      m.box(3.22, 22.62, 3.22, 1.09, 0.28, 1.09, sand);
      arch(0, 22.9, 2.8, 2.08, 25.48, 3.64, 0.84);
      m.face(0x34857d, [-4.21, 25.79, 4.21], [4.21, 25.79, 4.21], [0, 31.24, 0]);
      m.face(gold, [-4.21, 25.79, 4.21], [-4.02, 25.79, 4.21], [0, 31.24, 0.014]);
    }
    frame(0, -10);
    m.box(0, 23.94, 0, 0.34, 1.54, 0.34, ink);
    m.ring(0, 21.6, 0, 1.48, 0.59, 0.99, 0xaa6329, 12);
    m.ring(0, 22.19, 0, 0.99, 1.43, 0.72, 0xcd893a, 12);
    m.ring(0, 23.62, 0, 0.72, 0.37, 0.36, gold, 12);
    m.ring(0, 21.47, 0, 1.48, 0.14, 1.48, gold, 12);
    m.ring(0, 21.08, 0, 0.26, 0.55, 0.24, ink);
    m.ring(0, 30.93, 0, 0.41, 0.5, 0.48, gold);
    m.ring(0, 31.43, 0, 0.48, 0.58, 0.09, gold);
    m.ring(0, 32.01, 0, 0.08, 1.31, 0.08, umber);
    m.face(clay, [0, 32.25, 0], [1.65, 32.97, 0], [0, 33.28, 0]);
    m.face(clay, [0, 33.28, 0], [1.65, 32.97, 0], [0, 32.25, 0]);
  }
  function stall(x: number, z: number, s: number, col: number) {
    frame(x, z, s);
    solid(x, z, 1.8, 3.6, 2.93);
    m.box(0, 0.12, 0, 3.44, 0.77, 1.72, umber);
    m.box(0, 0.89, 0, 3.6, 0.12, 1.8, sand);
    for (const k of [-1, 1]) {
      for (const u of [-1.61, 1.61]) m.box(u, 1.01, k * 0.75, 0.09, 1.54, 0.09, umber);
      for (let i = 0; i < 11; i++) {
        const a = (i - 5.5) * 0.36,
          c = a + 0.36,
          color = i % 2 ? cream : col;
        const p: Point = [k * a, 2.39, k * 1.14],
          q: Point = [k * c, 2.39, k * 1.14],
          r: Point = [k * c, 2.93, 0],
          t: Point = [k * a, 2.93, 0];
        m.face(color, p, q, r, t);
        fine.face(color, t, r, q, p);
        fine.frame(x, z, (s + (k === 1 ? 0 : 2)) % 4);
        fine.panel((a + c) / 2, 2.17, 1.14, 0.36, 0.22, color);
        fine.panel((a + c) / 2, 0.2, 0.87, 0.35, 0.63, color);
        fine.frame(x, z, s);
      }
    }
    for (let i = -1; i <= 1; i++) {
      m.box(i * 1.11, 1.01, 0, 1.07, 0.17, 1.51, 0xc68a54);
      for (let j = -1; j <= 1; j++)
        for (let h = -2; h <= 2; h++)
          fine.ring(
            i * 1.11 + j * 0.3,
            1.18,
            h * 0.28,
            0.145,
            0.21 + (j === 0 ? 0.09 : 0),
            0.086,
            [gold, 0xe44b32, 0x92c556][i + 1],
            5,
          );
    }
  }
  function fountain(z = 0) {
    frame(0, z);
    solid(0, z, 4.46, 4.46, 3.9);
    m.ring(0, 0.12, 0, 2.21, 0.45, 2.21, sand, 12);
    m.ring(0, 0.57, 0, 2.27, 0.12, 2.27, cream, 12);
    m.ring(0, 0.69, 0, 2, 0.02, 2, 0x50c4cb, 12);
    m.ring(0, 0.71, 0, 0.52, 1.06, 0.28, cream);
    m.ring(0, 1.77, 0, 0.28, 0.4, 1.18, sand, 12);
    m.ring(0, 2.17, 0, 1.18, 0.13, 1.18, cream, 12);
    m.ring(0, 2.3, 0, 1.08, 0.02, 1.08, 0x50c4cb, 12);
    m.ring(0, 2.32, 0, 0.25, 1.04, 0.14, cream);
    m.ring(0, 3.36, 0, 0.3, 0.49, 0, gold);
    for (let i = 0; i < 8; i++)
      fine.ring(
        Math.sin((i * Math.PI) / 4) * 1.17,
        0.71,
        Math.cos((i * Math.PI) / 4) * 1.17,
        0.049,
        1.59,
        0.055,
        0x98e5e4,
        5,
      );
  }
  function orangeTree(x: number, z: number) {
    frame(x, z);
    solid(x, z, 1.26, 1.26, 3.85);
    m.ring(0, 0.12, 0, 0.48, 0.59, 0.63, clay);
    m.ring(0, 0.71, 0, 0.67, 0.14, 0.67, umber);
    m.ring(0, 0.85, 0, 0.12, 1.54, 0.09, 0x774939);
    m.ring(0, 2.04, 0, 0.17, 0.53, 1.24, 0x39664b, 9, false);
    m.ring(0, 2.57, 0, 1.24, 0.91, 1.06, 0x61964e, 9, false);
    m.ring(0, 3.48, 0, 1.06, 0.56, 0.41, 0x95b74f, 9);
    for (let i = 0; i < 9; i++) {
      const a = (i * 2 * Math.PI) / 9;
      fine.ring(1.14 * Math.sin(a), 2.61 + (i % 3) * 0.3, 1.14 * Math.cos(a), 0.125, 0.19, 0.084, 0xff9b17, 6);
    }
  }
  function washing(x: number, z: number, span: number, s: number) {
    frame(x, z, s);
    fine.box(0, 6, 0, span, 0.04, 0.04, ink);
    for (let i = -2; i <= 2; i++) {
      const u = i * span * 0.15,
        c = [cream, 0x6998b4, white, clay, gold][i + 2],
        y = i % 2 ? 5.21 : 4.87;
      fine.box(u, y, 0, 0.57, 6 - y, 0.036, c);
      if (i % 2) fine.box(u, 5.68, 0, 0.85, 0.29, 0.04, c);
      else fine.box(u, y + 0.1, 0, 0.58, 0.1, 0.05, 0x65a29e);
    }
  }
  for (const plot of streets[lot]) house(plot);
  frame();
  if (lot === 13) {
    // Inlaid compass rose on the pedestrian axis. Each course sits just above
    // the previous one, so the district paving remains the only support plane.
    for (const k of [-1, 1]) {
      m.deck(3.18 * k, 0.132, 5, 0.24, 21, clay);
      m.deck(3.52 * k, 0.132, 5, 0.14, 21, cream);
    }
    m.ring(0, 0.135, 4, 3.48, 0.01, 3.48, clay, 16);
    m.ring(0, 0.145, 4, 3.24, 0.01, 3.24, cream, 16);
    for (let i = 0; i < 8; i++) {
      const point = (angle: number, r: number): Point => [Math.sin(angle) * r, 0.166, 4 + Math.cos(angle) * r];
      const t = (i * Math.PI) / 4,
        tip = point(t, i % 2 ? 2 : 3);
      m.face(green, point(t, 0), point(t - Math.PI / 8, 0.88), tip);
      m.face(ink, point(t, 0), tip, point(t + Math.PI / 8, 0.88));
    }
    tower();
    for (const k of [-1, 1]) {
      stall(k * 5.78, 11, k > 0 ? 3 : 1, k > 0 ? clay : green);
      stall(k * 5.78, 4, k > 0 ? 3 : 1, k > 0 ? 0x3d78a1 : 0xca8023);
    }
  }
  if (lot === 10 || lot === 16) {
    fountain();
    for (const k of [-1, 1]) {
      orangeTree(k * 9.5, 1.6);
      orangeTree(k * 9.5, -2.1);
    }
  }
  if (lot === 1) fountain(5);
  if (lot === 13) for (const k of [-1, 1]) orangeTree(k * 6.8, -7.4);
  if (lot === 17) for (const k of [-1, 1]) orangeTree(k * 6, 1.7);
  if (lot === 2) washing(-1, -7, 5, 0);
  if (lot === 3 || lot === 12) washing(0, -9, 4, 0);
  if (lot === 4 || lot === 9) washing(lot === 4 ? 13 : 0, 0, 5, 1);
  if (lot === 5) washing(-2, 8, 3, 0);
  if (lot === 15) washing(0, 9, 5, 0);
  frame();
}
