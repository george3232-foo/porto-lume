import { buildDistricts } from './districts';
import * as T from 'three';
import { X, Z } from './layout';
import type { StreetsWorld } from './spatial';
import { Studio } from './streetArt';
import { neutral } from './shopAtlas';
import { StreetBlock, streetMap } from './streetLayout';
import { regionalPaint, cityPaint, windowArt, display, label, dial, enamel, roof, stone } from './cityPaint';
import { Masonry } from './cityMesh';

const ivory = 0xffedc2,
  white = 0xffffff,
  ink = 0x233645,
  petrol = 0x173a51,
  gold = 0xffb338,
  terra = 0xbd5440,
  brick = 0x993f39,
  teal = 0x14666a,
  copper = 0x5bb8ae,
  wood = 0x784334,
  wax = 0xd6caa7,
  base = 0.12,
  pi = Math.PI;
const walls = [
  0xed9776, 0xebc789, 0xdba662, 0x91b9a3, 0xffdfaa, 0xdd8076, 0xf8b588, 0x92bbcc, 0xffedc2, 0xe3885f,
];
const shutters = [0x205755, 0x416f66, 0x407080, wood];
const signs = [
  [0, 4, 1, 5, 0],
  [0, 2, 10, 11, 0],
  [22, 8, 27, 13, 29],
  [24, 18, 26, 30, 28],
];

