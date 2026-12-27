import * as T from 'three';
import { Masonry } from './cityMesh';
import { A1_LENGTH as length, a1, deckHalf, deckY, flare } from './region';
import type { GuideSigns } from './signs';
import type { World } from './layout';

type V = [number, number, number];
const cream = 0xffebc9,
  steel = 0x496575,
  petrol = 0x164354,
  gold = 0xf6ae3d,
  terra = 0xc8543b,
  ivory = 0xfff5dc;
const sides = [-1, 1];
// The lane paths flare with the rail, while
// markings, studs and beams keep a constant width in world metres.
function point(s: number, d: number, y: number): V {
  const p = a1(s, (2 * d) / (1 + flare(s)));
  return [p.x, p.y + y, p.z];
}
export function buildHighway(w: World, signs: GuideSigns) {
  const mat = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
  const m = new Masonry();
  const group = new T.Group();
  group.name = 'A1 • Ponte del Sole';
  w.scene.add(group);
  function flush(label: string, shadow = true) {
    const mesh = m.mesh(mat);
    mesh.castShadow = shadow;
    mesh.name = label;
    group.add(mesh);
  }
  // Lay the deck and its cross section together. The ramp meets the existing
  // square junction tangent to each outer avenue, with a clear turning box.
  const start = 5.4,
    n = Math.ceil((length - 2 * start) / 1.5);
  for (let k = 0; k < n; k++) {
    const a = start + ((length - 2 * start) * k) / n,
      b = start + ((length - 2 * start) * (k + 1)) / n;
    const lo = deckHalf(a),
      hi = deckHalf(b);
    function strip(u: number, v: number, y: number, h: number, col: number, u1 = u, v1 = v) {
      m.face(col, point(a, u, y), point(a, v, h), point(b, v1, h), point(b, u1, y));
    }
    strip(-lo, lo, 0, 0, 0x48515f, -hi, hi);
    strip(lo, -lo, -0.8, -0.8, 0xb6aa95, hi, -hi);
    const median = a >= 18 && b <= length - 18;
    if (median) {
      strip(-0.31, 0.31, 0.81, 0.81, cream);
      strip(-0.11, 0.11, 0.828, 0.828, 0xc29755);
    }
    const s = (a + b) / 2;
    // Use short overlapping contact boxes to follow the curved rails.
    function collision(d: number, e: number, thickness: number) {
      const [x, y, z] = point(a, d, 0),
        [u, v, t] = point(b, e, 0);
      w.box(
        (x + u) / 2,
        (z + t) / 2,
        Math.abs(x - u) + thickness,
        Math.abs(z - t) + thickness,
        Math.min(y, v) - 0.15,
        Math.max(y, v) + 2.4,
      );
    }
    if (median) collision(0, 0, 0.57);
    for (const side of sides) {
      const x = side * lo,
        z = side * hi;
      function edge(u: number, v: number, y: number, h: number, c: number) {
        strip(x - side * u, x - side * v, y, h, c, z - side * u, z - side * v);
      }
      edge(0, 0, -0.8, 1.01, 0xb3ab9f);
      edge(0, 0.39, 1.01, 1.01, cream);
      edge(0.39, 0.39, 1.01, 0, 0xd9c8a8);
      edge(0.4, 0.4, 0.27, 0.43, steel);
      edge(-0.04, -0.04, -0.5, -0.16, petrol);
      edge(-0.05, -0.05, -0.16, -0.05, gold);
      edge(0.08, 0.08, 1.24, 1.37, petrol);
      edge(0.075, 0.18, 1.37, 1.37, 0x4c767e);
      edge(0.91, 1.06, 0.013, 0.013, ivory);
      if (k % 3 === 0) {
        const [xx, y, zz] = point(s, side * (deckHalf(s) - 0.14), 0);
        m.box(xx, y + 1, zz, 0.12, 0.38, 0.12, steel);
        edge(0.399, 0.399, 0.63, 0.758, k % 6 === 0 ? gold : ivory);
      }
      if (median) {
        strip(side * 0.31, side * 0.4, 0.81, 0, 0xb8afa4);
        strip(side * 0.71, side * 0.86, 0.01, 0.01, 0xf4ba4a);
        if (k % 4 === 0) strip(side * 0.33, side * 0.34, 0.63, 0.49, gold);
      } else if (side > 0) strip(-0.068, 0.068, 0.012, 0.012, ivory);
      if (s > 39 && s < length - 39 && k % 5 < 2) strip(side * 4.51, side * 4.68, 0.013, 0.013, ivory);
      collision(x - side * 0.2, z - side * 0.2, 0.43);
    }
    if (k % 86 === 85 || k === n - 1) flush('A1 • deck ' + Math.floor(k / 86));
  }
  // Close the three profiles where the centre divider and both outer rails start.
  for (const side of sides) {
    const z = -598 - start;
    for (const edge of sides)
      m.box(side * 318 + edge * (deckHalf(start) - 0.18), 0, z, 0.38, 1.015, 0.12, steel);
    const end = start + (Math.ceil(((18 - start) * n) / (length - 2 * start)) * (length - 2 * start)) / n;
    m.box(side * 318, 0, -598 - end, 0.64, 0.82, 0.12, gold);
    for (const h of [0.14, 0.44]) m.box(side * 318, h, -597.93 - end, 0.61, 0.14, 0.04, 0x28354a);
  }
  // Chevrons follow the outside of each bend, facing approaching traffic.
  for (const side of sides)
    for (let k = 0; k < 6; k++) {
      const s = side === 1 ? 56 + k * 12 : length - 56 - k * 12;
      const { x, z, yaw } = a1(s, -9.39);
      const a = yaw + (side > 0 ? -0.57 : Math.PI + 0.57);
      const p = (u: number, v: number, h = 0): V => [
        x + Math.cos(a) * u - Math.sin(a) * h,
        v,
        z + Math.sin(a) * u + Math.cos(a) * h,
      ];
      m.box(x, 1, z, 0.1, 1.45, 0.1, steel);
      m.face(petrol, p(-0.92, 1.55), p(0.92, 1.55), p(0.92, 2.53), p(-0.92, 2.53));
      for (const j of [-0.55, 0.22])
        for (const y of [1.64, 2.44]) {
          const q = (u: number, v: number) => p(side * u, v, 0.022);
          m.face(gold, q(j, y), q(j + 0.34, y), q(j + 0.73, 2.04), q(j + 0.4, 2.04));
        }
    }
  for (let x = -250; x <= 250; x += 25) {
    const y = deckY(x);
    if (y > 1.6) {
      m.box(x, -0.12, -690, 2.8, y - 0.68, 11, 0xc8b89f);
      m.box(x, y - 1.5, -690, 3.5, 0.71, 18, 0x978b7c);
    }
    if (Math.abs(x) % 50 === 0) {
      m.box(x, y + 0.8, -690, 0.19, 6.08, 0.19, petrol);
      m.box(x, y + 6.88, -690, 0.21, 0.15, 4.4, petrol);
      for (const d of sides) {
        m.box(x, y + 6.78, -690 + d * 2.2, 0.53, 0.32, 1.38, steel);
        m.box(x, y + 6.74, -690 + d * 2.2, 0.42, 0.05, 1.12, ivory);
      }
      w.box(x, -690, 0.22, 0.22, y + 0.75, y + 7.07);
      w.box(x, -690, 0.53, 5.78, y + 6.74, y + 7.1);
    }
  }
  flush('A1 • rails, delineators and piers');
  // Twin terracotta portals, fan stays and a gold finial at the river crossing.
  for (const x of [-68, 68]) {
    for (const d of sides) {
      const z = -690 + d * 10.5;
      m.box(x, -0.12, z, 4.1, 7.34, 3.02, 0x9b9484);
      m.box(x, 7.22, z, 2.5, 29.42, 1.85, terra);
      m.box(x, 36.64, z, 2.66, 0.36, 2, cream);
      m.box(x, 37, z, 2.34, 1.35, 1.67, petrol);
      m.box(x, 38.35, z, 2.02, 0.24, 1.48, gold);
      for (const wing of sides) {
        m.box(x + wing * 1.23, 7.22, z, 0.15, 29.25, 1.28, 0x9d4433);
        for (let i = 0; i < 6; i++) {
          const u = x + wing * (14 + 8.6 * i),
            h = 28.5 + i * 1.21;
          const p: V = [u, 6.36, z - d * 1.02],
            q: V = [x, h, z - d * 0.65];
          m.face(cream, p, [u, 6.62, p[2]], [x, h + 0.26, q[2]], q);
          m.face(
            cream,
            [u, 6.45, p[2] - 0.07],
            [u, 6.45, p[2] + 0.07],
            [x, h + 0.1, q[2] + 0.07],
            [x, h + 0.1, q[2] - 0.07],
          );
          m.box(u, 6.1, p[2], 0.62, 0.65, 0.48, terra);
        }
      }
      w.box(x, z, 2.6, 1.85, 6.2, 38.59);
    }
    for (const h of [25, 34.7]) {
      m.box(x, h, -690, 2.1, 1.23, 21, terra);
      m.box(x, h + 1.23, -690, 2.21, 0.22, 21, cream);
    }
  }
  flush('Ponte del Sole • portal frames and cable stays');
  for (const x of [-198, 198]) signs.gantry(x, -690, x < 0 ? 6 : 4, x < 0 ? 4 : 5, 9.27, deckY(x), true);

  // Sloping river banks frame the northern span, below the playable deck.
  m.deck(0, -0.067, -742, 162, 246, 0x279496);
  for (const side of sides) {
    m.box(side * 82, -0.16, -741, 3.5, 1.05, 250, 0x9d9b7f);
    for (let i = 0; i < 25; i++)
      m.deck(side * (4 + ((i * 23) % 74)), -0.055, -631 - ((i * 29) % 131), 0.2, 5 + ((i * 7) % 20), 0x69c1b1);
  }
  for (let i = 0; i < 122; i++) {
    const x = (i % 2 ? 1 : -1) * (91 + ((i * 23) % 173)),
      z = -618 - ((i * 11) % 51);
    const h = 3 + ((i * 7) % 9);
    m.box(x, -0.12, z, 0.58, 2, 0.58, 0x6f4935);
    m.ring(x, 1.4, z, 1.9, h, 0.04, i % 3 === 0 ? 0x235c47 : 0x467844, 6);
  }
  flush('Fiume Lume • green belt', false);
}
