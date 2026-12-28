import { shell } from './shells';
import type { StreetBlock } from './streetLayout';
import type { Masonry } from './cityMesh';
import { dial, storefront, enamel, label, roof, stone, windowArt } from './cityPaint';
import type { World } from './layout';
import type { Block } from './region';

const cream = 0xffedc2,
  gold = 0xffb338,
  ink = 0x173a51,
  teal = 0x14666a,
  terra = 0xbd5440,
  wood = 0x834432,
  white = 0xffffff;
const plaster = [0xffda91, 0xe48772, 0xb7cec2, 0xf3af76, 0xffebca, 0x98bfd1, 0xe6bb80];
const trim = [0x205755, 0x416f66, 0x407080, wood];
const sides = [-1, 1];

// Each half-block faces out from a shared back lane. In a plot, +Z always
// points towards the front gate, including on the north side of the lane.
export function buildSuburbs(w: World, b: Block, m: Masonry, fine: Masonry, street: StreetBlock) {
  const width = b.w - 20,
    length = b.d / 2 - 13;
  let origin = 0,
    direction = 1;
  function frame(x = 0, z = 0, side = 0) {
    const turn = (side + (direction < 0 ? 2 : 0)) % 4;
    for (const layer of [m, fine]) layer.frame(origin + x * direction, z * direction, turn);
  }
  function solid(x: number, z: number, a: number, d: number, h: number, lo = 0) {
    w.box(b.x + origin + direction * x, b.z + direction * z, a, d, lo, h);
  }
  function path(x: number, z: number, a: number, d: number, y = 0.14) {
    m.deck(x, y, z, a, d, white, stone);
  }
  function tree(x: number, z: number, cypress = false) {
    solid(x, z, cypress ? 0.82 : 0.46, cypress ? 0.82 : 0.46, cypress ? 6 : 3);
    m.ring(x, 0.12, z, 0.22, 2.62, 0.13, wood, 6, false);
    if (cypress) {
      m.ring(x, 1.1, z, 0.32, 1.64, 0.91, 0x205755, 7, false);
      m.ring(x, 2.74, z, 0.91, 2.6, 0.69, 0x286854, 7, false);
      m.ring(x, 5.34, z, 0.69, 2.5 + (Math.abs(x + z) % 2), 0, 0x46875a, 7);
      return;
    }
    m.ring(x, 2.27, z, 0.21, 0.83, 1.78, 0x38724a, 8, false);
    m.ring(x, 3.1, z, 1.78, 1.12, 1.57, 0x5c983f, 8, false);
    m.ring(x, 4.22, z, 1.57, 0.81, 0.52, 0x96b83e, 8);
    for (let k = 0; k < 10; k++) {
      const angle = k * 2.4 + x,
        y = 3.05 + (k % 4) * 0.29,
        r = 1.68 - (y - 3.05) * 0.18;
      const u = x + Math.sin(angle) * r,
        v = z + Math.cos(angle) * r;
      fine.ring(u, y - 0.14, v, 0.09, 0.16, 0.175, 0xff8b21, 5, false);
      fine.ring(u, y + 0.02, v, 0.175, 0.14, 0.06, gold, 5);
    }
  }
  function flowers(x: number, z: number, a: number) {
    solid(x, z, a, 0.81, 0.78);
    m.box(x, 0.12, z, a, 0.26, 0.8, terra);
    m.box(x, 0.38, z, a - 0.07, 0.37, 0.74, 0x549453);
    const n = Math.floor(a * 3);
    for (let k = 0; k < n; k++) {
      const u = x + a * ((k + 0.5) / n - 0.5),
        v = z + 0.18 * Math.sin(k * 4);
      fine.ring(u, 0.71, v, 0.06, 0.13 + (k % 3) * 0.045, 0.13, [0xf14757, gold, cream, 0xe25b8f][k % 4], 4);
    }
  }
  function bench(x: number, z: number) {
    solid(x, z, 2.4, 0.64, 1.04);
    for (const s of sides) {
      m.box(x + s * 0.9, 0.12, z, 0.11, 0.42, 0.55, ink);
      m.box(x + s * 0.9, 0.41, z - 0.26, 0.09, 0.63, 0.09, ink);
    }
    m.box(x, 0.54, z, 2.4, 0.08, 0.59, 0xbd7246);
    for (const y of [0.7, 0.9]) m.box(x, y, z - 0.32, 2.4, 0.15, 0.08, 0xbd7246);
  }
  function wall(x: number, z: number, a: number) {
    solid(x, z, a, 0.41, 0.97);
    m.box(x, 0.12, z, a, 0.73, 0.33, 0xdfb386);
    m.box(x, 0.85, z, a, 0.12, 0.41, cream);
    fine.panel(x, 0.2, z + 0.17, a, 0.54, white, stone);
  }
  function pier(x: number, z: number, h: number) {
    solid(x, z, 0.58, 0.58, h);
    m.box(x, 0.12, z, 0.51, h - 0.28, 0.51, cream);
    m.box(x, h - 0.16, z, 0.64, 0.16, 0.64, terra);
  }
  function tiles(x: number, z: number, a: number, d: number, h: number, gable: boolean) {
    frame(x, z);
    m.box(0, h - 0.25, 0, a + 0.32, 0.15, d + 0.32, cream);
    m.box(0, h - 0.1, 0, a + 0.8, 0.1, d + 0.8, wood);
    const u = a / 2 + 0.4,
      v = d / 2 + 0.4,
      r = gable ? u : u - Math.min(u * 0.7, v * 0.73),
      peak = h + v * 0.38;
    for (const s of sides) {
      m.face(white, [-s * u, h, s * v], [s * u, h, s * v], [s * r, peak, 0], [-s * r, peak, 0], roof);
      m.face(
        gable ? cream : white,
        [s * u, h, s * v],
        [s * u, h, -s * v],
        [s * r, peak, 0],
        undefined,
        gable ? undefined : roof,
      );
    }
    m.box(0, peak - 0.04, 0, r * 2 + 0.08, 0.15, 0.23, terra);
    if (a > 8) {
      m.box(-u * 0.58, h - 0.02, -v * 0.44, 0.62, peak - h + 0.42, 0.6, terra);
      m.box(-u * 0.58, peak + 0.4, -v * 0.44, 0.83, 0.14, 0.8, cream);
      fine.box(-u * 0.58, peak + 0.54, -v * 0.44, 0.47, 0.28, 0.42, wood);
    }
    frame();
  }
  function door(col: number) {
    m.panel(0, 0.13, 0.025, 1.92, 2.79, cream);
    m.panel(0, 0.13, 0.04, 1.63, 2.64, ink);
    fine.panel(0, 2.42, 0.052, 1.43, 0.26, 0x8bbacc);
    for (const s of sides) {
      fine.panel(s * 0.39, 0.16, 0.06, 0.74, 2.19, col);
      for (const y of [0.3, 1.21]) {
        fine.panel(s * 0.39, y, 0.07, 0.55, 0.8, ink);
        fine.panel(s * 0.39, y + 0.055, 0.08, 0.46, 0.69, col);
      }
      fine.box(s * 0.12, 1.03, 0.11, 0.055, 0.27, 0.1, gold);
    }
    fine.box(1.15, 1.34, 0.065, 0.18, 0.3, 0.14, ink);
    fine.panel(1.15, 1.49, 0.14, 0.11, 0.07, gold);
  }
  function canopy(x: number, a: number, col: number) {
    for (let k = 0; k < 9; k++) {
      const l = x + a * (k / 9 - 0.5),
        r = l + a / 9,
        c = k % 2 ? cream : col;
      m.face(c, [l, 2.85, 1.36], [r, 2.85, 1.36], [r, 3.21, 0], [l, 3.21, 0]);
      fine.face(c, [r, 2.85, 1.36], [l, 2.85, 1.36], [l, 3.21, 0], [r, 3.21, 0]);
      m.panel((l + r) / 2, 2.67, 1.36, r - l, 0.18, c);
    }
  }
  function facade(
    span: number,
    floors: number,
    side: number,
    seed: number,
    shop: number,
    school: boolean,
    open: boolean,
  ) {
    const front = side === 0,
      entry = side % 2 === 0,
      shade = seed % 4,
      col = trim[shade];
    const count = school ? (entry ? 9 : 4) : entry ? (span >= 15 ? 5 : 3) : Math.floor(span / 3.1);
    const pitch = span / count;
    if (open) {
      const run = span / 2 - 1.02;
      for (const s of sides) m.panel(s * (1.02 + run / 2), 0.12, 0.012, run, 0.53, 0xcdac90);
    } else m.panel(0, 0.12, 0.012, span, 0.53, 0xcdac90);
    for (const s of sides) {
      fine.panel(s * (span / 2 - 0.23), 0.13, 0.018, 0.37, floors * 3.45 - 0.26, cream);
      fine.box(s * (span / 2 - 0.32), 0.15, 0.07, 0.087, floors * 3.45 - 0.29, 0.12, 0x987865);
    }
    for (let k = 0; k < count; k++) {
      const x = (k - (count - 1) / 2) * pitch;
      for (let j = 0; j < floors; j++) {
        if (j && school && front && !x) continue;
        if (!j && entry && !x) {
          if (!open) door(col);
          continue;
        }
        if (!j && front && shop >= 0) {
          m.panel(x, 0.32, 0.04, pitch - 0.65, 2.45, white, storefront(shop, k));
          canopy(x, pitch - 0.39, enamel[shop % 8]);
          continue;
        }
        const balcony = !!j && front && !x && !school;
        const y = 3.45 * j + (balcony ? 0.28 : 0.94),
          closed = !school && !balcony && (seed + side + k * 2 + j) % 5 === 0;
        m.panel(
          x,
          y,
          0.035,
          school ? 2.45 : 1.39,
          balcony ? 2.43 : 1.8,
          white,
          windowArt(closed ? 4 + shade : (k + j + seed + side) % 4),
        );
        if (!closed && !school)
          for (const s of sides)
            m.panel(x + s * 0.96, y, 0.047, 0.46, balcony ? 2.43 : 1.8, white, windowArt(4 + shade));
        if (balcony) {
          m.box(x, 3.47, 0.56, 3.1, 0.2, 1.14, cream);
          m.box(x, 4.49, 1.07, 3, 0.07, 0.08, ink);
          for (const s of sides) {
            m.box(x + s * 1.45, 3.67, 1.07, 0.075, 0.82, 0.075, ink);
            fine.box(x + s * 1.45, 4.49, 0.54, 0.075, 0.07, 1.04, ink);
          }
          for (let i = -6; i <= 6; i++) fine.panel(x + i * 0.205, 3.67, 1.08, 0.034, 0.82, ink);
          fine.box(x, 4.22, 1.18, 1.48, 0.25, 0.29, terra);
          fine.box(x, 4.47, 1.2, 1.45, 0.18, 0.26, 0x548648);
          for (let i = -3; i <= 3; i++)
            fine.panel(x + i * 0.19, 4.55, 1.34, 0.14, 0.14, i % 2 ? 0xf25975 : cream);
        } else fine.box(x, y - 0.12, 0.085, school ? 2.59 : 1.66, 0.12, 0.23, cream);
      }
    }
    if (!front) return;
    if (shop >= 0) {
      m.box(0, 2.95, 0.13, 4.48, 0.83, 0.29, cream);
      m.panel(0, 3, 0.29, 4.36, 0.73, white, label(shop));
    } else if (!school) {
      if (floors === 1) canopy(0, 2.96, col);
      fine.panel(1.44, 2.32, 0.05, 0.91, 0.21, white, label(31));
    }
  }
  function house(
    x: number,
    z: number,
    a: number,
    d: number,
    seed: number,
    floors: number,
    shop = -1,
    school = false,
    open = false,
  ) {
    const h = 3.45 * floors + 0.27;
    const color = school ? 0xf4bf60 : plaster[(seed + Math.floor(seed / 7)) % plaster.length];
    if (open) {
      shell(m, solid, x, z, a, d, h - 0.08, color);
      solid(x, z, a + 0.8, d + 0.8, h, h - 0.1);
      if (floors > 1) solid(x, z + d / 2 + 0.56, 3.1, 1.14, 3.67, 3.47);
    } else {
      solid(x, z, a + 0.16, d + 0.16, h);
      m.box(x, 0.12, z, a, h - 0.2, d, color);
    }
    if (floors > 1) m.box(x, 3.32, z, a + 0.18, 0.14, d + 0.18, cream);
    tiles(x, z, a, d, h, seed % 3 === 0);
    for (let side = 0; side < 4; side++) {
      frame(x + ([0, 1, 0, -1][side] * a) / 2, z + ([1, 0, -1, 0][side] * d) / 2, side);
      facade(side % 2 ? d : a, floors, side, seed, shop, school, open && side === 0);
    }
    frame();
  }
  function garage(x: number, z: number, seed: number) {
    solid(x, z, 5.1, 6.6, 3.21);
    m.box(x, 0.12, z, 5, 3.01, 6.5, plaster[(seed + Math.floor(seed / 7)) % plaster.length]);
    tiles(x, z, 5, 6.5, 3.21, false);
    frame(x, z + 3.25);
    m.panel(0, 0.12, 0.02, 4.42, 2.71, cream);
    m.panel(0, 0.13, 0.04, 4.16, 2.55, trim[seed % 4]);
    for (let k = 1; k < 9; k++) fine.panel(0, 0.13 + k * 0.28, 0.06, 4.14, 0.028, ink);
    for (let k = -2; k <= 2; k++) fine.panel(k * 0.76, 2.12, 0.07, 0.65, 0.2, 0x97c3ca);
    fine.box(0, 0.9, 0.1, 0.45, 0.065, 0.12, gold);
    for (let side = 1; side <= 3; side++) {
      frame(x + [0, 2.5, 0, -2.5][side], z - (side === 2 ? 3.25 : 0), side);
      for (const s of sides) m.panel(s * 1.19, 1.46, 0.02, 1.31, 0.85, white, windowArt(1));
    }
    frame();
  }
  function plot(span: number, seed: number, shop: number) {
    const end = length + 3,
      gate = end - 0.75,
      edge = span / 2 - 0.55;
    const drive = shop < 0 && seed % 4 !== 1,
      gx = edge - 3.06;
    const x = drive ? -3.3 : 0,
      a = Math.min(span - (drive ? 10 : 6), 11.6 + (seed % 5)),
      d = 10 + (seed % 3);
    const front = shop < 0 ? 17.5 + (seed % 4) : 20;
    const open = direction === 1 && b.j === 4 && (b.i === 5 || b.i === 6);
    const grass = seed % 2 ? 0xa3be65 : 0x96b762;
    if (open) {
      // Stop the walk at the entrance; keep the garden and rear lane outside the room.
      const half = span / 2 - 0.29;
      for (const s of sides) {
        const edge = x + (s * a) / 2;
        m.deck((s * half + edge) / 2, 0.13, 3 + length / 2, half - s * edge, length, grass);
      }
      for (const [start, stop] of [
        [3, front - d],
        [front + 0.02, end],
      ]) {
        m.deck(x, 0.13, (start + stop) / 2, a, stop - start, grass);
        path(x, (start + stop) / 2, shop < 0 ? 2.1 : a + 1, stop - start);
      }
    } else {
      m.deck(0, 0.13, 3 + length / 2, span - 0.58, length, grass);
      path(x, (3 + end) / 2, shop < 0 ? 2.1 : a + 1, end - 3);
    }
    house(x, front - d / 2, a, d, seed, seed % 3 === 1 && shop < 0 ? 1 : 2, shop, false, open);
    const side = direction === 1 ? 0 : 2;
    street.keep(origin + direction * x, direction * front, side, 3.15, end - front + 2);
    if (drive) {
      const apron = front - 1.5 + (seed % 3);
      street.keep(origin + direction * gx, direction * end, side, 5, 2);
      street.driveway(origin + direction * gx, direction * (apron + 3.1), side, seed);
      path(gx, (apron + end) / 2, 4.53, end - apron);
      for (const s of sides) fine.deck(gx + s * 1.15, 0.15, (apron + end) / 2, 0.24, end - apron, 0xc7ac8c);
      garage(gx, apron - 3.25, seed);
      tree(gx, 6.2);
    }
    if (shop >= 0) {
      for (const s of sides) {
        tree(s * (edge - 2), gate - 3);
        flowers(s * 4.25, front + 2.3, 3.4);
      }
      bench(4, 4.15);
      return;
    }
    const stop = drive ? gx - 2.47 : edge;
    wall((-edge + x - 1.55) / 2, gate, edge + x - 1.55);
    wall((stop + x + 1.55) / 2, gate, stop - x - 1.55);
    for (const s of sides) {
      const u = x + s * 1.55;
      pier(u, gate, 1.63);
      fine.box(u, 1.02, gate + 0.32, 0.4, 0.31, 0.18, teal);
      fine.panel(u, 1.19, gate + 0.42, 0.29, 0.045, gold);
      // Pair of wrought-iron gate leaves held open along the garden walk.
      for (const y of [0.32, 1.26]) fine.box(u, y, gate - 0.94, 0.065, 0.06, 1.4, ink);
      for (let k = 0; k < 7; k++) fine.box(u, 0.36, gate - 0.4 - k * 0.2, 0.038, 1.02, 0.038, ink);
      solid(u, gate - 0.94, 0.08, 1.4, 1.39);
      flowers(x + s * 3.68, gate - 1.5, 3.25);
    }
    if (drive) {
      pier(stop, gate, 1.38);
      pier(gx + 2.47, gate, 1.38);
    }
    if (span >= 32) {
      const hedge = -edge + 1;
      solid(hedge, 12, 1, 14, 1.27);
      m.box(hedge, 0.12, 12, 1, 1.09, 14, 0x39774d);
      for (let k = 0; k < 7; k++) fine.box(hedge, 1.21, 6 + k * 2, 0.98, 0.12 + (k % 3) * 0.08, 1.97, 0x67984d);
    }
    tree(-edge + 2, front + 2.62, seed % 2 === 0);
    tree(drive ? x + 3.45 : edge - 2, front + 2.58, seed % 2 !== 0);
    tree(x - 3.2, 4.05, true);
    if (!drive) tree(x + 4.25, 4.05, true);
  }
  function school() {
    m.deck(0, 0.13, 3 + length / 2, width, length, 0x9aba60);
    path(0, 16, 6, 26);
    path(0, 22, 34, 6, 0.148);
    house(0, 12, 33, 12, 11, 2, -1, true);
    // Clock pavilion and a colonnaded entrance.
    m.box(0, 6.9, 18, 5.6, 3.17, 2.4, cream);
    tiles(0, 18, 5.6, 2.4, 10.15, false);
    m.panel(0, 7.24, 19.23, 2.5, 2.5, white, dial);
    m.box(0, 3.27, 19.49, 10, 0.31, 3.1, teal);
    solid(0, 19.55, 10, 3, 3.58, 3.27);
    for (const s of sides) {
      for (const x of [2.09, 4.61]) {
        m.box(s * x, 0.12, 20.51, 0.38, 3.15, 0.38, cream);
        solid(s * x, 20.51, 0.38, 0.38, 3.27);
      }
      for (let k = 0; k < 3; k++) {
        const x = s * (4.7 + k * 0.67),
          h = 3.3 + k * 0.52,
          c = [0xd94941, teal, gold][k];
        m.ring(x, 0.12, 27, 0.32, h, 0.32, c, 6, false);
        m.ring(x, h + 0.12, 27, 0.32, 0.61, 0.09, cream, 6, false);
        m.ring(x, h + 0.73, 27, 0.09, 0.21, 0, c, 6);
        solid(x, 27, 0.58, 0.58, h + 0.94);
      }
      tree(s * 19, 10, true);
      tree(s * 19, 22);
      tree(s * 14, 26.8);
      bench(s * 10, 19.3);
      flowers(s * 9, 26.8, 4.3);
    }
    // An open book above the doors.
    for (const s of sides) {
      m.panel(s * 0.67, 4.13, 18.12, 1.34, 1.69, teal);
      fine.panel(s * 0.64, 4.28, 18.14, 1.16, 1.63, cream);
      for (let k = 0; k < 5; k++) fine.panel(s * 0.64, 4.57 + k * 0.21, 18.16, 0.84, 0.052, terra);
    }
  }
  function court() {
    // Doubles court across the plot, with runoff at both baselines.
    const z = 3 + length / 2;
    m.deck(0, 0.13, z, width, length, 0x78aa78);
    m.deck(0, 0.14, z, 34, 17, 0xce7051);
    for (const s of sides) {
      for (const d of [4.12, 5.49]) m.deck(0, 0.15, z + s * d, 23.78, 0.07, white);
      m.deck(s * 11.89, 0.152, z, 0.07, 11, white);
      m.deck(s * 6.4, 0.152, z, 0.07, 8.24, white);
      m.box(0, 0.12, z + s * 6.34, 0.12, 1.14, 0.12, teal);
      tree(s * 18.9, z + 6, true);
      tree(s * 18.9, z - 6);
      bench(s * 8, z - 9.34);
      flowers(s * 9, z + 9.6, 6);
    }
    m.deck(0, 0.15, z, 12.8, 0.07, white);
    solid(0, z, 0.14, 12.8, 1.26);
    m.box(0, 1.13, z, 0.065, 0.09, 12.68, white);
    for (let i = 0; i < 7; i++) fine.box(0, 0.24 + 0.14 * i, z, 0.018, 0.018, 12.66, ink);
    for (let i = -44; i <= 44; i++) fine.box(0, 0.2, z + i * 0.14, 0.018, 0.94, 0.018, ink);
  }
  function park() {
    m.deck(0, 0.13, 0, width, 58, 0x95b856);
    path(0, 0, 6, 58);
    path(0, 0, width, 5, 0.145);
    path(0, 0, 12, 12, 0.15);
    for (const s of sides) {
      wall(s * 9, 27, 9.6);
      wall(s * 8.6, -27, 10);
      pier(s * 4.15, 27, 5.12);
      pier(s * 3.61, -27, 1.65);
      m.box(s * 4.15, 4.16, 27, 0.72, 0.25, 0.77, teal);
      m.ring(s * 4.15, 5.12, 27, 0.25, 0.43, 0.48, 0xe97921, 8, false);
      m.ring(s * 4.15, 5.55, 27, 0.48, 0.36, 0.21, gold, 8);
      m.ring(s * 4.15, 5.91, 27, 0.15, 0.31, 0, teal, 6);
      for (const dir of sides) {
        tree(s * 6.5, dir * 24, true);
        tree(s * 11.65, dir * 6, true);
        for (const z of [9, 15, 21]) tree(s * 9.46, dir * z);
        for (const z of [10, 18]) tree(s * 5.62, dir * z);
        bench(s * 8, dir * 3.55);
        for (const z of [12.6, 22]) flowers(s * 5.59, dir * z, 4.3);
        flowers(s * 9.17, dir * 25.75, 5);
      }
    }
    // Enamel orchard sign, readable on both sides of the gate.
    m.box(0, 4.31, 27, 8.28, 1.19, 0.43, teal);
    solid(0, 27, 8.28, 0.43, 5.5, 4.31);
    for (const turn of [0, 2]) {
      frame(0, 27, turn);
      m.panel(0, 4.35, 0.23, 6.7, 1.1, white, label(28));
    }
    frame();
    // A bronze citrus branch with a giant gilded orange above a tiled pool.
    solid(0, 0, 5.7, 5.7, 0.83);
    m.box(0, 0.12, 0, 5.65, 0.55, 5.65, teal);
    m.box(0, 0.67, 0, 5.82, 0.16, 5.82, cream);
    m.deck(0, 0.84, 0, 5.35, 5.35, 0x45c4cc);
    m.ring(0, 0.84, 0, 1.12, 1.14, 0.48, teal, 10, false);
    m.ring(0, 1.98, 0, 0.48, 0.49, 1.23, cream, 10);
    m.ring(0, 2.47, 0, 0.69, 1.04, 1.77, 0xed641f, 12, false);
    m.ring(0, 3.51, 0, 1.77, 1.19, 1.68, 0xff8f16, 12, false);
    m.ring(0, 4.7, 0, 1.68, 0.89, 0.53, gold, 12);
    m.ring(0, 5.59, 0, 0.19, 0.85, 0.11, wood, 6);
    for (const s of sides) {
      const y = 6.04 + s * 0.21;
      m.face(teal, [0, y, 0], [s * 1.4, y + 0.1, 0.39], [s * 2.38, y + 0.87, 0], [s * 0.98, y + 0.92, -0.26]);
      m.face(
        0x529e53,
        [0, y, 0],
        [s * 0.98, y + 0.92, -0.26],
        [s * 2.38, y + 0.87, 0],
        [s * 1.4, y + 0.1, 0.39],
      );
    }
    for (let k = 0; k < 12; k++) {
      const angle = (k * Math.PI) / 6;
      fine.ring(
        Math.cos(angle) * 2.24,
        0.84,
        Math.sin(angle) * 2.24,
        0.098,
        1.3 + (k % 2) * 0.72,
        0,
        0xc5f4ea,
        5,
      );
    }
  }
  frame();
  if (b.i === 3 && b.j === 4) {
    park();
    return;
  }
  path(0, 0, width, 4.6);
  for (const s of sides) {
    direction = s;
    origin = 0;
    frame();
    if (b.i === 4 && b.j === 4) {
      if (s === 1) school();
      else court();
      continue;
    }
    const count = width > 60 ? 2 : 1;
    for (let k = 0; k < count; k++) {
      origin = ((k - (count - 1) / 2) * width) / count;
      frame();
      const seed = b.i * 7 + b.j * 13 + k * 3 + s * 5;
      const shop =
        s === 1 && b.i === 1 && b.j === 4
          ? [16, 20][k]
          : s === -1 && b.i === 7 && b.j === 5
            ? [15, 3][k]
            : b.i === 5 && b.j === 4 && s === 1
              ? 8
              : -1;
      plot(width / count, seed, shop);
    }
  }
  m.frame();
  fine.frame();
}
