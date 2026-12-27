import * as T from 'three';
import { Masonry } from './cityMesh';
import type { StreetsWorld } from './spatial';
import type { Climate } from './skyState';
import type { Spot } from './layout';

const { sin, cos, PI, hypot, abs } = Math,
  tau = PI * 2;
type P = [number, number, number];
type Stamp = [number, number, number, number, number];
const wood = 0x84533c,
  bark = 0x624438,
  cream = 0xffedc2,
  teal = 0x14666a,
  amber = 0xffb338;

export function buildBosco(w: StreetsWorld) {
  const root = new T.Group();
  root.name = 'Bosco';
  w.scene.add(root);
  const b = new Masonry(),
    mat = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
  const layers: { mesh: T.Object3D; x: number; z: number; range: number; r: number }[] = [];
  function register(mesh: T.Object3D, name: string, x: number, z: number, range: number, r: number) {
    mesh.name = name;
    root.add(mesh);
    layers.push({ mesh, x, z, range, r });
  }
  function finish(
    name: string,
    x: number,
    z: number,
    range: number,
    r: number,
    shadow = true,
    material: T.Material = mat,
  ) {
    const mesh = b.mesh(material);
    mesh.castShadow = shadow;
    register(mesh, name, x, z, range, r);
    return mesh;
  }
  let seed = 20071;
  function rand() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const jitter = (s: number) => (2 * rand() - 1) * s;
  // A tapered branch or pole between two sockets, with end grain on the cut face.
  function limb(a: P, d: P, r: number, s: number, color = wood, end = color, n = 5) {
    const axis = new T.Vector3().fromArray(d).sub(new T.Vector3().fromArray(a)).normalize();
    const u = new T.Vector3(abs(axis.x) < 0.9 ? 1 : 0, 0, abs(axis.x) < 0.9 ? 0 : 1).cross(axis).normalize(),
      v = axis.clone().cross(u);
    const edge = (p: P, i: number, size: number): P =>
      new T.Vector3()
        .fromArray(p)
        .addScaledVector(u, size * cos((i * tau) / n))
        .addScaledVector(v, size * sin((i * tau) / n))
        .toArray();
    for (let i = 0; i < n; i++) {
      const l = edge(d, i, s),
        h = edge(d, i + 1, s);
      b.face(color, edge(a, i, r), edge(a, i + 1, r), h, l);
      if (end !== color) b.face(end, l, h, d);
    }
  }
  function crown(x: number, y: number, z: number, r: number, h: number, c: number, top: number, n = 6) {
    b.ring(x, y, z, r * 0.37, h * 0.41, r, c, n, false);
    b.ring(x, y + h * 0.41, z, r, h * 0.59, 0, top, n);
  }
  // Three local species. Bake branch forks and multi-lobed crowns once per species.
  const breeze = { value: new T.Vector2() };
  const leaves = mat.clone();
  leaves.onBeforeCompile = (shader) => {
    shader.uniforms.breeze = breeze;
    shader.vertexShader =
      'uniform vec2 breeze;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
float phase=dot(instanceMatrix[3].xz,vec2(.53,.29));
transformed.xz+=breeze*position.y*(.65+.35*sin(phase+position.y*.45));`,
      );
  };
  const species = ['Pino', 'Leccio', 'Cipresso', 'Macchia', 'Asfodeli'];
  const prototypes = species.map((_, i) => {
    if (i < 3) {
      b.ring(0, 0, 0, 0.36, 0.85, 0.215, bark, 7, false);
      b.ring(0, 0.85, 0, 0.215, 5, 0.125, wood, 7);
    }
    if (i === 2) {
      for (let j = 0; j < 3; j++) crown(0.09 * j, 1 + j * 3.1, 0, 1.42 - j * 0.28, 6, 0x194937, 0x386645, 7);
    } else if (i < 2) {
      const oak = i === 1,
        y = oak ? 4.6 : 7.1;
      for (let k = 0; k < 4; k++) {
        const x = 1.87 * cos(k * 1.57),
          z = 1.87 * sin(k * 1.57);
        limb([0, y - 2.35 + k * 0.22, 0], [x, y + 0.39, z], 0.16, 0.09, bark, bark, 4);
        crown(
          x,
          y - 0.58 + rand() * 0.55,
          z,
          oak ? 2.27 : 2.04,
          oak ? 4.18 : 2.44,
          oak ? 0x436233 : 0x225640,
          k % 2 ? 0x74913c : 0x51833e,
        );
      }
      crown(0, y + 1, 0, 2.52, oak ? 3.7 : 2.8, 0x39643b, oak ? 0x91a94a : 0x629747, 7);
    } else if (i === 3) {
      for (let k = -1; k <= 1; k++)
        crown(k * 0.62, -0.08, k * 0.3, 0.76, 1.1 + rand() * 0.77, 0x476333, k ? 0x718637 : 0x94a541, 5);
    } else {
      for (let k = 0; k < 11; k++) {
        const x = jitter(0.65),
          z = jitter(0.65),
          h = 0.2 + rand() * 0.48;
        b.face(
          k % 2 ? 0x97aa48 : 0xd2bd63,
          [x - 0.07, 0, z],
          [x + 0.07, 0, z + 0.1],
          [x + jitter(0.5), h, z + jitter(0.42)],
        );
      }
      b.ring(0, 0, 0, 0.021, 0.61, 0.017, 0x69763b, 3, false);
      b.ring(0, 0.61, 0, 0.027, 0.15, 0.102, 0xffdf73, 4);
    }
    return b.mesh(leaves).geometry;
  });
  // Simplified silhouettes beyond the near forest, one stand per band.
  b.ring(0, 0, 0, 0.31, 5, 0.14, bark, 4, false);
  crown(0, 3.3, 0, 3.47, 7.2, 0x305635, 0x688844, 6);
  const distant = b.mesh(leaves).geometry;
  const bands: { mesh: T.InstancedMesh; z: number; k: number; half: number }[] = [];
  const dummy = new T.Object3D(),
    tint = new T.Color();
  const pathX = (z: number) => -519 + 8 * sin((z + 401) * 0.051) + 3 * sin(z * 0.14);
  function reserved(x: number, z: number, r: number) {
    return (
      abs(z + 300) < 8 + r ||
      abs(z + 518) < 8 + r ||
      (z > -518 && z < -300 && abs(x + 556) < 8 + r) ||
      hypot((x + 601) * 0.96, (z + 400) * 1.14) < 35 + r ||
      hypot(x + 526, z + 399) < 16 + r ||
      hypot(x + 618, z + 254) < 19 + r ||
      hypot(x + 490, z + 550) < 14 + r ||
      (z >= -510 - r && z <= -308 + r && abs(x - pathX(z)) < 1.6 + r) ||
      (x < -521 + r && x > -579 - r && abs(z + 400) < 3.5 + r)
    );
  }
  // Each band can leave the shadow and colour passes independently.
  for (let band = 0; band < 4; band++) {
    const lists = species.map(() => [] as Stamp[]),
      north = -592 + 99 * band;
    for (let iz = 0; iz < 13; iz++)
      for (let ix = 0; ix < 32; ix++) {
        const x = -676 + ix * 7.7 + jitter(2.2),
          z = north + 4 + iz * 7.55 + jitter(2.1),
          s = 0.76 + rand() * 0.69;
        const grove = sin(x * 0.067 + z * 0.083) + cos(z * 0.13 - x * 0.036);
        const kind = grove + rand() * 1.6 > 1.97 ? 2 : grove + rand() > 0.36 ? 0 : 1;
        const r = s * (kind === 2 ? 1.85 : 4.55);
        if (x - r < -680 || x + r > -432 || z - r < -592 || z + r > -196 || reserved(x, z, r) || rand() < 0.105)
          continue;
        lists[kind].push([x, z, s, tau * rand(), rand()]);
        w.box(x, z, 0.52 * s, 0.52 * s, 5, 5 + 5.85 * s);
      }
    for (let j = 0; j < 2250; j++) {
      const x = -677 + rand() * 242,
        z = north + 2 + 95 * rand(),
        k = j < 470 ? 3 : 4,
        s = 0.4 + rand() * (k === 3 ? 1.08 : 0.67);
      if (reserved(x, z, k === 3 ? 2.5 : 1.21)) continue;
      lists[k].push([x, z, s, rand() * tau, rand()]);
    }
    lists.push(lists.slice(0, 3).flat());
    lists.forEach((list, k) => {
      for (const half of k === 4 || k === 3 ? [-1, 1] : [0]) {
        const entries = half ? list.filter(([x]) => (half < 0 ? x < -556 : x >= -556)) : list;
        const mesh = new T.InstancedMesh(prototypes[k] ?? distant, leaves, entries.length);
        entries.forEach(([x, z, s, a, c], i) => {
          dummy.position.set(x, 5, z);
          dummy.rotation.y = a;
          if (k === 5 && i >= lists[0].length + lists[1].length) dummy.scale.set(0.4 * s, 1.25 * s, 0.4 * s);
          else dummy.scale.setScalar(s);
          dummy.updateMatrix();
          mesh.setMatrixAt(i, dummy.matrix);
          mesh.setColorAt(i, tint.setRGB(0.65 + c * 0.51, 0.76 + c * 0.29, 1.08 - c * 0.52));
        });
        mesh.userData.vegetation = true;
        mesh.castShadow = k < 3;
        mesh.receiveShadow = true;
        mesh.name = species[k] ?? 'Selva';
        mesh.visible = k !== 5;
        root.add(mesh);
        bands.push({ mesh, k, z: north + 49.5, half });
      }
    });
  }
  // A crossing of sand and crushed limestone. Irregular shoulders with scattered gravel.
  for (let z = -509; z < -309; z += 2) {
    const x = pathX(z),
      u = pathX(z + 2);
    b.face(
      z % 5 ? 0xc5a26b : 0xc2a06b,
      [x - 1.31, 5.028, z],
      [u - 1.31, 5.028, z + 2],
      [u + 1.31, 5.028, z + 2],
      [x + 1.31, 5.028, z],
    );
    for (const sign of [-1, 1]) {
      const q = x + sign * (1.35 + jitter(0.26));
      b.ring(q, 4.99, z, 0.43 + rand() * 0.5, 0.032, 0.44, 0xb29762, 6);
      b.ring(x + jitter(1.2), 5.029, z, 0.09, 0.04, 0.057, 0xdcc596, 5);
    }
  }
  b.deck(-534, 5.036, -400, 38.8, 3.65, 0xd1ae79);
  b.deck(-566, 5.036, -400, 14.8, 5, 0xd1ae79);
  for (let i = 0; i < 140; i++) {
    const x = i < 42 ? -566 + jitter(7) : -534 + jitter(18);
    b.ring(
      x,
      5.036,
      -400 + jitter(x < -550 ? 2.5 : 1.83),
      rand() * 0.18 + 0.035,
      0.015,
      0.045,
      i % 3 ? 0xc39c69 : 0xe4c48a,
      5,
    );
  }
  finish('Sentiero dei pini', -537, -409, 215, 104, false);
  // Collide with the shore in short chords, leaving the coves approachable.
  function shore(x: number, z: number, rx: number, rz: number, top: number) {
    const rows = Math.ceil(2 * rz),
      step = (2 * rz) / rows;
    for (let i = 0; i < rows; i++) {
      const t = (i + 0.5) * step - rz;
      w.box(x, z + t, 2 * rx * Math.sqrt(1 - (t / rz) ** 2), step, 5, top);
    }
  }
  // Sloping talus below faulted limestone. Successive shelves share their edge.
  function rock(x: number, z: number, rx: number, rz: number, h: number, collide = true) {
    const n = h > 4 ? 12 : 7,
      angles = Array.from({ length: n }, () => 0.94 + rand() * 0.09);
    const ring = (y: number, r: number) =>
      angles.map((s, i): P => [x + rx * r * s * sin((i * tau) / n), y, z + rz * r * s * cos((i * tau) / n)]);
    let prev = ring(4.94, 1);
    const profile =
      h > 4
        ? [
            [0.23, 0.91],
            [0.27, 0.84],
            [0.51, 0.88],
            [0.54, 0.78],
            [0.75, 0.77],
            [0.79, 0.72],
            [0.95, 0.74],
            [1, 0.64],
          ]
        : [
            [0.56, 0.91],
            [1, 0.51],
          ];
    const colors = [0x857866, 0xb39d7c, 0x998c76, 0xd6c2a1, 0xbaaa90, 0xe5d0ac, 0xc9b597, 0xf0dabc];
    profile.forEach(([t, r], j) => {
      const next = ring(5 + t * h, r);
      for (let i = 0; i < n; i++) {
        const k = (i + 1) % n;
        b.face(h > 4 ? colors[j] : j ? 0xb4a489 : 0x887e70, prev[i], prev[k], next[k], next[i]);
        if (t === 1) b.face(h > 4 ? 0xd7ca9e : 0xd9c8a3, next[i], next[k], [x, 5 + h, z]);
      }
      prev = next;
    });
    if (collide && h > 0.26) shore(x, z, rx, rz, 5 + h);
  }
  rock(-613, -400, 13, 13, 15);
  rock(-621, -399, 10, 16, 19.5);
  for (const d of [-1, 1]) {
    rock(-609, -400 + 11 * d, 10, 8.5, d === 1 ? 21.3 : 18.6);
    rock(-601, -400 + 10 * d, 7, 6.6, d === 1 ? 12 : 15.8);
    rock(-610, -400 + 18 * d, 8, 6.2, 9.5);
    rock(-598, -400 + 15 * d, 6, 5.4, 6.4);
    rock(-595, -400 + 8 * d, 5, 4, 4.1);
  }
  rock(-603, -400, 8.6, 6, 6.6);
  finish('Calcare', -610, -400, 365, 36);
  // Rim pines rooted into the horizontal caps and vines trailing down both walls.
  for (const [x, z, y] of [
    [-621, -396, 24.5],
    [-610, -388, 26.3],
    [-609, -411, 23.6],
    [-613, -418, 14.5],
    [-602, -390, 17],
  ]) {
    b.ring(x, y - 0.25, z, 0.27, 4.6, 0.1, bark, 6);
    crown(x, y + 2, z, 1.85, 4.1, 0x285536, 0x527941);
    crown(x, y + 4, z, 1.35, 3.4, 0x336541, 0x77933f);
  }
  for (const d of [-1, 1])
    for (let i = 0; i < 24; i++) {
      const z = -400 + d * (8 + jitter(3.1)),
        y = 5 + (d === 1 ? 12 : 15.8),
        x = -601 + 4.7 * Math.sqrt(1 - ((abs(z + 400) - 10) / 6.6) ** 2);
      limb([x - 1.5, y - 0.12, z], [x + 1.25, y + 0.09, z], 0.076, 0.06, 0x38603a);
      const count = 4 + Math.floor(rand() * 13);
      for (let j = 0; j < count; j++)
        crown(
          x + 1.25 + 0.04 * j,
          y - 0.34 * j - 0.28,
          z + 0.11 * sin(j),
          0.23 + rand() * 0.21,
          0.59,
          j % 2 ? 0x376332 : 0x6b8331,
          0x81a23c,
          4,
        );
    }
  finish('Edera', -606, -400, 194, 32);
  const poolX = -587,
    rx = 15,
    rz = 10;
  shore(poolX, -400, rx, rz, 5.86);
  for (let i = 0; i < 60; i++) {
    const a = (i * tau) / 60,
      x = poolX + rx * sin(a),
      z = -400 + rz * cos(a);
    if (x < -597) continue;
    const s = 0.55 + rand() * 0.74;
    rock(x, z, s, s * 0.82, (0.4 + rand() * 0.56) * s);
    if (i % 3 !== 0 && abs(z + 400) > 3)
      for (let j = 0; j < 10; j++) {
        const q = x + jitter(0.62),
          v = z + jitter(0.66);
        b.face(
          j % 2 ? 0x557434 : 0x9cab39,
          [q - 0.09, 5, v],
          [q + 0.09, 5, v],
          [q + jitter(0.45), 6 + rand() * 0.54, v + jitter(0.43)],
        );
      }
  }
  for (const d of [-1, 1])
    for (let i = 0; i < 38; i++) {
      const x = -570 - rand() * 30,
        z = -400 + d * (12 + rand() * 4),
        s = 0.3 + rand() * 0.78;
      rock(x, z, s, s * 0.82, s * 0.74);
    }
  finish('Sponde', -587, -400, 220, 24);
  // Depth bands meet at common vertices; the plunge zone has a pale aerated core.
  const at = (i: number, r: number): P => [
    poolX + rx * r * sin((i * tau) / 64),
    5.11,
    -400 + rz * r * cos((i * tau) / 64),
  ];
  for (let i = 0; i < 64; i++) {
    b.face(0x166b79, at(i, 0.56), at(i + 1, 0.56), [poolX, 5.11, -400]);
    for (const [a, d, c] of [
      [0.56, 0.81, 0x138991],
      [0.81, 0.94, 0x29a89d],
      [0.94, 1, 0x75c6ac],
    ])
      b.face(c, at(i, d), at(i + 1, d), at(i + 1, a), at(i, a));
  }
  // Spring, upper chute, shelf and second drop. Horizontal speed is conserved in free fall.
  // The spring exits the high fissure, forks around a mossy stone and widens
  // to the first lip. Sink the edges into the irregular cap and flanking rocks.
  const brook = (i: number, d: number): P => [
    -616 + i * 0.75,
    20.106 + i * 0.0001,
    -400 + sin((i * PI) / 10) * 0.84 + d * (1.37 + i * 0.077),
  ];
  for (let i = 0; i < 10; i++)
    for (const d of [-1, 1]) {
      b.face(d < 0 ? 0x298e95 : 0x42a9b2, brook(i, d), brook(i + 1, d), brook(i + 1, 0), brook(i, 0));
      const [x, y, z] = brook(i, d);
      b.ring(x, y - 0.23, z, 0.59, 0.3 + rand() * 0.44, 0.29, i % 3 ? 0x92876a : 0x74783a, 6);
    }
  b.ring(-612, 19.92, -399, 0.59, 0.44, 0.37, 0x827e59, 7);
  b.ring(-612, 20.36, -399, 0.36, 0.13, 0.21, 0x728842, 7);
  const falls = [
    [-604.6, 20.12, 8.53, 5.05, 4.5],
    [-597.55, 11.68, 6.56, 5.24, 6.8],
  ];
  function chute(k: number, t: number, f: number): P {
    const [x, y, h, run, width] = falls[k];
    return [x + run * t + 0.16 * sin(f * 34 + t * 2), y - h * t * t, -400 + width * f * (1 + 0.26 * t)];
  }
  for (let k = 0; k < 2; k++) {
    const [x, y, , , width] = falls[k];
    b.box(x - 2, y - 0.26, -400, 4.5, 0.248, width + 0.1, 0x53bfbd);
    for (let i = -12; i < 12; i++)
      for (let j = 0; j < 12; j++) {
        const f = i / 24,
          g = (i + 1) / 24,
          a = j / 12,
          d = (j + 1) / 12;
        b.face(
          [0x8fd9d9, 0xbcebea, 0x69c2cf, 0xe1faf6, 0x97dbe0][(i + 12) % 5],
          chute(k, a, f),
          chute(k, d, f),
          chute(k, d, g),
          chute(k, a, g),
        );
      }
  }
  // Bands of reflected sky on the lee side of the pool.
  for (let i = 0; i < 76; i++) {
    const a = rand() * tau,
      r = 0.32 + rand() * 0.56,
      x = poolX + rx * r * sin(a),
      z = -400 + rz * r * cos(a);
    b.deck(
      x,
      5.117 + rand() * 0.014,
      z,
      0.035 + rand() * 0.11,
      0.18 + rand() * 1.3,
      i % 3 ? 0x62c0bd : 0xb3e2d2,
    );
  }
  for (let i = 0; i < 120; i++)
    b.ring(
      -592.4 + jitter(1.18),
      5.09,
      -400 + jitter(4.26),
      0.28 + rand() * 0.61,
      0.13 + rand() * 0.46,
      0.16,
      i % 3 ? 0xcdf3eb : 0x96ded9,
      6,
    );
  finish('Cascata Azzurra', -590, -400, 308, 24, false);
  const white = new T.MeshBasicMaterial({
    color: 0xe3fffa,
    transparent: true,
    opacity: 0.76,
    depthWrite: false,
    side: T.DoubleSide,
  });
  const streaks = new T.InstancedMesh(new T.PlaneGeometry(1, 1), white, 150);
  register(streaks, 'Schiuma', -597, -400, 105, 18);
  const ripple = new T.InstancedMesh(new T.RingGeometry(0.969, 1, 40).rotateX(-PI / 2), white, 12);
  register(ripple, 'Onde', -586, -400, 115, 16);
  const haze = new T.MeshLambertMaterial({
    color: 0xd4fffb,
    transparent: true,
    opacity: 0.16,
    depthWrite: false,
  });
  const spray = new T.InstancedMesh(new T.IcosahedronGeometry(1), haze, 44);
  register(spray, 'Nebbia', -596, -400, 146, 15);
  for (const mesh of [spray, ripple, streaks]) mesh.frustumCulled = false;
  function flow(time: number, c: Pick<Climate, 'wind' | 'windX' | 'windZ' | 'rain'>) {
    for (let i = 0; i < streaks.count; i++) {
      const k = i % 2,
        t = (time * (0.46 + (i % 7) * 0.019) + i * 0.618) % 1,
        [x, y, z] = chute(k, t, 0.47 * sin(i * 81));
      dummy.position.set(x + 0.07, y + 0.056, z);
      dummy.rotation.set(-Math.atan2(falls[k][3], 2 * t * falls[k][2]), PI / 2, 0, 'YXZ');
      dummy.scale.set(0.058 + 0.074 * (i % 3), (0.32 + t) * sin(PI * t), 1);
      dummy.updateMatrix();
      streaks.setMatrixAt(i, dummy.matrix);
    }
    dummy.rotation.set(0, 0, 0);
    for (let i = 0; i < 12; i++) {
      const t = (time * 0.29 + i * 0.382) % 1,
        s = 0.35 + t * (i < 5 ? 4.7 : 1.1);
      dummy.position.set(
        i < 5 ? -591.6 : -584 + 5 * sin(i * 17),
        5.14 + 0.002 * i,
        i < 5 ? -400 : -400 + 4 * sin(i),
      );
      dummy.scale.set(s, 1, s * 0.83);
      dummy.updateMatrix();
      ripple.setMatrixAt(i, dummy.matrix);
    }
    for (let i = 0; i < spray.count; i++) {
      const t = (time * 0.37 + i * 0.618) % 1,
        k = i % 4 === 0,
        r = sin(PI * t) * (1.3 + c.rain * 0.5);
      dummy.position.set(
        (k ? -599.4 : -592.1) + t * (1.8 + c.wind * c.windX),
        (k ? 11.98 : 5.53) + t * 2.9,
        -400 + sin(i * 51) * (k ? 2.1 : 4) + c.windZ * t * c.wind,
      );
      dummy.scale.set(r, r * 0.77, r);
      dummy.updateMatrix();
      spray.setMatrixAt(i, dummy.matrix);
    }
    for (const mesh of [spray, ripple, streaks]) mesh.instanceMatrix.needsUpdate = true;
  }
  // Ridge tents closed against the weather, contrasting storm flaps and tie-downs.
  for (const [x, z, color] of [
    [-532, -411, 0xe67535],
    [-530, -405, 0x287e80],
  ]) {
    b.box(x, 5, z, 3.4, 0.13, 3.84, 0x333e40);
    for (const side of [-1, 1]) {
      const edge = x + 1.72 * side;
      b.face(color, [edge, 5.1, z - 2], [edge, 5.1, z + 2], [x, 7.14, z + 2], [x, 7.14, z - 2]);
      b.face(
        0xbf984e,
        [x - 1.68, 5.11, z + 1.96 * side],
        [x + 1.68, 5.11, z + 1.96 * side],
        [x, 7.12, z + 1.96 * side],
      );
      for (const d of [-1, 1]) {
        limb([x + 0.82 * side, 6.14, z + 1.75 * d], [x + 2.22 * side, 5, z + 1.86 * d], 0.016, 0.016, cream);
        b.ring(x + 2.22 * side, 5, z + 1.86 * d, 0.044, 0.18, 0.038, bark, 5);
      }
      b.face(cream, [x + 1.61 * side, 5.11, z + 1.98], [x + 0.91 * side, 5.11, z + 1.98], [x, 7.08, z + 1.98]);
    }
    b.face(0x343642, [x - 0.88, 5.12, z + 1.99], [x + 0.88, 5.12, z + 1.99], [x, 7.04, z + 1.99]);
    b.box(x, 7.11, z, 0.098, 0.07, 4.06, cream);
    w.box(x, z, 4.4, 4, 5, 7.18);
  }
  for (const [x, z] of [
    [-531, -394],
    [-523, -391],
    [-614, -254],
  ]) {
    for (const s of [-1, 1]) {
      for (const d of [-1, 1]) {
        b.box(x + d * 0.96, 5, z + s * 0.28, 0.11, 0.84, 0.11, bark);
        b.box(x + d * 0.96, 5, z + s * 0.85, 0.11, 0.43, 0.11, wood);
      }
      b.box(x + s * 0.96, 5.31, z, 0.15, 0.12, 2.02, bark);
      for (let i = 0; i < 2; i++)
        b.box(x, 5.43, z + s * (0.735 + i * 0.21), 2.63, 0.09, 0.19, i ? 0xac7045 : 0xc38853);
    }
    for (let i = -2; i <= 2; i++) b.box(x, 5.84, z + 0.185 * i, 2.65, 0.086, 0.17, i % 2 ? 0xcd935c : 0xb17b4b);
    w.box(x, z, 2.65, 2.09, 5, 5.93);
    b.ring(x - 0.45, 5.926, z, 0.128, 0.38, 0.117, teal);
    b.ring(x - 0.45, 6.306, z, 0.12, 0.07, 0.097, cream);
    for (const s of [-1, 1]) b.ring(x + 0.57 * s, 5.926, z + 0.25, 0.089, 0.13, 0.095, cream);
  }
  for (const [x, z] of [
    [-580, -388],
    [-587, -414],
    [-537, -409],
    [-624, -260],
    [-489, -547],
  ]) {
    limb([x - 2.03, 5.24, z], [x + 2.03, 5.22, z], 0.26, 0.24, bark, 0xe1b679, 10);
    limb([x - 2.03, 5.24, z], [x - 2.05, 5.24, z], 0.23, 0.23, bark, 0xe1b679, 10);
    limb([x - 0.5, 5.24, z], [x - 0.16, 5.94, z + 0.14], 0.12, 0.065, wood, cream);
    w.box(x, z, 4.08, 0.53, 5, 5.64);
  }
  // Sawn timber balustrades bracket a clear central opening.
  for (const s of [-1, 1]) {
    for (let j = 0; j < 3; j++) {
      const z = -400 + s * (2 + j * 1.87);
      b.box(-570, 5, z, 0.18, 1.18, 0.18, wood);
      b.box(-570, 6.18, z, 0.21, 0.05, 0.21, 0xbd8952);
    }
    for (const y of [5.54, 6.02]) b.box(-570, y, -400 + 3.87 * s, 0.15, 0.12, 4, bark);
    w.box(-570, -400 + 3.87 * s, 0.2, 4, 5, 6.23);
  }
  const boards = [
    [-565, -404, 1],
    [-546, -396, 3],
    [-529, -403, 0],
  ];
  for (const [x, z, side] of boards) {
    b.frame(x, z, side);
    for (const s of [-1, 1]) b.box(1.14 * s, 5, 0, 0.16, 2.32, 0.16, bark);
    b.box(0, 5.97, 0, 2.98, 1.2, 0.17, wood);
    b.box(0, 7.17, 0, 3.14, 0.13, 0.35, 0xac714c);
    w.box(x, z, side ? 0.35 : 3.14, side ? 3.14 : 0.35, 5, 7.3);
  }
  b.frame();
  // Flowering broom and poppies on the two moist banks, away from the route.
  for (let i = 0; i < 240; i++) {
    const x = -566 - rand() * 34,
      z = -400 + (i % 2 ? 1 : -1) * (5.7 + Math.max(0, Math.min(6, (-x - 567) * 0.64)) + rand() * 7);
    if (hypot(x + 580, z + 388) < 3 || hypot(x + 587, z + 414) < 3 || hypot(x + 570, z + 400) < 7) continue;
    for (let j = 0; j < 7; j++) {
      const q = x + jitter(0.42),
        v = z + jitter(0.42),
        h = 0.21 + rand() * 0.62;
      b.face(
        j % 2 ? 0x61913f : 0xacb84c,
        [q - 0.075, 5, v],
        [q + 0.075, 5, v],
        [q + jitter(0.35), 5 + h, v + jitter(0.31)],
      );
    }
    if (i % 4) {
      b.ring(x, 5, z, 0.022, 0.61, 0.013, 0x417334, 3, false);
      b.ring(x, 5.61, z, 0.043, 0.087, 0.094, i % 3 ? 0xffc045 : 0xe25b39, 5);
    }
  }
  const lights = [
    [-568, -402.25],
    [-568, -397.75],
    [-531, -401.9],
    [-524, -395],
  ];
  for (const [x, z] of lights) {
    b.ring(x, 5, z, 0.091, 1.68, 0.075, bark);
    b.ring(x, 6.68, z, 0.19, 0.09, 0.19, teal);
    b.ring(x, 7.14, z, 0.26, 0.18, 0.045, teal);
    for (const d of [-1, 1]) b.box(x, 6.77, z + d * 0.15, 0.032, 0.37, 0.03, bark);
    w.box(x, z, 0.24, 0.24, 5, 7.32);
  }
  finish('Campo dei pini', -567, -334, 214, 104);
  for (const [x, z] of lights) b.ring(x, 6.77, z, 0.143, 0.37, 0.143, amber);
  const lightMat = new T.MeshBasicMaterial({ vertexColors: true });
  finish('Lanterne', -546, -400, 121, 26, false, lightMat);
  const glowMat = new T.MeshBasicMaterial({
    color: 0xffb347,
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
  });
  for (const [x, z] of lights) {
    b.ring(x, 6.57, z, 0.04, 0.38, 0.49, cream, 8, false);
    b.ring(x, 6.95, z, 0.49, 0.4, 0, cream, 8);
  }
  finish('Luce', -546, -400, 90, 26, false, glowMat);
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d')!;
  boards.forEach(([x, z, side], i) => {
    const y = i * 336;
    ctx.fillStyle = '#14666a';
    ctx.fillRect(0, y, 1024, 328);
    ctx.fillStyle = '#ffedc2';
    ctx.textAlign = 'center';
    ctx.font = 'bold 40px sans-serif';
    ctx.fillText('PARCO NAZIONALE  •  BOSCO', 512, y + 67);
    ctx.font = 'bold 93px sans-serif';
    ctx.fillText(['Cascata Azzurra', 'Sentiero dei pini', 'Campo dei pini'][i], 512, y + 187, 951);
    ctx.fillStyle = '#ffb338';
    ctx.fillRect(52, y + 219, 920, 6);
    ctx.font = 'bold 41px sans-serif';
    ctx.fillText(
      ['01   /   ACQUA NON BALNEABILE', '02   /   AREA PICNIC   →', '02   /   SOLO TENDE'][i],
      512,
      y + 286,
    );
    b.frame(x, z, side);
    b.panel(0, 6.06, 0.091, 2.83, 1.02, 0xffffff, [2, y + 2, 1021, y + 326]);
  });
  b.frame();
  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  finish('Segnavia', -546, -400, 97, 24, false, new T.MeshLambertMaterial({ map: tex }));
  // Five swifts circle above the water. A single dynamic vertex buffer holds articulated wings.
  for (let i = 0; i < 5; i++) {
    b.face(0x23313b, [0, 0, 0.18], [-0.18, 0, -0.03], [0, 0, -0.24]);
    b.face(0x23313b, [0, 0, 0.18], [0.18, 0, -0.03], [0, 0, -0.24]);
    for (const s of [-1, 1]) b.face(0x293241, [0, 0, 0.09], [0.52 * s, 0, -0.21], [0.137 * s, 0, -0.077]);
  }
  const birds = finish('Rondoni', -585, -400, 150, 20, false);
  birds.frustumCulled = false;
  const pos = birds.geometry.attributes.position,
    rest = pos.array.slice();
  function swoop(time: number) {
    for (let i = 0; i < pos.count; i++) {
      const j = Math.floor(i / 12),
        a = time * (0.61 + 0.043 * j) + j * 1.91,
        u = rest[3 * i],
        v = rest[3 * i + 2];
      pos.setXYZ(
        i,
        -581 + (9 + u) * cos(a) - v * sin(a),
        11 + j * 0.84 + sin(2 * a) * 1.83 + (abs(u) > 0.4 ? 0.22 * sin(time * 19 + j) : 0),
        -400 + (7 + u) * sin(a) + v * cos(a),
      );
    }
    pos.needsUpdate = true;
  }
  function update(c: Climate, eye: Spot, t: number, reduced: boolean) {
    const fog = w.scene.fog,
      cut = fog instanceof T.FogExp2 ? 2.1 / fog.density : 385;
    for (const { mesh, z, k, half } of bands) {
      const distance = hypot(
        Math.max(0, abs(eye.x + 556 - 62 * half) - (half ? 62 : 124)),
        Math.max(0, abs(eye.z - z) - 50),
      );
      mesh.visible =
        distance < cut + 7 && (k === 5 ? distance >= 218 : distance < (k === 4 ? 55 : k === 3 ? 103 : 218));
    }
    for (const l of layers) l.mesh.visible = hypot(eye.x - l.x, eye.z - l.z) < l.r + Math.min(cut, l.range);
    const time = reduced ? 0 : t;
    breeze.value.set(sin(time * 2.26), sin(time * 1.57)).multiplyScalar(reduced ? 0 : 0.004 + 0.019 * c.wind);
    lightMat.color.setScalar(0.89 + 2 * c.night);
    glowMat.opacity = 0.19 * c.night;
    birds.visible = birds.visible && c.night < 0.64 && c.rain < 0.6;
    if (birds.visible) swoop(time);
    if (streaks.visible || spray.visible || ripple.visible) flow(time, c);
  }
  swoop(0);
  flow(0, { wind: 0, windX: 0, windZ: 0, rain: 0 });
  return update;
}
