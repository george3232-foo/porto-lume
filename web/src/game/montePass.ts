import * as T from 'three';
import { Masonry } from './cityMesh';
import { countryLane, countryY } from './country';
import type { StreetsWorld } from './spatial';

type Point = [number, number, number];
// Chamfered limestone beds. Each toe follows the grade; the weathered caps
// are closer to horizontal than the strata beneath them.
function crag(
  m: Masonry,
  w: StreetsWorld,
  x: number,
  z: number,
  a: number,
  b: number,
  h: number,
  rand: () => number,
) {
  const corners = [
    [-0.72, 1],
    [0.72, 1],
    [1, 0.72],
    [1, -0.72],
    [0.72, -1],
    [-0.72, -1],
    [-1, -0.72],
    [-1, 0.72],
  ];
  const y = countryY(x, z),
    lean = rand() - 0.5;
  const palette = [0x98715d, 0xc49872, 0xdeb480, 0xa77a60, 0xe1bc8d, 0xc99a73, 0xf2d199];
  const beds = h < 4 ? [0, 0.37, 0.87, 1] : [0, 0.16, 0.46, 0.52, 0.57, 0.79, 0.94, 1];
  let prev: Point[] = [];
  for (const [k, f] of beds.entries()) {
    const scale = 1 - f * f * 0.48 - (k === 3 && h >= 4 ? 0.07 : 0);
    const ring = corners.map(([u, v]): Point => {
      const dx = a * (u * scale * (1 - 0.055 * rand()) + lean * 0.36 * f * f),
        dz = b * v * scale * (1 - 0.055 * rand());
      const base = countryY(x + dx, z + dz);
      return [
        x + dx,
        base + (y - base) * f * 0.35 + h * f * (1 + lean * 0.14 * v + 0.036 * rand()) - (k ? 0 : 0.28),
        z + dz,
      ];
    });
    if (k)
      for (let i = 0; i < 8; i++) {
        const j = (i + 1) % 8,
          c = palette[k - 1];
        m.face(c, prev[i], prev[j], ring[j]);
        m.face(rand() < 0.83 ? c : palette[Math.min(6, k)], prev[i], ring[j], ring[i]);
        if (f === 1) m.face(0xf2d6a6, ring[i], ring[j], [x, y + h * 1.1, z]);
      }
    prev = ring;
  }
  const lo = countryY(x + a, z) - 0.28,
    hi = countryY(x - a, z) + 1.1 * h;
  for (const [sx, sz] of [
    [1, 0.73],
    [0.73, 1],
    [0.86, 0.86],
  ])
    w.box(x, z, 2 * a * sx, 2 * b * sz, lo, hi);
}
function crown(m: Masonry, x: number, y: number, z: number, r: number, c: number) {
  m.ring(x, y, z, 0.28 * r, 0.33 * r, r, c, 7, false);
  m.ring(x, y + 0.33 * r, z, r, 0.38 * r, 0.74 * r, c, 7, false);
  m.ring(x, y + 0.71 * r, z, 0.74 * r, 0.17 * r, 0.31 * r, 0x83954b, 7);
}
function plant(m: Masonry, kind: number) {
  if (kind === 0) {
    m.ring(0, -0.16, 0, 0.31, 7, 0.13, 0x715244, 7);
    for (let i = 0; i < 5; i++) {
      const a = i * 2.4,
        x = Math.sin(a),
        z = Math.cos(a);
      m.face(0x694337, [-0.16 * z, 4.1, 0.16 * x], [0.16 * z, 4.1, -0.16 * x], [x * 1.85, 6.42, z * 1.85]);
      crown(m, x * 1.78, 5.78 + i * 0.14, z * 1.78, 1.96, i % 2 ? 0x476438 : 0x516f3c);
    }
    crown(m, 0, 6.59, 0, 2.48, 0x627e38);
  } else if (kind === 1) {
    m.ring(0, -0.12, 0, 0.25, 2, 0.18, 0x725140);
    m.ring(0, 1.3, 0, 0.25, 1.5, 1.08, 0x234f41, 9, false);
    m.ring(0, 2.8, 0, 1.08, 4.4, 0.89, 0x305c42, 9, false);
    m.ring(0, 7.2, 0, 0.89, 4, 0.35, 0x416a43, 9, false);
    m.ring(0, 11.2, 0, 0.35, 1.2, 0, 0x5c7841, 9);
  } else {
    for (let i = 0; i < 8; i++) {
      const x = Math.sin(i * 2.4),
        z = Math.cos(i * 2.4),
        h = 0.44 + 0.18 * (i % 3);
      m.face(
        i % 2 ? 0x7c924c : 0xb1a952,
        [z * 0.18, -0.12, -x * 0.18],
        [-z * 0.18, -0.12, x * 0.18],
        [x * 0.77, h, z * 0.77],
      );
      if (i % 2)
        m.face(
          i === 3 ? 0xffb02e : 0x987aba,
          [x * 0.57 - z * 0.064, h * 0.7, z * 0.57 + x * 0.064],
          [x * 0.57 + z * 0.064, h * 0.7, z * 0.57 - x * 0.064],
          [x * 0.77, h * 1.2, z * 0.77],
        );
    }
  }
}
export function pass(w: StreetsWorld, m: Masonry, mat: T.Material, add: (mesh: T.Mesh, range: number) => void) {
  let seed = 3751;
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const forms = [0, 1, 2].map((k) => {
    plant(m, k);
    return m.mesh(mat).geometry;
  });
  const roads = [false, true].map((n) => Array.from({ length: 1113 }, (_, u) => countryLane(-1, n, u)));
  function clear(u: number, z: number, a: number, b: number) {
    if (u - a < 696 || u + a > 1204 || z - b < -592 || z + b > -196) return false;
    if (u + a >= 1103 && u - a <= 1121 && z + b >= -527 && z - b <= -291) return false;
    if (u + a >= 940 && z + b >= -413 && z - b <= -395) return false;
    if (u + a >= 1070 && z + b >= -464 && z - b <= -369) return false;
    for (let i = Math.floor(u - a - 9); i <= Math.min(1112, u + a + 9); i++)
      for (const lane of roads) {
        const du = Math.max(0, Math.abs(u - i) - a),
          dz = Math.max(0, Math.abs(z - lane[i]) - b);
        if (du * du + dz * dz < 81) return false;
      }
    return true;
  }
  const used: Point[] = [];
  // Paired faces on the outside of each hairpin point towards the exit.
  const markers: Point[] = [];
  for (const lane of roads)
    for (let i = 708; i < 1064; i += 4) {
      const side = Math.sign(lane[i] - lane[i - 4]);
      if (!side || side * (lane[i] - lane[i + 4]) <= 0) continue;
      for (const u of [i - 6, i, i + 6]) {
        const x = -u,
          z = lane[u] + side * 12,
          y = countryY(x, z);
        if (!clear(u, z, 0.2, 0.65)) continue;
        markers.push([u, z, 1]);
        used.push([u, z, 1]);
        m.box(x, y - 0.05, z, 0.1, 1.52, 0.1, 0x55565a);
        m.box(x, y + 1.16, z, 0.11, 1.02, 1.13, 0xffc649);
        w.box(x, z, 0.12, 1.13, y - 0.05, y + 2.18);
        for (const s of [-1, 1]) {
          m.frame(x, z, s === 1 ? 1 : 3);
          m.panel(0, y + 1.2, 0.06, 1.04, 0.94, 0x202e39);
          const a = -s * side;
          for (const t of [-1, 1])
            m.face(
              0xfff3d6,
              [a * 0.3, y + 1.67 + t * 0.4, 0.067],
              [a * -0.08, y + 1.67, 0.067],
              [a * -0.39, y + 1.67, 0.067],
              [0, y + 1.67 + t * 0.4, 0.067],
            );
        }
        m.frame();
      }
    }
  const bends = m.mesh(mat);
  bends.name = 'Monte • tornanti';
  add(bends, 225);
  function unobstructed(u: number, z: number, a: number, b: number) {
    return clear(u, z, a, b) && !markers.some(([x, t]) => Math.abs(x - u) < a + 1 && Math.abs(z - t) < b + 1);
  }
  for (let section = 0; section < 4; section++) {
    const start = 696 + 127 * section;
    const grove: T.Matrix4[][] = [[], [], []];
    function tree(u: number, z: number, kind: number, s: number, formal = false) {
      const r = [4, 1.2, 0.82][kind] * s;
      if (!formal && !clear(u, z, r, r)) return;
      if (!formal && used.some(([x, t, a]) => (x - u) ** 2 + (z - t) ** 2 < (a + r * 0.71) ** 2)) return;
      const y = countryY(-u, z),
        matrix = new T.Matrix4()
          .makeRotationY(rand() * 6.28)
          .scale(new T.Vector3(s, s, s))
          .setPosition(-u, y, z);
      grove[kind].push(matrix);
      if (kind !== 2) {
        used.push([u, z, r * 0.65]);
        const d = (kind ? 0.53 : 0.62) * s;
        w.box(-u, z, d, d, y - 0.12 * s, y + (kind ? 12.4 : 7) * s);
        if (kind) w.box(-u, z, 2 * s, 2 * s, y + 1.65 * s, y + 10 * s);
        else w.box(-u, z, 6 * s, 6 * s, y + 5.8 * s, y + 8.75 * s);
      }
    }
    for (let j = 0; j < 100; j++) {
      const u = start + rand() * 127,
        z = -588 + rand() * 390;
      const a = 5 + rand() * 12,
        b = 6 + rand() * 13;
      if (
        !unobstructed(u, z, a, b) ||
        used.some(([x, t, r]) => (x - u) ** 2 + (z - t) ** 2 < (r + a * 0.71) ** 2)
      )
        continue;
      const h = (0.48 + rand() * 1.65) * a;
      crag(m, w, -u, z, a, b, h, rand);
      used.push([u, z, Math.max(a, b)]);
      for (let k = 0; k < 4; k++) {
        const x = u + (rand() - 0.5) * 2.5 * a,
          t = z + (rand() - 0.5) * 2.6 * b,
          r = 1.3 + rand() * a * 0.39;
        if (!unobstructed(x, t, r, r)) continue;
        crag(m, w, -x, t, r, r, r * (0.5 + rand() * 0.88), rand);
        used.push([x, t, r]);
      }
    }
    for (const lane of roads)
      for (let u = start + 4; u < Math.min(start + 127, 1070); u += 9) {
        const side = lane[u] > lane[704] ? 1 : -1,
          z = lane[u] + side * (16 + rand() * 8),
          r = 2 + rand() * 4;
        if (unobstructed(u, z, r, r)) {
          crag(m, w, -u, z, r, r, r * (0.55 + rand()), rand);
          used.push([u, z, r]);
        }
      }
    const rock = m.mesh(mat);
    rock.name = 'Monte • calcarenite';
    add(rock, 425);
    for (let j = 0; j < 125; j++) {
      const u = start + 127 * rand(),
        z = -589 + 390 * rand(),
        kind = rand() < 0.4 ? 1 : 0;
      for (let i = 0; i < 3; i++) tree(u + rand() * 13, z + rand() * 13, kind, 0.68 + rand() * 0.77);
    }
    if (section === 3) {
      for (let i = 0; i < 8; i++)
        for (const z of [-452, -378]) tree(1133 + 8 * i, z, 1, 1.02 + 0.08 * (i % 3), true);
      for (const [u, z] of [
        [1149, -395],
        [1160, -390],
        [1139, -383],
        [1189, -417],
        [1185, -438],
        [1136, -444],
      ])
        tree(u, z, 0, 1.34, true);
    }
    for (let i = 0; i < 420; i++) {
      const u = start + 127 * rand(),
        z =
          i % 2 || u > 1060
            ? -590 + 390 * rand()
            : countryLane(-1, i % 4 === 0, u) + (rand() < 0.5 ? -1 : 1) * (11 + rand() * 9);
      for (let j = 0; j < 4; j++) tree(u + rand() * 4, z + rand() * 4, 2, 0.42 + rand() * 0.96);
    }
    grove.forEach((list, k) => {
      const batch = new T.InstancedMesh(forms[k], mat, list.length);
      list.forEach((matrix, i) => batch.setMatrixAt(i, matrix));
      batch.name = ['Monte • pineta', 'Monte • cipressi', 'Monte • macchia'][k];
      add(batch, k === 2 ? 96 : 340);
    });
  }
}
