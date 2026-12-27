import type { Room } from './rooms';

type Mesh = Room['m'];
const floor = 0.16,
  ink = 0x192c42,
  green = 0x10535a,
  gold = 0xffbf38,
  brass = 0xc68841,
  oak = 0xba7246,
  walnut = 0x6e3930,
  cream = 0xffefd0,
  white = 0xfffaf0,
  clay = 0xbd5440,
  sea = 0x087783;
const cloth = [sea, 0xef9922, 0xd54339, 0x2a3964];
const trim = [0x109697, 0xffc14b, 0xf97552, 0x415787];
const sides = [-1, 1];

// Filled sector in the local XY plane. Angle zero points right.
function sector(m: Mesh, x: number, y: number, z: number, r: number, color: number, arc = Math.PI * 2, n = 32) {
  for (let i = 0; i < n; i++) {
    const a = (i * arc) / n,
      b = ((i + 1) * arc) / n;
    m.face(
      color,
      [x, y, z],
      [x + r * Math.cos(a), y + r * Math.sin(a), z],
      [x + r * Math.cos(b), y + r * Math.sin(b), z],
    );
  }
}

// The underside of each shade is visible from the pavement.
function shade(m: Mesh, x: number, y: number, z: number, r: number, h: number, c: number) {
  m.ring(x, y, z, r, h, r * 0.54, c, 16);
  m.ring(x, y - 0.025, z, r, 0.025, r, brass, 16, false);
  diffuser(m, x, y - 0.025, z, r);
}
function diffuser(m: Mesh, x: number, y: number, z: number, r: number) {
  for (let i = 0; i < 16; i++) {
    const a = (i * Math.PI) / 8,
      b = ((i + 1) * Math.PI) / 8;
    m.face(
      0xfff5b6,
      [x, y - 0.027, z],
      [x + r * Math.cos(a), y, z + r * Math.sin(a)],
      [x + r * Math.cos(b), y, z + r * Math.sin(b)],
    );
  }
}
function pendant(m: Mesh, x: number, z: number, c: number, r = 0.29) {
  m.ring(x, 3.07, z, 0.1, 0.06, 0.1, brass);
  m.ring(x, 2.87, z, 0.018, 0.2, 0.018, ink);
  m.ring(x, 2.82, z, 0.07, 0.05, 0.05, brass);
  shade(m, x, 2.56, z, r, 0.26, c);
}
function opal(m: Mesh, x: number, z: number) {
  m.ring(x, 2.881, z, 0.083, 0.249, 0.083, brass, 12);
  m.ring(x, 2.813, z, 0.274, 0.068, 0.172, green, 16);
  for (let i = 0; i < 3; i++) {
    const radius = 0.223 + i * 0.062,
      y = 2.543 + i * 0.09;
    m.ring(x, y, z, radius, 0.069, radius + 0.04, white, 16, false);
    m.ring(x, y + 0.069, z, radius + 0.04, 0.021, radius + 0.062, brass, 16);
  }
  diffuser(m, x, 2.543, z, 0.223);
}
function basket(m: Mesh, x: number, z: number, r: number) {
  m.ring(x, 2.91, z, 0.029, 0.22, 0.029, walnut);
  for (let i = 0; i < 10; i++) {
    const y = 2.55 + i * 0.036,
      base = r * (1 - i * i * 0.008),
      top = r * (1 - (i + 1) ** 2 * 0.008);
    m.ring(x, y, z, base, 0.036, top, i % 2 ? 0xd28c40 : 0xffd384, 16, i === 9);
  }
  diffuser(m, x, 2.55, z, r);
}
function potted(r: Room, x: number, z: number) {
  r.plant(x, floor, z, 1);
  r.block(x, floor, z, 0.5, 0.86, 0.5);
}
function drape(m: Mesh, x: number, z: number, n: number, c: number, light: number) {
  for (let i = 0; i < n; i++) {
    const u = x + (i - (n - 1) / 2) * 0.12,
      bottom = 0.256 + 0.012 * (i % 3);
    m.ring(u, bottom, z, 0.083, 2.6 - bottom - 0.006 * (i % 2), 0.072, i % 2 ? c : light, 8);
    m.box(u, 2.59, z, 0.04, 0.15, 0.04, brass);
  }
}

