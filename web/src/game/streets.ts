import * as T from 'three';
import { HALF as H, X, Z, type World } from './layout';

// Same sRGB swatches as source/citykit.py. All mesh heights here are absolute.
const asphalt = 0x545866,
  line = 0xf7edce,
  stone = 0xb3a796,
  curb = 0xe5d6ba,
  pave = 0xc9bcaa;
const iron = 0x46525d,
  petrol = 0x173a51,
  gold = 0xf4ad4b,
  teal = 0x14666a,
  red = 0xd94739;
const sides = [-1, 1],
  track = -14.98;
type Point = [number, number, number];
type Stamp = [number, number, number, number, number, number, number, number];

export function buildStreets(w: World) {
  let seed = 488;
  function rnd() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const root = new T.Group();
  root.name = 'Via Marina • Passeggiata e ferrovia';
  w.scene.add(root);
  const solid = new T.MeshLambertMaterial(),
    paint = new T.MeshLambertMaterial({ polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
  const cube = new T.BoxGeometry(),
    plane = new T.PlaneGeometry().rotateX(-Math.PI / 2);
  const transform = new T.Object3D(),
    tint = new T.Color();
  const boxes: Stamp[] = [],
    marks: Stamp[] = [];
  function box(x: number, y: number, z: number, sx: number, sy: number, sz: number, c: number, angle = 0) {
    boxes.push([x, y + sy / 2, z, sx, sy, sz, c, angle]);
  }
  function mark(x: number, z: number, sx: number, sz: number, c = line, y = 0.009, angle = 0) {
    marks.push([x, y, z, sx, 1, sz, c, angle]);
  }
  function batch(stamps: Stamp[], geometry: T.BufferGeometry, material: T.Material, shadow: boolean) {
    if (!stamps.length) return;
    const mesh = new T.InstancedMesh(geometry, material, stamps.length);
    stamps.forEach(([x, y, z, sx, sy, sz, c, a], i) => {
      transform.position.set(x, y, z);
      transform.scale.set(sx, sy, sz);
      transform.rotation.y = a;
      transform.updateMatrix();
      mesh.setMatrixAt(i, transform.matrix);
      mesh.setColorAt(i, tint.setHex(c));
    });
    mesh.receiveShadow = true;
    mesh.castShadow = shadow;
    root.add(mesh);
    stamps.length = 0;
  }
  // Flush by neighbourhood to allow frustum culling. Folded foliage and bevels
  // share one triangle buffer, with no temporary Three meshes per detail.
  const pos: number[] = [],
    rgb: number[] = [];
  function tri(a: Point, b: Point, c: Point, color: number) {
    pos.push(...a, ...b, ...c);
    tint.setHex(color);
    for (let i = 0; i < 3; i++) rgb.push(tint.r, tint.g, tint.b);
  }
  function quad(a: Point, b: Point, c: Point, d: Point, color: number) {
    tri(a, b, c, color);
    tri(a, c, d, color);
  }
  const facets = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
  function flush(shadow = true) {
    batch(boxes, cube, solid, shadow);
    batch(marks, plane, paint, false);
    if (!pos.length) return;
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    geo.setAttribute('color', new T.Float32BufferAttribute(rgb, 3));
    geo.computeVertexNormals();
    const mesh = new T.Mesh(geo, facets);
    mesh.receiveShadow = true;
    mesh.castShadow = shadow;
    root.add(mesh);
    pos.length = rgb.length = 0;
  }
  function slab(l: number, r: number, n: number, s: number, c = pave, y = 0.12) {
    box((l + r) / 2, -0.35, (n + s) / 2, r - l, y + 0.35, s - n, c);
  }
  // Continuous road bed, including a recessed backing for millimetre-wide
  // export gaps. Keep the original canal entirely open to the water below.
  slab(-150, 150, -214, -17.5, asphalt, 0);
  for (const side of sides) {
    slab(side < 0 ? -150 : 24, side < 0 ? -24 : 150, -17.5, 17.5, asphalt, 0);
  }
  slab(-24, 24, -17.5, 10.65, asphalt, -0.045);
  slab(-24, -9.82, 10.65, 17.5, iron, -0.14);
  slab(11.26, 24, 10.65, 17.5, iron, -0.14);
  // Slab edges use longitudinal cut stone, two rows of saw cuts and inset drains.
  function edge(horizontal: boolean, a: number, b: number, fixed: number, side: number) {
    const run = b - a;
    if (run < 1) return;
    function strip(u: number, v: number, length: number, width: number, c: number, y = 0.124) {
      const f = fixed + side * v;
      if (horizontal) mark(u, f, length, width, c, y);
      else mark(f, u, width, length, c, y);
    }
    const mid = (a + b) / 2,
      count = Math.round(run / 1.55),
      step = run / count;
    strip(mid, 0.115, run, 0.23, curb);
    strip(mid, 0.253, run, 0.035, stone);
    strip(mid, 1.28, run - 0.6, 0.019, stone);
    strip(mid, 2.31, run - 0.6, 0.021, stone);
    for (let i = 1; i < count; i++) strip(a + i * step, 1.15, 0.018, 2.3, i % 3 ? stone : 0xa19789, 0.126);
    strip(mid, -0.13, run, 0.26, 0x474f5c, 0.004);
    if (run < 12) return;
    for (const u of [a + 4, b - 4]) {
      strip(u, -0.23, 0.72, 0.34, 0x292e39, 0.012);
      for (let j = -3; j <= 3; j++) strip(u + j * 0.09, -0.23, 0.036, 0.3, 0x798187, 0.016);
    }
  }
  // A local road coordinate frame: u runs along the road, v across it.
  function road(horizontal: boolean, axis: number, a: number, b: number, half = H, first = true, last = true) {
    function stripe(u: number, v: number, len: number, width: number, c = line, y = 0.009) {
      if (horizontal) mark(u, axis + v, len, width, c, y);
      else mark(axis + v, u, width, len, c, y);
    }
    const l = a + (first ? 3.35 : 0.5),
      r = b - (last ? 3.35 : 0.5);
    if (r <= l) return;
    for (const s of sides) {
      if (s < 0 ? !first : !last) continue;
      const end = s < 0 ? a : b;
      for (let k = -6; k <= 6; k++) stripe(end - s * 1.25, (k * half) / 7, 1.84, half / 14);
      stripe(end - s * 2.68, (horizontal ? -1 : 1) * s * half * 0.49, 0.21, half * 0.88);
    }
    const count = Math.max(1, Math.round((r - l) / 4.25));
    for (let k = 0; k < count; k++)
      stripe(l + ((k + 0.5) * (r - l)) / count, 0, Math.min(2, (r - l) * 0.6), 0.12);
    for (const s of sides) {
      stripe((l + r) / 2, s * (half - 0.5), r - l, 0.082, 0xdad5c5);
      if (r - l < 16) continue;
      const dir = horizontal ? s : -s,
        u = (l + r) / 2 + dir * 3,
        v = s * half * 0.46;
      stripe(u, v, 1.87, 0.17);
      for (const wing of sides) {
        const angle = wing * dir * 0.6;
        if (horizontal) mark(u + dir * 0.67, axis + v + wing * 0.2, 0.78, 0.14, line, 0.01, angle);
        else mark(axis + v + wing * 0.2, u + dir * 0.67, 0.14, 0.78, line, 0.01, -angle);
      }
    }
  }
  for (let j = 0; j < Z.length; j++) {
    const south = Z[j] - H,
      north = j === 4 ? -214 : Z[j + 1] + H;
    for (let i = -1; i < X.length; i++) {
      const a = i < 0 ? -150 : X[i] + H,
        b = i === 5 ? 150 : X[i + 1] - H;
      const central = j === 0 && i === 2;
      if (central) {
        // The original southbound portal occupies x=1.72..8.13.
        slab(a, 1.72, north, -17.5);
        slab(8.13, b, north, -17.5);
        edge(true, a, 1.72, north, 1);
        edge(true, 8.13, b, north, 1);
        edge(false, north + 2.4, -17.5, 1.72, -1);
        edge(false, north + 2.4, -17.5, 8.13, 1);
        road(false, 4.925, north, -17.5, 3.205, true, false);
        for (const s of sides) {
          slab(s < 0 ? a : 24, s < 0 ? -24 : b, -17.5, south);
          edge(false, north + 2.4, south, s < 0 ? a : b, -s);
        }
      } else {
        slab(a, b, north, south, j === 4 || i < 0 || i === 5 ? 0xbeb6a5 : pave);
        if (j !== 4) edge(true, a, b, north, 1);
        edge(true, a, b, south, -1);
        if (i >= 0) edge(false, north + 2.4, south - 2.4, a, 1);
        if (i < 5) edge(false, north + 2.4, south - 2.4, b, -1);
      }
      if (i >= 0 && i < 5 && !central) {
        if (i === 2 && j === 1) {
          road(true, Z[j], a, 1.72);
          road(true, Z[j], 8.13, b);
        } else road(true, Z[j], a, b);
      }
      if (i >= 0 && j < 4) road(false, X[i], north, south);
    }
    flush(false);
  }
  // Flare from the harbour's 8.6 m carriageway to the first intersection.
  for (const s of sides) {
    const x = 24 * s,
      u = 26.6 * s;
    for (const d of sides) {
      const z = 1.7 + d * H,
        t = 1.7 + d * 4.3;
      tri([x, 0.12, t], [u, 0.12, z], [x, 0.12, z], pave);
      quad([x, 0, t], [u, 0, z], [u, 0.12, z], [x, 0.12, t], curb);
      mark((x + u) / 2, (z + t) / 2 + d * 0.11, 2.78, 0.17, curb, 0.125, -s * d * Math.atan2(1.1, 2.6));
    }
    for (const z of [-0.349, -1.691]) {
      mark(87 * s, z, 126, 0.21, 0x333846, 0.014);
      mark(87 * s, z, 126, 0.102, 0xa9a99f, 0.021);
    }
  }
  flush(false);
  const lampPositions: { x: number; z: number }[] = [];
  function lamp(x: number, z: number, dx: number, dz: number) {
    lampPositions.push({ x: x + dx * 1.32, z: z + dz * 1.32 });
    w.box(x, z, 0.33, 0.33, 0, 4.8);
    box(x, 0.12, z, 0.33, 0.44, 0.33, petrol);
    box(x, 0.56, z, 0.15, 4.13, 0.15, teal);
    for (const y of [0.56, 3.72, 4.57]) box(x, y, z, 0.2, 0.095, 0.2, gold);
    box(
      x + dx * 0.66,
      4.55,
      z + dz * 0.66,
      0.14 + 1.32 * Math.abs(dx),
      0.11,
      0.14 + 1.32 * Math.abs(dz),
      petrol,
    );
    box(x + dx * 1.32, 4.42, z + dz * 1.32, 0.43 + Math.abs(dx) * 0.39, 0.18, 0.43 + Math.abs(dz) * 0.39, teal);
    box(
      x + dx * 1.32,
      4.345,
      z + dz * 1.32,
      0.35 + Math.abs(dx) * 0.39,
      0.075,
      0.35 + Math.abs(dz) * 0.39,
      0xffe6a4,
    );
  }
  function signal(x: number, z: number, s: number) {
    w.box(x, z, 0.28, 0.28, 0, 3.5);
    box(x, 0.12, z, 0.14, 3.23, 0.14, petrol);
    box(x, 0.12, z, 0.28, 0.38, 0.28, iron);
    box(x, 2.14, z, 0.46, 1.19, 0.46, 0x243544);
    for (let k = 0; k < 3; k++) {
      const y = 2.32 + k * 0.38;
      box(x, y - 0.11, z - s * 0.24, 0.22, 0.22, 0.04, [0x2ee4ad, 0x795b34, 0x722e34][k]);
      box(x - s * 0.24, y - 0.11, z, 0.04, 0.22, 0.22, [0x2c564d, 0x795b34, 0xff5140][k]);
      box(x, y + 0.13, z - s * 0.31, 0.32, 0.048, 0.18, iron);
      box(x - s * 0.31, y + 0.13, z, 0.18, 0.048, 0.32, iron);
    }
    box(x, 3.33, z, 0.48, 0.08, 0.48, gold);
  }
  function hydrant(x: number, z: number) {
    w.box(x, z, 0.42, 0.31, 0, 0.91);
    box(x, 0.12, z, 0.33, 0.13, 0.33, iron);
    box(x, 0.25, z, 0.24, 0.61, 0.24, red);
    box(x, 0.5, z, 0.49, 0.16, 0.17, red);
    box(x, 0.76, z, 0.31, 0.08, 0.31, gold);
    box(x, 0.86, z, 0.14, 0.085, 0.14, iron);
  }
  function palm(x: number, z: number, h: number) {
    w.box(x, z, 0.52, 0.52, 0, h);
    box(x, 0.12, z, 1.16, 0.022, 1.16, stone);
    box(x, 0.142, z, 0.94, 0.02, 0.94, 0x795845);
    const lean = rnd() * 0.55 - 0.275;
    for (let i = 0; i < 8; i++) {
      const d = 0.41 - i * 0.021;
      box(
        x + (lean * i) / 8,
        0.16 + ((h - 0.16) * i) / 8,
        z,
        d,
        (h - 0.16) / 8 + 0.025,
        d,
        i % 2 ? 0xa2714f : 0x89563d,
        i * 0.39,
      );
    }
    for (let i = 0; i < 14; i++) {
      const a = i * 2.4 + h,
        r = 1.65 + rnd() * 0.82,
        dx = Math.cos(a),
        dz = Math.sin(a),
        rise = i / 14;
      function leaf(t: number, v: number, y: number): Point {
        return [x + lean + dx * r * t - dz * v, h + y, z + dz * r * t + dx * v];
      }
      const base = leaf(0, 0, 0),
        ridge = leaf(0.49, 0, 0.21 + rise * 0.81),
        tip = leaf(1, 0, rise * 1.8 - 1.03);
      for (const side of sides) {
        const mid = leaf(0.44, side * 0.36, ridge[1] - h - 0.18),
          outer = leaf(0.76, side * 0.225, rise * 1.25 - 0.44);
        const c = (side === 1 ? [0x347856, 0x5f9849, 0x92b854] : [0x245f52, 0x43875c, 0x75a247])[
          Math.floor(rise * 3)
        ];
        tri(base, ridge, mid, c);
        tri(mid, ridge, outer, c);
        tri(outer, ridge, tip, c);
      }
    }
  }
  for (let j = 0; j < Z.length; j++) {
    const z = Z[j];
    X.forEach((x, i) => {
      for (const s of sides)
        if (j === 0 || j === 2 || i === 2 || i === 3) signal(x + s * 6.08, z + s * 6.08, s);
      if (j < 4) {
        const mid = (z + Z[j + 1]) / 2,
          s = (i + j) % 2 ? 1 : -1;
        lamp(x + s * 6.25, mid, -s, 0);
        if (j > 0 && i !== 0 && i !== 5) palm(x - s * 6.45, mid + 4, 4.45 + rnd() * 1.8);
      }
      if (i === 5 || (!j && i === 2)) return;
      const mid = (x + X[i + 1]) / 2;
      lamp(mid + 11, z - 6.23, 0, 1);
      hydrant(x + 11, z - 6.1);
      if (j > 1) {
        palm(mid - 5, z - 6.45, 4.6 + rnd() * 1.5);
        lamp(mid - 11, z + 6.25, 0, -1);
      }
    });
    flush();
  }
  // Stone quay, seaward balustrade, timber seats and mooring rings. Keep
  // the first 5 metres clear for the delivery zone and the walking route.
  for (const s of sides) {
    const mid = s * 87;
    slab(s < 0 ? -150 : 24, s < 0 ? -24 : 150, 7.1, 17.5, 0xd2c2a8);
    edge(true, mid - 63, mid + 63, 7.1, 1);
    box(mid, -1.1, 17.25, 126, 1.21, 0.5, 0x817979);
    box(mid, 0.12, 17.05, 126, 0.22, 0.65, curb);
    for (const h of [0.51, 0.81, 1.13]) box(mid, h, 17.05, 126, 0.068, 0.078, h === 1.13 ? teal : iron);
    w.box(mid, 17.05, 126, 0.65, -1, 2.6);
    for (let k = 0; k < 42; k++) {
      const x = s * (24.5 + 3 * k);
      box(x, 0.34, 17.05, 0.13, 0.87, 0.13, petrol);
      box(x, 1.21, 17.05, 0.18, 0.06, 0.18, gold);
      if (k % 3 === 0) {
        box(x, -0.64, 17.59, 0.69, 0.69, 0.23, 0x2a3640);
        box(x, -0.5, 17.72, 0.32, 0.4, 0.05, iron);
      }
    }
    for (let i = 0; i < 10; i++) {
      const x = s * (29 + i * 12.6);
      palm(x, 12.95, 4.45 + rnd() * 1.85);
      if (i % 2 === 0) lamp(x + 4 * s, 15.9, 0, -1);
      const bx = x + 6 * s;
      for (const d of sides) box(bx + d * 0.82, 0.12, 14.62, 0.105, 0.43, 0.6, petrol);
      for (let b = 0; b < 4; b++) box(bx, 0.55, 14.35 + b * 0.17, 2.16, 0.08, 0.148, 0xbe7046);
      for (const d of sides) box(bx + d * 0.82, 0.55, 14.31, 0.09, 0.65, 0.09, petrol);
      for (let b = 0; b < 3; b++) box(bx, 0.71 + b * 0.17, 14.36, 2.16, 0.145, 0.07, 0xde9353);
      w.box(bx, 14.6, 2.16, 0.72, 0, 1.2);
    }
    for (let k = 0; k < 63; k++) mark(s * (25 + 2 * k), 13.4, 0.025, 7.9, stone, 0.124);
    for (const z of [11.23, 11.49, 15.45, 15.71]) mark(mid, z, 126, 0.105, 0x9b7965, 0.126);
    flush();

    // Harbour Line: match source/town.py section 05. The piers straddle
    // each road in the furnishing strip, leaving both through lanes intact.
    const center = s * 105,
      length = 162;
    box(center, 4.2, track, length, 0.37, 4.83, stone);
    box(center, 4.57, track, length, 0.034, 2.77, 0x657280);
    for (let k = 0; k < 250; k++) box(s * (24.32 + k * 0.648), 4.604, track, 0.234, 0.11, 2.079, 0x674536);
    for (const d of sides) {
      const z = track + d * 0.699,
        edgeZ = track + d * 2.32;
      box(center, 4.714, z, length, 0.106, 0.085, iron);
      box(center, 4.82, z, length, 0.08, 0.162, 0xa9a99f);
      box(center, 4.24, edgeZ, length, 0.32, 0.27, teal);
      box(center, 4.48, edgeZ, length, 0.065, 0.29, gold);
      for (const h of [4.78, 5.12]) box(center, h, edgeZ, length, 0.055, 0.055, iron);
      for (let i = 0; i < 54; i++) box(s * (25 + 3 * i), 4.57, edgeZ, 0.076, 0.58, 0.076, petrol);
    }
    w.box(s * 87, track, 126, 4.83, 4.2, 4.57);
    const middle = s < 0 ? 80 : 82;
    for (const p of [25.48, 38.66, middle - 6.66, middle + 6.66, 127.34, 140.66, 159, 179]) {
      const x = s * p;
      box(x, 0.12, track, 0.84, 3.64, 2.18, 0xb0a393);
      box(x, 0.12, track, 1.15, 0.51, 2.5, stone);
      box(x, 3.62, track, 1.54, 0.32, 3.36, curb);
      box(x, 3.94, track, 2.18, 0.26, 4.61, iron);
      for (const d of sides) box(x, 0.63, track + d * 1.1, 0.7, 0.26, 0.04, gold);
      if (p < 150) w.box(x, track, 1.15, 2.5, 0, 4.2);
    }
    flush();
  }
  // Perimeter roads end at retaining walls with hazard boards; soft ridges
  // and sunlit hill towns break up the skyline beyond the playable district.
  for (const s of sides) {
    box(s * 149.77, -1, -98.25, 0.46, 2.39, 231.5, stone);
    box(s * 149.77, 1.39, -98.25, 0.49, 0.16, 231.5, curb);
    w.box(s * 149.77, -98.25, 0.49, 231.5, -1, 4);
    for (const z of Z)
      for (let i = -4; i <= 4; i++) box(149.52 * s, 0.54, z + i, 0.06, 0.61, 0.99, i % 2 ? gold : petrol);
    for (let i = 0; i < 13; i++)
      if (i !== 1 && Z.every((z) => Math.abs(z - (10 - i * 18)) > H + 0.65))
        palm(s * 145, 10 - i * 18, 4 + rnd() * 2);
  }
  box(0, 0, -213.75, 300, 2.8, 0.5, stone);
  box(0, 2.8, -213.75, 300, 0.23, 0.63, curb);
  w.box(0, -213.75, 300, 0.63, 0, 5);
  for (const x of X)
    for (let i = -4; i <= 4; i++) box(x + i, 0.54, -213.46, 0.99, 0.61, 0.09, i % 2 ? line : red);
  flush();
  // A continuous inlet under the model's animated canal, then offshore bands
  // of gradually deeper water. Small facets catch light near the quayside.
  box(0, -1.04, 13.96, 48, 0.215, 7.08, 0x229db1);
  const bands = [17.5, 25, 41, 67, 104, 165, 650];
  for (let i = 0; i < 6; i++) {
    const a = bands[i],
      b = bands[i + 1];
    box(
      0,
      -1.04,
      (a + b) / 2,
      1150,
      0.23,
      b - a,
      [0x29abb4, 0x27a4b1, 0x229db1, 0x2094aa, 0x208aa2, 0x217e96][i],
    );
    for (let j = 0; j < 165; j++) {
      const x = (rnd() - 0.5) * (320 + i * 43),
        z = a + (b - a) * rnd(),
        r = (0.2 + rnd()) * (i + 1),
        y = -0.794 + rnd() * 0.012;
      quad(
        [x - r, y, z],
        [x, y, z - 0.083],
        [x + r, y, z],
        [x - r * 0.3, y, z + 0.125],
        j % 7 ? [0x49bec0, 0x238da2, 0x34b4be][j % 3] : 0x86e4df,
      );
    }
  }
  for (let i = 0; i < 11; i++) {
    const x = -180 + i * 36 + rnd() * 12,
      z = 48 + rnd() * 88,
      h = 5 + rnd() * 9;
    box(x, -0.85, z, h * 0.87, h * 0.12, h * 0.24, i % 2 ? petrol : red);
    box(x, 0, z, 0.1, h, 0.1, iron);
    tri([x, 0.67, z], [x, h, z], [x - h * 0.39, 0.67, z], 0xffedc2);
    tri([x + 0.24, 0.68, z], [x + 0.24, h * 0.78, z], [x + h * 0.29, 0.68, z], i % 3 ? 0xffb338 : 0xed9776);
  }
  flush(false);
  // Back the silhouette all the way down to street level, including the
  // viaduct portals; keep the full width of the southern horizon open.
  for (const s of sides) box(235 * s, -4, -128, 170, 4, 291, 0x879862);
  box(0, -4, -273, 300, 4, 118, 0x879862);
  for (let k = 0; k < 66; k++) {
    const angle = -0.67 + k * 0.069,
      dx = Math.cos(angle),
      dz = -Math.sin(angle);
    const x = dx * (302 + 50 * rnd()),
      z = -85 + dz * (302 + 54 * rnd()),
      h = 21 + 68 * rnd();
    const apex: Point = [x, h, z];
    function foot(i: number): Point {
      return [x + 87 * Math.cos((i * Math.PI) / 4), -5, z + 68 * Math.sin((i * Math.PI) / 4)];
    }
    for (let i = 0; i < 8; i++)
      tri(foot(i), foot(i + 1), apex, [0x72968b, 0x779692, 0x819e94, 0x94aa93][k % 4]);
  }
  for (let i = 0; i < 105; i++) {
    const x = i < 50 ? (i % 2 ? 1 : -1) * (162 + 32 * rnd()) : rnd() * 360 - 180;
    const z = i < 50 ? -24 - rnd() * 189 : -223 - rnd() * 28;
    const h = 6 + 24 * rnd(),
      sx = 6 + 9 * rnd();
    box(x, -3, z, sx, h + 3, 10, [0xe4c59f, 0xd49b7b, 0x9ab4ae, 0xd5c6a9][i % 4]);
    box(x, h, z, sx + 0.6, 0.7, 10.6, 0xb96b54);
    box(x, h + 0.7, z, sx * 0.51, 2, 6, 0xe6d4b8);
    for (let y = 4; y < h - 1; y += 3.4) box(x, y, z, sx + 0.05, 0.89, 10.05, 0x647c83);
  }
  flush(false);
  return lampsAtNight(w.scene, lampPositions);
}
// A warm pool of light under each street lamp during Midnight Run. One shared
// alpha texture keeps the race readable without a point light for every pole.
export function lampsAtNight(scene: T.Scene, spots: { x: number; z: number }[]) {
  const n = 64,
    rgba = new Uint8Array(n * n * 4);
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const r = Math.hypot(i - 31.5, j - 31.5) / 32;
      rgba.set([255, 178, 71, Math.round(190 * Math.max(0, 1 - r) ** 2)], 4 * (j * n + i));
    }
  const texture = new T.DataTexture(rgba, n, n);
  texture.needsUpdate = true;
  texture.magFilter = T.LinearFilter;
  const warm = new T.MeshBasicMaterial({
    map: texture,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
  });
  const light = new T.InstancedMesh(new T.PlaneGeometry(9, 9).rotateX(-Math.PI / 2), warm, spots.length);
  const panel = new T.MeshBasicMaterial({ color: 0xffdb8e });
  const bulbs = new T.InstancedMesh(new T.BoxGeometry(0.47, 0.095, 0.47), panel, spots.length);
  const m = new T.Matrix4();
  spots.forEach(({ x, z }, i) => {
    light.setMatrixAt(i, m.makeTranslation(x, 0.145, z));
    bulbs.setMatrixAt(i, m.makeTranslation(x, 4.376, z));
  });
  scene.add(light, bulbs);
  bulbs.visible = light.visible = false;
  return (night: boolean) => {
    bulbs.visible = light.visible = night;
  };
}
