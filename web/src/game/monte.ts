import * as T from 'three';
import type { StreetsWorld } from './spatial';
import type { Climate } from './skyState';
import type { Spot } from './layout';
import { Masonry } from './cityMesh';
import { attendant } from './staff';
import { countryY } from './country';
import { pass } from './montePass';

const plaster = 0xffedc2,
  ivory = 0xfff6db,
  sand = 0xd4ad83,
  clay = 0xbd5440,
  teal = 0x14666a,
  petrol = 0x173a51,
  brass = 0xffb338,
  cedar = 0x754535;
const sides = [-1, 1];
type Point = [number, number, number];

function roof(m: Masonry, x: number, y: number, z: number, a: number, b: number, h: number) {
  m.box(x, y - 0.31, z, 2 * a - 0.4, 0.17, 2 * b - 0.4, ivory);
  m.box(x, y - 0.14, z, 2 * a, 0.14, 2 * b, 0x933c30);
  const ridge = Math.max(0.09, a - b);
  for (const s of sides) {
    m.face(0xb04935, [x + s * a, y, z + b], [x + s * a, y, z - b], [x + s * ridge, y + h, z]);
    for (let i = 0; i < 12; i++) {
      function pt(j: number, t: number): Point {
        return [x + t * (a + ((ridge - a) * j) / 12), y + (h * j) / 12, z + s * b * (1 - j / 12)];
      }
      m.face(i % 3 === 0 ? 0xd76a48 : clay, pt(i, -s), pt(i, s), pt(i + 1, s), pt(i + 1, -s));
    }
  }
  m.box(x, y + h - 0.045, z, 2 * ridge + 0.12, 0.14, 0.19, 0xe47e50);
}
function arch(m: Masonry, x: number, y: number, z: number, r: number, width: number) {
  for (let i = 0; i < 16; i++) {
    function pt(j: number, d: number): Point {
      return [x + Math.cos((Math.PI * j) / 16) * d, y + Math.sin((Math.PI * j) / 16) * d, z];
    }
    m.face(i % 2 ? ivory : plaster, pt(i, r), pt(i, r + width), pt(i + 1, r + width), pt(i + 1, r));
  }
  m.box(x, y + r - 0.06, z, 0.25, width + 0.15, 0.09, sand);
}
function paint() {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const g = canvas.getContext('2d')!;
  g.fillStyle = '#113946';
  g.fillRect(0, 0, 1024, 512);
  g.textAlign = 'center';
  g.strokeStyle = '#fcb745';
  g.lineWidth = 5;
  g.strokeRect(10, 10, 1004, 232);
  g.fillStyle = '#ffbd46';
  g.font = 'bold 48px sans-serif';
  g.fillText('M O N T E   A L T O', 512, 78);
  g.fillStyle = '#fff1c8';
  g.font = 'bold 136px serif';
  g.fillText('Belvedere', 512, 206);
  g.fillStyle = '#14666a';
  g.fillRect(0, 256, 1024, 256);
  g.fillStyle = '#ffca58';
  g.font = 'bold 64px serif';
  g.fillText('Caffè della cima', 512, 335);
  g.fillStyle = '#fff3da';
  g.font = 'bold 47px sans-serif';
  g.fillText('ESPRESSO   2    •    LIMONATA   3', 512, 408);
  g.fillText('FOCACCIA   5    •    GELATO   4', 512, 472);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

export function buildMonte(w: StreetsWorld) {
  const root = new T.Group();
  root.name = 'Monte Alto';
  w.scene.add(root);
  const m = new Masonry(),
    mat = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
  const lights = new T.MeshBasicMaterial({ vertexColors: true });
  const parts: { mesh: T.Object3D; range: number; x: number; z: number; a: number; b: number }[] = [];
  function add(mesh: T.Object3D, range: number) {
    root.add(mesh);
    const { min, max } = new T.Box3().setFromObject(mesh);
    parts.push({
      mesh,
      range,
      x: (max.x + min.x) / 2,
      z: (max.z + min.z) / 2,
      a: (max.x - min.x) / 2,
      b: (max.z - min.z) / 2,
    });
    mesh.traverse((o) => {
      if (o instanceof T.Mesh) o.castShadow = o.material === mat && !o.name.includes('macchia');
    });
  }
  pass(w, m, mat, add);
  // Terrace coordinates: local +z looks east to Porto Lume; +x points north.
  const base = countryY(-1132, -404) + 0.06;
  function place(mesh: T.Object3D, name: string, range = 190, x = 0, y = 0, z = 0) {
    mesh.position.set(-1132 + z, base + y, -404 - x);
    mesh.rotation.y = Math.PI / 2;
    mesh.name = name;
    add(mesh, range);
  }
  function solid(x: number, z: number, a: number, b: number, h: number, y = 0) {
    w.box(-1132 + z, -404 - x, b, a, base + y, base + h);
  }
  function paving(x: number, z: number, a: number, b: number) {
    m.box(x, -0.085, z, a, 0.085, b, 0xd9bf9b);
    w.floor(-1132 + z, -404 - x, b, a, base);
  }
  paving(6, 0, 36, 22);
  paving(15, -19, 6, 16);
  paving(0, 11.375, 5, 0.75);
  for (let i = -11; i < 24; i++)
    for (let j = -10; j < 11; j++)
      m.deck(i + 0.5, 0.004, j + 0.5, 0.975, 0.975, (i + j) % 5 ? 0xf0d5ad : 0xeac89e);
  for (const s of sides) {
    m.deck(s * 2, 0.009, 6, 0.13, 10, teal);
    m.deck(6, 0.009, s * 10.38, 34, 0.14, teal);
    for (let i = -11; i <= 23; i += 2) m.deck(i, 0.012, s * 10.38, 0.28, 0.28, clay);
  }
  // Wind rose in coloured stone, set back from the serving window.
  for (let i = 0; i < 16; i++) {
    const a = (i * Math.PI) / 8,
      r = i % 2 ? 1 : 1.59;
    for (const s of sides)
      m.face(
        s === 1 ? teal : sand,
        [0, 0.012, 6],
        [Math.sin(a + s * 0.19) * 0.52, 0.012, 6 + Math.cos(a + s * 0.19) * 0.52],
        [Math.sin(a) * r, 0.012, 6 + Math.cos(a) * r],
      );
  }
  place(m.mesh(mat), 'Loggia • travertino', 155);

  // Villa Zagara: a pair of projecting wings and a recessed loggia.
  const windows: [number, number, number, number][] = [];
  for (const [x, z, a, b, h] of [
    [23, -34, 8, 7, 11],
    [11, -33, 4, 8, 8.3],
    [35, -33, 4, 8, 8.3],
  ]) {
    m.box(x, -0.1, z, 2 * a, h + 0.1, 2 * b, 0xeeb276);
    solid(x, z, 2 * a + 0.45, 2 * b + 0.48, h, -0.1);
    for (const level of [0, 4.1, h - 0.53]) m.box(x, level, z, 2 * a + 0.22, 0.33, 2 * b + 0.22, plaster);
    for (const s of sides)
      for (const t of sides)
        for (let i = 0; i < h - 1; i++)
          m.box(x + s * (a - 0.31), i + 0.36, z + t * (b - 0.31), 0.76, 0.89, 0.76, plaster);
    for (let side = 0; side < 4; side++) {
      m.frame(x, z, side);
      const span = side % 2 ? b : a,
        d = side % 2 ? a : b;
      if (side % 2 && (x === 23 || (x === 11 && side === 1) || (x === 35 && side === 3))) continue;
      for (let j = -span + 2; j < span; j += 4)
        for (const y of [0.82, 5]) {
          const pane = y === 0.82 && side === 0 && a === 8;
          if (pane && j === -2) {
            m.box(j, 0, d, 2.42, 3.4, 0.3, ivory);
            for (const t of sides) {
              m.box(j + t * 0.51, 0.04, d + 0.16, 1, 3.1, 0.08, teal);
              m.box(j + t * 0.08, 1.36, d + 0.22, 0.065, 0.3, 0.06, brass);
              for (let k = 0; k < 3; k++)
                m.box(j + t * 0.51, 0.23 + k * 0.94, d + 0.21, 0.81, 0.8, 0.04, 0x115357);
            }
          } else {
            m.box(j, y - 0.12, d, 1.87, 2.63, 0.26, ivory);
            m.panel(j, y, d + 0.14, 1.52, 2.22, petrol);
            if ((j + side + x) % 3 !== 0) windows.push([j, y, d + 0.15, side]);
            m.box(j, y, d + 0.18, 0.085, 2.25, 0.07, plaster);
            m.box(j, y + 1.48, d + 0.18, 1.53, 0.08, 0.07, plaster);
            for (const s of sides) {
              m.box(j + s * 1.2, y, d + 0.09, 0.61, 2.21, 0.13, teal);
              for (let k = 0; k < 6; k++)
                m.box(j + s * 1.2, y + 0.2 + k * 0.35, d + 0.17, 0.57, 0.05, 0.05, 0x33837a);
            }
          }
          if (pane) {
            m.ring(j - 2, 0, d + 1, 0.29, 3, 0.26, ivory);
            arch(m, j, 2.15, d + 1.2, 1.62, 0.35);
          }
        }
    }
    m.frame();
    roof(m, x, h, z, a + 0.49, b + 0.5, 2.05);
    m.box(x + 1.5, h + 0.6, z - 2, 0.83, 2.38, 0.88, plaster);
    m.box(x + 1.5, h + 2.98, z - 2, 1.05, 0.23, 1.1, clay);
    place(m.mesh(mat), 'Villa Zagara', 365);
    for (const [u, y, depth, side] of windows) {
      m.frame(x, z, side);
      m.panel(u, y, depth, 1.5, 2.21, 0xffb558);
    }
    m.frame();
    windows.length = 0;
    place(m.mesh(lights), 'Zagara • persiane', 275);
  }
  m.box(23, 3, -26.34, 16, 1.05, 1.25, plaster);
  m.box(23, 4.05, -26, 16.4, 0.22, 1.5, ivory);
  m.ring(30.96, 0, -26, 0.24, 3, 0.19, ivory);
  solid(23, -26, 16.5, 1.54, 4.27, 3);
  for (let i = 15; i <= 31; i += 4) solid(i, -26, 0.58, 0.58, 3);
  w.floor(-1158.2, -427, 1.96, 16, base + 0.04);
  m.box(23, -0.08, -26.2, 16, 0.12, 1.96, sand);
  place(m.mesh(mat), 'Zagara • portico', 285);

  // Open pavilion. Four corner piers carry a bronze bell and tiled lantern.
  const bx = 12,
    bz = -7;
  for (const s of sides)
    for (const t of sides) {
      const x = bx + s * 2.44,
        z = bz + t * 2.44;
      m.box(x, 0, z, 1.12, 0.57, 1.12, sand);
      m.box(x, 0.57, z, 0.8, 6.43, 0.8, plaster);
      m.box(x, 6.73, z, 1, 0.4, 1, ivory);
      m.box(x, 7.1, z, 0.8, 4.8, 0.8, plaster);
      solid(x, z, 1.12, 1.12, 12);
    }
  for (let i = 0; i < 4; i++) {
    m.frame(bx, bz, i);
    arch(m, 0, 4.96, 2.88, 2.04, 0.4);
    for (let j = 0; j < 14; j++) {
      const pt = (k: number, y?: number): Point => [
        2.05 * Math.cos((k * Math.PI) / 14),
        y ?? 4.96 + 2.05 * Math.sin((k * Math.PI) / 14),
        2.84,
      ];
      m.face(plaster, pt(j), pt(j + 1), pt(j + 1, 7.1), pt(j, 7.1));
    }
  }
  m.frame();
  for (const y of [7.1, 11.75]) {
    m.box(bx, y, bz, 6.1, 0.32, 6.1, ivory);
    m.box(bx, y + 0.32, bz, 6.35, 0.21, 6.35, clay);
  }
  m.box(bx, 11.38, bz, 5.68, 0.36, 0.39, cedar);
  roof(m, bx, 12.58, bz, 3.6, 3.6, 3.3);
  m.ring(bx, 15.8, bz, 0.21, 1.55, 0.05, brass);
  m.ring(bx, 17.18, bz, 0.15, 0.3, 0.08, brass);
  solid(bx, bz, 6.4, 6.4, 15.98, 7.1);
  for (const s of sides) {
    solid(bx + s * 2.45, bz, 1, 5.7, 7.1, 4.96);
    solid(bx, bz + s * 2.45, 5.7, 1, 7.1, 4.96);
  }
  place(m.mesh(mat), 'Padiglione delle ore', 385);
  m.ring(0, -0.67, 0, 0.36, 0.68, 0.18, cedar);
  m.ring(0, -1.91, 0, 0.98, 1.28, 0.58, 0xb98438, 16);
  m.ring(0, -2.24, 0, 1.32, 0.33, 0.98, 0xdba147, 16);
  m.ring(0, -2.36, 0, 1.33, 0.12, 1.32, brass, 16);
  m.ring(0, -2.7, 0, 0.17, 0.42, 0.11, 0x664937);
  const bell = m.mesh(mat);
  place(bell, 'Campana', 320, bx, 11.44, bz);

  // Kiosk counter with a canvas valance and espresso bar.
  m.box(0, 0, -1.39, 5.6, 2.78, 0.18, teal);
  for (const s of sides) {
    m.box(2.71 * s, 0, -0.12, 0.18, 2.78, 2.4, cedar);
    m.box(2.3 * s, 0, 1, 0.2, 2.74, 0.2, plaster);
  }
  m.box(0, 0, 0.85, 5.61, 1, 0.6, teal);
  m.box(0, 1, 0.84, 5.87, 0.095, 0.85, ivory);
  for (let i = -12; i <= 12; i++) m.box(i * 0.22, 0.09, 1.16, 0.03, 0.84, 0.025, 0x339081);
  m.box(0, 0.065, 1.165, 5.59, 0.09, 0.06, brass);
  m.box(0, 2.7, 0, 5.98, 0.14, 3.25, cedar);
  roof(m, 0, 3.1, 0, 3.23, 1.84, 0.99);
  solid(0, -0.105, 5.87, 2.75, 2.7);
  solid(0, 0, 6.46, 3.68, 4.09, 2.7);
  solid(0, 1.58, 6.08, 0.44, 2.7, 2.16);
  solid(0, 1.865, 4.27, 0.15, 3.92, 2.83);
  for (let i = -9; i <= 9; i++) {
    const x = i * 0.32,
      c = i % 2 ? ivory : clay;
    m.face(c, [x - 0.16, 2.83, 1.31], [x + 0.16, 2.83, 1.31], [x + 0.16, 2.43, 1.8], [x - 0.16, 2.43, 1.8]);
    m.panel(x, 2.23, 1.8, 0.32, 0.2, c);
    m.face(c, [x - 0.16, 2.23, 1.8], [x + 0.16, 2.23, 1.8], [x, 2.16, 1.8]);
  }
  for (const s of sides) m.box(s * 1.7, 2.93, 1.67, 0.14, 0.15, 0.41, cedar);
  m.box(0, 2.83, 1.86, 4.27, 1.09, 0.14, brass);
  m.box(0, 0.18, 1.2, 2.84, 0.75, 0.09, cedar);
  for (const s of sides) {
    m.box(s * 1.71, 1, -1.08, 1.73, 0.08, 0.44, cedar);
    for (let i = 0; i < 6; i++) {
      const x = s * (1.05 + i * 0.25);
      m.ring(x, 1.08, -1.08, 0.087, 0.31, 0.088, [0xfcac21, 0x8dcd89, 0xe06949][i % 3]);
      m.ring(x, 1.39, -1.08, 0.088, 0.12, 0.037, ivory);
    }
  }
  m.box(-1.65, 1.095, 0.82, 0.88, 0.52, 0.44, clay);
  m.box(-1.65, 1.49, 0.85, 0.93, 0.09, 0.53, brass);
  for (let i = 0; i < 4; i++) m.ring(-1.96 + i * 0.2, 1.615, 0.84, 0.069, 0.12, 0.084, ivory);
  m.box(1.63, 1.095, 0.84, 1.14, 0.125, 0.57, cedar);
  for (let i = 0; i < 5; i++)
    for (const t of sides)
      m.ring(1.2 + i * 0.211, 1.22, 0.84 + t * 0.117, 0.111, 0.16, 0.084, i % 3 ? brass : 0xff7726);
  place(m.mesh(mat), 'Chiosco Belvedere', 230);
  m.panel(0, 2.86, 1.936, 4.16, 1.03, ivory, [0, 0, 1023, 510]);
  m.panel(0, 0.204, 1.251, 2.79, 0.7, ivory, [0, 514, 1023, 1023]);
  place(m.mesh(new T.MeshBasicMaterial({ map: paint() })), 'Belvedere • insegna', 130);
  const host = attendant(m, mat, 2, teal);
  place(host.pivot, 'Belvedere • barista', 100, 0, -0.16, 0);
  // Low iron rail with a central opening, twin viewing scopes, café tables.
  const lamps: [number, number][] = [];
  for (const s of sides) {
    const x = s * 6.5;
    m.box(x, 0, 10.7, 8, 0.29, 0.38, sand);
    m.box(x, 0.97, 10.7, 8, 0.09, 0.14, cedar);
    solid(x, 10.7, 8, 0.38, 1.06);
    for (let i = -9; i <= 9; i++) m.box(x + i * 0.4, 0.29, 10.7, 0.04, 0.69, 0.04, petrol);
    for (const u of [x - 3.92, x + 3.92]) {
      m.box(u, 0, 10.7, 0.32, 1.12, 0.4, plaster);
      m.box(u, 1.12, 10.7, 0.4, 0.12, 0.47, clay);
      solid(u, 10.7, 0.4, 0.47, 1.24);
    }
    m.ring(x, 0, 9.62, 0.34, 0.19, 0.21, petrol);
    m.ring(x, 0.19, 9.62, 0.13, 1.1, 0.09, teal);
    m.box(x, 1.28, 9.62, 0.45, 0.24, 0.55, brass);
    for (const t of sides) {
      m.box(x + t * 0.113, 1.36, 9.58, 0.16, 0.16, 0.8, petrol);
      m.box(x + t * 0.113, 1.385, 9.99, 0.11, 0.11, 0.03, teal);
    }
    solid(x, 9.62, 0.67, 0.88, 1.53);
    for (const z of [-4, 5]) {
      const u = s * 6;
      m.ring(u, 0, z, 0.39, 0.07, 0.36, petrol);
      m.ring(u, 0.07, z, 0.089, 0.69, 0.089, petrol);
      m.ring(u, 0.76, z, 0.79, 0.09, 0.79, ivory, 16);
      m.ring(u, 0.85, z, 0.046, 1.73, 0.046, cedar);
      solid(u, z, 1.58, 1.58, 2.58);
      for (let i = 0; i < 12; i++) {
        const p = (j: number): Point => [
          u + 1.78 * Math.sin((j * Math.PI) / 6),
          2.28,
          z + 1.78 * Math.cos((j * Math.PI) / 6),
        ];
        m.face(i % 2 ? ivory : s === 1 ? teal : clay, p(i), p(i + 1), [u, 2.98, z]);
      }
      m.ring(u, 2.56, z, 0.049, 0.48, 0.049, brass);
      solid(u, z, 3.56, 3.56, 3.04, 2.28);
      for (const t of sides) {
        const v = z + t * 1.19;
        for (const a of sides)
          for (const b of sides) m.box(u + a * 0.21, 0, v + b * 0.21, 0.06, b === t ? 0.9 : 0.46, 0.06, teal);
        m.box(u, 0.42, v, 0.56, 0.07, 0.56, cedar);
        m.box(u, 0.69, v + t * 0.21, 0.53, 0.18, 0.06, teal);
        solid(u, v, 0.56, 0.56, 0.9);
      }
    }
    for (const z of [-8, 8]) {
      const u = s === 1 && z < 0 ? 7.95 : s * 9.6;
      m.ring(u, 0, z, 0.26, 0.32, 0.19, petrol);
      m.ring(u, 0.32, z, 0.094, 2.45, 0.064, petrol);
      m.ring(u, 2.77, z, 0.21, 0.13, 0.16, brass);
      m.ring(u, 3.4, z, 0.33, 0.29, 0.05, petrol);
      solid(u, z, 0.52, 0.52, 3.69);
      lamps.push([u, z]);
      for (const t of sides) {
        const v = z + t * 0.93;
        m.ring(u, 0, v, 0.32, 0.56, 0.49, clay);
        m.ring(u, 0.56, v, 0.52, 0.12, 0.52, 0xd6744d);
        for (let i = 0; i < 9; i++) {
          const a = i * 2.4,
            dx = Math.sin(a) * 0.34,
            dz = Math.cos(a) * 0.34;
          m.ring(u + dx, 0.63, v + dz, 0.19, 0.32 + (i % 3) * 0.12, 0.1, 0x598447, 5);
          m.ring(u + dx, 0.93 + (i % 3) * 0.12, v + dz, 0.095, 0.13, 0.07, i % 2 ? 0xe6485c : 0xff9590, 5);
        }
        solid(u, v, 1, 1, 1.3);
      }
    }
  }
  place(m.mesh(mat), 'Belvedere • terrazza', 170);
  for (const [x, z] of lamps) m.ring(x, 2.9, z, 0.16, 0.5, 0.27, 0xffd080);
  m.box(0, 2.64, 0.85, 4.42, 0.07, 0.13, 0xffd48d);
  m.box(bx, 11.69, bz, 3.2, 0.068, 0.68, 0xffb957);
  place(m.mesh(lights), 'Monte • lanterne', 265);
  return (c: Climate, eye: Spot, t: number, reduced: boolean) => {
    const fog = w.scene.fog,
      cut = fog instanceof T.FogExp2 ? 2.17 / fog.density : 425;
    for (const p of parts) {
      const dx = Math.max(0, Math.abs(eye.x - p.x) - p.a),
        dz = Math.max(0, Math.abs(eye.z - p.z) - p.b);
      p.mesh.visible = dx * dx + dz * dz < Math.min(cut, p.range) ** 2;
    }
    lights.color.setRGB(0.045 + 1.1 * c.night, 0.19 + 0.89 * c.night, 0.68 + 0.35 * c.night);
    if (host.pivot.visible) host.watch(-404 - eye.z, eye.x + 1132 - 7.36, reduced ? 0 : t);
    bell.rotation.x = reduced ? 0 : (0.065 + 0.06 * c.wind) * Math.sin(t * 1.8);
  };
}
