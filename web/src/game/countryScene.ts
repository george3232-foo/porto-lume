import * as T from 'three';
import { buildBosco } from './bosco';
import { buildMonte } from './monte';
import { buildValle } from './valle';
import { buildAirport } from './airport';
import type { Climate } from './skyState';
import type { Spot } from './layout';
import type { StreetsWorld } from './spatial';
import { Masonry } from './cityMesh';
import { countryPaving, countryY, countryLane, laneMargin } from './country';

type Surface = { a: Spot; b: Spot; c: Spot; d: Spot; dirt: boolean };
type Point = [number, number, number];
const roadInk = 0x555968,
  ivory = 0xfff3ce,
  ochre = 0xe9b857,
  iron = 0x264656;
const regions = [
  [-1220, -1072],
  [-1072, -872],
  [-872, -688],
  [-688, -432],
  [-432, -336],
  [336, 412],
  [412, 696],
  [696, 776],
  [776, 1000],
  [1000, 1220],
];
const pt = (x: number, z: number, dy = 0): Point => [x, countryY(x, z) + dy, z];
function land(w: StreetsWorld) {
  const m = new Masonry(),
    paving: Surface[] = [],
    lambert = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
  countryPaving((a, b, c, d, dirt) => paving.push({ a, b, c, d, dirt }));
  const tiles: { mesh: T.Mesh; lo: number; hi: number; far: number }[] = [];
  function add(lo: number, hi: number, name: string, far = 435, shadow = false) {
    const mesh = m.mesh(lambert);
    mesh.name = 'Strade • ' + name;
    mesh.castShadow = shadow;
    w.scene.add(mesh);
    tiles.push({ mesh, lo, hi, far });
  }
  function strip(l: number, r: number, n: number, s: number, v: number, t: number, color: number, y = 0) {
    if (r - l < 0.0001 || Math.max(s - n, t - v) < 0.0001) return;
    if (s - n < 0.00001) m.face(color, pt(l, n, y), pt(r, t, y), pt(r, v, y));
    else if (t - v < 0.00001) m.face(color, pt(l, n, y), pt(l, s, y), pt(r, t, y));
    else m.face(color, pt(l, n, y), pt(l, s, y), pt(r, t, y), pt(r, v, y));
  }
  for (const [lo, hi] of regions) {
    // Split the grass at *both* edges of each carriageway. This avoids a
    // depth conflict even where a mountain switchback crosses the grade.
    const bands = paving.filter((q) => q.a.x < hi && q.c.x > lo);
    const edges = new Set([lo, hi]);
    for (let x = lo; x < hi; x += 4) edges.add(x);
    for (const p of bands) {
      if (p.a.x > lo) edges.add(p.a.x);
      if (p.c.x < hi) edges.add(p.c.x);
    }
    const values = [...edges].sort((a, b) => a - b);
    const forest = lo < 0,
      pass = hi <= -688;
    for (let k = 0; k < values.length - 1; k++) {
      const l = values[k],
        r = values[k + 1],
        mid = (l + r) / 2;
      const here = bands.filter((q) => q.a.x < mid && q.c.x > mid).sort((a, b) => a.a.z - b.a.z);
      function verge(left: number, right: number, n: number, v: number) {
        const palette = forest
          ? pass
            ? [0x99955b, 0xa7a468, 0x929557, 0x9c9a63]
            : [0x7b9b55, 0x739250, 0x779955, 0x7c9956]
          : [0xa9af66, 0xb3b66c, 0xb2b16c, 0xb6b569];
        // Broad sun-bleached bands keep the grain across a pasture subtle.
        let z = left,
          z1 = right;
        const cell = pass ? 16 : 29;
        for (let j = -610 + cell; j < Math.max(n, v); j += cell) {
          if (j < Math.min(z, z1)) continue;
          const s = Math.max(z, Math.min(j, n)),
            t = Math.max(z1, Math.min(j, v));
          const f = Math.sin(mid * 0.021 + j * 0.041) + Math.sin(mid * 0.055 - j * 0.025);
          strip(l, r, z, s, z1, t, palette[Math.min(3, Math.max(0, Math.floor(f + 2)))]);
          z = s;
          z1 = t;
        }
        strip(l, r, z, n, z1, v, palette[2]);
      }
      let left = -610,
        right = -610;
      for (const { a, b, c, d, dirt } of here) {
        const edge = (a: Spot, b: Spot, t: number) => a.z + ((t - a.x) * (b.z - a.z)) / (b.x - a.x);
        const n = edge(a, d, l),
          s = edge(b, c, l),
          v = edge(a, d, r),
          t = edge(b, c, r);
        verge(left, right, n, v);
        strip(l, r, n, s, v, t, dirt ? 0xbd9564 : roadInk);
        left = s;
        right = t;
        if (b.z - a.z > 30) continue;
        const centre = (s + n) / 2,
          other = (v + t) / 2;
        const nearIntersection = [760, 856, 1140, -1112, 564, -556].some((x) => Math.abs(mid - x) < 6);
        if (!nearIntersection) {
          for (const side of [-1, 1]) {
            const p = centre + (s - n) * side * 0.455,
              q = other + (t - v) * side * 0.455;
            strip(l, r, p - 0.075, p + 0.075, q - 0.075, q + 0.075, ivory, 0.014);
            const p2 = centre + (s - n) * side * 0.479,
              q2 = other + (t - v) * side * 0.479;
            strip(l, r, p2 - 0.17, p2 + 0.17, q2 - 0.17, q2 + 0.17, 0x79736b, 0.009);
          }
          if (pass || Math.floor(mid / 4) % 2 === 0)
            strip(
              l,
              r,
              centre - 0.072,
              centre + 0.072,
              other - 0.072,
              other + 0.072,
              pass ? ochre : ivory,
              0.014,
            );
        }
      }
      verge(left, right, -180, -180);
    }
    add(lo, hi, 'terra ' + lo);
    for (const { a, b, c, d, dirt } of bands) {
      if (b.z - a.z < 30 || a.x < lo || a.x >= hi) continue;
      const x = (a.x + c.x) * 0.5;
      for (const side of [-1, 1]) {
        const paint = x + (c.x - a.x) * (dirt ? 0.215 : 0.44) * side;
        m.deck(
          paint,
          countryY(paint, a.z) + 0.013,
          (a.z + b.z) / 2,
          dirt ? 0.39 : 0.13,
          b.z - a.z,
          dirt ? 0xcca878 : ivory,
        );
      }
      if (!dirt)
        for (let i = a.z + 2; i < b.z - 3; i += 6) m.deck(x, countryY(x, i) + 0.014, i, 0.144, 2.85, ivory);
    }
    // Stone parapets at the edge of the playable area. Their top follows
    // the same segmented incline as the collision strip underneath.
    for (const z of [-609.87, -180.13]) {
      for (let x = lo; x < hi; x += 4) {
        const y = countryY(x, z);
        for (const s of [-0.18, 0.18])
          m.face(
            0xab9770,
            pt(x, z + s, -0.4),
            pt(x + 4, z + s, -0.4),
            pt(x + 4, z + s, 1.07),
            pt(x, z + s, 1.07),
          );
        strip(x, x + 4, z - 0.195, z + 0.195, z - 0.195, z + 0.195, 0xe9c384, 1.07);
        if (x % 12 === 0) m.box(x, y - 0.18, z, 0.49, 1.48, 0.47, 0xe8cb98);
      }
    }
    for (const s of [-1, 1])
      if ((lo === -1220 && s < 0) || (hi === 1220 && s > 0)) {
        const h = countryY(s * 1220, 0);
        m.box(1219.83 * s, h - 0.2, -395, 0.35, 1.3, 430, 0xae9b75);
        m.box(1219.83 * s, h + 1.1, -395, 0.45, 0.13, 430, 0xeace9c);
      }
    for (let x = lo + 8; x < hi; x += 16) {
      if (Math.abs(x) > 1110 || x > 754 || [-1112, -556, 564].some((n) => Math.abs(n - x) < 10)) continue;
      for (const north of [false, true]) {
        const y = countryY(x, 0),
          u = Math.abs(x);
        for (const side of [-1, 1]) {
          const z = countryLane(x, north, u) + side * (laneMargin(x, north, u) + 0.53);
          m.box(x, y - 0.06, z, 0.135, 0.83, 0.115, ivory);
          m.box(x, y + 0.48, z, 0.14, 0.19, 0.12, iron);
          m.box(x, y + 0.525, z, 0.148, 0.085, 0.13, side < 0 ? 0xee8c32 : 0xffce6a);
          w.box(x, z, 0.145, 0.125, y - 0.06, y + 0.77);
        }
      }
    }
    add(lo, hi, 'pietra ' + lo, 205, true);
  }
  return (eye: Spot, cut: number) => {
    for (const { mesh, lo, hi, far } of tiles) {
      const dx = Math.max(0, lo - eye.x, eye.x - hi),
        dz = Math.max(0, -610 - eye.z, eye.z + 180);
      mesh.visible = dx * dx + dz * dz < Math.min(cut, far) ** 2;
    }
  };
}

