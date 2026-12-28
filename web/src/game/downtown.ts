import { shell } from './shells';
import type { StreetBlock } from './streetLayout';
import type { World } from './layout';
import type { Block } from './region';
import type { Masonry } from './cityMesh';
import { storefront, label, stone } from './cityPaint';

const marble = 0xffedc2,
  sand = 0xd6ad7c,
  brass = 0xffb338,
  ink = 0x173a51,
  green = 0x14666a,
  clay = 0xbd5440,
  white = 0xffffff;
const retailers = [13, 25, 6, 8, 11, 2, 18, 5, 9, 14, 22, 15];
const glass = [
  [0x266574, 0x397f91, 0x519aab, 0x74b7c7, 0x96d5dd],
  [0x185758, 0x247576, 0x41968c, 0x6db9ad, 0x98d4bd],
  [0x34516b, 0x416884, 0x5c8da7, 0x7eacc5, 0x98ccdb],
  [0x69504c, 0x916655, 0xb67f61, 0xe2a076, 0xffcb89],
];
// Podium centre, width, depth, occupied floors above the gallery, curtain wall family.
type Office = [number, number, number, number, number, number];
const sites: Office[][] = [
  [
    [-18, 5, 26, 30, 4, 3],
    [18, -7, 23, 22, 8, 0],
  ],
  [
    [-20, -7, 22, 24, 10, 1],
    [14, 7, 31, 22, 3, 2],
  ],
  [[0, -5, 24, 29, 6, 0]],
  [[0, 9, 18, 22, 4, 3]],
  [[-4, -6, 27, 28, 12, 2]],
  [[0, 13, 21, 16, 2, 1]],
  [[0, 4, 25, 34, 7, 3]],
  [
    [-17, 0, 28, 36, 5, 1],
    [19, -10, 23, 19, 9, 2],
  ],
  [
    [-19, 10, 24, 19, 6, 0],
    [15, -4, 29, 31, 3, 3],
  ],
  [
    [-17, -3, 28, 32, 7, 1],
    [20, 8, 22, 21, 4, 2],
  ],
  [
    [-19, 9, 23, 20, 3, 3],
    [17, -3, 29, 37, 11, 0],
  ],
  [[0, 6, 26, 27, 13, 2]],
  [[0, -6, 20, 29, 8, 1]],
  [[4, 8, 30, 22, 5, 3]],
  [[0, -11, 24, 22, 17, 0]],
  [[0, -9, 22, 24, 10, 1]],
  [
    [-18, -6, 24, 27, 3, 0],
    [18, 7, 27, 25, 13, 2],
  ],
  [
    [-18, 2, 27, 34, 8, 3],
    [20, -9, 22, 21, 4, 1],
  ],
];

type Point = [number, number, number];
// A rising sun cut into the gold parapet and repeated on the entrance fascia.
function sunrise(m: Masonry, y: number, z: number, r: number) {
  for (let i = 0; i < 12; i++) {
    const point = (t: number, d: number): Point => [
      Math.cos((Math.PI * t) / 12) * r * d,
      y + Math.sin((Math.PI * t) / 12) * r * d,
      z,
    ];
    m.face(brass, [0, y, z], point(i, 0.61), point(i + 1, 0.61));
    m.face(marble, point(i + 0.14, 0.7), point(i + 0.14, 1), point(i + 0.86, 1), point(i + 0.86, 0.7));
  }
}
function lettering(m: Masonry) {
  const strokes: Record<string, number[][]> = {
    A: [
      [0, 0, 2, 5],
      [2, 5, 4, 0],
      [0.8, 2, 3.2, 2],
    ],
    U: [
      [0, 5, 0, 1],
      [0, 1, 1, 0],
      [1, 0, 3, 0],
      [3, 0, 4, 1],
      [4, 1, 4, 5],
    ],
    R: [
      [0, 0, 0, 5],
      [0, 5, 3, 5],
      [3, 5, 4, 4],
      [4, 4, 4, 3],
      [4, 3, 3, 2.5],
      [3, 2.5, 0, 2.5],
      [2, 2.5, 4, 0],
    ],
    O: [
      [0, 1, 0, 4],
      [0, 4, 1, 5],
      [1, 5, 3, 5],
      [3, 5, 4, 4],
      [4, 4, 4, 1],
      [4, 1, 3, 0],
      [3, 0, 1, 0],
      [1, 0, 0, 1],
    ],
  };
  Array.from('AURORA').forEach((letter, i) => {
    for (const [x, y, u, v] of strokes[letter]) {
      const t = 0.34 / Math.hypot(u - x, v - y),
        dx = (y - v) * t,
        dy = (u - x) * t;
      const p = (a: number, b: number, s: number): Point => [
        (i * 6 - 17 + a + s * dx) * 0.205,
        4.79 + (b + s * dy) * 0.205,
        2.38,
      ];
      m.face(marble, p(x, y, -1), p(u, v, -1), p(u, v, 1), p(x, y, 1));
    }
  });
}

