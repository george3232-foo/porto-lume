import * as T from 'three';
import { Masonry } from './cityMesh';
import { danceLights, halos, miraggioSigns } from './miraggioArt';
import { performers } from './miraggioPeople';
import type { Spot } from './layout';
import type { Climate } from './skyState';
import type { StreetsWorld } from './spatial';

const ink = 0x181735,
  plum = 0x3e2549,
  gold = 0xffbe60,
  peach = 0xffe7b2,
  brass = 0xb07144,
  teal = 0x246070,
  coral = 0xf85583,
  ice = 0x5df5ef,
  wine = 0x8e3357,
  velvet = 0x542441;

// Baked directional shading keeps the coloured practical lights independent of the sun.
function interior(m: Masonry) {
  const mesh = m.mesh(new T.MeshBasicMaterial({ vertexColors: true }));
  const { normal: n, color: c, position: p } = mesh.geometry.attributes;
  for (let i = 0; i < c.count; i++) {
    const light = 0.72 + 0.23 * n.getY(i) - 0.09 * n.getZ(i),
      warm = T.MathUtils.smoothstep(p.getX(i), -254, -248);
    c.setXYZ(
      i,
      c.getX(i) * light * (0.9 + 0.19 * warm),
      c.getY(i) * light * (1 - 0.12 * warm),
      c.getZ(i) * light * (1.12 - 0.38 * warm),
    );
  }
  return mesh;
}
// A faceted mirror ball. Alternating silver and tinted mirror tiles
// pick up the room's palette without rendering a second view of the scene.
function chandelier() {
  const glass = new Masonry();
  const point = (i: number, j: number): [number, number, number] => {
    const latitude = (j / 12 - 0.5) * Math.PI,
      longitude = (i * Math.PI) / 12,
      r = 0.462 * Math.cos(latitude);
    return [Math.cos(longitude) * r, Math.sin(latitude) * 0.462, Math.sin(longitude) * r];
  };
  const palette = [0x734fd1, 0xffb7c7, 0xfdf9ef, 0x77b3d8, 0x375384, 0x6ff2dd, 0xbe4e93, 0x65629c];
  for (let i = 0; i < 24; i++)
    for (let j = 0; j < 12; j++) {
      const c = palette[(i * 11 + j * 3 + Math.floor((i * j) / 4)) % 8];
      const a = point(i, j),
        b = point(i, j + 1),
        d = point(i + 1, j + 1),
        e = point(i + 1, j);
      if (j === 11) glass.face(c, a, b, e);
      else glass.face(c, a, b, d, j === 0 ? undefined : e);
    }
  const ball = glass.mesh(new T.MeshBasicMaterial({ vertexColors: true }));
  ball.name = 'Miraggio • Mirror ball';
  ball.position.set(-258.14, 3.389, -184.28);
  return ball;
}
export function buildMiraggio(w: StreetsWorld) {
  const m = new Masonry(),
    neon = new Masonry(),
    glow = halos(),
    { sign, mesh: signage } = miraggioSigns();
  const box = m.box.bind(m),
    ring = m.ring.bind(m),
    lit = neon.box.bind(neon);
  function solid(...args: Parameters<Masonry['box']>) {
    const [x, y, z, a, b, d] = args;
    box(...args);
    w.box(x, z, a, d, y, y + b);
  }
  const club = new T.Group(),
    room = new T.Group();
  club.name = 'Miraggio';
  room.name = 'Miraggio • Salon';
  w.scene.add(club);
  club.add(room);
  w.floor(-253, -184.2, 32, 7.2, 0.16);
  w.vehicleStop(-254, -187.68, 3.6);
  box(-253, 0.12, -184.2, 32, 0.039, 7.2, ink);
  solid(-253, 0.16, -180.72, 32, 4.04, 0.24, plum);
  solid(-253, 4.2, -184.2, 32, 0.32, 7.2, teal);
  solid(-254, 3.42, -187.68, 3.6, 0.78, 0.24, ink);
  for (const s of [-1, 1]) {
    solid(-253 + 15.88 * s, 0.16, -184.2, 0.24, 4.04, 6.72, plum);
    const width = 14.2 + s,
      x = -254 + s * (1.8 + width / 2);
    solid(x, 0.16, -187.68, width, 4.04, 0.24, 0xcf775d);
    box(x, 0.18, -187.85, width, 0.52, 0.1, teal);
    box(x, 0.75, -187.88, width, 0.09, 0.16, 0xffdb9f);
    box(x, 3.77, -187.87, width, 0.19, 0.14, teal);
    lit(x, 4.04, -187.866, width, 0.046, 0.132, ice);
    solid(-254 + s * 1.95, 0.16, -187.965, 0.3, 3.26, 0.33, ink);
    lit(-254 + s * 1.92, 0.22, -188.148, 0.074, 3.2, 0.036, coral);
    glow.wall(-254 + s * 1.92, 1.86, -188.173, 1.36, 4.2, coral);
    for (let j = 0; j < 4; j++) {
      const u = -254 + s * (2.4 + ((j + 0.5) * (width - 0.9)) / 4);
      for (const dir of [-1, 1]) {
        const z = dir === 1 ? -187.56 : -187.8;
        box(u, 0.88, z + 0.048 * dir, 2.37, 2.8, 0.096, ink);
        sign(6, u, 0.94, z + 0.102 * dir, 2.24, 2.68, dir === 1 ? 0 : 2);
        solid(u, 0.79, z + 0.106 * dir, 2.44, 0.09, 0.212, brass);
      }
      glow.wall(u, 2.04, -187.92, 3.4, 3.7, 0xd33994);
      glow.pool(u, 0.129, -188.74, 3.9, 2.4, 0xb44089);
    }
  }
  // Stepped parapet and double-lined theatre marquee.
  solid(-253, 4.52, -187.55, 32, 0.48, 0.5, 0xf4ba86);
  solid(-254, 5, -187.55, 10, 0.55, 0.5, teal);
  solid(-254, 5.55, -187.55, 6, 0.32, 0.5, 0xf4ba86);
  solid(-254, 3.42, -187.98, 7.8, 1.85, 0.36, ink);
  sign(0, -254, 3.57, -188.169, 6.85, 1.56);
  for (const y of [3.44, 5.19]) lit(-254, y, -188.18, 7.8, 0.049, 0.04, coral);
  for (const s of [-1, 1])
    for (let j = 0; j < 8; j++) lit(-254 + s * 3.69, 3.6 + j * 0.195, -188.19, 0.086, 0.086, 0.06, peach);
  const shell = m.mesh(new T.MeshLambertMaterial({ vertexColors: true, emissive: 0x180e1a }));
  shell.name = 'Miraggio • Pavilion';
  shell.castShadow = true;
  club.add(shell);
  // Dark terrazzo with brass perimeter inlays, illuminated dance tiles in the west wing.
  for (let i = 0; i < 40; i++)
    for (let j = 0; j < 9; j++) {
      const x = -268.6 + i * 0.8,
        z = -187.4 + j * 0.8;
      m.deck(x, 0.16, z, 0.793, 0.793, (i + j) % 2 ? 0x453048 : 0x352b46);
    }
  for (const z of [-187.16, -181.34]) m.deck(-253, 0.161, z, 31.5, 0.04, gold);
  for (const s of [-1, 1]) m.deck(-254 + s * 1.755, 0.161, -185.78, 0.04, 3.94, gold);
  m.deck(-254, 0.161, -187.68, 3.58, 0.21, gold);
  const stage = new Masonry();
  for (let i = 0; i < 10; i++)
    for (let j = 0; j < 10; j++) stage.deck(-260.57 + i * 0.54, 0.1616, -186.71 + j * 0.54, 0.514, 0.514, ice);
  const floor = stage.mesh(new T.MeshBasicMaterial({ vertexColors: true }));
  floor.name = 'Miraggio • Pulse';
  room.add(floor);
  // Walnut ribs, ceiling coves and recessed light bars.
  box(-253, 4.14, -184.2, 31.52, 0.06, 6.72, ink);
  for (let i = 0; i < 16; i++) {
    const x = -268 + i * 2;
    box(x, 4.02, -184.2, 0.144, 0.12, 6.72, brass);
    lit(x, 3.995, -184.2, 0.059, 0.025, 5.84, x < -254 ? ice : gold);
  }
  for (const z of [-187.29, -181.11]) {
    box(-253, 3.83, z, 31.52, 0.19, 0.32, plum);
    lit(-253, 3.795, z, 31.52, 0.035, 0.24, coral);
  }
  for (const s of [-1, 1]) {
    // End wall triptychs.
    for (let j = 0; j < 3; j++)
      sign(j === 1 ? 5 : 6, -253 + s * 15.747, 1.29, -186.3 + j * 2.1, 1.92, 2.38, s === 1 ? 3 : 1);
    box(-254 + s * 2.64, 0.16, -180.902, 1.62, 3.56, 0.124, ink);
    sign(s === 1 ? 3 : 4, -254 + s * 2.64, 2.24, -180.971, 1.58, 0.45);
    for (let j = 0; j < 3; j++)
      lit(-254 + s * 2.64, 1.38 + j * 0.21, -180.98, 1.22 - j * 0.3, 0.037, 0.032, s === 1 ? gold : ice);
  }
  sign(5, -254, 0.33, -180.854, 3.56, 3.45);
  for (const x of [-262, -244]) {
    const bar = x === -244,
      accent = bar ? gold : ice;
    solid(x, 0.16, -181.06, bar ? 7.6 : 8, 0.81, 0.44, ink);
    box(x, 0.97, -180.91, bar ? 7.6 : 8, 2.78, 0.14, ink);
    sign(bar ? 2 : 1, x, 3.02, -180.998, 4.04, 0.67);
    glow.wall(x, 3.36, -181.025, 6, 1.8, accent);
    solid(x, 0.16, -183.28, bar ? 7.16 : 3.7, 0.98, 0.84, bar ? velvet : teal);
    solid(x, 1.14, -183.28, bar ? 7.36 : 3.88, 0.096, 0.98, bar ? 0xe6b489 : 0x59627a);
    const span = bar ? 7.16 : 3.7;
    for (let j = 0; j < Math.floor(span * 6); j++) {
      const u = x - span / 2 + 0.11 + j / 6;
      box(u, 0.23, -183.713, 0.065, 0.85, 0.026, bar ? brass : ink);
      if (!bar)
        lit(u, 0.45, -183.739, 0.061, 0.2 + 0.32 * Math.abs(Math.cos(j * 1.23)), 0.026, j % 3 ? ice : coral);
    }
    lit(x, 1.085, -183.741, span, 0.044, 0.04, accent);
    lit(x, 0.222, -183.741, span, 0.033, 0.04, accent);
    glow.pool(x, 0.163, -183.83, span * 1.45, 2.8, accent);
    glow.wall(x, 1.11, -183.781, span * 1.5, 1, accent);
  }
  // Backlit citrus and cordial shelves; individual labels, stoppers and shoulders.
  const flavours = [0x35bbad, 0xe96134, 0xffb333, 0xc93a5d, 0x75c856];
  for (let row = 0; row < 3; row++) {
    const y = 0.97 + row * 0.65;
    solid(-244, y, -181.19, 7.46, 0.063, 0.42, brass);
    lit(-244, y + 0.063, -180.997, 7.28, 0.082, 0.034, peach);
    for (let j = 0; j < 26; j++) {
      const x = -247.45 + j * 0.273,
        color = flavours[(j + row * 2) % 5],
        h = 0.207 + ((j * 7 + row) % 4) * 0.043;
      ring(x, y + 0.063, -181.19, 0.081, h, 0.081, color, 8, false);
      ring(x, y + 0.063 + h, -181.19, 0.081, 0.052, 0.037, color, 8, false);
      ring(x, y + 0.115 + h, -181.19, 0.037, 0.086, 0.037, brass);
      ring(x, y + 0.136, -181.19, 0.082, 0.098, 0.082, j % 3 ? peach : teal, 8, false);
    }
    glow.wall(-244, y + 0.26, -181.31, 10, 1.6, 0xeb853d);
  }
  for (const x of [-246.68, -245.24, -242.76, -241.32]) {
    ring(x, 1.236, -183.32, 0.152, 0.02, 0.152, ink);
    ring(x, 1.256, -183.32, 0.067, 0.19, 0.095, x < -244 ? 0xff8c43 : 0xe85b88);
    ring(x, 1.446, -183.32, 0.098, 0.018, 0.098, peach);
    box(x + 0.039, 1.464, -183.32, 0.016, 0.109, 0.016, ice);
    ring(x, 2.82, -183.28, 0.31, 0.27, 0.091, brass, 12);
    ring(x, 3.09, -183.28, 0.018, 1.05, 0.018, ink);
    lit(x, 2.726, -183.28, 0.213, 0.094, 0.213, peach);
    glow.wall(x, 2.71, -183.609, 1.54, 1.55, gold);
    glow.pool(x, 1.239, -183.28, 1.2, 0.94, gold);
  }
  const fittings = interior(m);
  fittings.name = 'Miraggio • Counters';
  room.add(fittings);
  // Pair of belt drives and a four-channel mixing board.
  for (const s of [-1, 1]) {
    const x = -262 + s * 1.09;
    box(x, 1.236, -183.32, 1.06, 0.085, 0.791, ink);
    for (const [i, r] of [0.355, 0.327, 0.261, 0.237, 0.102, 0.024].entries())
      ring(x, 1.321 + i * 0.007, -183.32, r, 0.007, r, [brass, ink, plum, ink, coral, peach][i], 24);
    box(x + 0.397, 1.321, -183.194, 0.054, 0.069, 0.407, peach);
    box(x + 0.314, 1.39, -183.37, 0.218, 0.027, 0.054, peach);
    lit(x - 0.435, 1.321, -183.586, 0.082, 0.034, 0.08, ice);
  }
  box(-262, 1.236, -183.32, 0.984, 0.086, 0.805, ink);
  for (let i = 0; i < 4; i++) {
    const x = -262.34 + i * 0.228;
    box(x, 1.322, -183.514, 0.024, 0.012, 0.292, brass);
    box(x, 1.334, -183.6 + i * 0.043, 0.119, 0.032, 0.048, peach);
    for (let j = 0; j < 3; j++) ring(x, 1.322, -183.258 + j * 0.121, 0.041, 0.06, 0.041, j ? teal : coral);
    lit(x, 1.322, -183.335, 0.131, 0.013, 0.023, ice);
  }
  // Cabinet cones face the audience. Each concentric facet slopes back to the dust cap.
  for (const s of [-1, 1]) {
    const x = -262 + s * 2.62;
    solid(x, 0.16, -183.18, 1.02, 2.75, 0.94, ink);
    for (const [y, r] of [
      [0.77, 0.424],
      [1.733, 0.424],
      [2.491, 0.213],
    ]) {
      for (let j = 0; j < 24; j++) {
        const p = (i: number, radius: number, d: number): [number, number, number] => [
          x + Math.sin((i * Math.PI) / 12) * r * radius,
          y + Math.cos((i * Math.PI) / 12) * r * radius,
          -183.65 - d,
        ];
        for (const [k, col] of [ice, 0x493966, 0x292440, 0x83568c].entries()) {
          const radii = [1, 0.942, 0.806, 0.32, 0],
            depth = [0.001, 0.023, 0.062, 0.014, 0.087];
          const pt = (a: number, b: number) => p(j + a, radii[k + b], depth[k + b]);
          (k ? m : neon).face(col, pt(0, 0), pt(1, 0), pt(1, 1), k < 3 ? pt(0, 1) : undefined);
        }
      }
    }
  }
  for (let j = 0; j < 32; j++) {
    const x = -265.76 + j * 0.242;
    lit(x, 1.21, -181.006, 0.108, 0.49 + 1.06 * Math.abs(Math.cos(j * 0.451)), 0.052, j % 4 ? coral : ice);
  }
  // Channel-tufted banquettes, marble cocktail tables and low candle holders.
  for (const x of [-266.28, -248.77, -239.68]) {
    solid(x, 0.16, -186.94, 4.15, 0.344, 0.828, ink);
    solid(x, 0.504, -186.94, 4.15, 0.172, 0.828, wine);
    solid(x, 0.676, -187.213, 4.15, 0.633, 0.241, velvet);
    for (let j = 0; j < 12; j++)
      box(x - 1.892 + j * 0.344, 0.676, -187.062, 0.325, 0.614, 0.061, j % 3 ? wine : 0xad4761);
    for (const a of [-1, 1]) {
      const u = x + a * 0.999;
      solid(u, 0.16, -185.915, 0.46, 0.059, 0.46, brass);
      solid(u, 0.219, -185.915, 0.095, 0.456, 0.095, ink);
      solid(u, 0.675, -185.915, 0.774, 0.073, 0.626, 0xc58f80);
      ring(u, 0.748, -185.915, 0.083, 0.122, 0.083, brass);
      lit(u, 0.87, -185.915, 0.084, 0.067, 0.084, peach);
      glow.wall(u, 0.937, -186.011, 0.61, 0.62, gold);
    }
  }
  const ball = chandelier();
  room.add(ball);
  ring(-258.14, 3.844, -184.28, 0.025, 0.296, 0.025, brass);
  // Slender overhead trusses and softly feathered pools of light at the floor.
  for (const s of [-1, 1]) {
    const x = -258.14 + s * 2.18;
    for (const z of [-186.2, -182.36]) {
      ring(x, 3.65, z, 0.193, 0.49, 0.115, ink, 12);
      lit(x, 3.61, z, 0.245, 0.04, 0.245, s === 1 ? ice : coral);
      glow.wall(x, 3.59, z - 0.199, 1.94, 1.62, s === 1 ? ice : coral);
      glow.pool(x, 0.165, z, 3.7, 3.4, s === 1 ? ice : coral);
    }
  }
  const lounge = interior(m);
  lounge.name = 'Miraggio • Lounge';
  room.add(lounge);
  const bulbs = neon.mesh(new T.MeshBasicMaterial({ vertexColors: true })),
    bloom = glow.mesh(),
    signs = signage();
  bulbs.name = 'Miraggio • Tubes';
  signs.name = 'Miraggio • Lettering';
  club.add(bulbs, bloom, signs);
  const people = performers(w);
  const beams = danceLights();
  room.add(people.model, beams.mesh);
  // The soles pivot in place; keep a broad contact shadow under each stance.
  for (const [x, z] of people.cast) m.deck(x, 0.164, z, 1.27, 0.83, 0xffffff, [0, 0, 1023, 1023]);
  for (const x of [-266.28, -248.77, -239.68])
    for (const a of [-1, 1]) m.deck(x + a * 0.999, 0.164, -185.915, 1.43, 1.12, 0xffffff, [0, 0, 1023, 1023]);
  const shadows = m.mesh(
    new T.MeshBasicMaterial({
      map: (bloom.material as T.MeshBasicMaterial).map,
      transparent: true,
      depthWrite: false,
      color: 0x0b041b,
      opacity: 0.87,
    }),
  );
  shadows.renderOrder = 1;
  room.add(shadows);
  const color = floor.geometry.attributes.color,
    swatches = [0xff4886, 0xa745ff, 0x4278ea, 0x23dbd6].map((n) => new T.Color(n)),
    shade = new T.Color();
  let last = -1;
  return (c: Climate, eye: Spot, t: number, reduced: boolean) => {
    const d = Math.hypot(eye.x + 253, eye.z + 184.2);
    club.visible = d < 260;
    room.visible = d < 65;
    bloom.visible = d < 90;
    bloom.material.opacity = c.open ? 0.48 : 0.21;
    (bulbs.material as T.MeshBasicMaterial).color.setScalar(c.open ? 1 : 0.58);
    (signs.material as T.MeshBasicMaterial).color.setScalar(c.open ? 1 : 0.79);
    if (!room.visible) return;
    const tick = c.open ? (reduced ? 0 : Math.floor(t * 30)) : -2;
    if (tick === last) return;
    last = tick;
    const seconds = Math.max(0, tick) / 30;
    people.pose(seconds, c.open);
    ball.rotation.y = seconds * 0.78;
    beams.mesh.visible = c.open;
    beams.aim(seconds);
    for (let i = 0; i < 100; i++) {
      const dist = Math.hypot((i % 10) - 4.5, Math.floor(i / 10) - 4.5),
        wave = dist * 0.66 - seconds * Math.PI;
      shade.copy(swatches[Math.floor(dist) % 4]).multiplyScalar(0.29 + 0.19 * Math.sin(wave));
      if (!c.open) shade.setHex(i % 2 ? 0x774454 : 0x774c40);
      for (let j = 0; j < 4; j++) color.setXYZ(i * 4 + j, shade.r, shade.g, shade.b);
    }
    color.needsUpdate = true;
  };
}