export function buildCity(w: StreetsWorld) {
  const map = streetMap(),
    studio = new Studio(neutral);
  let street: StreetBlock | undefined;
  const waterfrontDetail: { x: number; z: number; meshes: T.Mesh[] }[] = [];
  const paint = cityPaint(),
    m = new Masonry(),
    fine = new Masonry();
  let seed = 488;
  function roll(n: number) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return Math.floor((seed / 4294967296) * n);
  }
  let cx = 0,
    cz = 0;
  function solid(x: number, z: number, width: number, depth: number, top: number, y = 0) {
    w.box(cx + x, cz + z, width, depth, y, top);
  }
  function frame(x = 0, z = 0, side = 0) {
    m.frame(x, z, side);
    fine.frame(x, z, side);
  }
  function balcony(x: number, y: number, width: number, flowers: boolean) {
    m.box(x, y, 0.43, width, 0.16, 0.98, ivory);
    m.box(x, y + 0.99, 0.88, width, 0.065, 0.075, ink);
    for (const s of [-1, 1]) {
      m.box(x + s * (width / 2 - 0.04), y + 0.99, 0.44, 0.075, 0.064, 0.86, ink);
      m.box(x + s * (width / 2 - 0.04), y + 0.16, 0.88, 0.07, 0.83, 0.07, ink);
      fine.panel(x + s * width * 0.34, y - 0.33, 0.16, 0.13, 0.33, wax);
    }
    for (let k = 1; k < 10; k++) fine.panel(x + (k / 10 - 0.5) * width, y + 0.16, 0.891, 0.035, 0.83, ink);
    if (flowers) {
      fine.box(x, y + 0.73, 0.995, 1.3, 0.23, 0.25, terra);
      for (let i = -2; i < 3; i++) {
        fine.box(x + i * 0.24, y + 0.96, 1, 0.25, 0.15 + roll(3) * 0.05, 0.23, 0x579852);
        fine.panel(x + i * 0.24, y + 1.04, 1.13, 0.13, 0.12, i % 2 ? 0xe74536 : 0xffb29b);
      }
    }
  }
  function door(x: number, col: number) {
    m.panel(x, base, 0.035, 1.9, 2.91, ivory);
    m.panel(x, base, 0.052, 1.62, 2.77, ink);
    for (const s of [-1, 1]) {
      fine.panel(x + s * 0.39, 0.16, 0.068, 0.74, 2.21, col);
      for (const y of [0.32, 1.34]) {
        fine.panel(x + s * 0.39, y, 0.082, 0.54, 0.86, ink);
        fine.panel(x + s * 0.39, y + 0.045, 0.095, 0.46, 0.77, col);
      }
      fine.box(x + s * 0.1, 1.05, 0.12, 0.06, 0.28, 0.1, gold);
    }
    fine.panel(x, 2.47, 0.072, 1.47, 0.32, 0x7796a1);
    fine.box(x, 3, 0.07, 2.14, 0.13, 0.3, ivory);
    fine.panel(x + 1.1, 1.33, 0.05, 0.18, 0.34, petrol);
    fine.panel(x + 1.1, 1.54, 0.06, 0.105, 0.055, gold);
  }
  function awning(x: number, width: number, color: number) {
    const n = Math.ceil(width / 0.37) | 1;
    for (let k = 0; k < n; k++) {
      const l = x - width / 2 + (k * width) / n,
        r = l + width / n,
        col = k % 2 ? ivory : color;
      const a: [number, number, number] = [l, 2.7, 1.32],
        b: [number, number, number] = [r, 2.7, 1.32];
      m.face(col, a, b, [r, 3.13, 0.05], [l, 3.13, 0.05]);
      fine.face(col, b, a, [l, 3.13, 0.05], [r, 3.13, 0.05]);
      m.panel((l + r) / 2, 2.51, 1.32, width / n, 0.19, col);
    }
    for (const s of [-1, 1]) fine.box(x + s * (width / 2 - 0.12), 2.62, 0.67, 0.045, 0.045, 1.3, ink);
  }
  function facade(
    span: number,
    levels: number,
    shade: number,
    shop: number,
    entrance: boolean,
    formal: boolean,
  ) {
    const count = Math.max(2, Math.floor(span / 3.1)),
      pitch = span / count,
      col = shutters[shade];
    const doorBay = Math.floor((count - 1) / 2),
      dx = (doorBay + 0.5) * pitch - span / 2;
    m.panel(0, base, 0.012, span, 0.62, 0xc1a584);
    for (const s of [-1, 1]) {
      m.panel(s * (span / 2 - 0.22), base, 0.022, 0.42, 3.85, wax);
      for (let i = 0; i < 7; i++) fine.panel(s * (span / 2 - 0.22), base + i * 0.54, 0.046, 0.43, 0.49, ivory);
    }
    for (let k = 0; k < count; k++) {
      const x = (k + 0.5) * pitch - span / 2;
      if (entrance && k === doorBay) door(x, col);
      else if (shop >= 0) {
        m.panel(x, 0.37, 0.049, pitch - 0.48, 2.62, white, display(roll(4)));
        fine.box(x, 0.32, 0.1, pitch - 0.4, 0.14, 0.28, ivory);
        if (!formal) awning(x, pitch - 0.34, enamel[shop % 8]);
      } else {
        m.panel(x, 1, 0.038, 1.44, 1.8, white, windowArt(shade + 4));
        fine.box(x, 0.89, 0.08, 1.66, 0.12, 0.24, ivory);
      }
      for (let f = 0; f < levels; f++) {
        const y = 4.15 + f * 3.18;
        const rail =
          entrance && !formal && f < 2 && (k === doorBay || (count > 3 && k === count - 1 && f === 0));
        const closed = !formal && !rail && roll(5) === 0;
        m.panel(
          x,
          y + (rail ? 0.19 : 0.63),
          0.045,
          1.4,
          rail ? 2.38 : 1.92,
          white,
          windowArt(closed ? shade + 4 : roll(4)),
        );
        if (!closed && !formal)
          for (const s of [-1, 1]) {
            m.panel(x + s * 0.96, y + 0.63, 0.063, 0.49, 1.91, white, windowArt(shade + 4));
          }
        if (rail) balcony(x, y, 2.58, roll(2) === 1);
        else fine.box(x, y + 0.51, 0.06, 1.63, 0.12, 0.25, ivory);
        if (formal) {
          m.box(x, y + 2.55, 0.07, 1.84, 0.14, 0.28, ivory);
          m.face(ivory, [x - 0.87, y + 2.69, 0.13], [x + 0.87, y + 2.69, 0.13], [x, y + 3.03, 0.13]);
        }
      }
    }
    if (shop >= 0) {
      const width = Math.min(span - 1.3, 5.1);
      m.box(0, 3.07, 0.085, width + 0.16, 0.9, 0.21, ivory);
      m.panel(0, 3.1, 0.205, width, 0.84, white, label(shop));
    } else if (entrance) fine.panel(dx + 1.51, 2.59, 0.07, 1.08, 0.26, white, label(31));
  }
  function house(
    x: number,
    z: number,
    width: number,
    depth: number,
    levels: number,
    front: number,
    shop = -1,
    formal = false,
    flat = false,
  ) {
    const h = 4.15 + levels * 3.18,
      shade = roll(4);
    frame();
    solid(x, z, width + 0.16, depth + 0.16, h + 0.3);
    m.box(x, base, z, width, h - base, depth, formal ? 0xf6cf91 : walls[roll(walls.length)]);
    m.box(x, 3.97, z, width + 0.32, 0.18, depth + 0.32, ivory);
    m.box(x, h - 0.27, z, width + 0.25, 0.27, depth + 0.25, wax);
    m.box(x, h, z, width + 0.6, 0.17, depth + 0.6, ivory);
    if (!flat) {
      const along = width >= depth;
      frame(x, z, along ? 0 : 1);
      const a = (along ? width : depth) / 2 + 0.34,
        b = (along ? depth : width) / 2 + 0.34,
        u = h + 0.17,
        v = u + b * 0.33,
        r = a - b * 0.68;
      for (const s of [-1, 1]) {
        m.face(white, [-s * a, u, s * b], [s * a, u, s * b], [s * r, v, 0], [-s * r, v, 0], roof);
        m.face(white, [s * a, u, s * b], [s * a, u, -s * b], [s * r, v, 0], undefined, roof);
      }
      m.box(0, v - 0.05, 0, 2 * r + 0.18, 0.17, 0.25, terra);
      m.box(a * 0.49, u - 0.01, b * 0.51, 0.62, v - u + 0.51, 0.74, brick);
      m.box(a * 0.49, v + 0.5, b * 0.51, 0.84, 0.16, 0.94, ivory);
    } else {
      m.box(x, h + 0.17, z, width + 0.38, 0.28, depth + 0.38, terra);
      m.deck(x, h + 0.46, z, width - 0.3, depth - 0.3, wax);
    }
    for (let s = 0; s < 4; s++) {
      const fx = x + ([0, 1, 0, -1][s] * width) / 2,
        fz = z + ([1, 0, -1, 0][s] * depth) / 2;
      frame(fx, fz, s);
      if (street) {
        const span = s % 2 ? depth : width,
          n = Math.max(2, Math.floor(span / 3.1));
        for (let k = 0; k < n; k++) {
          const entrance = (s + front) % 2 === 0 && k === Math.floor((n - 1) / 2);
          if (entrance || s !== front)
            street.bay(fx, fz, s, ((k + 0.5) / n - 0.5) * span, span / n, entrance ? 'door' : 'window', true);
        }
      }
      facade(
        s % 2 ? depth : width,
        levels,
        shade,
        s === front ? shop : -1,
        s === front || s === (front + 2) % 4,
        formal,
      );
    }
    frame();
    return h + 0.46;
  }
  // Promenade gallery with real walk-through openings. The spring line is
  // above head height; the car and walking queries only need the piers.
  function gallery(x: number, z: number, width: number) {
    const n = Math.round(width / 3.65),
      pitch = width / n,
      r = (pitch - 0.52) / 2;
    frame(x, z);
    m.box(0, 3.84, -1.36, width + 0.7, 0.24, 3.19, ivory);
    m.box(0, 4.08, -1.36, width + 0.79, 0.12, 3.26, terra);
    solid(x, z - 1.36, width + 0.7, 3.19, 4.2, 3.84);
    for (let i = 0; i <= n; i++) {
      const u = i * pitch - width / 2;
      solid(x + u, z, 0.68, 0.68, 3.85);
      m.box(u, base, 0, 0.66, 0.32, 0.66, wax);
      m.box(u, 0.44, 0, 0.46, 1.83, 0.46, ivory);
      m.box(u, 2.27, 0, 0.69, 0.18, 0.68, wax);
      m.box(u, 2.45, 0, 0.52, 1.39, 0.46, ivory);
      if (i === n) break;
      const mid = u + pitch / 2;
      for (let j = 0; j < 10; j++) {
        const a = (j * pi) / 10,
          b = ((j + 1) * pi) / 10;
        const p = mid - r * Math.cos(a),
          q = mid - r * Math.cos(b),
          y = 2.45 + Math.sin(a) * 1.23,
          v = 2.45 + Math.sin(b) * 1.23;
        m.face(ivory, [p, y, 0.23], [q, v, 0.23], [q, 3.84, 0.23], [p, 3.84, 0.23]);
        m.face(wax, [q, v, -0.23], [p, y, -0.23], [p, 3.84, -0.23], [q, 3.84, -0.23]);
        m.face(wax, [p, y, -0.23], [q, v, -0.23], [q, v, 0.23], [p, y, 0.23]);
      }
      m.box(mid, 3.5, 0.26, 0.27, 0.34, 0.11, 0xe3b26b);
    }
    frame();
  }
  function campanile(x: number, z: number, h: number) {
    m.box(x, h, z, 4.6, 6.2, 4.6, 0xe99b66);
    m.box(x, h + 3.82, z, 4.94, 0.22, 4.94, ivory);
    m.box(x, h + 6.2, z, 5.2, 0.35, 5.2, ivory);
    m.ring(x, h + 6.55, z, 3.2, 4.5, 0.25, teal, 8);
    m.ring(x, h + 11.05, z, 0.21, 1.3, 0, gold);
    for (let s = 0; s < 4; s++) {
      frame(x, z, s);
      m.panel(0, h + 0.24, 2.33, 3.35, 3.35, white, dial);
      for (const a of [-1, 1]) {
        m.panel(a * 0.77, h + 4.12, 2.32, 1.09, 1.74, ink);
        m.box(a * 2.11, h, 2.3, 0.33, 6.2, 0.19, ivory);
        m.panel(a * 0.77, h + 4.47, 2.34, 0.78, 0.79, 0x9a7441);
        m.panel(a * 0.77, h + 4.38, 2.36, 0.92, 0.12, gold);
      }
    }
    frame();
  }
  function cupola(x: number, z: number, h: number) {
    m.ring(x, h, z, 5.5, 0.38, 5.5, ivory, 16, false);
    m.ring(x, h + 0.38, z, 5.12, 2.54, 5.12, 0xe09a61, 16, false);
    for (let i = 0; i < 16; i++) {
      const a = ((i + 0.5) * pi) / 8;
      const edge = (dx: number, y: number): [number, number, number] => [
        x + Math.sin(a) * 5.05 + Math.cos(a) * dx,
        h + y,
        z + Math.cos(a) * 5.05 - Math.sin(a) * dx,
      ];
      m.face(white, edge(-0.54, 0.58), edge(0.54, 0.58), edge(0.54, 2.65), edge(-0.54, 2.65), windowArt(1));
    }
    m.ring(x, h + 2.92, z, 5.55, 0.34, 5.55, ivory, 16);
    for (let i = 0; i < 6; i++) {
      const a = (i * pi) / 13,
        b = ((i + 1) * pi) / 13;
      m.ring(
        x,
        h + 3.26 + 5.8 * Math.sin(a),
        z,
        5.28 * Math.cos(a),
        5.8 * (Math.sin(b) - Math.sin(a)),
        5.28 * Math.cos(b),
        i % 2 ? copper : 0x429e94,
        16,
        false,
      );
    }
    m.ring(x, h + 9, z, 1.06, 1.52, 0.98, ivory);
    m.ring(x, h + 10.52, z, 1.17, 1.8, 0.12, teal);
    m.ring(x, h + 12.32, z, 0.23, 0.92, 0, gold);
  }
  function tree(x: number, z: number, tall = false) {
    solid(x, z, 0.49, 0.49, 3.25);
    m.ring(x, base, z, 0.25, 2.98, 0.16, wood, 6, false);
    if (tall) {
      const h = 4 + roll(4);
      m.ring(x, 1.34, z, 0.24, 1.43, 0.98, 0x205755, 7, false);
      m.ring(x, 2.77, z, 0.98, h, 0.09, 0x43875c, 7);
    } else {
      m.ring(x, 2.44, z, 0.39, 1.46, 2.27, 0x43875c, 8, false);
      m.ring(x, 3.9, z, 2.27, 1.42, 1.62, 0x76ae50, 8, false);
      m.ring(x, 5.32, z, 1.62, 0.74, 0.54, 0x9ab955);
      for (let k = 0; k < 9; k++)
        fine.ring(
          x + Math.sin(k * 2.21) * 2.17,
          3.74 + roll(4) * 0.11,
          z + Math.cos(k * 2.21) * 2.17,
          0.13,
          0.2,
          0.09,
          gold,
          5,
        );
    }
  }
  function bench(x: number, z: number, s: number) {
    solid(x, z, 2.32, 0.68, 1.01);
    for (const a of [-1, 1]) m.box(x + a * 0.85, base, z, 0.14, 0.4, 0.57, ink);
    for (let j = 0; j < 3; j++) m.box(x, 0.52, z + (j - 1) * 0.19, 2.32, 0.09, 0.16, 0xb46738);
    for (let j = 0; j < 2; j++) m.box(x, 0.67 + j * 0.2, z + s * 0.28, 2.32, 0.16, 0.08, 0xb46738);
    for (const a of [-1, 1]) m.box(x + a * 0.85, 0.46, z + s * 0.28, 0.084, 0.57, 0.09, ink);
  }
  function fountain(x: number, z: number) {
    solid(x, z, 4.88, 4.88, 0.79);
    m.box(x, base, z, 4.84, 0.52, 4.84, wax);
    m.box(x, 0.64, z, 5, 0.14, 5, ivory);
    m.deck(x, 0.79, z, 4.46, 4.46, 0x35b9ce);
    m.ring(x, 0.79, z, 0.75, 1.19, 0.35, ivory);
    m.ring(x, 1.98, z, 0.35, 0.47, 1.49, copper, 12);
    m.ring(x, 2.45, z, 1.37, 0.025, 1.37, 0x61d1db, 12);
    m.ring(x, 2.47, z, 0.26, 1.45, 0, 0xc5f8ec);
    for (let i = 0; i < 8; i++)
      m.ring(
        x + 1.41 * Math.sin((i * pi) / 4),
        0.79,
        z + 1.41 * Math.cos((i * pi) / 4),
        0.09,
        1.66,
        0.046,
        0x9adce5,
        4,
        false,
      );
  }
  function garden(x: number, z: number, width: number, depth: number) {
    m.deck(x, 0.132, z, width, depth, 0x98bb5b);
    for (const s of [-1, 1]) {
      tree(x + s * width * 0.27, z - depth * 0.29, s === 1);
      tree(x + s * width * 0.29, z + depth * 0.25, s !== 1);
      for (let i = -2; i <= 2; i++) {
        const a = x + i * width * 0.17,
          b = z + s * (depth / 2 - 0.51);
        const height = 0.49 + roll(4) * 0.09;
        m.box(a, 0.13, b, width * 0.165, height, 0.82, 0x579852);
        fine.deck(a, 0.131 + height, b, 0.15, 0.16, i % 2 ? gold : 0xe74536);
      }
      solid(x, z + s * (depth / 2 - 0.51), width * 0.86, 0.82, 0.88);
    }
  }
  function plaza(museum: boolean) {
    const h = house(0, -9.35, 24, 12.6, 2, 0, museum ? 27 : 10, true, true);
    gallery(0, -0.12, 23.9);
    if (museum) cupola(0, -9.35, h);
    else campanile(0, -9.35, h);
    for (let i = -2; i <= 2; i++)
      for (let j = 0; j < 2; j++) m.deck(i * 7, 0.132, 3.5 + j * 7, 7, 7, white, stone);
    fountain(0, 7);
    bench(-6, 10, 1);
    bench(6, 10, 1);
    for (const s of [-1, 1]) {
      if (museum) garden(s * 17.8, -8, 7, 14);
      else house(s * 18.16, -9, 8.29, 13.2, 3, s === 1 ? 1 : 3, s === 1 ? 12 : 25);
      for (const v of [2, 11]) tree(s * 15, v, museum);
      tree(s * 10, 6, true);
    }
  }
  function lanes(i: number, j: number, half: number) {
    const main = signs[j][i],
      park = (j === 2 && i === 3) || (j === 3 && i === 0),
      arcade = (i + j) % 3 === 0;
    const lane = (i + j) % 2 ? 2.9 : 1.88,
      shift = (roll(3) - 1) * 1.27;
    for (const s of [-1, 1]) {
      const west = s < 0,
        span = half - lane - s * shift,
        x = s * (half - span / 2);
      const upper = park ? 1 : 1 + roll(j === 3 ? 3 : 4);
      const street = west ? 0 : 1;
      if (park) {
        garden(x, 7.55, span, 14.7);
        bench(x, -1.25, -1);
      } else {
        const porch = arcade && west ? 3 : 0,
          depth = 13.5 - porch;
        house(
          x,
          15.28 - porch - depth / 2,
          span,
          depth,
          upper,
          street,
          west ? main : j === 3 ? -1 : (main + 7) % 31,
          false,
          !west && i === 1,
        );
        if (porch) gallery(x, 15.2, span - 0.86);
      }
      const depth = 11.9 + roll(3) * 0.68;
      house(
        x,
        -15.25 + depth / 2,
        span,
        depth,
        1 + roll(3),
        west ? 3 : 2,
        west && j === 3 ? -1 : (main + (west ? 13 : 4)) % 31,
        false,
        i === 4 && west,
      );
      if (!park && span > 14) tree(x, -0.08, true);
    }
    for (let t = -2; t <= 2; t++) m.deck(shift, 0.135, t * 6.25, lane * 2 - 0.24, 6.25, white, stone);
    // A washing line between the rear apartments, high enough for a van.
    if ((i + j) % 2 === 0) {
      frame(shift, -8);
      const clothes = [0xfaf2d8, 0x49a9b9, 0xd85e4e, 0xffdf9f, 0x417ca1];
      const level = (x: number) => 5.72 + 0.31 * (x / lane) ** 2;
      for (let k = 0; k < 8; k++) {
        const a = lane * (k / 4 - 1),
          b = a + lane / 4,
          y = level(a),
          v = level(b);
        fine.face(ink, [a, y, 0], [b, v, 0], [b, v + 0.03, 0], [a, y + 0.03, 0]);
        fine.face(ink, [b, v, 0], [a, y, 0], [a, y + 0.03, 0], [b, v + 0.03, 0]);
        if (k === 0 || k === 7 || k === 4) continue;
        const col = clothes[(k + i) % 5],
          h = k % 2 ? 0.83 : 0.56;
        fine.face(col, [a + 0.04, y - h, 0.13], [b - 0.04, v - h, 0.14], [b - 0.04, v, 0], [a + 0.04, y, 0]);
        fine.face(col, [b - 0.04, v - h, 0.14], [a + 0.04, y - h, 0.13], [a + 0.04, y, 0], [b - 0.04, v, 0]);
      }
    }
    // Painted chevrons at the two mouths of the service lane.
    for (const s of [-1, 1])
      for (const a of [-1, 1]) {
        const z = 13.86 * s;
        frame(shift, z, s === 1 ? 0 : 2);
        m.face(
          ivory,
          [0, 0.148, 0.46 + a * 0.12],
          [a * 0.84, 0.148, -0.3 + a * 0.12],
          [a * 0.84, 0.148, -0.3 - a * 0.12],
          [0, 0.148, 0.46 - a * 0.12],
        );
      }
    frame();
  }
  function waterfront(i: number, half: number) {
    const span = half - 2.8;
    for (const s of [-1, 1]) {
      const x = s * (half - span / 2);
      house(
        x,
        -6.05,
        span,
        15.2,
        i === 0 ? (s < 0 ? 1 : 3) : s < 0 ? 4 : 2,
        0,
        i === 0 ? (s < 0 ? 0 : 4) : s < 0 ? 11 : 5,
        false,
        s < 0,
      );
      // Trees north of the viaduct; the sea-facing strip stays low and open.
      tree(x, 3.73, true);
      bench(x, 13.91, -1);
      for (const a of [-1, 1]) {
        const u = x + a * 4;
        m.box(u, base, 14, 1.9, 0.55, 0.96, terra);
        m.box(u, 0.67, 14, 2.04, 0.11, 1.08, ivory);
        m.box(u, 0.78, 14, 1.82, 0.51, 0.93, 0x579852);
        solid(u, 14, 2.04, 1.08, 1.29);
      }
    }
  }
  for (let j = 0; j < 4; j++)
    for (let i = 0; i < 5; i++) {
      if ((j === 0 && i > 0 && i < 4) || (j === 1 && (i === 0 || i === 4))) continue;
      cx = (X[i] + X[i + 1]) / 2;
      cz = (Z[j] + Z[j + 1]) / 2;
      const half = (X[i + 1] - X[i]) / 2 - 9.8;
      // Leave the original seaside row, rail viaduct and tram approaches intact.
      street = j
        ? new StreetBlock({ x: cx, z: cz, w: X[i + 1] - X[i], d: Z[j] - Z[j + 1], i, j }, -1)
        : undefined;
      if (!j) waterfront(i, half);
      else if (i === 2 && j < 3) plaza(j === 2);
      else lanes(i, j, half);
      const block = new T.Group();
      block.name = `Porto Lume · ${i},${j}`;
      block.position.set(cx, 0, cz);
      const shell = m.mesh(paint);
      shell.userData.staticFaces = true;
      shell.castShadow = true;
      const detail = new T.LOD();
      detail.addLevel(fine.mesh(paint), 0);
      detail.addLevel(new T.Group(), 72, 0.1);
      block.add(shell, detail);
      if (street) waterfrontDetail.push({ x: cx, z: cz, meshes: street.build(w, studio, block, map) });
      block.userData.cityScenery = true;
      w.scene.add(block);
    }
  const districts = buildDistricts(w, regionalPaint(), m, fine, studio, map);
  return Object.assign(
    (x: number, z: number) => {
      districts(x, z);
      for (const cell of waterfrontDetail) {
        const d = Math.hypot(x - cell.x, z - cell.z);
        for (const mesh of cell.meshes) mesh.visible = d < (mesh.visible ? 116 : 107);
      }
    },
    { map },
  );
}