export function buildDowntown(w: World, b: Block, m: Masonry, fine: Masonry, street: StreetBlock) {
  const id = (b.j - 2) * 9 + b.i,
    aurora = id === 14;
  function frame(x = 0, z = 0, side = 0) {
    m.frame(x, z, side);
    fine.frame(x, z, side);
  }
  function solid(x: number, z: number, width: number, depth: number, top: number, lo = 0) {
    w.box(b.x + x, b.z + z, width, depth, lo, top);
  }
  function gallery(x: number, z: number, width: number, depth: number, style: number, seed: number) {
    frame();
    const plaster = [marble, 0xeab688, 0xf3d399, 0xf7ddba][style];
    if (aurora) shell(m, solid, x, z, width, depth, 4.2, ink);
    else {
      m.box(x, 0.12, z, width, 4.08, depth, ink);
      solid(x, z, width + 0.15, depth + 0.15, 4.2);
    }
    m.box(x, 4.2, z, width + 4.6, 0.32, depth + 4.6, plaster);
    m.box(x, 4.52, z, width + 4.66, 0.13, depth + 4.66, brass);
    m.box(x, 4.65, z, width + 3.8, 1.48, depth + 3.8, plaster);
    m.box(x, 6.13, z, width + 4.2, 0.27, depth + 4.2, marble);
    solid(x, z, width + 4.66, depth + 4.66, 6.4, 4.2);
    for (let side = 0; side < 4; side++) {
      const nx = [0, 1, 0, -1][side],
        nz = [1, 0, -1, 0][side],
        span = nx ? depth : width,
        reach = (nx ? width : depth) / 2;
      const cx = x + nx * reach,
        cz = z + nz * reach;
      frame(cx, cz, side);
      const count = Math.round(span / 5) | 1,
        pitch = span / count,
        store = retailers[(seed + side * 3) % retailers.length];
      const main = aurora && side === 0;
      street.keep(cx, cz, side, 3.6, 6.5);
      m.panel(0, 4.76, 1.92, span + 3.8, 1.04, style === 3 ? clay : green);
      for (let k = 0; k < count; k++) {
        const a = pitch * (k - (count - 1) / 2),
          entry = a === 0;
        if (entry && main) {
          m.panel(0, 2.92, 0.035, 3.05, 0.77, brass);
          fine.panel(0, 2.99, 0.068, 2.73, 0.63, 0xffcb72);
          for (const s of [-1, 1]) m.panel(s * 1.45, 0.12, 0.035, 0.15, 2.8, brass);
        } else if (entry) {
          m.panel(a, 0.12, 0.035, 3.05, 3.57, brass);
          m.panel(a, 0.12, 0.05, 2.92, 3.49, ink);
          for (const s of [-1, 1]) {
            m.panel(s * 0.69, 0.21, 0.064, 1.3, 2.6, 0x538292);
            fine.panel(s * 0.69, 0.38, 0.075, 1.2, 1.9, 0x36576b);
            fine.box(s * 0.145, 1, 0.095, 0.052, 0.79, 0.1, brass);
            fine.panel(s * 0.69, 1.44, 0.09, 1.1, 0.06, marble);
          }
          fine.panel(0, 2.9, 0.068, 2.73, 0.63, 0xffcb72);
          fine.box(1.68, 1.17, 0.07, 0.22, 0.41, 0.15, ink);
          fine.panel(1.68, 1.43, 0.16, 0.15, 0.075, brass);
          fine.deck(0, 0.144, 0.68, 2.85, 1.1, ink);
        } else {
          m.panel(a, 0.38, 0.045, pitch - 0.42, 3.12, white, storefront(main ? 'aurora' : store, k));
          fine.box(a, 0.25, 0.1, pitch - 0.34, 0.15, 0.27, plaster);
          for (const s of [-1, 1]) fine.box(a + s * (pitch / 2 - 0.18), 0.12, 0.063, 0.09, 4, 0.14, brass);
        }
        fine.box(a, 4.13, 1.02, 1.4, 0.07, 0.29, 0xffdf8d);
        if (!entry || !main) {
          for (let j = 0; j < 4; j++) fine.box(a, 4.84 + j * 0.25, 1.995, pitch - 0.16, 0.07, 0.18, plaster);
        }
      }
      // Continue the arcade around each corner without doubling the corner piers.
      for (let k = 0; k <= count; k++) {
        const a = k * pitch - span / 2;
        if (!main && k > 0 && k < count && Math.abs(a) > pitch * 0.51)
          street.bay(cx + nx * 2.115, cz + nz * 2.115, side, a, pitch, 'pier');
        m.box(a, 0.12, 1.89, 0.45, 4.08, 0.45, plaster);
        fine.box(a, 0.12, 1.89, 0.58, 0.43, 0.58, ink);
        fine.box(a, 0.55, 1.89, 0.51, 0.08, 0.51, brass);
        fine.box(a, 3.86, 1.89, 0.67, 0.34, 0.67, marble);
        solid(cx + a * nz + nx * 1.89, cz - a * nx + nz * 1.89, 0.58, 0.58, 4.2);
      }
      if (main) {
        m.box(0, 4.65, 2.12, 9.1, 1.45, 0.46, ink);
        lettering(m);
        m.box(0, 6.1, 1.46, 5.9, 2.83, 1.4, ink);
        sunrise(m, 6.24, 2.18, 2.53);
      } else {
        const signWidth = Math.min(pitch - 0.53, 5.22);
        m.box(0, 3.16, 2.07, signWidth + 0.16, 1.04, 0.29, plaster);
        m.panel(0, 3.24, 2.23, signWidth, 0.87, white, label(store));
      }
    }
    frame();
  }
  function tower([x, z, width, depth, levels, style]: Office, seed: number) {
    gallery(x, z, width, depth, style, seed);
    const step = 3.58,
      palette = glass[style],
      frameColor = style === 3 ? 0x563b3e : ink;
    const cuts = aurora ? [7, 13, 17] : levels > 6 ? [Math.ceil(levels * 0.63), levels] : [levels];
    let start = 0;
    for (const [tier, end] of cuts.entries()) {
      const a = Math.min(width / 2 - 1, levels > 6 ? 11 : 14) - tier * 1.55,
        c = Math.min(depth / 2 - 1, levels > 6 ? 10 : 15) - tier * 1.55,
        cut = Math.min(a, c) * (aurora ? 0.38 : [0.26, 0.47, 0.09, 0.18][style]);
      const path = [
        [-a + cut, c],
        [a - cut, c],
        [a, c - cut],
        [a, -c + cut],
        [a - cut, -c],
        [-a + cut, -c],
        [-a, -c + cut],
        [-a, c - cut],
      ];
      const base = 6.4 + start * step,
        top = 6.4 + end * step;
      solid(x, z, 2 * a, 2 * c, top, base);
      for (const [i, [u, v]] of path.entries()) {
        const [p, q] = path[(i + 1) % 8],
          len = Math.hypot(p - u, q - v),
          bays = Math.max(1, Math.round(len / (style === 2 ? 3.35 : 2.55)));
        const point = (t: number, y: number, offset: number): Point => [
          x + u + (p - u) * t + ((v - q) * offset) / len,
          y,
          z + v + (q - v) * t + ((p - u) * offset) / len,
        ];
        function strip(color: number, y: number, h: number, d: number, l = 0, r = 1, mesh = m) {
          mesh.face(color, point(l, y, d), point(r, y, d), point(r, y + h, d), point(l, y + h, d));
        }
        strip(frameColor, base, top - base, 0);
        m.face(marble, point(0, top, 0), point(1, top, 0), [x, top, z]);
        for (let j = start; j < end; j++) {
          const y = 6.4 + j * step;
          const band = style === 2 || j === end - 1 || j % 4 === 3;
          strip(band ? marble : palette[1], y + 3.01, band ? 0.46 : 0.17, 0.055);
          for (let k = 0; k < bays; k++) {
            // Whole streaks cross several storeys, with warmer rooms behind the dark glass.
            const n = (seed * 53 + j * 19 + k * 31 + i * 7 + k * j) % 37;
            const lit = n === 0 || n === 11 || n === 30;
            const tone = Math.min(
              4,
              Math.floor((2.6 * j) / levels) + ((k + Math.floor(j / 4) + i) % 3) + Number(i % 2 === 1),
            );
            const l = (k + 0.027) / bays,
              r = (k + 0.973) / bays;
            strip(lit ? (n ? 0xffc165 : 0xffe5a6) : palette[tone], y + 0.09, 2.77, 0.032, l, r);
            if (lit || n % 4 === 0)
              strip(lit ? 0xffedc2 : palette[Math.min(4, tone + 1)], y + 2.14, 0.61, 0.045, l, r, fine);
            if (n % 5 === 0)
              for (let f = 0; f < 4; f++) strip(frameColor, y + 2.13 + f * 0.19, 0.055, 0.054, l, r, fine);
          }
        }
        if (i % 2 === 0) {
          frame(x + (u + p) / 2, z + (v + q) / 2, i / 2);
          for (let k = 0; k <= bays; k++) {
            const edge = k === 0 || k === bays,
              heavy = edge || style === 1 || (aurora && k === Math.floor(bays / 2));
            if (heavy || style === 3)
              m.box(
                (k / bays - 0.5) * len,
                base,
                0.1,
                heavy ? 0.23 : 0.13,
                top - base,
                heavy ? 0.46 : 0.29,
                aurora && edge ? brass : marble,
              );
            else fine.box((k / bays - 0.5) * len, base, 0.08, 0.09, top - base, 0.23, palette[0]);
          }
          if (style === 2 || style === 3)
            for (let j = start; j < end; j++) m.box(0, 6.4 + j * step + 3.04, 0.22, len, 0.18, 0.66, marble);
          frame();
        }
      }
      start = end;
    }
    const y = 6.4 + levels * step;
    if (aurora) {
      // Asymmetric fluted crown. Two faces carry the sunrise, visible along both avenues.
      m.box(x, y, z, 9, 7, 8, ink);
      for (let i = -4; i <= 4; i++) {
        const h = 9 + i * 1.03;
        m.box(x + i, y, z, 0.91, h, 7.7, i % 2 ? green : 0x419594);
        m.box(x + i, y + h, z, 0.93, 0.47, 7.8, brass);
      }
      for (const side of [0, 2]) {
        frame(x, z, side);
        sunrise(m, y + 0.6, 4.04, 4.01);
        for (const s of [-1, 1]) m.box(s * 4.39, y, 4.07, 0.23, 7, 0.31, brass);
      }
      frame();
      m.ring(x + 4, y + 13.55, z, 0.18, 3.3, 0.073, marble);
      m.ring(x + 4, y + 16.85, z, 0.14, 0.23, 0.12, clay);
      solid(x, z, 9, 8.4, y + 13.6, y);
    } else {
      m.box(x, y, z, 7.8, 1.76, 5.5, palette[0]);
      m.box(x, y + 1.76, z, 8.2, 0.27, 5.9, marble);
      for (const offset of [-2, 0, 2]) {
        m.ring(x + offset, y + 2.03, z, 0.86, 0.55, 0.86, ink);
        fine.ring(x + offset, y + 2.58, z, 0.69, 0.08, 0.69, sand);
      }
      if (levels >= 8) {
        m.ring(x + 3, y + 2.03, z, 0.14, 3.6, 0.08, marble);
        m.ring(x + 3, y + 5.63, z, 0.14, 0.28, 0.1, clay);
      }
      solid(x, z, 8.2, 5.9, y + 2.58, y);
    }
  }
  function garden(x: number, z: number, index: number) {
    const h = 3.1 + (index % 3) * 0.42;
    solid(x, z, 3.1, 2, 1);
    solid(x, z, 0.42, 0.42, h, 1);
    m.box(x, 0.12, z, 3, 0.51, 1.9, clay);
    m.box(x, 0.63, z, 3.1, 0.13, 2, marble);
    m.box(x, 0.76, z, 2.8, 0.19, 1.66, 0x558753);
    m.ring(x, 0.94, z, 0.23, h - 0.94, 0.145, 0x734435, 7);
    m.ring(x, h, z, 1.04, 1.07, 2.24, 0x226450, 8, false);
    m.ring(x, h + 1.07, z, 2.24, 1.19, 1.56, index % 2 ? 0x579753 : 0x78aa55, 8, false);
    m.ring(x, h + 2.26, z, 1.56, 0.54, 0.81, 0x9cc956);
    for (let j = 0; j < 9; j++) {
      const a = (j * 2 * Math.PI) / 9;
      fine.ring(
        x + 1.13 * Math.cos(a),
        0.94,
        z + 0.59 * Math.sin(a),
        0.2,
        0.12 + (j % 3) * 0.06,
        0.13,
        j % 2 ? 0xff866c : 0xffd650,
        5,
      );
    }
    for (const s of [-1, 1]) {
      m.box(x + s, 0.12, z + 1.28, 0.16, 0.4, 0.5, ink);
    }
    for (let j = 0; j < 4; j++) m.box(x, 0.52, z + 1.08 + j * 0.14, 2.52, 0.095, 0.122, 0xa95332);
    solid(x, z + 1.28, 2.52, 0.56, 0.615);
  }
  function fountain(x: number, z: number) {
    m.ring(x, 0.12, z, 2.51, 0.37, 2.51, green, 16);
    m.ring(x, 0.49, z, 2.61, 0.16, 2.61, marble, 16);
    m.ring(x, 0.65, z, 2.33, 0.031, 2.33, 0x44bcbf, 16);
    solid(x, z, 4.56, 4.56, 0.69);
    if (aurora || id === 4 || id === 11) {
      // Folded bronze sails mark the exchange and the two western banks.
      for (let i = -1; i <= 1; i++) {
        const cx = x + i * 0.77,
          tip = 4.95 - Math.abs(i) * 1.43;
        const a: Point = [cx - 0.36, 0.68, z],
          d: Point = [cx + 0.38, 0.68, z],
          e: Point = [cx + 0.55, tip, z - 0.37],
          f: Point = [cx - 0.3, tip * 0.65, z + 0.36];
        m.face(brass, a, d, f);
        m.face(0xe9882f, d, e, f);
        m.face(clay, f, e, a);
        m.face(sand, a, e, d);
      }
      solid(x, z, 2.27, 0.76, 4.96, 0.69);
    } else {
      const tiers = (id % 2) + 1;
      for (let k = 0; k < tiers; k++) {
        const y = 0.68 + k * 1.02,
          r = 1.22 - k * 0.51;
        m.ring(x, y, z, 0.32, 0.67, 0.21, sand);
        m.ring(x, y + 0.67, z, 0.28, 0.27, r, marble, 12);
        m.ring(x, y + 0.94, z, r, 0.07, r, green, 12);
        m.ring(x, y + 1.01, z, r - 0.09, 0.03, r - 0.09, 0x8bdfd9, 12);
        for (let j = 0; j < 8; j++) {
          const a = (j * Math.PI) / 4;
          fine.ring(
            x + Math.cos(a) * (r + 0.015),
            y,
            z + Math.sin(a) * (r + 0.015),
            0.055,
            1.04,
            0.032,
            0xa0eaea,
            4,
          );
        }
      }
      m.ring(x, 0.68 + tiers * 1.02, z, 0.11, 0.71, 0.045, 0x98f3ff);
      solid(x, z, 2.44, 2.44, 1.39 + tiers * 1.02, 0.69);
    }
    for (let j = 0; j < 19; j++) {
      const a = j * 2.4,
        r = 1.38 + (j % 5) * 0.16;
      fine.deck(x + Math.cos(a) * r, 0.69, z + Math.sin(a) * r, 0.23 + (j % 3) * 0.12, 0.073, 0xc3fafa);
    }
  }
  function pergola(x: number, z: number) {
    for (const s of [-1, 1]) {
      for (const t of [-1, 1]) {
        m.box(x + s * 1.65, 0.12, z + t * 4.62, 0.25, 3.47, 0.25, green);
        solid(x + s * 1.65, z + t * 4.62, 0.25, 0.25, 3.59);
      }
      m.box(x + s * 1.65, 3.59, z, 0.32, 0.21, 10.6, clay);
    }
    for (let k = -10; k <= 10; k++) m.box(x, 3.8, z + k * 0.49, 4.69, 0.24, 0.29, marble);
    solid(x, z, 4.69, 10.6, 4.04, 3.59);
  }
  frame();
  const pavers = Math.round((b.w - 18.6) / 7),
    tile = (b.w - 18.6) / pavers;
  for (let i = 0; i < pavers; i++) {
    const x = (i + 0.5 - pavers / 2) * tile;
    for (let j = -3; j <= 3; j++) {
      // The middle paving courses end at the bank's south threshold.
      if (aurora && Math.abs(x) < tile && j >= -2 && j <= 0) {
        if (j === 0) m.deck(x, 0.129, 1.81, tile, 3.58, 0xfbf2e3, stone);
      } else m.deck(x, 0.129, j * 7.2, tile, 7.2, 0xfbf2e3, stone);
    }
  }
  for (const s of [-1, 1]) {
    m.deck(s * (b.w / 2 - 10), 0.134, 0, 0.34, 50, green);
    m.deck(0, 0.135, s * 25, b.w - 19.66, 0.29, green);
  }
  sites[id].forEach((plan, i) => tower(plan, id * 2 + i));
  if (aurora) {
    for (const s of [-1, 1]) {
      pergola(s * 11.7, 13.55);
      fountain(s * 6.1, 9.6);
      for (const z of [5, 21]) garden(s * 11.7, z, z);
      m.deck(s * 2.67, 0.136, 14, 0.23, 23, green);
      m.deck(s * 3, 0.136, 14, 0.1, 23, clay);
    }
    for (let i = 0; i < 16; i++) {
      const p = (j: number, r: number): Point => [
        r * Math.sin((j * Math.PI) / 8),
        0.14,
        17 + r * Math.cos((j * Math.PI) / 8),
      ];
      m.face(i % 2 ? brass : clay, p(i, 1.12), p(i + 0.5, 2.31), p(i + 1, 1.12));
    }
    m.ring(0, 0.136, 17, 1, 0.004, 1, brass, 16);
  } else {
    // Each entry locates an open court on the side opposite the tower setback.
    const courts = [
      [17, 15],
      [-18, 16],
      [0, 18],
      [0, -13],
      [0, 17],
      [0, -10],
      [0, -20.25],
      [19, 13],
      [-17, -12],
      [17, -13],
      [-18, -12],
      [0, -15],
      [0, 18],
      [0, -13],
      [0, 0],
      [0, 14],
      [-18, 17],
      [18, 14],
    ];
    const [x, z] = courts[id];
    if (id % 3 !== 0) fountain(x, z);
    else pergola(x, z);
    for (const s of [-1, 1]) {
      garden(x + s * 7.1, z - 3, id);
      garden(x + s * 7.1, z + 3, id + 1);
    }
    if (b.w > 80) {
      const other = x > 0 ? -20 : 20;
      const sign = sites[id][other > 0 ? 1 : 0][1] > 0 ? -1 : 1;
      for (const delta of [-7, 0, 7]) garden(other + delta, sign * 23, id + 2);
    }
  }
  frame();
}
