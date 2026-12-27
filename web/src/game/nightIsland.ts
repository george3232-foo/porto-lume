import * as T from 'three';
import { Masonry } from './cityMesh';

// In the gap between sails four and five, beyond the launch's route.
export const faro = new T.Vector3(-46, 22.7, 114);
export function skerry(scene: T.Scene) {
  const m = new Masonry(),
    cream = 0xffedc2,
    ink = 0x183743,
    red = 0xd94739,
    teal = 0x216b70;
  // Uneven shelves of basalt, with a level terrace cut into the summit.
  const rock = (x: number, z: number, w: number, d: number, top: number, phase: number) => {
    const point = (i: number, j: number): [number, number, number] => {
      const a = ((i % 11) * Math.PI * 2) / 11;
      const radius = (1 + 0.14 * Math.cos(a * 5 + phase) + 0.12 * Math.sin(a * 3)) * [1, 0.84, 0.57][j];
      return [
        x + Math.cos(a) * w * radius,
        [-1.45, top * (0.54 + 0.13 * Math.sin(a * 4 + phase)), top][j],
        z + Math.sin(a) * d * radius,
      ];
    };
    for (let i = 0; i < 11; i++) {
      for (let j = 0; j < 2; j++) {
        const a = point(i, j),
          b = point(i + 1, j),
          c = point(i + 1, j + 1),
          e = point(i, j + 1);
        m.face([0x6b5561, 0x785c58, 0x474453, 0x594f56][(i + j) % 4], b, a, c);
        m.face([0x88685d, 0x69565b, 0x8e766d][(i + j) % 3], a, e, c);
      }
      m.face(0x9a826b, point(i + 1, 2), point(i, 2), [x, top, z]);
    }
  };
  rock(0, 0, 12, 8, 4.6, 2);
  for (const s of [-1, 1]) {
    rock(10 * s, 1, 6, 5, 3 + s, 4 + s);
    rock(15 * s, -1, 4, 3, 0.96 + s * 0.5, 7);
    rock(5 * s, -5, 5, 4, 2 - s, 3);
  }
  function course(y: number, h: number, r: number, end: number, paint: number) {
    m.ring(0, y, 0, r, h, end, paint, 16);
  }
  course(4.6, 0.75, 3.3, 3.1, ink);
  course(5.35, 0.36, 3.28, 3.28, cream);
  for (let i = 0; i < 5; i++)
    course(5.71 + i * 2.84, 2.84, 2.72 - i * 0.22, 2.5 - i * 0.22, i % 2 ? red : cream);
  course(19.91, 0.96, 1.62, 2.52, cream);
  course(20.87, 0.26, 2.54, 2.54, ink);
  course(21.13, 0.54, 1.68, 1.68, red);
  course(21.67, 2.06, 1.48, 1.48, 0xffc45c);
  course(23.73, 0.23, 1.93, 1.93, ink);
  course(23.96, 1.56, 1.86, 0.32, teal);
  course(25.52, 1.32, 0.14, 0.06, ink);
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6;
    for (const [r, h] of [
      [1.49, 2.6],
      [2.38, 0.89],
    ])
      m.ring(Math.sin(a) * r, 21.13, Math.cos(a) * r, 0.077, h, 0.077, ink, 5);
    const at = (j: number, y: number): [number, number, number] => [Math.sin(j) * 2.38, y, Math.cos(j) * 2.38];
    m.face(ink, at(a, 21.95), at(a + Math.PI / 6, 21.95), at(a + Math.PI / 6, 22.05), at(a, 22.05));
  }
  for (let side = 0; side < 4; side++) {
    m.frame(0, 0, side);
    for (let i = 0; i < 3; i++) m.box(0, 6.41 + i * 5.68, 2.6 - i * 0.44, 0.57, 1.46, 0.21, ink);
  }
  const island = m.mesh(new T.MeshLambertMaterial({ vertexColors: true, flatShading: true }));
  island.name = 'Scoglio della Lanterna';
  island.position.set(faro.x, 0, faro.z);
  scene.add(island);
}