function horizon(w: StreetsWorld) {
  const m = new Masonry(),
    mat = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
  const ranges: { mesh: T.Mesh; side: number }[] = [];
  for (const side of [-1, 1]) {
    // The north side shares the A1 hillside in avenues.ts.
    {
      const z = -180;
      const mountain = (u: number, d: number): Point => {
        const x = side * Math.min(1220, u),
          y = countryY(x, z);
        const high = side < 0 ? 1 : 0.61;
        const amp =
          0.5 +
          0.19 * Math.sin(u * 0.024 + d * 0.008) +
          0.14 * Math.sin(u * 0.049 - d * 0.04) +
          0.17 * Math.cos(u * 0.011 + d * 0.085) +
          0.06 * Math.cos(u * 0.131 + d * 0.051);
        const foot = Math.min(1, (u - 336) / 115);
        const grade = d < 15 ? -0.25 : Math.max(-0.2, (d - 15) * (0.23 + 0.64 * amp) * high * foot);
        return [side * u, y + grade - 0.085, z + d];
      };
      for (let u = 336; u < 1416; u += 12) {
        for (const [d, f] of [
          [0, 14],
          [14, 52],
          [52, 91],
          [91, 140],
          [140, 185],
          [185, 269],
          [269, 412],
        ]) {
          const a = mountain(u, d),
            b = mountain(u + 12, d),
            c = mountain(u + 12, f),
            e = mountain(u, f);
          const color = (p: Point) =>
            p[1] > 100
              ? 0x7c948a
              : p[1] > 49
                ? 0x60826d
                : p[1] > 27
                  ? 0x688b55
                  : p[1] > 11
                    ? 0x769444
                    : 0x91a455;
          m.face(color(c), a, b, c);
          m.face(color(e), a, c, e);
        }
      }
    }
    for (let z = -610; z < -180; z += 12) {
      const v = (z: number, d: number): Point => [
        side * (1220 + d),
        countryY(side * 1220, z) -
          0.1 +
          (side < 0 ? 1 : 0.52) *
            d *
            (0.45 + 0.14 * Math.cos(z / 36 + d / 32) + 0.2 * Math.sin(z / 25 + d * 0.033)),
        Math.min(-180, z),
      ];
      for (let d = 0; d < 310; d += 45)
        m.face(
          d < 90 ? 0x648c53 : d < 180 ? 0x55785c : 0x738678,
          v(z, d),
          v(z + 12, d),
          v(z + 12, d + 45),
          v(z, d + 45),
        );
    }
    const mesh = m.mesh(mat);
    mesh.name = 'Sierra • ' + side;
    w.scene.add(mesh);
    ranges.push({ mesh, side });
  }
  return (eye: Spot) => {
    for (const { mesh, side } of ranges) mesh.visible = side * eye.x > -91 && eye.z < 125;
  };
}

