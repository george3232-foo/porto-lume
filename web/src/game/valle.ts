import * as T from 'three';
import { Masonry } from './cityMesh';
import type { Tile } from './cityPaint';
import type { Climate } from './skyState';
import type { Spot } from './layout';
import type { StreetsWorld } from './spatial';
import { attendant } from './staff';
import { fields } from './valleFields';

const cream = 0xffedc2,
  clay = 0xbd5440,
  teal = 0x14666a,
  navy = 0x173a51,
  gold = 0xffb338,
  wood = 0x80412c,
  white = 0xfffae8;
const labels = [
  'COOPERATIVA VERDE',
  'FRUTTA   •   OLIO   •   VINO',
  'FORNO LINA',
  'CERAMICHE',
  'MUNICIPIO',
  'LA SPIGA',
  'POSTE',
  'OSTERIA',
  'FIORI',
  'CASA DEL LATTE',
  'VALLE VERDE',
];
function lettering() {
  const c = document.createElement('canvas');
  c.width = c.height = 1024;
  const p = c.getContext('2d')!;
  p.textAlign = 'center';
  p.textBaseline = 'middle';
  labels.forEach((text, k) => {
    const y = k * 88;
    p.fillStyle = ['#12595b', '#973b33', '#193d50'][k % 3];
    p.fillRect(0, y, 512, 88);
    p.strokeStyle = '#ffcd65';
    p.lineWidth = 2;
    p.strokeRect(6, y + 6, 500, 76);
    p.fillStyle = '#fff3cf';
    p.font = 'bold 48px Georgia, serif';
    p.fillText(text, 256, y + 46, 428);
    for (const x of [26, 486]) {
      p.fillStyle = '#ffb338';
      p.beginPath();
      p.arc(x, y + 44, 7, 0, Math.PI * 2);
      p.fill();
    }
  });
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return new T.MeshLambertMaterial({ map, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0.23 });
}
function tile(k: number): Tile {
  return [2, k * 88 + 2, 510, k * 88 + 86];
}
export function buildValle(w: StreetsWorld) {
  const root = new T.Group();
  root.name = 'Valle Verde';
  root.position.y = 3;
  w.scene.add(root);
  const mat = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
  const glow = new T.MeshLambertMaterial({ vertexColors: true, emissive: 0xffad49 });
  const m = new Masonry(),
    light = new Masonry(),
    sign = new Masonry();
  const zones: { mesh: T.Object3D; b: T.Box3; range: number }[] = [];
  function add(mesh: T.Mesh, name: string, range = 200, shadow = true) {
    mesh.name = name;
    mesh.castShadow = shadow;
    root.add(mesh);
    mesh.geometry.computeBoundingBox();
    const b = mesh.geometry.boundingBox!;
    zones.push({ mesh, b, range });
    return mesh;
  }
  const block = (x: number, z: number, a: number, b: number, h: number, y = 0) =>
    w.box(x, z, a, b, 3 + y, 3 + y + h);
  // Sandstone piazza, cart path, and an inlaid compass beneath the fountain.
  m.deck(511, 0.012, -386, 87, 69, 0xdcc09b);
  m.deck(557.6, 0.012, -386, 6.2, 7, 0xe0bc82);
  for (let i = -7; i <= 7; i++) m.deck(511, 0.018, -386 + i * 4, 86, 0.11, 0xc7a383);
  for (let i = -9; i <= 9; i++) m.deck(511 + i * 4, 0.021, -386, 0.11, 68, 0xc7a383);
  for (const [r, c] of [
    [8, teal],
    [7.65, cream],
    [6.8, clay],
    [6.55, cream],
  ])
    m.ring(506, 0.022, -386, r, 0.037 - r * 0.003, r, c, 24);
  m.ring(506, 0.038, -386, 3.4, 0.48, 3.65, 0xbda486, 16);
  m.ring(506, 0.518, -386, 3.74, 0.18, 3.74, cream, 16);
  m.ring(506, 0.698, -386, 3.38, 0.035, 3.38, 0x4fcacc, 16);
  m.ring(506, 0.733, -386, 0.92, 1.567, 0.44, cream);
  m.ring(506, 2.3, -386, 0.54, 0.54, 1.67, 0xe4ae72, 12);
  m.ring(506, 2.84, -386, 1.72, 0.13, 1.72, cream, 12);
  m.ring(506, 2.97, -386, 0.24, 0.76, 0.08, gold);
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6;
    m.ring(506 + 1.61 * Math.sin(a), 0.733, -386 + 1.61 * Math.cos(a), 0.07, 2.19, 0.037, 0x94e5ed, 5);
  }
  block(506, -386, 6.5, 6.5, 0.72);
  block(506, -386, 1.6, 1.6, 3.75);
  add(m.mesh(mat), 'Piazza delle Acque', 188, true);
  // Local +Z faces the square. Masonry frames rotate shopfronts as a unit.
  function house(x: number, z: number, side: number, id: number, floors: number, color: number) {
    const h = 3.6 + floors * 3.05,
      trim = [teal, navy, 0x883747, 0x506832][id % 4];
    for (const a of [m, light, sign]) a.frame(x, z, side);
    block(x, z, 13.2, 10.2, h + 1.5);
    block(x, z + (side === 0 ? 5.85 : -5.85), 11.4, 1.5, 0.67, 2.32);
    m.box(0, 0, 0, 13, h, 10, color);
    m.box(0, 0.025, 0, 13.16, 0.55, 10.14, 0xb08c73);
    for (const s of [-1, 1]) {
      m.box(6.32 * s, 0.54, 0, 0.43, h - 0.54, 10.17, cream);
      m.face(color, [6.5 * s, h, -5], [6.5 * s, h, 5], [6.5 * s, h + 2, 0]);
      for (let i = 0; i < 10; i++) {
        const y = h + 2.17 - i * 0.21,
          v = s * i * 0.55;
        m.face(
          [clay, 0xd46943, 0xcc583d][(i + id) % 3],
          [-6.9, y, v],
          [6.9, y, v],
          [6.9, y - 0.21, v + 0.55 * s],
          [-6.9, y - 0.21, v + 0.55 * s],
        );
        m.box(0, y - 0.28, v + 0.55 * s, 13.83, 0.1, 0.1, 0x9b4130);
      }
      m.box(0, h - 0.18, 5.1 * s, 13.65, 0.3, 0.57, cream);
      for (const u of [-4.5, -1.5, 1.5, 4.5])
        for (let i = 0; i < floors; i++) {
          const y = 4 + i * 3.05;
          m.box(u, y, 5.04 * s, 1.49, 1.96, 0.13, cream);
          const pane = (i + u + id + 0.5) % 3 === 0 ? m : light;
          pane.box(u, y + 0.12, 5.12 * s, 1.21, 1.7, 0.05, navy);
          m.box(u, y + 0.12, 5.16 * s, 0.07, 1.72, 0.05, cream);
          m.box(u, y + 1, 5.16 * s, 1.22, 0.07, 0.05, cream);
          for (const t of [-1, 1]) m.box(u + t * 0.98, y + 0.04, 5.12 * s, 0.49, 1.85, 0.14, trim);
          m.box(u, y - 0.08, 5.17 * s, 1.71, 0.17, 0.47, white);
          if (s === 1 && i === 0) {
            m.box(u, y + 0.09, 5.25, 1.25, 0.24, 0.29, clay);
            for (let k = -2; k <= 2; k++)
              m.ring(
                u + k * 0.22,
                y + 0.33,
                5.27,
                0.135,
                0.14,
                k % 2 ? 0.17 : 0.09,
                k % 2 ? 0x4d823a : 0xed3660,
                5,
              );
          }
        }
      // Side shutters and a recessed-looking street door.
      for (let j = -1; j <= 1; j++)
        for (let i = 0; i <= floors; i++) {
          m.box(6.52 * s, 0.98 + 3.05 * i, j * 2.9, 0.09, 1.8, 1.39, cream);
          m.box(6.59 * s, 1.09 + 3.05 * i, j * 2.9, 0.08, 1.55, 1.13, trim);
        }
      m.box(s * 3.6, 0.44, 5.1, 3.2, 2.16, 0.17, cream);
      light.box(s * 3.6, 0.59, 5.2, 2.92, 1.82, 0.09, navy);
      for (const t of [-1, 1]) m.box(s * 3.6 + t * 0.5, 0.59, 5.27, 0.08, 1.84, 0.09, wood);
    }
    m.box(-4, h + 1, -1.5, 0.89, 2.35, 0.88, color);
    m.box(-4, h + 3.35, -1.5, 1.07, 0.22, 1.07, clay);
    m.box(0, 0.02, 5.11, 2.25, 2.7, 0.24, trim);
    for (const s of [-1, 1]) {
      m.box(0.53 * s, 0.85, 5.24, 0.83, 1.58, 0.05, navy);
      m.box(0.12 * s, 0.93, 5.29, 0.06, 0.29, 0.08, gold);
    }
    for (let i = -9; i <= 9; i++) {
      const u = i * 0.6,
        c = i % 2 ? cream : trim;
      m.face(c, [u - 0.3, 2.53, 6.6], [u + 0.3, 2.53, 6.6], [u + 0.3, 2.99, 5.04], [u - 0.3, 2.99, 5.04]);
      m.panel(u, 2.32, 6.6, 0.6, 0.21, c);
    }
    m.box(0, 2.97, 5.1, 5.95, 0.93, 0.21, wood);
    sign.panel(0, 3, 5.22, 5.87, 0.86, white, tile(id));
  }
  for (const [i, x] of [486, 503, 521, 538].entries())
    house(x, -411, 0, i + 2, [1, 2, 2, 1][i], [0xf2a653, 0xf19475, 0xffdf98, 0xf4ab89][i]);
  add(m.mesh(mat), 'Via del Forno', 340);
  for (const [i, x] of [485, 503, 521, 539].entries())
    house(x, -360, 2, i + 6, 1 + (i % 2), [0xe2ad75, 0xe06c52, 0xf3c761, 0xa6cfaf][i]);
  for (const a of [m, light, sign]) a.frame();
  add(m.mesh(mat), 'Via dei Fiori', 340);
  // Campanile with open bell chamber and gilded clock.
  const tx = 473,
    tz = -386;
  block(tx, tz, 7.1, 7.1, 25);
  m.box(tx, 0, tz, 7, 17, 7, 0xf5bd79);
  for (const y of [0.05, 3.2, 12, 16.6, 21.5]) m.box(tx, y, tz, 7.55, 0.47, 7.55, cream);
  for (const s of [-1, 1]) for (const t of [-1, 1]) m.box(tx + s * 3, 0, tz + t * 3, 1.12, 21.6, 1.12, cream);
  m.ring(tx, 18.25, tz, 1.75, 2.21, 0.73, 0xb88232, 12);
  m.ring(tx, 17.84, tz, 0.31, 3.68, 0.27, wood);
  m.ring(tx, 21.97, tz, 5.22, 5, 0.38, teal, 8);
  m.ring(tx, 26.97, tz, 0.38, 1.7, 0, gold);
  for (let j = 0; j < 4; j++) {
    m.frame(tx, tz, j);
    m.panel(0, 0.05, 3.52, 2.91, 3.15, wood);
    m.panel(0, 13, 3.53, 3.1, 3.1, navy);
    for (let k = 0; k < 12; k++)
      m.panel(
        Math.cos((k * Math.PI) / 6) * 1.28,
        14.47 + Math.sin((k * Math.PI) / 6) * 1.28,
        3.55,
        0.16,
        0.16,
        gold,
      );
    m.panel(0, 14.44, 3.57, 0.13, 1.03, white);
    m.panel(0.36, 14.44, 3.58, 0.79, 0.13, white);
  }
  m.frame();
  add(m.mesh(mat), 'Campanile delle Ore', 450);
  // East-facing produce loggia. The counter stops short of the delivery circle.
  m.frame(540, -386, 1);
  sign.frame(540, -386, 1);
  light.frame(540, -386, 1);
  m.box(0, 0, -2, 13, 5.65, 8, 0xe39856);
  for (const s of [-1, 1])
    for (const v of [-4.5, -2, 0.5]) {
      m.box(6.51 * s, 0.95, v, 0.18, 2.2, 1.6, cream);
      m.box(6.62 * s, 1.1, v, 0.08, 1.9, 1.3, teal);
    }
  for (const u of [-4.5, -2.25, 0, 2.25, 4.5]) {
    m.box(u, 1.23, -6.04, 1.65, 2.29, 0.16, cream);
    light.box(u, 1.41, -6.16, 1.37, 1.97, 0.09, navy);
    m.box(u, 1.41, -6.23, 0.12, 2, 0.05, teal);
  }
  block(538, -386, 8, 13, 5.7);
  m.box(0, 5.65, -2, 13.8, 0.38, 8.8, clay);
  m.box(0, 6.03, -2, 12.9, 0.24, 8.1, cream);
  for (const s of [-1, 1]) {
    m.box(s * 5, 0, 4.82, 0.27, 3.25, 0.27, teal);
    block(544.82, -386 - 5 * s, 0.27, 0.27, 3.25);
    m.box(s * 5, 2.97, 3.4, 0.31, 0.22, 3.2, navy);
    m.box(s * 5, 0, 2.04, 1.82, 2.74, 0.14, teal);
    m.box(s * 4, 3.2, 4.8, 0.08, 0.34, 0.08, navy);
    m.box(s * 4, 2.8, 4.8, 0.34, 0.4, 0.31, navy);
    light.box(s * 4, 2.84, 4.81, 0.36, 0.27, 0.33, 0xffe7a2);
  }
  for (let i = -10; i <= 10; i++) {
    const u = i * 0.55,
      c = i % 2 ? teal : white;
    m.face(c, [u - 0.275, 3.22, 5.38], [u + 0.275, 3.22, 5.38], [u + 0.275, 4.2, 2], [u - 0.275, 4.2, 2]);
    m.panel(u, 2.93, 5.38, 0.55, 0.29, c);
    m.face(c, [u - 0.275, 2.93, 5.38], [u + 0.275, 2.93, 5.38], [u, 2.76, 5.38]);
  }
  block(543.7, -386, 3.4, 11.55, 1.47, 2.75);
  sign.panel(0, 4.26, 2.03, 8.5, 1.25, white, tile(0));
  m.box(0, 0, 4.58, 8, 0.82, 0.85, wood);
  m.box(0, 0.82, 4.58, 8.2, 0.09, 0.97, cream);
  block(544.58, -386, 0.97, 8.2, 1.18);
  sign.panel(0, 0.12, 5.02, 3.8, 0.61, white, tile(1));
  for (let i = -4; i <= 4; i++)
    if (i) {
      const u = i * 0.87;
      m.box(u, 0.91, 4.58, 0.81, 0.13, 0.74, 0xbf793c);
      for (const s of [-1, 1]) m.box(u, 0.99, 4.58 + 0.35 * s, 0.82, 0.14, 0.04, 0xe5a459);
      for (let j = -2; j <= 2; j++)
        for (let k = -1; k <= 1; k++) {
          const x = u + j * 0.15,
            z = 4.58 + k * 0.19;
          m.ring(x, 1.04, z, 0.064, 0.137, 0.055, [0xf14132, 0xff8f0e, 0xa6ce3c, 0x79366a][(i + 4) % 4], 6);
          m.ring(x, 1.177, z, 0.024, 0.038, 0, 0x487730, 4);
        }
    }
  for (let i = -2; i <= 2; i++) {
    m.box(i * 1.43, 0.02, 2.24, 1.4, 1.88, 0.44, wood);
    for (const y of [0.6, 1.15, 1.7]) {
      m.box(i * 1.43, y, 2.44, 1.41, 0.06, 0.24, cream);
      for (let j = -2; j <= 2; j++) {
        const u = i * 1.43 + j * 0.25;
        m.ring(u, y + 0.06, 2.43, 0.085, 0.27, 0.08, j % 2 ? teal : 0x772846, 6);
        m.ring(u, y + 0.33, 2.43, 0.04, 0.14, 0.04, gold, 6);
      }
    }
  }
  block(542.28, -386, 0.56, 7.2, 2.2);
  for (const a of [m, light, sign]) a.frame();
  // Festival flags hang between paired lamp posts along both sides of the square.
  for (const z of [-398, -374]) {
    for (const x of [482, 498, 514, 530]) {
      m.ring(x, 0.012, z, 0.43, 0.45, 0.31, 0xb38061);
      m.ring(x, 0.46, z, 0.15, 4.62, 0.1, teal);
      m.ring(x, 5.08, z, 0.36, 0.11, 0.36, navy);
      light.ring(x, 5.19, z, 0.24, 0.48, 0.3, 0xffdd80, 6);
      m.ring(x, 5.67, z, 0.48, 0.38, 0, teal);
      block(x, z, 0.53, 0.53, 5.98);
      if (x === 530) continue;
      const line = (i: number) => 4.91 - 0.79 * Math.sin((i * Math.PI) / 16);
      for (let i = 0; i < 16; i++) {
        const y = line(i),
          v = line(i + 1),
          u = x + i;
        m.face(wood, [u, y, z], [u + 1, v, z], [u + 1, v + 0.037, z], [u, y + 0.037, z]);
        m.face(
          [0xdb4a42, cream, teal, gold][i % 4],
          [u + 0.12, y * 0.88 + v * 0.12, z],
          [u + 0.88, v * 0.88 + y * 0.12, z],
          [u + 0.5, (y + v) / 2 - 0.62, z + 0.12],
        );
      }
    }
  }
  for (const s of [-1, 1]) {
    const z = -386 + s * 6.42;
    m.ring(544.5, 0.012, z, 0.38, 0.76, 0.58, clay, 10);
    m.ring(544.5, 0.772, z, 0.63, 0.11, 0.63, 0xffbe72, 10);
    for (let k = 0; k < 8; k++) {
      const x = 544.5 + 0.39 * Math.sin((k * Math.PI) / 4),
        v = z + 0.39 * Math.cos((k * Math.PI) / 4);
      m.ring(x, 0.88, v, 0.19, 0.29, 0.23, 0x437b42, 5);
      m.ring(x, 1.17, v, 0.14, 0.15, 0.08, k % 2 ? 0xed3361 : cream, 5);
    }
    block(544.5, z, 1.09, 1.09, 1.32);
  }
  // Roadside village sign, with two enamel faces.
  for (const x of [548, 552]) {
    m.box(x, 0, -311, 0.18, 2.96, 0.18, teal);
    block(x, -311, 0.18, 0.18, 2.96);
  }
  m.box(550, 1.57, -311, 5.5, 1.18, 0.22, wood);
  block(550, -311, 5.5, 0.22, 1.18, 1.57);
  sign.panel(550, 1.64, -310.87, 5.34, 1.04, white, tile(10));
  sign.frame(550, -311, 2);
  sign.panel(0, 1.64, 0.13, 5.34, 1.04, white, tile(10));
  sign.frame();
  add(m.mesh(mat), 'Banco degli agrumi', 205);
  add(sign.mesh(lettering()), 'Insegne', 165, false);
  add(light.mesh(glow), 'Luci di Valle', 198, false);
  const staff = attendant(m, mat, 0, teal);
  staff.pivot.position.set(543.46, -0.138, -386);
  staff.pivot.rotation.y = Math.PI / 2;
  root.add(staff.pivot);
  block(543.46, -386, 0.6, 0.65, 1.83);
  const update = fields(w, root, m, mat, add);
  return (c: Climate, eye: Spot, t: number, reduced: boolean) => {
    const fog = Math.min(410, 2.35 / (0.0056 + 0.0028 * c.night + 0.005 * c.rain + 0.027 * c.mist));
    const distance = Math.hypot(
      Math.max(0, Math.abs(eye.x - 552) - 140),
      Math.max(0, Math.abs(eye.z + 395) - 199),
    );
    root.visible = distance < fog;
    if (!root.visible) return;
    for (const { mesh, b, range } of zones)
      mesh.visible =
        (distance < 152 || range >= 300) &&
        Math.hypot(
          Math.max(0, b.min.x - eye.x, eye.x - b.max.x),
          Math.max(0, b.min.z - eye.z, eye.z - b.max.z),
        ) < Math.min(fog, range);
    glow.emissiveIntensity = c.night * 0.98;
    staff.pivot.visible = Math.hypot(eye.x - 543, eye.z + 386) < 95;
    if (staff.pivot.visible) staff.watch(-386 - eye.z, eye.x - 543.46 - 7.36, reduced ? 0 : t);
    update(c, eye, t, reduced, fog, distance);
  };
}