// Layered jacket front: tapered waist, shirt opening, notched lapels, welt pockets.
function suit(m: Mesh, x: number, y: number, z: number, k: number) {
  m.frame(x, z);
  const c = cloth[k],
    edge = trim[k];
  const cuts = [
    [0, 0.21],
    [0.27, 0.177],
    [0.66, 0.226],
    [0.74, 0.106],
  ];
  for (let i = 1; i < cuts.length; i++) {
    const [a, w] = cuts[i - 1],
      [b, v] = cuts[i];
    for (const s of sides) {
      m.face(
        c,
        [-w * s, y + a, 0.116 * s],
        [w * s, y + a, 0.116 * s],
        [v * s, y + b, 0.116 * s],
        [-v * s, y + b, 0.116 * s],
      );
      m.face(
        c,
        [w * s, y + a, 0.116 * s],
        [w * s, y + a, -0.116 * s],
        [v * s, y + b, -0.116 * s],
        [v * s, y + b, 0.116 * s],
      );
    }
  }
  m.deck(0, y + 0.74, 0, 0.212, 0.232, c);
  m.face(c, [-0.21, y, -0.116], [0.21, y, -0.116], [0.21, y, 0.116], [-0.21, y, 0.116]);
  m.face(white, [0, y + 0.33, 0.119], [0.112, y + 0.74, 0.119], [-0.112, y + 0.74, 0.119]);
  m.face(
    k === 2 ? ink : clay,
    [0, y + 0.338, 0.122],
    [0.032, y + 0.46, 0.122],
    [0, y + 0.719, 0.122],
    [-0.032, y + 0.46, 0.122],
  );
  for (const s of sides) {
    m.ring(s * 0.226, y + 0.038, 0, 0.059, 0.6, 0.087, c, 8);
    m.ring(s * 0.226, y + 0.638, 0, 0.087, 0.046, 0.03, c);
    m.ring(s * 0.226, y + 0.016, 0, 0.05, 0.022, 0.05, white);
    const lapel: [number, number, number][] = [
      [0, y + 0.3, 0.125],
      [s * 0.152, y + 0.585, 0.125],
      [s * 0.1, y + 0.61, 0.125],
      [s * 0.173, y + 0.641, 0.125],
      [s * 0.081, y + 0.747, 0.125],
    ];
    for (const [a, b, d] of [
      [0, 1, 2],
      [0, 2, 4],
      [2, 3, 4],
    ])
      m.face(edge, lapel[a], lapel[s > 0 ? b : d], lapel[s > 0 ? d : b]);
    m.box(s * 0.119, y + 0.153, 0.12, 0.107, 0.024, 0.014, edge);
  }
  m.panel(0.144, y + 0.454, 0.12, 0.093, 0.021, cream);
  m.panel(0, y + 0.001, 0.119, 0.009, 0.302, edge);
  for (const h of [0.08, 0.17, 0.26]) sector(m, 0, y + h, 0.127, 0.012, gold, Math.PI * 2, 8);
  m.frame();
}

