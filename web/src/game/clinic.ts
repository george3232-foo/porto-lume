import * as T from 'three';
import { Masonry } from './cityMesh';
import type { StreetsWorld } from './spatial';

const ink = 0x173a51,
  teal = 0x14666a,
  amber = 0xffb338,
  clay = 0xbd5440,
  cream = 0xffedc2,
  stone = 0xf4d5a6,
  porcelain = 0xfff9e7,
  sea = 0x61bcb2,
  glass = 0x366880,
  steel = 0x99b6b7;

export function buildClinic(w: StreetsWorld): void {
  const m = new Masonry(),
    letters = new Masonry();
  const box = m.box.bind(m);
  function solid(...args: Parameters<Masonry['box']>) {
    const [x, y, z, width, h, d] = args;
    box(...args);
    w.box(x, z, width, d, y, y + h);
  }
  const atlas = document.createElement('canvas');
  atlas.width = atlas.height = 1024;
  const ctx = atlas.getContext('2d')!;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'center';
  // North-facing enamel panels. Keep a bleed margin around each row for mipmaps.
  function sign(
    row: number,
    text: string,
    x: number,
    y: number,
    z: number,
    width: number,
    h: number,
    gold = false,
  ) {
    const v = row * 128;
    ctx.fillStyle = gold ? '#ffb338' : '#14666a';
    ctx.fillRect(0, v, 1024, 128);
    ctx.fillStyle = gold ? '#173a51' : '#fff6d9';
    ctx.font = '900 84px sans-serif';
    ctx.fillText(text, 512, v + 67, 962);
    letters.frame(x, z, 2);
    letters.panel(0, y, 0, width, h, 0xffffff, [6, v + 6, 1018, v + 122]);
  }
  function cross(x: number, y: number, z: number, size: number, color: number) {
    box(x, y - size / 2, z, size / 3, size, 0.04, color);
    for (const s of [-1, 1]) box(x + (s * size) / 3, y - size / 6, z, size / 3, size / 3, 0.04, color);
  }
  // Paving is at .12. The brass threshold and terrazzo finish rise another 40 mm.
  w.floor(278, -184.2, 24, 6.8, 0.16);
  box(278, 0.12, -184.2, 24, 0.039, 6.8, steel);
  for (let i = 0; i < 48; i++)
    for (let j = 0; j < 14; j++) {
      const stripe = ((i === 20 || i === 27) && j < 9) || (j === 8 && i >= 20 && i <= 27);
      m.deck(
        266.25 + i * 0.5,
        0.16,
        -187.6 + ((j + 0.5) * 6.8) / 14,
        0.496,
        6.8 / 14 - 0.004,
        stripe ? sea : (i + j) % 2 ? 0xe4ece1 : 0xf6efdc,
      );
    }
  m.deck(278, 0.163, -187.48, 3, 0.24, amber);
  w.vehicleStop(278, -187.5, 3);
  solid(278, 0.16, -180.92, 24, 3.44, 0.24, porcelain);
  solid(278, 3.6, -184.2, 24, 0.28, 6.8, cream);
  for (const s of [-1, 1]) {
    solid(278 + s * 11.88, 0.16, -184.2, 0.24, 3.44, 6.32, cream);
    solid(278 + s * 6.75, 0.16, -187.48, 10.5, 3.44, 0.24, stone);
    solid(278 + s * 1.57, 0.16, -187.695, 0.14, 2.9, 0.19, teal);
    box(278 + s * 1.57, 0.93, -187.801, 0.14, 0.19, 0.022, amber);
    box(278 + s * 6.75, 0.16, -187.62, 10.18, 0.56, 0.04, clay);
    box(278 + s * 6.75, 0.76, -187.62, 10.18, 0.09, 0.04, cream);
    // Short divider walls leave a continuous aisle between the three rooms.
    for (const z of [-186.51, -181.89]) {
      solid(278 + s * 3.6, 0.16, z, 0.18, 3.44, 1.7, cream);
      box(278 + s * 3.6, 0.16, z, 0.21, 1.04, 1.7, teal);
      box(278 + s * 3.6, 1.2, z, 0.21, 0.055, 1.7, amber);
    }
    for (const x of [278 + s * 5.65, 278 + s * 9.55]) {
      for (const dir of [-1, 1]) {
        const z = dir < 0 ? -187.645 : -187.315;
        box(x, 0.92, z, 3.34, 1.96, 0.09, ink);
        box(x, 1, z + dir * 0.055, 3.18, 1.8, 0.025, glass);
        box(x, 1.12, z + dir * 0.072, 3.18, 0.24, 0.014, sea);
        for (const a of [-0.8, 0, 0.8]) box(x + a, 1, z + dir * 0.09, 0.056, 1.8, 0.048, cream);
        box(x, 2.39, z + dir * 0.09, 3.2, 0.06, 0.048, cream);
        solid(x, 0.86, z + dir * 0.06, 3.54, 0.09, 0.19, stone);
      }
    }
  }
  solid(278, 3.06, -187.48, 3, 0.54, 0.24, ink);
  box(278, 3.06, -187.69, 3.38, 0.12, 0.18, amber);
  // Two ward floors, painted shutters, brise-soleil and a stepped parapet.
  solid(278, 3.88, -184.2, 24, 6.6, 6.8, stone);
  for (const y of [3.88, 7.18]) {
    box(278, y, -187.74, 24, 0.23, 0.28, clay);
    for (let i = 0; i < 8; i++) {
      const x = 267.5 + i * 3;
      box(x, y + 0.58, -187.65, 1.8, 2.1, 0.1, cream);
      box(x, y + 0.68, -187.72, 1.6, 1.9, 0.04, ink);
      for (const s of [-1, 1]) {
        box(x + s * 0.39, y + 0.74, -187.75, 0.72, 1.78, 0.02, (i + (s > 0 ? 1 : 0)) % 3 ? glass : 0x578296);
        box(x + s * 1.13, y + 0.64, -187.69, 0.39, 2, 0.18, teal);
        for (let j = 0; j < 5; j++) box(x + s * 1.13, y + 0.79 + j * 0.37, -187.8, 0.34, 0.045, 0.04, sea);
      }
      box(x, y + 2.15, -187.77, 1.62, 0.06, 0.04, cream);
      box(x, y + 0.49, -187.82, 1.98, 0.12, 0.44, cream);
      box(x, y + 2.68, -187.88, 2.7, 0.13, 0.56, clay);
    }
  }
  solid(278, 10.48, -184.2, 24.32, 0.24, 7.12, cream);
  for (const x of [270, 286]) {
    box(x, 10.72, -187.49, 8, 0.54, 0.22, clay);
    box(x, 11.26, -187.49, 8, 0.12, 0.35, cream);
  }
  solid(278, 10.72, -186.6, 8, 1.68, 2, ink);
  sign(0, 'CLINICA   LUME', 278.7, 10.94, -187.625, 6.18, 1.2);
  cross(274.84, 11.55, -187.64, 1.12, amber);
  solid(278, 3.46, -189.3, 10.2, 0.18, 3.4, ink);
  solid(278, 3.64, -190.9, 10.2, 0.91, 0.2, teal);
  box(278, 4.55, -190.9, 10.2, 0.08, 0.22, amber);
  sign(1, 'LUME  •  PRONTO SOCCORSO', 278, 3.66, -191.012, 8.1, 0.86);
  for (const s of [-1, 1]) {
    cross(278 + s * 4.57, 4.08, -191.025, 0.72, amber);
    box(278 + s * 2.75, 3.43, -189.32, 0.31, 0.03, 2.4, porcelain);
    box(278 + s * 2.65, 0.95, -187.65, 1.25, 1.66, 0.1, teal);
    cross(278 + s * 2.65, 1.78, -187.73, 0.94, cream);
  }
  // Ambulance apron: two drive-in bays with high clearance and painted wheel guides.
  solid(261, 3.58, -184.35, 10, 0.25, 7.5, ink);
  solid(261, 0.12, -180.91, 10, 3.46, 0.22, stone);
  for (const x of [256.32, 261, 265.68]) {
    solid(x, 0.12, -187.68, 0.32, 3.46, 0.32, teal);
    for (let j = 0; j < 3; j++) box(x, 0.39 + j * 0.36, -187.68, 0.34, 0.17, 0.34, amber);
  }
  box(261, 3.83, -187.98, 10, 0.78, 0.24, teal);
  sign(2, 'AMBULANZE   •   118', 261, 3.86, -188.112, 6.2, 0.72, true);
  for (const x of [258.66, 263.34]) {
    for (const s of [-1, 1]) m.deck(x + s * 1.69, 0.126, -184.72, 0.11, 6.35, amber);
    box(x, 0.6, -181.05, 4, 0.47, 0.06, teal);
    cross(x, 2.14, -181.04, 1.25, clay);
    box(x, 3.52, -184.38, 0.28, 0.06, 4, porcelain);
  }
  // Reception: front edge at -183.75. Keep the central sightline to staff open.
  solid(278, 0.16, -183.33, 4.46, 0.94, 0.74, teal);
  solid(278, 1.1, -183.33, 4.6, 0.09, 0.84, cream);
  box(278, 0.29, -183.72, 4.46, 0.055, 0.04, amber);
  cross(278, 0.72, -183.73, 0.56, porcelain);
  solid(278, 0.16, -181.1, 5.5, 3.44, 0.12, ink);
  sign(3, 'ACCETTAZIONE', 278, 2.29, -181.17, 5, 0.75, true);
  for (const x of [276.46, 279.54]) {
    box(x, 1.19, -183.3, 0.34, 0.04, 0.2, ink);
    box(x, 1.23, -183.3, 0.08, 0.22, 0.08, steel);
    solid(x, 1.45, -183.3, 0.64, 0.39, 0.08, ink);
    box(x, 1.47, -183.25, 0.58, 0.35, 0.02, sea);
    box(x, 1.19, -183.05, 0.49, 0.03, 0.19, steel);
  }
  for (const x of [268, 272, 276, 280, 284, 288])
    for (const z of [-185.93, -182.41]) {
      box(x, 3.51, z, 1.95, 0.09, 0.62, steel);
      solid(x, 3.48, z, 1.84, 0.03, 0.52, porcelain);
    }
  // Linked seats on a central rail, with the front row facing into the room.
  sign(4, 'SALA DI ATTESA', 285.5, 2.22, -181.055, 5.2, 0.78);
  for (const dir of [-1, 1])
    for (const x of [283.65, 287.28]) {
      const z = -184.2 + dir * 2.34;
      w.box(x, z, 2.72, 0.64, 0.16, 0.68);
      w.box(x, z + dir * 0.27, 2.72, 0.1, 0.68, 1.21);
      box(x, 0.44, z, 2.7, 0.09, 0.1, ink);
      for (const a of [-1, 1]) {
        box(x + a, 0.16, z, 0.09, 0.28, 0.1, steel);
        box(x + a, 0.16, z, 0.13, 0.05, 0.6, ink);
      }
      for (let j = 0; j < 4; j++) {
        const u = x + (j - 1.5) * 0.68,
          col = j === 1 ? 0xefa441 : teal;
        box(u, 0.53, z, 0.62, 0.15, 0.61, col);
        box(u, 0.68, z + dir * 0.27, 0.62, 0.53, 0.1, col);
        box(u, 0.86, z + dir * 0.21, 0.48, 0.055, 0.02, cream);
      }
    }
  // Two treatment stations with rolling trolleys, IV stands and folded screens.
  sign(5, 'TRIAGE   •   01 / 02', 270.2, 2.39, -181.055, 5.48, 0.72);
  for (const x of [268, 271.5]) {
    w.box(x, -182.8, 1, 2.24, 0.16, 1.22);
    for (const a of [-1, 1]) {
      for (const b of [-1, 1]) {
        const u = x + a * 0.36,
          v = -182.8 + b * 0.84;
        m.ring(u, 0.16, v, 0.093, 0.15, 0.093, ink);
        box(u, 0.31, v, 0.067, 0.59, 0.067, steel);
      }
      box(x + a * 0.47, 0.94, -182.8, 0.06, 0.28, 1.35, amber);
    }
    box(x, 0.4, -182.8, 0.79, 0.09, 1.83, teal);
    box(x, 0.84, -182.8, 0.94, 0.1, 2.24, steel);
    box(x, 0.94, -182.8, 0.88, 0.15, 2.12, porcelain);
    box(x, 1.09, -182.06, 0.66, 0.13, 0.42, cream);
    box(x, 1.09, -183.23, 0.87, 0.055, 1.24, sea);
    solid(x + 0.78, 0.16, -181.87, 0.41, 0.08, 0.41, ink);
    solid(x + 0.78, 0.24, -181.87, 0.05, 2, 0.05, steel);
    box(x + 0.63, 2.23, -181.87, 0.35, 0.04, 0.05, ink);
    box(x + 0.48, 1.86, -181.87, 0.17, 0.37, 0.09, sea);
    box(x + 0.48, 2, -181.93, 0.14, 0.08, 0.03, porcelain);
    solid(x, 0.16, -186.76, 2.38, 0.99, 0.74, teal);
    solid(x, 1.15, -186.76, 2.42, 0.07, 0.78, cream);
    for (let j = 0; j < 4; j++) {
      const u = x + (j - 1.5) * 0.56;
      box(u, 0.26, -186.37, 0.53, 0.79, 0.04, sea);
      box(u, 0.88, -186.34, 0.2, 0.037, 0.036, ink);
      box(u, 1.22, -186.76, 0.45, 0.28, 0.38, porcelain);
      box(u, 1.31, -186.56, 0.43, 0.09, 0.02, j % 2 ? amber : clay);
    }
  }
  solid(269.68, 3.51, -182.95, 0.08, 0.09, 3.81, steel);
  w.box(269.68, -181.96, 0.16, 1.8, 0.42, 3.51);
  for (let j = 0; j < 15; j++)
    box(269.68, 0.42, -181.12 - j * 0.12, j % 2 ? 0.16 : 0.1, 3.09, 0.12, j % 2 ? sea : 0xa7dcd1);

  const texture = new T.CanvasTexture(atlas);
  texture.colorSpace = T.SRGBColorSpace;
  const clinic = m.mesh(new T.MeshLambertMaterial({ vertexColors: true }));
  clinic.castShadow = true;
  clinic.name = 'Clinica Lume • Emergency department';
  const signage = letters.mesh(new T.MeshBasicMaterial({ map: texture }));
  signage.name = 'Clinica Lume • Wayfinding';
  w.scene.add(clinic, signage);
}