// Roadside wayfinding is legible in either camera. The sign backs and bolts
// stay solid even after dark; the enamel plate has a restrained night fill.
function guideposts(w: StreetsWorld) {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 1024;
  const c = canvas.getContext('2d')!;
  const labels = [
    'Bosco    /    Monte Alto',
    'Valle Verde   /   Aeroporto',
    'Porto Lume   •   Centro',
    'Cascata Azzurra',
    'Cooperativa Verde',
    'Partenze    /    Arrivals',
    'Belvedere',
    'A1    /    Porto Lume',
  ];
  labels.forEach((label, i) => {
    const y = i * 128;
    c.fillStyle = i === 1 || i === 5 ? '#175478' : '#105350';
    c.fillRect(0, y, 1024, 128);
    c.strokeStyle = '#fff6d4';
    c.lineWidth = 4;
    c.strokeRect(7, y + 7, 1010, 114);
    c.fillStyle = '#ffcc63';
    c.fillRect(31, y + 27, 130, 74);
    c.font = '700 53px Outfit, sans-serif';
    c.textAlign = 'center';
    c.fillStyle = '#162f46';
    c.fillText(
      i === 5 ? 'PLM' : i === 2 || i === 7 ? '01' : i === 1 || i === 4 ? 'S 2' : 'S 1',
      96,
      y + 83,
      116,
    );
    c.textAlign = 'left';
    c.font = '600 66px Outfit, sans-serif';
    c.fillStyle = '#fff5dc';
    c.fillText(label, 188, y + 88, 795);
  });
  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  const mat = new T.MeshLambertMaterial({ map: tex, emissiveMap: tex, emissive: 0xaaaaaa, color: 0xbbbbbb });
  const mesh = new Masonry(),
    faces = new Masonry();
  const signs: [number, number, number, number][] = [];
  for (const side of [-1, 1])
    for (const z of [-300, -518]) {
      signs.push(
        [side * 349, z + side * 9.2, -side, side === 1 ? 1 : 0],
        [side * 372, z - side * 9.2, side, 2],
      );
      signs.push([side * 403, z + side * 9.2, -side, side === 1 ? 4 : 3]);
    }
  signs.push([737, -290.8, -1, 5], [733, -508.8, -1, 5], [-1085, -309.2, 1, 6], [-1085, -527.2, 1, 6]);
  for (const [x, z, dir, i] of signs) {
    const y = countryY(x, z),
      h = y + 2.21,
      span = 5.55;
    mesh.frame(x, z, dir > 0 ? 1 : 3);
    faces.frame(x, z, dir > 0 ? 1 : 3);
    for (const s of [-1, 1]) {
      mesh.box(s * 1.8, y - 0.05, 0, 0.097, 2.95, 0.097, iron);
      w.box(x, z - 1.8 * s, 0.14, 0.14, y, y + 2.86);
    }
    mesh.box(0, h, -0.04, span + 0.1, 0.795, 0.15, iron);
    w.box(x, z, 0.18, span + 0.1, h, h + 0.79);
    faces.panel(0, h + 0.048, 0.04, span, 0.699, 0xffffff, [1, 128 * i + 1, 1023, 128 * (i + 1) - 1]);
  }
  const steel = mesh.mesh(new T.MeshLambertMaterial({ vertexColors: true })),
    enamel = faces.mesh(mat);
  steel.name = 'Provincia • guideposts';
  enamel.name = 'Provincia • enamel';
  steel.castShadow = true;
  w.scene.add(steel, enamel);
  return (c: Climate, eye: Spot) => {
    steel.visible = enamel.visible = Math.abs(eye.x) > 105;
    mat.emissiveIntensity = 0.34 + 0.56 * c.night;
  };
}
export function buildCountry(w: StreetsWorld) {
  const roads = land(w),
    hills = horizon(w),
    signs = guideposts(w);
  const builders = [buildMonte(w), buildBosco(w), buildValle(w), buildAirport(w)];
  return (c: Climate, eye: Spot, t: number, reduced: boolean) => {
    const cut = w.scene.fog instanceof T.FogExp2 ? 2.23 / w.scene.fog.density : 415;
    roads(eye, cut);
    hills(eye);
    signs(c, eye);
    for (const draw of builders) draw(c, eye, t, reduced);
  };
}