export function tailor(r: Room) {
  const m = r.m;
  r.solid(0, floor, -6.1, 3.04, 0.89, 0.82, walnut);
  m.box(0, 1.05, -6.1, 3.18, 0.09, 0.9, oak);
  m.box(0, 1.036, -5.685, 3.04, 0.022, 0.02, gold);
  for (let j = -1; j <= 1; j++) {
    m.box(j * 0.97, 0.26, -5.67, 0.89, 0.7, 0.04, brass);
    m.panel(j * 0.97, 0.29, -5.647, 0.83, 0.64, green);
  }
  // Draper's brass rule and sample book, four spools on a pin board.
  m.deck(0, 1.143, -5.78, 2.8, 0.085, gold);
  for (let i = -27; i <= 27; i++) m.deck(i * 0.05, 1.146, -5.758, 0.006, i % 5 ? 0.028 : 0.056, walnut);
  m.box(-1, 1.14, -6.08, 0.62, 0.04, 0.36, cream);
  for (let i = 0; i < 4; i++) {
    m.deck(-1.21 + i * 0.14, 1.183, -6.08, 0.125, 0.28, cloth[i]);
    const x = 0.71 + i * 0.17;
    m.ring(x, 1.14, -6.12, 0.069, 0.018, 0.069, brass);
    m.ring(x, 1.158, -6.12, 0.058, 0.14, 0.058, cloth[i]);
    m.ring(x, 1.298, -6.12, 0.069, 0.018, 0.069, cream);
  }
  m.box(0, 1.98, -9.12, 3.1, 0.75, 0.1, brass);
  r.sign('SARTORIA', 0, 2.02, -9.066, 3.02, 0.67, green, cream);
  for (const s of sides) {
    // Fitting bays, each with a pair of gathered curtains and a shaded mirror.
    const x = s * 2.87;
    r.solid(x, floor, -8.6, 2.29, 0.085, 1.11, walnut);
    r.block(x, 0.245, -8.6, 2.26, 2.54, 1.08);
    m.box(x, 0.245, -9.1, 2.2, 2.505, 0.09, oak);
    m.panel(x, 0.34, -9.05, 1.94, 2.28, 0x84b5ba);
    m.face(
      0xc3e3de,
      [x - 0.96, 0.48, -9.044],
      [x - 0.96, 0.35, -9.044],
      [x + 0.96, 2.24, -9.044],
      [x + 0.96, 2.37, -9.044],
    );
    for (const t of sides) {
      m.box(x + t * 1.09, 0.245, -8.58, 0.07, 2.505, 1.02, walnut);
      drape(m, x + t * 0.65, -8.15, 7, 0xa63737, clay);
    }
    m.box(x, 2.695, -8.15, 2.32, 0.079, 0.099, brass);
    m.box(x, 2.75, -8.6, 2.36, 0.09, 1.13, oak);
    // Broadside hanging rail along each wall; at the entrance a dressed bust.
    const u = s * 3.84;
    r.solid(u, floor, -4.47, 0.83, 0.18, 4.24, walnut);
    r.block(u, 0.34, -4.47, 0.8, 1.84, 4.19);
    for (const h of [-6.46, -2.48]) m.ring(u, 0.34, h, 0.045, 1.83, 0.045, brass);
    m.box(u, 2.13, -4.47, 0.049, 0.047, 4.08, gold);
    for (let i = 0; i < 12; i++) {
      const z = -6.24 + i * 0.318,
        k = (Math.floor(i / 3) + (s > 0 ? 2 : 0)) % 4;
      m.box(u, 1.93, z, 0.023, 0.21, 0.023, brass);
      m.box(u, 1.894, z, 0.52, 0.048, 0.046, oak);
      m.box(u, 1.02, z, 0.462, 0.882, 0.176, cloth[k]);
      for (const t of sides) {
        m.ring(u + t * 0.237, 1.063, z, 0.067, 0.846, 0.088, trim[k]);
        m.ring(u + t * 0.237, 1.036, z, 0.064, 0.027, 0.064, cream);
      }
    }
    // Folded linen under the rail, labelled hat boxes on the upper shelf.
    m.box(u, 2.17, -4.47, 0.764, 0.054, 4.223, oak);
    for (let i = 0; i < 7; i++) {
      const z = -4.47 + (i - 3) * 0.557,
        k = i % 4;
      for (let j = 0; j < 3; j++) {
        const h = 0.34 + j * 0.076;
        m.box(u, h, z, 0.595, 0.076, 0.435, cloth[(k + j) % 4]);
        m.box(u - s * 0.299, h + 0.012, z, 0.012, 0.05, 0.398, trim[(k + j) % 4]);
      }
      m.ring(u, 2.224, z, 0.24, 0.287, 0.24, i % 2 ? cream : green, 16);
      m.ring(u, 2.511, z, 0.251, 0.051, 0.251, i % 2 ? oak : brass, 16);
      m.box(u - s * 0.237, 2.327, z, 0.021, 0.104, 0.158, brass);
      m.box(u - s * 0.253, 2.345, z, 0.013, 0.068, 0.122, white);
    }
    const px = s * 2.09;
    for (let i = 0; i < 2; i++) {
      const z = -1.86 - i * 2.6;
      r.block(px, floor, z, 0.82, 1.85, 0.72);
      m.ring(px, floor, z, 0.42, 0.15, 0.39, walnut, 16);
      m.ring(px, 0.31, z, 0.39, 0.028, 0.39, brass, 16);
      m.ring(px, 0.338, z, 0.041, 0.72, 0.041, brass);
      suit(m, px, 1.04, z, (s < 0 ? 0 : 1) + i * 2);
      m.ring(px, 1.78, z, 0.087, 0.132, 0.075, oak);
      m.ring(px, 1.912, z, 0.066, 0.042, 0.034, brass);
      pendant(m, px, z, green);
    }
    potted(r, s * 3.76, -1.45);
  }
  pendant(m, 0, -6.03, clay, 0.39);
}

