import { shell } from './shells';
import * as T from 'three';
import type { World } from './layout';

// All dimensions use the bottom elevation of the part. Batch by lot so that
// the renderer can reject whole streets. Shared sign sheet, one draw per lot.
const ivory = 0xffefca,
  stone = 0xd9be93,
  blue = 0x18536a,
  ink = 0x183341,
  glass = 0x346579,
  brass = 0xf5ad37,
  tile = 0xc45e42,
  coral = 0xe78659,
  jade = 0x268378,
  wood = 0x945632,
  white = 0xfffaf0,
  sand = 0xe8b671,
  base = 0.12,
  pi = Math.PI;
export const FLAT_DOOR = { x: 52, y: 3.52, z: -24 };

export function buildLandmarks(w: World) {
  const paint = new T.MeshLambertMaterial({ vertexColors: false, flatShading: true });
  const shapes = [
    new T.BoxGeometry(),
    new T.CylinderGeometry(0.5, 0.5, 1, 10),
    new T.DodecahedronGeometry(0.5),
    new T.TorusGeometry(0.39, 0.11, 5, 14),
  ];
  const parts: T.Matrix4[][] = shapes.map(() => []),
    colors: number[][] = shapes.map(() => []);
  const temp = new T.Object3D(),
    tint = new T.Color();
  const sheet = document.createElement('canvas');
  sheet.width = 2048;
  sheet.height = 1024;
  const ctx = sheet.getContext('2d')!;
  const map = new T.CanvasTexture(sheet);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  const lettering = new T.MeshBasicMaterial({ map });
  const labels = new Map<string, number>();
  const pos: number[] = [],
    uv: number[] = [];
  function part(
    i: number,
    x: number,
    y: number,
    z: number,
    a: number,
    b: number,
    d: number,
    c: number,
    rx = 0,
    ry = 0,
    rz = 0,
  ) {
    temp.position.set(x, y + b / 2, z);
    temp.scale.set(a, b, d);
    temp.rotation.set(rx, ry, rz);
    temp.updateMatrix();
    parts[i].push(temp.matrix.clone());
    colors[i].push(c);
  }
  function b(
    x: number,
    y: number,
    z: number,
    a: number,
    h: number,
    d: number,
    c: number,
    rx = 0,
    ry = 0,
    rz = 0,
  ) {
    part(0, x, y, z, a, h, d, c, rx, ry, rz);
  }
  function pole(x: number, y: number, z: number, r: number, h: number, c: number) {
    part(1, x, y, z, r, h, r, c);
  }
  function solid(x: number, y: number, z: number, a: number, h: number, d: number, c: number) {
    b(x, y, z, a, h, d, c);
    w.box(x, z, a, d, y, y + h);
  }
  function sign(
    text: string,
    x: number,
    y: number,
    z: number,
    a: number,
    h: number,
    bg = blue,
    fg = ivory,
    angle = 0,
  ) {
    const key = [text, bg, fg].join(':');
    let id = labels.get(key);
    if (id === undefined) {
      id = labels.size;
      labels.set(key, id);
      const u = (id % 4) * 512,
        v = Math.floor(id / 4) * 128;
      ctx.fillStyle = '#' + bg.toString(16).padStart(6, '0');
      ctx.fillRect(u, v, 512, 128);
      ctx.fillStyle = '#' + fg.toString(16).padStart(6, '0');
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '900 85px sans-serif';
      ctx.fillText(text, u + 256, v + 67, 468);
    }
    const cs = Math.cos(angle),
      sn = Math.sin(angle);
    b(x, y, z, a, h, 0.09, bg, 0, angle);
    for (const [s, t] of [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 0],
      [1, 1],
      [0, 1],
    ]) {
      pos.push(x + cs * a * (s - 0.5) + sn * 0.049, y + h * t, z - sn * a * (s - 0.5) + cs * 0.049);
      uv.push(((id % 4) * 512 + 5 + s * 502) / 2048, 1 - (Math.floor(id / 4) * 128 + 5 + (1 - t) * 118) / 1024);
    }
  }
  function finish(name: string) {
    shapes.forEach((g, i) => {
      const list = parts[i];
      if (!list.length) return;
      const mesh = new T.InstancedMesh(g, paint, list.length);
      mesh.name = name;
      list.forEach((m, j) => {
        mesh.setMatrixAt(j, m);
        mesh.setColorAt(j, tint.setHex(colors[i][j]));
      });
      mesh.castShadow = mesh.receiveShadow = true;
      mesh.userData.cityScenery = true;
      w.scene.add(mesh);
      list.length = colors[i].length = 0;
    });
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    const mesh = new T.Mesh(geo, lettering);
    mesh.name = name + ' • lettering';
    mesh.userData.cityScenery = true;
    w.scene.add(mesh);
    pos.length = uv.length = 0;
  }
  function lamp(x: number, y: number, z: number) {
    b(x, y + 0.37, z, 0.12, 0.1, 0.55, ink);
    b(x, y, z + 0.19, 0.23, 0.38, 0.22, 0xffdf8a);
    b(x, y + 0.35, z + 0.19, 0.36, 0.09, 0.34, ink);
    b(x, y, z + 0.19, 0.28, 0.055, 0.27, ink);
  }
  function planter(x: number, z: number, y = base, tree = false) {
    const r = tree ? 1.45 : 0.68;
    pole(x, y, z, r, 0.54, tile);
    pole(x, y + 0.46, z, r + 0.13, 0.15, coral);
    pole(x, y + 0.61, z, r * 0.94, 0.03, wood);
    w.box(x, z, r, r, y, y + (tree ? 3 : 1));
    if (tree) {
      pole(x, y + 0.62, z, 0.26, 2.35, wood);
      part(2, x, y + 2.15, z, 3, 2.8, 2.7, 0x467354);
      part(2, x + 0.45, y + 3, z, 2.4, 2.35, 2.35, 0x77934b);
    } else
      for (let i = -1; i <= 1; i++)
        part(
          2,
          x + i * 0.22,
          y + 0.57,
          z,
          0.4,
          0.85 - 0.27 * Math.abs(i),
          0.51,
          i ? 0x50935d : 0x285f51,
          0,
          0,
          -i * 0.45,
        );
  }
  function awning(x: number, y: number, z: number, a: number, c: number) {
    const n = Math.ceil(a / 0.52);
    for (let i = 0; i < n; i++) {
      const p = x - a / 2 + ((i + 0.5) * a) / n,
        col = i % 2 ? ivory : c;
      b(p, y, z + 0.64, a / n, 0.09, 1.42, col, 0.36);
      b(p, y - 0.44, z + 1.29, a / n, 0.26, 0.09, col);
    }
  }
  function shop(x: number, z: number, a: number, title: string, c: number, open = false) {
    function pane(p: number, s: number) {
      b(p, 0.32, z + 0.07, s - 0.1, 2.34, 0.05, glass);
      b(p, 2.05, z + 0.1, s - 0.1, 0.08, 0.05, ivory);
      b(p, 0.34, z + 0.1, s - 0.1, 0.34, 0.05, c);
      b(p, 0.8, z + 0.101, s - 0.13, 0.06, 0.05, brass);
    }
    if (open) {
      // Bakery: two glazed bays and bread shelves on each side of the limestone frame.
      for (const side of [-1, 1]) {
        b(x + side * 2.86, 0.17, z, 3.68, 2.62, 0.13, ink);
        for (const dx of [1.9, 3.74]) {
          const p = x + side * dx;
          pane(p, 1.84);
          solid(p, 0.94, z + 0.24, 1.71, 0.09, 0.35, wood);
          for (let k = -1; k <= 1; k++) part(2, p + k * 0.56, 1.03, z + 0.25, 0.54, 0.29, 0.29, brass);
        }
      }
      w.box(x, z + 1.29, a - 0.22, 0.09, 2.43, 2.69);
    } else {
      b(x, 0.17, z, a - 0.6, 2.62, 0.13, ink);
      const n = Math.ceil(a / 2),
        s = (a - 0.8) / n;
      for (let i = 0; i < n; i++) pane(x + (i - (n - 1) / 2) * s, s);
    }
    awning(x, 2.87, z, a - 0.22, c);
    sign(title, x, 3.17, z + 0.12, a - 0.5, 0.72, c);
    lamp(x - a / 2 + 0.14, 2.1, z + 0.1);
  }
  // Painted shutters, limestone surrounds, projecting ironwork on the sea side.
  function windowAt(x: number, y: number, z: number, c: number, angle: number, deck = false) {
    const sn = Math.sin(angle),
      cs = Math.cos(angle);
    function f(u: number, v: number, q: number, a: number, h: number, d: number, col: number) {
      b(x + u * cs + q * sn, y + v, z - u * sn + q * cs, a, h, d, col, 0, angle);
    }
    f(0, 0, 0.034, 1.65, 2.03, 0.12, ivory);
    f(0, 0.1, 0.11, 1.42, 1.81, 0.06, glass);
    f(0, 0.1, 0.15, 0.08, 1.81, 0.05, stone);
    f(0, 1.41, 0.15, 1.42, 0.07, 0.05, stone);
    f(0, -0.08, 0.15, 1.92, 0.15, 0.4, stone);
    for (const side of [-1, 1]) {
      f(side * 1.09, 0.05, 0.1, 0.5, 1.92, 0.14, c);
      for (const dy of [0.29, 1.6]) f(side * 1.09, dy, 0.18, 0.49, 0.07, 0.04, ink);
    }
    if (deck) {
      f(0, -0.2, 0.46, 2.84, 0.21, 1, ivory);
      f(0, 0.83, 0.91, 2.76, 0.08, 0.08, ink);
      for (let k = -4; k <= 4; k++) f(k * 0.33, 0, 0.91, 0.045, 0.83, 0.045, ink);
      for (const s of [-1, 1]) f(1.32 * s, 0.83, 0.45, 0.08, 0.08, 0.93, ink);
      f(-0.55, 0.02, 0.61, 1.09, 0.31, 0.4, tile);
      f(-0.55, 0.33, 0.61, 1.13, 0.25, 0.46, 0x58834b);
    }
  }
  function block(
    x: number,
    z: number,
    a: number,
    d: number,
    levels: number,
    col: number,
    trim: number,
    title: string,
  ) {
    const h = 4.2 + levels * 3.28,
      s = z + d / 2;
    solid(x, base, z, a, h, d, col);
    b(x, 0.13, z, a + 0.13, 0.46, d + 0.13, stone);
    b(x, 4.08, z, a + 0.28, 0.23, d + 0.28, ivory);
    b(x, h, z, a + 0.55, 0.29, d + 0.55, ivory);
    b(x, h + 0.29, z, a + 0.69, 0.18, d + 0.69, tile);
    b(x + a * 0.22, h + 0.47, z, 1.02, 1.22, 0.93, stone);
    b(x + a * 0.22, h + 1.69, z, 1.24, 0.18, 1.14, tile);
    shop(x, s, a, title, trim);
    for (let j = 0; j < levels; j++) {
      const y = 4.78 + j * 3.28,
        n = Math.floor(a / 3.25),
        m = Math.floor(d / 3.35);
      for (let i = 0; i < n; i++) {
        const p = x + ((i - (n - 1) / 2) * a) / n;
        windowAt(p, y, s, trim, 0, (i + j) % 2 === 0);
        windowAt(p, y, z - d / 2, trim, pi);
      }
      for (const k of [-1, 1])
        for (let i = 0; i < m; i++)
          windowAt(x + (k * a) / 2, y, z + ((i - (m - 1) / 2) * d) / m, trim, (k * pi) / 2);
    }
    for (const k of [-1, 1])
      for (let i = -1; i <= 1; i++) windowAt(x + (k * a) / 2, 0.81, z + i * d * 0.295, trim, (k * pi) / 2);
    sign(title, x, 2.35, z - d / 2 - 0.1, a * 0.75, 0.86, trim, ivory, pi);
  }
  // Casa Limone. The first twelve risers pass below the railway. The steeper
  // final flight is entirely north of the viaduct's shadow line.
  const Y = FLAT_DOOR.y;
  block(45, -30.9, 8.8, 13.4, 3, 0xefad83, jade, 'FIORI');
  block(69, -30.4, 8.6, 13.9, 2, 0xffd998, blue, 'LIBRI');
  shell({ box: b }, (x, z, a, d, top, lo) => w.box(x, z, a, d, lo, top), 57, -30, 14, 12, 3.32, sand, 1.75);
  solid(57, 3.32, -30, 14, 0.2, 12, ivory);
  w.floor(57, -30, 14, 12, Y);
  shop(58.75, -24, 10, 'PANIFICIO  •  LUNA', tile, true);
  // East and north elevations of the bakery.
  for (let i = 0; i < 4; i++) windowAt(51.95 + i * 3.36, 0.75, -36, jade, pi);
  sign('FORNO', 57, 2.9, -36.11, 5, 0.59, tile, ivory, pi);
  let edge = -10.3;
  for (let i = 1; i <= 20; i++) {
    const run = i <= 12 ? 0.65 : 0.525,
      z = edge - run / 2,
      top = base + 0.17 * i;
    b(52, base, z, 2.64, top - base, run, stone);
    b(52, top - 0.055, z, 2.68, 0.056, run, ivory);
    w.floor(52, z, 2.68, run + 0.002, top);
    for (const side of [-1, 1]) {
      const x = 52 + side * 1.31;
      solid(x, base, z, 0.15, top + 0.84 - base, run, coral);
      b(x, top + 0.84, z, 0.2, 0.09, run, blue);
    }
    edge -= run;
  }
  b(52, base, -23.15, 2.64, Y - base, 1.7, coral);
  w.floor(52, -23.15, 2.64, 1.71, Y);
  for (const x of [50.69, 53.31]) solid(x, base, -23.15, 0.15, 4.38, 1.7, blue);
  sign('CASA LIMONE  ↑', 49.5, 1.31, -11.1, 2.08, 0.5, blue);
  pole(49.5, base, -11.1, 0.08, 1.19, ink);
  w.box(49.5, -11.1, 0.1, 0.1, base, 1.81);
  w.box(49.5, -11.1, 2.08, 0.09, 1.31, 1.81);
  // A real open door, with a continuous floor, and a pair of seaward windows.
  solid(57, Y, -35.88, 14, 3.62, 0.24, 0xffdda2);
  for (const x of [50.12, 63.88]) solid(x, Y, -30, 0.24, 3.62, 11.76, 0xffe5bd);
  solid(50.59, Y, -24.12, 1.18, 3.62, 0.24, coral);
  solid(58.41, Y, -24.12, 11.18, 0.88, 0.24, coral);
  solid(52, Y + 2.67, -24.12, 1.64, 0.95, 0.24, coral);
  for (const [x, a] of [
    [54.02, 2.4],
    [58.6, 2.36],
    [62.99, 2.02],
  ])
    solid(x, Y + 0.88, -24.12, a, 2.74, 0.24, coral);
  for (const x of [56.32, 60.88]) {
    solid(x, Y + 2.86, -24.12, 2.2, 0.76, 0.24, coral);
    w.box(x, -24.12, 2.2, 0.24, Y + 0.88, Y + 2.86);
    b(x, Y + 0.94, -24.12, 0.08, 1.92, 0.15, ivory);
    b(x, Y + 0.86, -24.12, 2.43, 0.09, 0.52, ivory);
    for (const k of [-1, 1]) b(x + k * 1.42, Y + 0.93, -23.92, 0.5, 1.91, 0.13, jade);
    awning(x, Y + 2.87, -24, 3.33, jade);
  }
  b(52, Y + 2.65, -23.94, 2.03, 0.16, 0.19, ivory);
  for (const x of [51.12, 52.88]) b(x, Y, -23.94, 0.13, 2.65, 0.19, ivory);
  sign('12', 53.56, Y + 1.44, -23.92, 0.56, 0.47, blue);
  lamp(53.56, Y + 2.18, -23.78);
  solid(51.29, Y, -25, 0.1, 2.59, 1.52, jade);
  solid(51.415, Y + 1.03, -25.55, 0.15, 0.09, 0.21, brass);
  solid(57, Y + 3.62, -30, 14.47, 0.25, 12.48, ivory);
  b(57, Y + 3.87, -30, 14.63, 0.21, 12.67, tile);
  for (let i = 0; i < 24; i++) b(50.18 + i * 0.59, Y + 4.08, -30, 0.13, 0.07, 12.67, coral);
  for (let i = 0; i < 4; i++) windowAt(51.95 + i * 3.36, Y + 0.76, -36, jade, pi);
  // Alternating parquet, Kilim border, a low table facing a linen sofa.
  for (let i = 0; i < 23; i++)
    b(57, Y, -24.24 - ((i + 0.5) * 11.52) / 23, 13.52, 0.012, 11.52 / 23, i % 3 === 0 ? 0xc88f5c : 0xd99e67);
  b(57, Y + 0.012, -28, 5, 0.017, 4.6, jade);
  b(57, Y + 0.029, -28, 4.69, 0.008, 4.29, ivory);
  b(57, Y + 0.037, -28, 4.49, 0.007, 4.09, 0xc96147);
  for (const i of [-1, 0, 1]) b(57 + i * 1.25, Y + 0.044, -27.23, 0.74, 0.007, 0.74, brass, 0, pi / 4);
  const F = (x: number, z: number, a: number, h: number, d: number, c: number) =>
    solid(x, Y + 0.012, z, a, h, d, c);
  F(57, -30.86, 3.98, 0.46, 1.08, blue);
  solid(57, Y + 0.472, -31.255, 3.98, 0.61, 0.29, jade);
  for (const i of [-1, 0, 1]) b(57 + i * 1.14, Y + 0.472, -30.72, 1.11, 0.16, 0.77, 0x62abab);
  for (const k of [-1, 1]) {
    solid(57 + k * 1.85, Y + 0.472, -30.72, 0.27, 0.38, 0.78, jade);
    b(57 + k * 1.23, Y + 0.632, -30.9, 0.61, 0.54, 0.22, k === 1 ? ivory : brass);
  }
  solid(57, Y + 0.044, -28.54, 1.96, 0.408, 1, wood);
  solid(57, Y + 0.452, -28.54, 2.06, 0.08, 1.08, sand);
  b(56.63, Y + 0.532, -28.48, 0.54, 0.07, 0.39, blue, 0, 0.23);
  pole(57.4, Y + 0.532, -28.61, 0.2, 0.23, ivory);
  planter(54.19, -24.99, Y + 0.012);
  // Sleeping alcove with headboard, paired pillows, reading lamp and print.
  F(60.2, -33.97, 0.21, 3.59, 3.54, ivory);
  F(62, -34.05, 2.39, 0.42, 3.02, wood);
  solid(62, Y + 0.432, -34.01, 2.35, 0.24, 2.94, ivory);
  solid(62, Y + 0.672, -33.59, 2.35, 0.09, 2.08, blue);
  b(62, Y + 0.762, -32.8, 2.35, 0.055, 0.33, brass);
  solid(62, Y + 0.432, -35.52, 2.39, 0.87, 0.08, wood);
  for (const x of [61.46, 62.54]) b(x, Y + 0.672, -35.16, 0.94, 0.22, 0.5, white);
  b(62, Y + 1.69, -35.715, 2.1, 1.35, 0.09, wood);
  b(62, Y + 1.8, -35.64, 1.88, 1.13, 0.06, 0x7ec6cc);
  b(62, Y + 1.81, -35.59, 1.88, 0.47, 0.04, blue);
  part(1, 62.42, Y + 2.31, -35.58, 0.44, 0.06, 0.44, brass, pi / 2);
  F(63.28, -30.24, 0.9, 0.72, 0.92, wood);
  pole(63.28, Y + 0.732, -30.24, 0.08, 0.52, brass);
  pole(63.28, Y + 1.252, -30.24, 0.56, 0.4, ivory);
  // Galley, hob, sink and overhead cupboards along the north wall.
  F(55.8, -35.17, 6.84, 0.91, 1.14, jade);
  solid(55.8, Y + 0.922, -35.17, 6.98, 0.1, 1.17, ivory);
  for (let i = 0; i < 6; i++) {
    const x = 52.99 + i * 1.12;
    b(x, Y + 0.08, -34.56, 1.06, 0.78, 0.08, 0x559990);
    b(x, Y + 0.68, -34.485, 0.39, 0.06, 0.07, brass);
    b(x, Y + 1.85, -35.475, 1.09, 1.03, 0.57, ivory);
    b(x, Y + 1.98, -35.145, 0.42, 0.06, 0.09, wood);
  }
  b(54, Y + 1.022, -35.17, 1.36, 0.04, 0.77, ink);
  pole(54, Y + 1.022, -35.6, 0.07, 0.46, glass);
  b(54, Y + 1.43, -35.43, 0.07, 0.07, 0.39, glass);
  for (const x of [57.5, 58.1]) for (const z of [-35.4, -34.94]) pole(x, Y + 1.022, z, 0.39, 0.05, ink);
  F(51.27, -35.08, 1.34, 2.49, 1.29, white);
  b(51.27, Y + 1.78, -34.425, 1.34, 0.05, 0.04, glass);
  pole(57, Y + 2.97, -28.54, 0.045, 0.65, ink);
  pole(57, Y + 2.71, -28.54, 0.81, 0.26, brass);
  pole(57, Y + 2.64, -28.54, 0.54, 0.07, white);
  for (const x of [44, 61, 71]) planter(x, -20, base, true);
  planter(49, -10);
  planter(55, -10);
  finish('Casa Limone');
  // Officina Vela: a freestanding portal, open inspection lane and deep shop.
  function stripe(x: number, z: number, a: number, d: number, c = ivory) {
    b(x, 0.129, z, a, 0.012, d, c);
  }
  function shutter(x: number, z: number, a: number) {
    b(x, 0.13, z, a, 3.07, 0.18, ink);
    for (let i = 0; i < 12; i++) b(x, 0.17 + i * 0.244, z + 0.12, a - 0.24, 0.22, 0.09, glass);
    b(x, 0.18, z + 0.18, a - 0.16, 0.14, 0.06, brass);
  }
  block(-66.46, -30.4, 10, 13.4, 2, 0xf4c473, blue, 'RICAMBI');
  block(-43.76, -30, 6.7, 14.8, 3, 0xeb9e77, jade, 'BAR VELA');
  for (const x of [-58.3, -49.7]) {
    solid(x, base, -11.53, 0.59, 3.77, 0.82, blue);
    b(x, 0.18, -11.53, 0.69, 0.68, 0.92, brass);
    solid(x, base, -27.7, 0.43, 5.41, 18.6, stone);
    b(x, 2.51, -27.7, 0.49, 0.33, 18.64, blue);
    b(x, 0.17, -18.33, 0.46, 4.31, 0.2, blue);
    lamp(x, 2.85, -11.02);
  }
  solid(-54, 3.73, -11.53, 9.46, 0.95, 0.9, brass);
  sign('GARAGE  •  VELA', -54, 3.75, -11.03, 8.78, 0.87, blue);
  solid(-54, base, -36.8, 8.26, 5.41, 0.4, blue);
  solid(-54, 5.29, -27.7, 9.22, 0.41, 19, blue);
  b(-54, 4.5, -18.41, 8.31, 0.81, 0.33, tile);
  sign('OFFICINA', -54, 4.54, -18.2, 6.47, 0.69, tile);
  sign('VELA  •  MOTOR', -54, 2.64, -37.06, 7.72, 1.11, blue, brass, pi);
  for (const x of [-56.85, -51.15]) stripe(x, -20.2, 0.115, 23, brass);
  for (let j = 0; j < 4; j++) {
    const z = -20 - j * 4;
    b(-54, 4.97, z, 8.28, 0.32, 0.19, ink);
    b(-54, 4.9, z, 4.04, 0.07, 0.15, white);
    for (const side of [-1, 1]) b(-54 + side * 3.86, 0.13, z, 0.23, 4.84, 0.31, blue);
    for (const side of [-1, 1])
      b(-54 + side * 0.42, 0.145, -11.9 - j * 3, 0.13, 0.012, 1.13, brass, 0, -side * 0.82);
  }
  solid(-54, base, -35.84, 6.32, 1.02, 1.29, tile);
  b(-54, 1.14, -35.84, 6.47, 0.16, 1.4, stone);
  for (let i = 0; i < 6; i++) {
    const x = -56.53 + i * 1.01;
    for (const y of [0.4, 0.72, 1]) b(x, y, -35.17, 0.72, 0.044, 0.07, ivory);
    b(x, 1.61, -36.52, 0.13, 0.68, 0.11, stone);
    part(3, x, 1.81, -36.47, 0.36, 0.36, 0.39, ivory);
  }
  sign('SERVIZIO', -54, 2.9, -36.51, 5.81, 0.87, blue, brass);
  for (const x of [-57.22, -50.78]) {
    w.box(x, -28.4, 1.06, 1.06, base, 1.81);
    for (let i = 0; i < 5; i++) part(3, x, base + i * 0.32 - 0.51, -28.4, 1.32, 1.32, 1.47, ink, pi / 2);
  }
  for (const x of [-64, -68]) {
    stripe(x, -10.1, 0.11, 5);
    solid(x, base, -11.7, 1.75, 1.34, 1.27, wood);
    for (const k of [-1, 1]) b(x + k * 0.58, base, -11.7, 0.11, 1.38, 1.31, sand);
    sign('CARGO', x, 0.56, -11, 1.32, 0.43, ivory, blue);
  }
  planter(-44, -19.6, base, true);
  planter(-69, -19.6, base, true);
  finish('Officina Vela');

  // Levante filling station: twin islands flank a clear northbound route.
  block(-120.18, -81.1, 10.72, 12.5, 2, 0xe69473, blue, 'PENSIONE');
  solid(-102.17, base, -82.18, 18.45, 4.52, 10.32, ivory);
  shop(-106, -77, 9.9, 'CAFFÈ 24', jade);
  shutter(-96.98, -77, 6.68);
  b(-102.17, 4.36, -82.18, 18.99, 0.47, 10.89, jade);
  b(-102.17, 4.83, -82.18, 18.99, 0.16, 10.89, brass);
  for (const side of [-1, 1])
    sign('LEVANTE', -102.17 + side * 9.32, 2.17, -82.18, 7, 1.29, jade, white, (side * pi) / 2);
  sign('LEVANTE', -102.17, 2.06, -87.47, 9, 1.52, jade, ivory, pi);
  solid(-106, 4.79, -62.72, 23.42, 0.63, 13.04, jade);
  b(-106, 5.42, -62.72, 23.49, 0.21, 13.1, brass);
  sign('LEVANTE', -106, 4.67, -56.12, 8.69, 0.92, jade, white);
  for (const x of [-111, -101]) {
    solid(x, base, -62.72, 2, 0.2, 10.32, stone);
    solid(x, 0.32, -62.72, 0.75, 4.47, 0.85, ivory);
    b(x, 1.55, -62.72, 0.82, 0.26, 0.91, jade);
    for (const k of [-1, 1]) {
      const z = -62.72 + k * 2.84;
      solid(x, 0.32, z, 1.22, 1.06, 0.88, jade);
      b(x, 1.38, z, 1.42, 1.04, 0.95, ivory);
      b(x, 2.42, z, 1.45, 0.17, 0.99, brass);
      w.box(x, z, 1.44, 0.98, 1.38, 2.59);
      sign('95   •   98', x, 1.78, z + 0.54, 1.17, 0.44, ink, white);
      for (const s of [-1, 1]) {
        b(x + s * 0.36, 1.52, z + 0.49, 0.21, 0.12, 0.06, s === 1 ? tile : jade);
        b(x + s * 0.79, 0.86, z, 0.063, 1.19, 0.087, ink);
        b(x + s * 0.7, 0.85, z, 0.21, 0.09, 0.09, ink);
        b(x + s * 0.74, 1.94, z, 0.18, 0.29, 0.14, s === 1 ? tile : jade);
      }
      pole(x, 0.32, -62.72 + k * 4.76, 0.27, 0.91, brass);
      pole(x, 0.92, -62.72 + k * 4.76, 0.28, 0.14, ink);
      b(x + k * 2.2, 4.7, -62.72, 0.28, 0.09, 9.84, white);
    }
    for (const s of [-1, 1]) stripe(x + s * 1.36, -62.72, 0.13, 11.3, brass);
  }
  solid(-122, base, -57.69, 3.82, 6.72, 0.55, blue);
  for (const k of [-1, 1]) {
    const r = k === 1 ? 0 : pi,
      z = -57.69 + k * 0.34;
    sign('LEVANTE', -122, 5.49, z, 4.14, 1.19, jade, white, r);
    sign('95   1.79', -122, 4.32, z, 3.57, 0.89, ink, brass, r);
    sign('98   1.89', -122, 3.24, z, 3.57, 0.89, ink, brass, r);
    sign('24 ORE', -122, 1.46, z, 3.31, 0.91, brass, blue, r);
  }
  planter(-122, -64, base, true);
  planter(-92, -73, base, true);
  finish('Levante');
  // Commissariato: shaded public arcade, motor pool and radio tower.
  solid(108, base, -78.4, 18, 9.3, 17.6, 0xf3d79f);
  for (const y of [0.15, 4.07, 8.92]) b(108, y, -78.4, 18.38, 0.44, 17.98, y === 4.07 ? blue : stone);
  b(108, 9.39, -78.4, 18.61, 0.31, 18.21, ivory);
  b(108, 9.7, -78.4, 18.81, 0.18, 18.41, blue);
  for (let i = -2; i <= 2; i++) {
    windowAt(108 + i * 3.44, 5.44, -69.6, blue, 0);
    windowAt(108 + i * 3.44, 5.44, -87.2, blue, pi);
    if (i) windowAt(108 + i * 3.44, 1.21, -69.6, blue, 0);
    windowAt(108 + i * 3.44, 1.21, -87.2, blue, pi);
    for (const k of [-1, 1]) windowAt(108 + k * 9, 5.44, -78.4 + i * 3.39, blue, (k * pi) / 2);
  }
  sign('POLIZIA', 108, 3.21, -87.38, 8, 1.07, blue, ivory, pi);
  solid(108, 3.72, -67.9, 14.66, 0.49, 3.62, ivory);
  b(108, 4.21, -67.9, 14.77, 0.19, 3.78, brass);
  sign('POLIZIA', 108, 3.58, -65.94, 8.43, 1.2, blue, white);
  for (const x of [101.45, 105.27, 110.73, 114.55]) {
    pole(x, base, -66.97, 0.59, 3.6, ivory);
    pole(x, base, -66.97, 0.86, 0.7, stone);
    pole(x, 3.28, -66.97, 0.84, 0.44, stone);
    w.box(x, -66.97, 0.77, 0.77, base, 3.72);
  }
  // Public processing desk. Keep a clear approach and exits on both sides.
  solid(108, base, -64.85, 2.88, 0.92, 0.72, blue);
  solid(108, 1.04, -64.85, 3.06, 0.088, 0.83, ivory);
  b(108, 0.23, -64.48, 2.86, 0.07, 0.04, brass);
  sign('POLIZIA', 108, 0.49, -64.46, 1.64, 0.38, blue, white);
  b(107.14, 1.128, -64.82, 0.48, 0.034, 0.24, ink);
  b(107.14, 1.162, -64.82, 0.11, 0.17, 0.08, ink);
  b(107.14, 1.262, -64.82, 0.58, 0.363, 0.081, ink);
  for (const k of [-1, 1]) b(107.14 + k * 0.15, 1.49, -64.775, 0.19, 0.022, 0.018, brass);
  for (let i = 0; i < 3; i++) b(108.96, 1.128 + i * 0.035, -64.93, 0.47, 0.035, 0.29, i === 1 ? ivory : wood);
  b(108, base, -69.51, 2.92, 3.27, 0.19, blue);
  for (const k of [-1, 1]) {
    b(108 + k * 0.68, 0.55, -69.39, 1.19, 2.52, 0.09, glass);
    b(108 + k * 0.23, 1.12, -69.28, 0.08, 0.81, 0.17, brass);
    lamp(108 + k * 1.79, 2.41, -69.41);
    planter(108 + k * 5.31, -65.16);
    const x = 108 + k * 7.87;
    pole(x, base, -63.1, 0.13, 7.84, ink);
    w.box(x, -63.1, 0.31, 0.31, base, 8);
    for (let i = 0; i < 3; i++)
      b(
        x + 0.37 + i * 0.7,
        6.25,
        -63.1,
        0.7,
        1.37,
        0.062,
        k === 1 ? [jade, white, tile][i] : [blue, brass, blue][i],
      );
    for (const dx of [3.74, 6.11, 8.48, 10.85, 13.22, 15.59]) stripe(108 + k * dx, -58, 0.115, 5.78);
    for (const dx of [4.92, 7.29, 9.66, 12.03, 14.4]) stripe(108 + k * dx, -60.84, 2.31, 0.11);
  }
  for (const x of [94.24, 121.76]) {
    solid(x, base, -79.5, 8.28, 4.23, 15.1, stone);
    b(x, 4.35, -79.5, 8.48, 0.44, 15.55, blue);
    shutter(x, -71.9, 7.53);
    sign('112', x, 3.27, -71.76, 2.14, 0.96, blue, ivory);
    for (let i = -1; i <= 1; i++) windowAt(x + i * 2.68, 1.08, -87.05, blue, pi);
    planter(x, -65, base, true);
  }
  pole(113, 9.88, -81, 0.23, 7.87, ink);
  for (let i = 0; i < 3; i++) b(113, 14 + i * 1.15, -81, 3.8 - i * 0.77, 0.13, 0.14, ivory);
  pole(113, 17.75, -81, 0.33, 0.31, tile);
  finish('Commissariato');

  // The connector's road, curbs and both raised lots belong to streets.ts.
  // Leave the full 6.41 m carriageway between x=1.72 and x=8.13 untouched.
  block(-18.79, -31.92, 9.58, 11.13, 3, 0xf4ce85, jade, 'ALBERGO');
  block(-6.41, -31.92, 10.35, 11.13, 2, 0xeb9573, blue, 'POSTE');
  block(17.79, -31.92, 11.35, 11.13, 3, 0xffd39f, tile, 'TRATTORIA');
  function bench(x: number, z: number) {
    for (const k of [-1, 1]) {
      b(x + k * 0.98, base, z, 0.13, 0.44, 0.67, ink);
      b(x + k * 0.98, 0.49, z - 0.28, 0.12, 0.73, 0.09, ink);
    }
    for (let i = 0; i < 3; i++) {
      b(x, 0.56, z + (i - 1) * 0.23, 2.54, 0.09, 0.2, wood);
      b(x, 0.69 + i * 0.18, z - 0.32, 2.54, 0.16, 0.09, wood);
    }
    w.box(x, z, 2.54, 0.77, base, 1.24);
  }
  for (const x of [-20, -6, 17.6]) {
    bench(x, -22.1);
    planter(x + 2.64, -22.1, base, true);
  }
  for (const x of [-1.46, 11.61]) {
    pole(x, base, -20.16, 0.15, 3.83, blue);
    w.box(x, -20.16, 0.24, 0.24, base, 4);
    sign('CENTRALE  ↑', x, 2.89, -20.25, 3.34, 0.73, blue, ivory, pi);
    sign('VIA NORD', x, 2.89, -20.07, 3.34, 0.73, blue, ivory);
    for (let i = 0; i < 6; i++) {
      const p = x < 0 ? 0.92 : 8.94,
        z = -19.52 - i * 3.59;
      pole(p, base, z, 0.23, 0.78, blue);
      pole(p, 0.69, z, 0.24, 0.11, brass);
      w.box(p, z, 0.24, 0.24, base, 0.9);
    }
  }
  finish('Piazza Centrale');
}
