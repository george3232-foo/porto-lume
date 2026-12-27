import * as T from 'three';
import type { StreetsWorld } from './spatial';
import type { Climate } from './skyState';
import type { Spot } from './layout';
import type { Masonry } from './cityMesh';

const cream = 0xffedc2,
  clay = 0xbd5440,
  teal = 0x14666a,
  navy = 0x173a51,
  wood = 0x7d472e,
  straw = 0xefba4c;
export function fields(
  w: StreetsWorld,
  root: T.Group,
  m: Masonry,
  mat: T.Material,
  add: (mesh: T.Mesh, name: string, range: number, shadow?: boolean) => T.Mesh,
) {
  const block = (x: number, z: number, a: number, b: number, h: number, y = 0) =>
    w.box(x, z, a, b, 3 + y, 3 + y + h);
  let seed = 739;
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const batches: { mesh: T.InstancedMesh; b: T.Box3; range: number }[] = [];
  type Plant = [number, number, number, number];
  function plant(name: string, list: Plant[], range: number, shadow = true) {
    const g = m.mesh(mat).geometry;
    const mesh = new T.InstancedMesh(g, mat, list.length);
    mesh.name = name;
    mesh.userData.vegetation = list.length > 30;
    const obj = new T.Object3D();
    list.forEach(([x, z, angle, size], i) => {
      obj.position.set(x, 0, z);
      obj.rotation.y = angle;
      obj.scale.setScalar(size);
      obj.updateMatrix();
      mesh.setMatrixAt(i, obj.matrix);
    });
    mesh.castShadow = shadow;
    mesh.receiveShadow = true;
    mesh.computeBoundingBox();
    const b = mesh.boundingBox!;
    batches.push({ mesh, b, range });
    root.add(mesh);
    return mesh;
  }
  // Portal in the middle of each short fence; rails terminate on paired gateposts.
  const parcels = [
    [437, -410, 42, 190, 0xb08a52],
    [510, -467, 88, 76, 0xb8b85e],
    [510, -330, 88, 36, 0xc99b4e],
    [630, -344, 110, 64, 0xa6bd57],
    [630, -473, 110, 64, 0x9da849],
    [487, -560, 142, 58, 0xbabd6e],
    [628, -560, 114, 58, 0xd7ad55],
    [480, -246, 128, 82, 0xabad56],
    [623, -246, 124, 82, 0xb48748],
  ];
  for (const [x, z, a, b, c] of parcels) {
    m.deck(x, 0.013, z, a, b, c);
    for (let i = 0; i < Math.floor(a / 3); i++)
      m.deck(x - a / 2 + 1.5 + 3 * i, 0.018, z, 1.65, b - 0.3, c - 0x0c0a06);
  }
  add(m.mesh(mat), 'Terre coltivate', 230, false);
  for (const [x, z, a, b] of parcels) {
    for (const s of [-1, 1]) {
      const fence = (u: number, v: number, length: number, along: boolean) => {
        const n = Math.ceil(length / 4);
        for (const h of [0.39, 0.93])
          m.box(u, h, v, along ? length : 0.12, 0.14, along ? 0.12 : length, 0xb58250);
        for (let k = 0; k <= n; k++) {
          if (!along && Math.abs(v + length * (k / n - 0.5) - z) > b / 2 - 1) continue;
          const d = length * (k / n - 0.5);
          m.box(u + (along ? d : 0), 0, v + (along ? 0 : d), 0.21, 1.25, 0.21, wood);
        }
        block(u, v, along ? length + 0.21 : 0.21, along ? 0.21 : length + 0.21, 1.25);
      };
      fence(x, z + (s * b) / 2, a, true);
      for (const t of [-1, 1]) fence(x + (s * a) / 2, z + t * (b / 4 + 1.25), b / 2 - 2.5, false);
    }
    if (x === 630 && z === -473) add(m.mesh(mat), 'Staccionate centrali', 170);
  }
  add(m.mesh(mat), 'Staccionate esterne', 135);
  // Cordon-trained vines with an open headland and a break across the gate axis.
  const vines: Plant[] = [];
  for (let x = 419; x <= 455; x += 4)
    for (let j = -22; j <= 22; j++)
      if (j) {
        const z = -410 + j * 4;
        vines.push([x, z, 0, 1]);
      }
  for (let x = 419; x <= 455; x += 4) for (const s of [-1, 1]) block(x, -410 + 46 * s, 1.14, 88, 1.88);
  m.box(0, 0, 0, 0.12, 1.88, 0.12, wood);
  for (const h of [0.72, 1.44]) m.box(0, h, 0, 0.055, 0.06, 4, navy);
  for (let i = -1; i <= 1; i++) {
    m.ring(0, 0.8, i * 1.3, 0.49, 0.7, 0.81, i ? 0x5b8937 : 0x7e9b39, 4, false);
    m.ring(0, 1.5, i * 1.3, 0.81, 0.29, 0.44, i ? 0x799a3a : 0x98b64a, 4);
    for (const s of [-1, 1])
      m.face(
        0x673463,
        [s * 0.54, 0.58, i * 1.3],
        [s * 0.61, 1.08, i * 1.3 - 0.19],
        [s * 0.61, 1.08, i * 1.3 + 0.19],
      );
  }
  plant('Filari di uva nera', vines, 148);
  const cypress: Plant[] = [];
  for (const i of [1, 4, 5, 7]) {
    const [x, z, a, b] = parcels[i],
      trees: Plant[] = [];
    for (let u = x - a / 2 + 5; u <= x + a / 2 - 4; u += 8)
      for (let v = z - b / 2 + 5; v <= z + b / 2 - 4; v += 8) {
        if (i === 5 && Math.abs(u - 430) < 13 && Math.abs(v + 549) < 10) continue;
        const size = 0.88 + rand() * 0.29;
        trees.push([u, v, rand() * 6.28, size]);
        block(u, v, 0.61 * size, 0.61 * size, 2.8 * size);
        block(u, v, 4.35 * size, 4.35 * size, 3.1 * size, 2.38 * size);
      }
    const citrusTree = i === 4 || i === 7;
    m.ring(0, 0, 0, 0.36, 3.56, 0.21, wood, 7);
    for (let k = 0; k < 5; k++) {
      const a = k * Math.PI * 0.5,
        x = k === 4 ? 0 : Math.sin(a) * 1.12,
        z = k === 4 ? 0 : Math.cos(a) * 1.12,
        h = k === 4 ? 3.39 : 2.38 + k * 0.09;
      m.ring(x, h, z, 0.69, 1.19, 1.55, citrusTree ? 0x397338 : 0x637951, 5, false);
      m.ring(
        x,
        h + 1.19,
        z,
        1.55,
        1.13,
        0.52,
        citrusTree ? (k % 2 ? 0x699938 : 0x538339) : k % 2 ? 0x91a565 : 0x80965f,
        5,
      );
      if (citrusTree && k < 4)
        for (let i = -1; i <= 1; i++) {
          const u = x + 1.44 * Math.sin(a + i * 0.38),
            v = z + 1.44 * Math.cos(a + i * 0.38);
          const y = h + 1.07 + (i % 2) * 0.17;
          for (const s of [-1, 1])
            m.face(
              i % 2 ? 0xff9b14 : 0xffc632,
              [u - 0.17, y, v],
              [u, y + 0.19, v + s * 0.15],
              [u + 0.17, y, v],
              [u, y - 0.19, v - s * 0.15],
            );
        }
    }
    plant(citrusTree ? 'Aranceto' : 'Oliveto', trees, 202);
  }
  for (const [x, z, n, dx, dz] of [
    [465, -501, 9, 0, 10],
    [462, -352, 5, 0, 9],
    [553, -410, 3, 0, 8],
    [553, -378, 3, 0, 8],
    [579, -431, 6, 0, 8],
    [658, -433, 5, 7, 0],
    [418, -289.5, 11, 12, 0],
    [570, -289.5, 10, 12, 0],
    [420, -528.5, 22, 12, 0],
    [467, -399, 2, 0, 26],
  ]) {
    for (let i = 0; i < n; i++) {
      const u = x + i * dx,
        v = z + i * dz,
        size = 0.79 + rand() * 0.48;
      cypress.push([u, v, 0, size]);
      block(u, v, 0.53, 0.53, 2 * size);
      block(u, v, 2.12 * size, 2.12 * size, 8.5 * size, 1.85 * size);
    }
  }
  m.ring(0, 0, 0, 0.28, 2.1, 0.2, wood, 6);
  m.ring(0, 1.85, 0, 0.52, 2.4, 1.36, 0x285744, 7);
  m.ring(0, 4.25, 0, 1.36, 3.55, 0.85, 0x356849, 7);
  m.ring(0, 7.8, 0, 0.85, 2.55, 0, 0x4a8045, 7);
  plant('Cipressi', cypress, 365);
  // Broad leaves and a dark seed disc facing the morning sun.
  for (const i of [2, 8]) {
    const [x, z, a, b] = parcels[i],
      flowers: Plant[] = [];
    for (let u = x - a / 2 + 2; u < x + a / 2 - 1; u += i === 2 ? 1.45 : 2.5)
      for (let v = z - b / 2 + 2; v < z + b / 2 - 1; v += i === 2 ? 1.41 : 2.4) {
        if (Math.abs(v - z) < 1.8) continue;
        flowers.push([u + rand() * 0.3, v + rand() * 0.3, 1.25 + rand() * 0.68, 0.76 + rand() * 0.48]);
      }
    m.panel(0, 0, 0, 0.064, 1.56, 0x4d7128);
    for (const s of [-1, 1])
      m.face(
        0x68962a,
        [0, 0.56 + 0.19 * s, 0],
        [0.46 * s, 0.99 + 0.19 * s, 0.14],
        [0.21 * s, 0.65 + 0.19 * s, -0.23],
      );
    for (let k = 0; k < 8; k++) {
      const pt = (n: number, r: number, d: number): [number, number, number] => [
        r * Math.cos((n * Math.PI) / 4),
        1.51 + r * Math.sin((n * Math.PI) / 4),
        d,
      ];
      m.face(k % 2 ? 0xffb10f : 0xffd528, pt(k, 0.135, 0), pt(k + 0.5, 0.34, 0.05), pt(k + 1, 0.135, 0));
      m.face(0x713523, pt(k, 0.14, 0), pt(k + 1, 0.14, 0), [0, 1.51, 0.06]);
    }
    plant('Girasoli', flowers, 112, false);
  }
  // Baled stubble, tied with two dark bands. A second layer sits on the lower bales.
  const hay: Plant[] = [];
  for (const [x, z, n, d] of [
    [578, -583, 7, 17],
    [592, -561, 5, 19],
    [578, -540, 7, 17],
    [633, -425, 3, 7],
    [586, -368, 3, 7],
    [655, -360, 3, 7],
  ]) {
    for (let k = 0; k < n; k++) {
      const u = x + d * k;
      hay.push([u, z, 0, 1]);
      block(u, z, 4, 2, 2.42);
    }
  }
  for (const [x, y] of [
    [-1, 0],
    [1, 0],
    [0, 1.21],
  ]) {
    m.box(x, y, 0, 1.98, 1.21, 2, straw);
    for (const s of [-1, 1]) m.box(x + s * 0.54, y, 0, 0.076, 1.23, 2.03, wood);
    for (let i = 1; i < 5; i++) m.box(x, y + i * 0.24, 0, 1.99, 0.058, 2.01, 0xda983d);
  }
  plant('Fieno', hay, 204);
  for (const [x, z] of [
    [636, -400],
    [674, -415],
    [673, -330],
    [430, -549],
  ]) {
    m.frame(x, z);
    block(x, z, 18.3, 13.58, 9.2);
    m.box(0, 0, 0, 18, 6.2, 13, 0xad4934);
    for (const s of [-1, 1]) {
      m.face(clay, [-9, 6.2, s * 6.5], [9, 6.2, s * 6.5], [0, 9.7, s * 6.5]);
      m.face(0x406866, [0, 9.8, -7], [s * 9.8, 6, -7], [s * 9.8, 6, 7], [0, 9.8, 7]);
      for (let j = -4; j <= 4; j++) {
        m.box(j * 2, 0, s * 6.53, 0.19, 6.22, 0.22, cream);
        m.box(j * 2, 6.11, s * 6.7, 2, 0.21, 0.15, wood);
      }
      m.box(0, 0, s * 6.68, 6, 4.82, 0.21, wood);
      for (const t of [-1, 1]) {
        m.face(
          cream,
          [-3 * t, 0.14, 6.8 * s],
          [-2.7 * t, 0.14, 6.8 * s],
          [3 * t, 4.75, 6.8 * s],
          [2.7 * t, 4.75, 6.8 * s],
        );
        m.box(t * 2.9, 0, 6.82 * s, 0.18, 5, 0.18, cream);
      }
      m.box(0, 4.82, s * 6.82, 6, 0.18, 0.18, cream);
      m.box(0, 6.64, s * 6.56, 2, 1.38, 0.21, navy);
      for (let j = -3; j <= 3; j++) m.box(s * 9.03, 0, j * 2, 0.21, 6.3, 0.22, wood);
    }
  }
  m.frame();
  add(m.mesh(mat), 'Fienili', 320);
  // The sail axle points west. Tapered tower and cap stay east of the full rotor disk.
  const x = 602,
    z = -410;
  m.ring(x, 0, z, 6.2, 15, 4.08, cream, 16);
  m.ring(x, 0, z, 6.28, 1.02, 6.18, 0xb59b80, 16);
  m.ring(x, 14.5, z, 4.68, 0.52, 4.68, wood, 16);
  m.ring(x, 15.02, z, 5.1, 5, 0.21, clay, 16);
  m.ring(x, 20.02, z, 0.22, 1.41, 0, straw);
  for (let k = 0; k < 12; k++) {
    const a = ((k + 0.5) * Math.PI) / 6;
    block(x + Math.cos(a) * 4.46, z + Math.sin(a) * 4.46, 3.29, 3.29, 9.2);
  }
  block(x, z, 8.4, 8.4, 19);
  for (let j = 0; j < 4; j++) {
    m.frame(x, z, j);
    m.box(0, 0, 5.96, 2.32, 3.84, 0.65, teal);
    m.box(0, 3.84, 5.92, 2.61, 0.22, 0.74, wood);
    for (const y of [6, 10]) {
      const d = 6.2 - y * 0.141;
      m.box(0, y, d - 0.19, 1.49, 2, 0.54, teal);
      m.box(0, y + 0.12, d + 0.09, 0.93, 1.74, 0.08, navy);
    }
  }
  m.frame();
  m.box(596.25, 12.67, z, 4.5, 0.66, 0.66, wood);
  add(m.mesh(mat), 'Mulino del Sole', 450);
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2,
      pt = (u: number, v: number, d: number): [number, number, number] => [
        d,
        u * Math.cos(a) - v * Math.sin(a),
        u * Math.sin(a) + v * Math.cos(a),
      ];
    const strip = (u: number, v: number, p: number, q: number, d: number, c: number) =>
      m.face(c, pt(u, v, d), pt(p, v, d), pt(p, q, d), pt(u, q, d));
    strip(0, -0.15, 9.3, 0.15, -0.014, wood);
    m.face(cream, pt(2, 0.1, 0), pt(9.16, 0.1, 0), pt(9.16, 2.13, 0), pt(2, 0.59, 0));
    for (let j = 2; j <= 9; j++) strip(j, 0, j + 0.09, j * 0.213 + 0.22, -0.03, wood);
    strip(8, 0.08, 8.66, 1.87, -0.06, clay);
  }
  m.box(0, -0.49, 0, 0.81, 0.98, 0.98, teal);
  m.box(-0.45, -0.28, 0, 0.15, 0.56, 0.56, straw);
  const rotor = m.mesh(mat);
  rotor.position.set(594, 13, z);
  rotor.name = 'Vele del mulino';
  rotor.castShadow = true;
  root.add(rotor);
  block(594, z, 1.06, 18.92, 18.92, 3.54);
  // Grazing flock: hooves stay planted, heads pitch about the base of the neck.
  const sheep: Plant[] = [];
  for (let i = 0; i < 24; i++) {
    const u = 581 + (i % 8) * 5.2 + rand() * 2,
      v = -359 + Math.floor(i / 8) * 13 + rand() * 4,
      size = 0.8 + rand() * 0.35;
    sheep.push([u, v, 2.24 + rand() * 2, size]);
    block(u, v, 2.11 * size, 2.11 * size, 1.23 * size);
  }
  for (const s of [-1, 1])
    for (const t of [-1, 1]) {
      m.box(s * 0.21, 0, t * 0.31, 0.12, 0.41, 0.14, navy);
      m.box(s * 0.21, 0.12, t * 0.31, 0.14, 0.34, 0.16, 0xba906b);
    }
  for (const v of [-0.29, 0, 0.29]) {
    m.ring(0, 0.31, v, 0.23, 0.35, 0.42, cream, 7);
    m.ring(0, 0.66, v, 0.42, 0.34, 0.24, 0xfffaee, 7);
  }
  m.box(0, 0.51, -0.68, 0.18, 0.22, 0.18, cream);
  plant('Pecore', sheep, 152);
  m.box(0, -0.15, 0.13, 0.36, 0.35, 0.46, 0x49383a);
  m.box(0, -0.24, 0.32, 0.29, 0.22, 0.23, 0x6d504b);
  m.box(0, 0.16, 0.06, 0.42, 0.12, 0.32, cream);
  for (const s of [-1, 1]) {
    m.box(s * 0.24, 0.08, 0, 0.19, 0.09, 0.13, navy);
    m.box(s * 0.133, 0.033, 0.37, 0.048, 0.056, 0.034, whiteEye);
  }
  const heads = plant('Al pascolo', sheep, 152);
  heads.userData.vegetation = false;
  heads.frustumCulled = false;
  const body = batches[batches.length - 2];
  batches[batches.length - 1].b = body.b;
  const pose = new T.Object3D();
  graze(0, true);
  let angle = 0,
    last = 0;
  return (c: Climate, eye: Spot, t: number, reduced: boolean, fog: number, distance: number) => {
    for (const { mesh, b, range } of batches)
      mesh.visible =
        (distance < 152 || range >= 300) &&
        Math.hypot(
          Math.max(0, b.min.x - eye.x, eye.x - b.max.x),
          Math.max(0, b.min.z - eye.z, eye.z - b.max.z),
        ) < Math.min(fog, range);
    rotor.visible = Math.hypot(eye.x - 594, eye.z - z) < fog + 10;
    if (!reduced) angle += Math.max(0, Math.min(0.25, t - last)) * (0.26 + c.wind * 0.57);
    last = t;
    rotor.rotation.x = angle + 0.54;
    if (heads.visible) graze(t, reduced);
  };
  function graze(t: number, reduced: boolean) {
    sheep.forEach(([u, v, yaw, size], i) => {
      pose.position.set(u + Math.sin(yaw) * 0.53 * size, 0.73 * size, v + Math.cos(yaw) * 0.53 * size);
      pose.rotation.set(0.48 + (reduced ? 0 : 0.72 * Math.sin(i * 2.35 + t * 0.94)), yaw, 0, 'YXZ');
      pose.scale.setScalar(size);
      pose.updateMatrix();
      heads.setMatrixAt(i, pose.matrix);
    });
    heads.instanceMatrix.needsUpdate = true;
  }
}
const whiteEye = 0xffecba;