function aurora(m: Mesh, x: number, y: number, z: number, r: number) {
  sector(m, x, y, z, r * 0.57, gold, Math.PI, 20);
  for (let i = 0; i < 11; i++) {
    const a = ((i + 0.5) * Math.PI) / 11;
    const point = (d: number, t: number): [number, number, number] => [
      x + r * d * Math.cos(a + t),
      y + r * d * Math.sin(a + t),
      z,
    ];
    m.face(
      i % 2 ? brass : gold,
      point(0.67, -0.085),
      point(i % 2 ? 0.88 : 1, -0.037),
      point(i % 2 ? 0.88 : 1, 0.037),
      point(0.67, 0.085),
    );
  }
  for (let i = 1; i < 4; i++)
    m.panel(x, y - i * 0.134 * r, z, (2.1 - i * 0.34) * r, 0.07 * r, i === 1 ? gold : brass);
}

function clock(m: Mesh) {
  sector(m, 0, 2.1, 0, 0.41, brass);
  sector(m, 0, 2.1, 0.004, 0.37, cream);
  for (let i = 0; i < 12; i++)
    sector(
      m,
      Math.sin((i * Math.PI) / 6) * 0.312,
      2.1 + Math.cos((i * Math.PI) / 6) * 0.312,
      0.008,
      i % 3 ? 0.014 : 0.025,
      ink,
      Math.PI * 2,
      8,
    );
  m.face(ink, [0, 2.072, 0.012], [0.26, 2.248, 0.012], [0, 2.128, 0.012]);
  m.face(ink, [0, 2.135, 0.016], [-0.185, 2.204, 0.016], [0, 2.065, 0.016]);
  sector(m, 0, 2.1, 0.022, 0.031, clay);
}

export function bank(r: Room) {
  const m = r.m;
  // Fluted desk with stepped marble cap, inlaid sun, blotter and transaction tray.
  r.solid(0, floor, -6.13, 4.12, 0.9, 0.88, green);
  m.box(0, 1.06, -6.13, 4.24, 0.09, 0.96, cream);
  m.box(0, 1.034, -6.13, 4.19, 0.026, 0.935, brass);
  m.box(0, 0.165, -6.13, 4.17, 0.09, 0.93, ink);
  for (let i = -19; i <= 19; i++)
    if (Math.abs(i) > 4) m.box(i * 0.104, 0.255, -5.68, 0.032, 0.779, 0.04, 0x278282);
  aurora(m, 0, 0.529, -5.684, 0.39);
  m.box(0, 1.15, -6.07, 0.81, 0.013, 0.41, walnut);
  m.deck(0, 1.166, -6.07, 0.77, 0.372, green);
  m.deck(0, 1.169, -6.07, 0.212, 0.299, white);
  for (let i = 0; i < 6; i++) m.deck(-0.014, 1.172, -6.16 + i * 0.026, 0.142, 0.006, ink);
  m.box(0.16, 1.166, -6.07, 0.015, 0.013, 0.18, gold);
  m.box(1.12, 1.15, -5.97, 0.52, 0.032, 0.39, brass);
  m.deck(1.12, 1.185, -5.97, 0.46, 0.33, ink);
  m.box(-1.04, 1.15, -6.23, 0.33, 0.033, 0.23, ink);
  m.box(-1.04, 1.183, -6.23, 0.061, 0.145, 0.05, brass);
  m.box(-1.04, 1.328, -6.23, 0.545, 0.336, 0.045, ink);
  m.frame(-1.04, -6.23, 2);
  m.panel(0, 1.349, 0.025, 0.5, 0.292, 0x63beba);
  m.frame();
  // Sunrise frieze; two banks of lock drawers.
  m.box(0, 0.16, -9.1, 3.83, 2.78, 0.12, green);
  for (const h of [0.28, 2.85]) m.box(0, h, -9.025, 3.82, 0.034, 0.04, brass);
  for (const s of sides) aurora(m, s * 1.516, 2.313, -9.034, 0.316);
  r.sign('BANCA AURORA', 0, 2.135, -9.03, 2.32, 0.481, green, cream);
  for (const s of sides) {
    const x = s * 3.1;
    r.solid(x, floor, -8.84, 2.23, 2.56, 0.62, ink);
    for (let row = 0; row < 9; row++)
      for (let col = 0; col < 6; col++) {
        const u = x + (col - 2.5) * 0.348,
          h = 0.31 + row * 0.251;
        m.box(u, h, -8.51, 0.332, 0.236, 0.044, (col + row) % 2 ? 0x53757b : 0x4c676f);
        m.box(u - 0.053, h + 0.103, -8.476, 0.146, 0.036, 0.024, brass);
        sector(m, u + 0.1, h + 0.12, -8.483, 0.032, gold, Math.PI * 2, 8);
        m.panel(u + 0.1, h + 0.105, -8.48, 0.008, 0.03, ink);
      }
    m.box(x, 2.72, -8.84, 2.29, 0.084, 0.65, brass);
    // Brass queue posts and two drooping velvet cords.
    const q = s * 1.34;
    for (let i = 0; i < 3; i++) {
      const z = -1.78 - i * 1.53;
      r.block(q, floor, z, 0.32, 0.99, 0.32);
      m.ring(q, floor, z, 0.176, 0.082, 0.085, brass, 12);
      m.ring(q, 0.242, z, 0.037, 0.879, 0.032, brass);
      m.ring(q, 1.121, z, 0.046, 0.058, 0.071, gold);
      m.ring(q, 1.179, z, 0.071, 0.055, 0.028, gold);
      if (i === 2) break;
      r.block(q, 0.8, z - 0.765, 0.052, 0.3, 1.53);
      for (let j = 0; j < 12; j++) {
        const a = z - (j * 1.53) / 12,
          b = z - ((j + 1) * 1.53) / 12,
          h = 1.084 - 0.23 * Math.sin((j * Math.PI) / 12),
          v = 1.084 - 0.23 * Math.sin(((j + 1) * Math.PI) / 12);
        for (const t of sides) {
          const u = q + t * 0.023;
          const dy = t < 0 ? 0.045 : 0;
          m.face(0xb32e38, [u, h + dy, a], [u, v + dy, b], [u, v + 0.045 - dy, b], [u, h + 0.045 - dy, a]);
        }
        m.face(
          clay,
          [q - 0.023, h + 0.045, a],
          [q + 0.023, h + 0.045, a],
          [q + 0.023, v + 0.045, b],
          [q - 0.023, v + 0.045, b],
        );
      }
    }
    // Opal lamps over each side of the desk, row of upholstered waiting seats.
    opal(m, s * 1.46, -6.16);
    opal(m, s * 1.46, -2.86);
    potted(r, s * 3.65, -7.46);
    potted(r, s * 3.65, -1.41);
    r.block(s * 3.85, floor, -4.46, 0.89, 1, 3.38);
    m.frame(s * 3.85, -4.46, s < 0 ? 1 : 3);
    for (const t of sides) for (const d of sides) m.box(t * 1.53, floor, d * 0.283, 0.056, 0.3, 0.062, brass);
    m.box(0, 0.46, 0, 3.38, 0.081, 0.737, walnut);
    for (let i = -2; i <= 2; i++) {
      m.box(i * 0.671, 0.541, 0.081, 0.658, 0.126, 0.596, green);
      m.box(i * 0.671, 0.541, -0.293, 0.658, 0.65, 0.151, 0x227377);
      for (const t of sides) sector(m, i * 0.671 + t * 0.14, 0.934, -0.214, 0.022, green, Math.PI * 2, 8);
    }
    for (let i = 0; i <= 5; i++) {
      const u = (i - 2.5) * 0.671;
      m.box(u, 0.541, 0.308, 0.033, 0.289, 0.044, brass);
      m.box(u, 0.83, 0.06, 0.043, 0.048, 0.555, walnut);
    }
    m.frame(s * 4.366, -4.46, s < 0 ? 1 : 3);
    m.box(0, 1.46, 0.033, 3.38, 1.28, 0.064, green);
    for (const t of sides) aurora(m, t * 1.094, 2.04, 0.069, 0.415);
    m.frame(s * 4.29, -4.46, s < 0 ? 1 : 3);

    if (s === 1) clock(m);
    else aurora(m, 0, 2.01, 0, 0.538);
    m.frame();
  }
}
// A painted bay in a deep timber surround, with hills, lateen sails and reflected sun.
function seascape(m: Mesh) {
  m.box(0, 1.18, -9.1, 3.57, 1.59, 0.119, walnut);
  m.panel(0, 1.23, -9.035, 3.47, 1.49, cream);
  m.panel(0, 1.29, -9.03, 3.35, 1.37, 0xffb578);
  sector(m, 0.46, 2.146, -9.024, 0.34, 0xffef99);
  for (let i = 0; i < 2; i++)
    for (let j = 0; j < 24; j++) {
      const a = -1.675 + (j * 3.35) / 24,
        b = a + 3.35 / 24,
        z = -9.019 + i * 0.005;
      const hill = (u: number) => 1.865 + Math.abs(u) * (0.205 + 0.082 * Math.sin(7 * u + i * 3)) - i * 0.111;
      m.face(i ? 0x536980 : 0xc96e53, [a, 1.53, z], [b, 1.53, z], [b, hill(b), z], [a, hill(a), z]);
    }
  m.panel(0, 1.29, -9.009, 3.35, 0.509, sea);
  for (let i = 0; i < 34; i++)
    m.panel(Math.sin(i * 9) * 1.47, 1.31 + 0.014 * i, -9.005, 0.16 + 0.11 * Math.sin(2 * i), 0.01, 0x45b2af);
  for (let i = 0; i < 9; i++)
    m.panel(0.46 + 0.067 * Math.cos(i * 11), 1.349 + i * 0.051, -9, 0.13 + i * 0.049, 0.02, 0xffd177);
  for (const s of sides) {
    const x = s < 0 ? -0.62 : 1.19,
      y = s < 0 ? 1.425 : 1.59;
    m.face(
      ink,
      [x - 0.14, y, -8.995],
      [x + 0.16, y, -8.995],
      [x + 0.21, y + 0.06, -8.995],
      [x - 0.21, y + 0.06, -8.995],
    );
    m.face(white, [x - 0.02, y + 0.082, -8.995], [x + 0.16, y + 0.082, -8.995], [x - 0.02, y + 0.55, -8.995]);
    m.face(cream, [x - 0.198, y + 0.082, -8.995], [x - 0.04, y + 0.082, -8.995], [x - 0.04, y + 0.492, -8.995]);
  }
}

function carafe(m: Mesh, x: number, y: number, z: number, c: number) {
  m.ring(x, y, z, 0.092, 0.16, 0.135, c, 12);
  m.ring(x, y + 0.16, z, 0.135, 0.042, 0.13, cream, 12);
  m.ring(x, y + 0.202, z, 0.13, 0.095, 0.049, c, 12);
  m.ring(x, y + 0.297, z, 0.049, 0.074, 0.051, c, 12);
  m.ring(x, y + 0.371, z, 0.057, 0.018, 0.06, cream, 12);
  m.ring(x, y + 0.389, z, 0.041, 0.003, 0.041, walnut, 12);
}

function kitchenette(r: Room) {
  const m = r.m;
  r.solid(3.946, floor, -3.61, 0.79, 0.878, 4.08, green);
  r.block(4.12, 1.88, -3.61, 0.46, 0.84, 4.02);
  m.frame(3.946, -3.61, 3);
  m.box(0, 1.038, 0, 4.15, 0.066, 0.846, cream);
  // Painted diamond tiles and brass-handled sea-green cupboards.
  for (let i = -8; i <= 8; i++)
    for (let j = 0; j < 3; j++) {
      const x = i * 0.235,
        y = 1.223 + j * 0.235;
      m.panel(x, y - 0.116, -0.39, 0.232, 0.232, white);
      m.face(
        (i + j) % 2 ? sea : gold,
        [x, y - 0.091, -0.385],
        [x + 0.091, y, -0.385],
        [x, y + 0.091, -0.385],
        [x - 0.091, y, -0.385],
      );
      sector(m, x, y, -0.381, 0.034, cream, Math.PI * 2, 8);
    }
  for (let i = 0; i < 6; i++) {
    const x = (i - 2.5) * 0.668;
    m.box(x, 0.26, 0.404, 0.649, 0.738, 0.029, 0x368c82);
    m.panel(x, 0.32, 0.421, 0.548, 0.62, 0x23776e);
    m.box(x, 0.911, 0.445, 0.182, 0.026, 0.064, brass);
    m.box(x, 1.89, -0.176, 0.662, 0.83, 0.44, oak);
    m.box(x, 1.92, 0.048, 0.608, 0.77, 0.026, 0xe5ad73);
    m.box(x, 1.976, 0.08, 0.146, 0.029, 0.043, walnut);
  }
  m.deck(-1.3, 1.108, 0, 0.94, 0.63, ink);
  for (const s of sides)
    for (const t of sides) m.ring(-1.3 + s * 0.222, 1.11, t * 0.16, 0.118, 0.009, 0.118, 0x536575, 16);
  m.deck(0.39, 1.108, 0, 0.834, 0.549, 0x8ea7ad);
  m.deck(0.39, 1.112, 0, 0.762, 0.478, green);
  m.ring(0.39, 1.104, -0.31, 0.029, 0.356, 0.029, brass);
  m.box(0.39, 1.434, -0.178, 0.057, 0.046, 0.303, brass);
  m.ring(0.39, 1.378, -0.049, 0.024, 0.062, 0.024, brass);
  carafe(m, 1.75, 1.104, -0.17, clay);
  for (const s of sides) {
    const x = 1.283 + s * 0.133;
    m.ring(x, 1.104, 0.15, 0.103, 0.016, 0.109, sea, 12);
    m.ring(x, 1.12, 0.15, 0.045, 0.084, 0.071, white, 12);
    m.ring(x, 1.204, 0.15, 0.061, 0.002, 0.061, walnut, 12);
  }
  m.frame();
}

export function villa(r: Room) {
  const m = r.m;
  kitchenette(r);
  seascape(m);
  m.box(0, 2.757, -8.84, 3.85, 0.051, 0.061, brass);
  for (const s of sides) {
    drape(m, s * 1.598, -8.84, 4, 0xffdd9c, cream);
    m.box(s * 1.876, 2.74, -9, 0.046, 0.079, 0.329, walnut);
    potted(r, s * 3.64, -1.136);
    basket(m, s * 2.38, -3.72, 0.35);
  }
  basket(m, 0, -6.35, 0.415);
  // Recessed plinth, two piped pillows and striped throw under a fan-shaped cane headboard.
  const bed = -2.913;
  r.block(bed, floor, -7.84, 2.021, 0.713, 2.47);
  m.box(bed, floor, -7.84, 1.81, 0.229, 2.12, walnut);
  m.box(bed, 0.389, -7.84, 2.021, 0.147, 2.47, oak);
  m.box(bed, 0.536, -7.783, 1.96, 0.271, 2.31, white);
  m.box(bed, 0.536, -9.01, 2, 0.59, 0.13, oak);
  sector(m, bed, 1.126, -9.002, 1, oak, Math.PI);
  sector(m, bed, 1.126, -8.994, 0.927, 0xffd28c, Math.PI);
  for (let i = 1; i < 25; i++) {
    const a = (Math.PI * i) / 25;
    m.face(
      brass,
      [bed, 1.126, -8.987],
      [bed + 0.93 * Math.cos(a - 0.016), 1.126 + 0.93 * Math.sin(a - 0.016), -8.987],
      [bed + 0.93 * Math.cos(a + 0.016), 1.126 + 0.93 * Math.sin(a + 0.016), -8.987],
    );
  }
  sector(m, bed, 1.126, -8.981, 0.322, oak, Math.PI);
  for (const s of sides) {
    const x = bed + s * 0.454;
    m.box(x, 0.807, -8.581, 0.827, 0.167, 0.538, cream);
    m.box(x, 0.882, -8.581, 0.845, 0.021, 0.555, 0xe8b974);
  }
  m.box(bed, 0.807, -7.444, 1.989, 0.082, 1.667, 0x77bdb4);
  m.box(bed, 0.889, -7.062, 2, 0.029, 0.637, clay);
  for (const s of sides) {
    m.box(bed + s * 0.99, 0.566, -7.062, 0.035, 0.352, 0.637, clay);
    for (let i = 0; i < 3; i++) m.deck(bed, 0.921, -7.062 + s * (0.19 + 0.047 * i), 2.016, 0.023, cream);
  }
  // Low credenza beneath the bay, stacks of books, terracotta and golden blooms.
  r.solid(0, floor, -8.685, 2.36, 0.693, 0.576, walnut);
  m.box(0, 0.853, -8.685, 2.43, 0.06, 0.625, oak);
  for (let i = -1; i <= 1; i++) {
    m.box(i * 0.769, 0.264, -8.395, 0.744, 0.54, 0.034, oak);
    for (let j = -5; j <= 5; j++) m.box(i * 0.769 + j * 0.061, 0.306, -8.37, 0.023, 0.45, 0.016, 0xd79558);
    m.box(i * 0.769, 0.536, -8.349, 0.164, 0.031, 0.041, brass);
  }
  for (let i = 0; i < 3; i++) m.box(0.06 + i * 0.017, 0.913 + i * 0.052, -8.64, 0.364, 0.052, 0.256, cloth[i]);
  carafe(m, 0.826, 0.913, -8.63, sea);
  carafe(m, -0.843, 0.913, -8.63, clay);
  for (let i = -2; i <= 2; i++) {
    const x = -0.843 + i * 0.102,
      y = 1.751 - 0.048 * Math.abs(i),
      z = -8.63 + 0.054 * (i % 2);
    m.face(green, [-0.851, 1.291, -8.63], [-0.835, 1.291, -8.63], [x + 0.008, y, z], [x - 0.008, y, z]);
    for (let j = 0; j < 6; j++)
      sector(
        m,
        x + 0.039 * Math.cos((j * Math.PI) / 3),
        y + 0.039 * Math.sin((j * Math.PI) / 3),
        z + 0.003 * j,
        0.027,
        gold,
        Math.PI * 2,
        8,
      );
    sector(m, x, y, z + 0.019, 0.025, walnut, Math.PI * 2, 8);
  }
  // Wardrobe with inset louvres on the kitchen side.
  r.solid(3.08, floor, -8.695, 2.12, 2.407, 0.822, walnut);
  m.box(3.08, 2.567, -8.695, 2.22, 0.09, 0.892, oak);
  for (const s of sides) {
    const x = 3.08 + s * 0.518;
    m.box(x, 0.267, -8.272, 1.013, 2.24, 0.048, oak);
    for (let i = 0; i < 20; i++) m.box(x, 0.348 + i * 0.103, -8.23, 0.884, 0.082, 0.049, 0xdfa56b);
    m.box(3.08 + s * 0.069, 1.186, -8.187, 0.034, 0.239, 0.052, brass);
  }
  // Lounge, kilim and pedestal table. Local +Z points into the room.
  r.block(-3.772, floor, -3.69, 1.006, 0.91, 3.08);
  r.block(-2.087, floor, -3.69, 1.018, 0.466, 1.018);
  m.frame(-3.772, -3.69, 1);
  m.deck(0, 0.164, 1.145, 3.448, 2.589, clay);
  m.deck(0, 0.167, 1.145, 3.268, 2.411, cream);
  m.deck(0, 0.17, 1.145, 3.162, 2.31, green);
  for (let i = -4; i <= 4; i++)
    for (let j = 0; j < 6; j++) {
      const x = i * 0.346,
        z = 0.27 + j * 0.352;
      m.face(
        (i + j) % 2 ? gold : cream,
        [x, 0.173, z + 0.128],
        [x + 0.142, 0.173, z],
        [x, 0.173, z - 0.128],
        [x - 0.142, 0.173, z],
      );
    }
  for (const s of sides) for (const t of sides) m.box(s * 1.352, floor, t * 0.33, 0.113, 0.146, 0.093, walnut);
  m.box(0, 0.306, 0, 3.08, 0.15, 1, oak);
  m.box(0, 0.456, -0.377, 3.076, 0.65, 0.239, 0xe8b974);
  for (let i = -1; i <= 1; i++) {
    m.box(i * 0.898, 0.456, 0.123, 0.884, 0.188, 0.753, cream);
    m.box(i * 0.898, 0.644, -0.156, 0.883, 0.535, 0.215, cream);
  }
  for (const s of sides) {
    m.box(s * 1.441, 0.456, 0.126, 0.184, 0.417, 0.748, 0xe8b974);
    m.box(s * 1.01, 0.644, 0.064, 0.43, 0.383, 0.232, s > 0 ? sea : clay);
    sector(m, s * 1.01, 0.833, 0.183, 0.119, gold, Math.PI, 16);
  }
  m.ring(0, floor, 1.685, 0.336, 0.067, 0.316, walnut, 16);
  m.ring(0, 0.227, 1.685, 0.156, 0.311, 0.079, oak, 12);
  m.ring(0, 0.538, 1.685, 0.509, 0.064, 0.509, brass, 24);
  m.ring(0, 0.602, 1.685, 0.474, 0.014, 0.474, cream, 24);
  m.ring(0, 0.616, 1.685, 0.104, 0.086, 0.209, sea, 16);
  for (let i = 0; i < 6; i++) {
    const x = 0.123 * Math.cos((i * Math.PI) / 3),
      z = 1.685 + 0.123 * Math.sin((i * Math.PI) / 3);
    m.ring(x, 0.702, z, 0.037, 0.053, 0.062, gold);
    m.ring(x, 0.755, z, 0.062, 0.051, 0.024, 0xffda48);
  }
  // Glazed charger collection over the sofa.
  for (let i = -2; i <= 2; i++) {
    const x = i * 0.589,
      y = i % 2 ? 2.184 : 1.866;

    sector(m, x, y, -0.592, 0.296, brass);
    sector(m, x, y, -0.588, 0.265, cream);
    sector(m, x, y, -0.584, 0.19, i % 2 ? sea : clay);
    for (let j = 0; j < 8; j++)
      sector(
        m,
        x + 0.119 * Math.cos((Math.PI * j) / 4),
        y + 0.119 * Math.sin((Math.PI * j) / 4),
        -0.58,
        0.031,
        white,
        Math.PI * 2,
        8,
      );
    sector(m, x, y, -0.58, 0.047, gold);
  }
  m.frame();
}
