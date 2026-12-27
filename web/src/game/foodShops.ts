import type { Room } from './rooms';

const cream = 0xffedc2,
  brass = 0xeaa642,
  walnut = 0x633728,
  oak = 0xb76b39,
  ink = 0x173a51,
  sea = 0x14666a,
  red = 0xb73526,
  clay = 0xd9613b,
  leaf = 0x68a247;
const floor = 0.16,
  top = 1.13;

// A shade, rolled edge and downward-facing opal diffuser. Ring caps face up.
function pendant({ m }: Room, x: number, z: number, color: number) {
  m.ring(x, 3.07, z, 0.105, 0.06, 0.105, brass);
  m.ring(x, 2.81, z, 0.014, 0.26, 0.014, walnut);
  m.ring(x, 2.75, z, 0.075, 0.06, 0.05, brass);
  m.ring(x, 2.56, z, 0.31, 0.19, 0.075, color, 12);
  m.ring(x, 2.53, z, 0.315, 0.03, 0.315, brass, 12, false);
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6,
      b = ((i + 1) * Math.PI) / 6;
    const rim = (angle: number, radius: number, height: number): [number, number, number] => [
      x + radius * Math.sin(angle),
      height,
      z + radius * Math.cos(angle),
    ];
    m.face(0xffeb99, rim(b, 0.314, 2.531), rim(a, 0.314, 2.531), rim(a, 0.081, 2.531), rim(b, 0.081, 2.531));
    m.face(0xfffcde, rim(b, 0.081, 2.531), rim(a, 0.081, 2.531), [x, 2.49, z]);
  }
}

function counter(r: Room, base: number, trim: number, stone: number) {
  const { m } = r;
  r.block(0, floor, -6.11, 5.4, 0.97, 0.92);
  m.box(0, floor, -6.11, 5.12, 0.1, 0.72, walnut);
  m.box(0, 0.26, -6.11, 5.28, 0.76, 0.82, base);
  for (let i = -3; i <= 3; i++) {
    const x = i * 0.74;
    m.panel(x, 0.32, -5.697, 0.68, 0.63, trim);
    m.panel(x, 0.342, -5.694, 0.636, 0.586, base);
    m.face(trim, [x - 0.13, 0.635, -5.691], [x, 0.46, -5.691], [x + 0.13, 0.635, -5.691], [x, 0.81, -5.691]);
    m.panel(x, 0.585, -5.688, 0.1, 0.1, base);
  }
  m.box(0, 1.02, -6.11, 5.33, 0.035, 0.86, trim);
  m.box(0, 1.055, -6.11, 5.4, 0.075, 0.92, stone);
  for (const x of [-1.8, 0, 1.8]) pendant(r, x, -5.96, base);
}

// Small framed travel print in the current local frame: lateen sail at sunset.
function print({ m }: Room, x: number, y: number, z: number, sky: number, water: number) {
  m.box(x, y, z, 1.42, 1.58, 0.05, walnut);
  m.panel(x, y + 0.04, z + 0.027, 1.34, 1.5, cream);
  m.panel(x, y + 0.13, z + 0.03, 1.16, 1.32, sky);
  for (let i = 0; i < 16; i++) {
    const a = (Math.PI * i) / 8,
      b = a + Math.PI / 8;
    m.face(
      0xffce55,
      [x - 0.26, y + 1.07, z + 0.032],
      [x - 0.26 + 0.22 * Math.cos(a), y + 1.07 + 0.22 * Math.sin(a), z + 0.032],
      [x - 0.26 + 0.22 * Math.cos(b), y + 1.07 + 0.22 * Math.sin(b), z + 0.032],
    );
  }
  m.panel(x, y + 0.13, z + 0.034, 1.16, 0.52, water);
  m.face(
    ink,
    [x - 0.58, y + 0.65, z + 0.036],
    [x + 0.58, y + 0.65, z + 0.036],
    [x + 0.58, y + 0.83, z + 0.036],
  );
  m.face(
    cream,
    [x - 0.38, y + 0.56, z + 0.038],
    [x + 0.06, y + 0.56, z + 0.038],
    [x + 0.06, y + 1.31, z + 0.038],
  );
  m.face(clay, [x + 0.1, y + 0.56, z + 0.038], [x + 0.41, y + 0.56, z + 0.038], [x + 0.1, y + 1.1, z + 0.038]);
  m.face(
    walnut,
    [x - 0.34, y + 0.39, z + 0.04],
    [x + 0.28, y + 0.39, z + 0.04],
    [x + 0.47, y + 0.52, z + 0.04],
    [x - 0.46, y + 0.52, z + 0.04],
  );
  for (let i = 0; i < 5; i++)
    m.panel(x + (i % 2 ? -0.21 : 0.14), y + 0.17 + i * 0.044, z + 0.042, 0.5 - 0.055 * i, 0.015, cream);
}

function planter(r: Room, x: number, z: number) {
  r.block(x, floor, z, 0.54, 0.65, 0.54);
  r.plant(x, floor, z, 1);
}

// Scored country loaves with a flat base and a ridged, tapered crust.
function pane({ m }: Room, x: number, y: number, z: number, dark: boolean) {
  const crust = dark ? 0xaa4f20 : 0xe58930;
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4,
      b = a + Math.PI / 4;
    const point = (t: number, s: number, h: number): [number, number, number] => [
      x + 0.221 * s * Math.sin(t),
      y + h,
      z + 0.135 * s * Math.cos(t),
    ];
    m.face(crust, point(a, 0.84, 0), point(b, 0.84, 0), point(b, 1, 0.068), point(a, 1, 0.068));
    m.face(
      dark ? 0xca6726 : 0xf6ad45,
      point(a, 1, 0.068),
      point(b, 1, 0.068),
      point(b, 0.67, 0.14),
      point(a, 0.67, 0.14),
    );
    m.face(crust, point(a, 0.67, 0.14), point(b, 0.67, 0.14), [x, y + 0.14, z]);
  }
  for (const u of [-0.078, 0, 0.078])
    m.face(
      0xffdc8a,
      [x + u - 0.029, y + 0.142, z + 0.058],
      [x + u - 0.002, y + 0.142, z + 0.054],
      [x + u + 0.029, y + 0.142, z - 0.058],
      [x + u + 0.002, y + 0.142, z - 0.054],
    );
}
function tart({ m }: Room, x: number, y: number, z: number, fruit: number) {
  m.ring(x, y, z, 0.083, 0.045, 0.101, 0xd77b28);
  m.ring(x, y + 0.045, z, 0.084, 0.015, 0.081, cream);
  for (let i = 0; i < 5; i++)
    m.ring(
      x + 0.048 * Math.sin(i * 1.257),
      y + 0.06,
      z + 0.048 * Math.cos(i * 1.257),
      0.03,
      0.032,
      0.019,
      fruit,
      5,
    );
}

export function bakery(r: Room) {
  const { m } = r;
  counter(r, sea, brass, 0xffdfab);
  for (const side of [-1, 1]) {
    const x = side * 2.45;
    r.solid(x, floor, -8.86, 2.96, 0.64, 0.57, walnut);
    m.box(x, 0.8, -9.095, 2.95, 1.94, 0.09, 0x49291e);
    for (const dx of [-1.43, 1.43]) m.box(x + dx, 0.8, -8.86, 0.085, 1.94, 0.55, oak);
    for (let j = 0; j < 5; j++) {
      const y = 0.8 + j * 0.46;
      m.box(x, y, -8.83, 2.78, 0.07, 0.5, oak);
      m.panel(x, y + 0.015, -8.577, 2.76, 0.022, brass);
      if (j === 4) continue;
      for (let i = -2; i <= 2; i++) {
        if (j !== 1) pane(r, x + i * 0.53, y + 0.07, -8.79, (i + j + side) % 3 === 0);
        else {
          // Preserves with scalloped paper caps.
          for (const dx of [-0.113, 0.113]) {
            const u = x + i * 0.53 + dx;
            m.ring(u, y + 0.07, -8.77, 0.089, 0.23, 0.09, i % 2 ? 0x982e31 : 0xf59021);
            m.ring(u, y + 0.13, -8.77, 0.092, 0.082, 0.092, cream);
            m.ring(u, y + 0.3, -8.77, 0.103, 0.045, 0.091, red);
          }
        }
      }
    }
  }
  r.sign('LUNA', 0, 2.13, -9.145, 1.74, 0.52, sea, cream);
  for (const x of [-1.92, -0.7, 0.7, 1.92]) {
    m.box(x, top, -6.11, 1.14, 0.04, 0.78, oak);
    m.deck(x, top + 0.043, -6.11, 1.06, 0.715, cream);
    for (const dz of [-0.167, 0.167]) {
      if (x < 0) for (const dx of [-0.25, 0.25]) pane(r, x + dx, top + 0.043, -6.11 + dz, x < -1);
      else
        for (const dx of [-0.36, -0.12, 0.12, 0.36])
          tart(r, x + dx, top + 0.043, -6.11 + dz, x > 1 ? 0x982034 : 0xffaa15);
    }
  }
  for (const s of [-1, 1]) {
    const x = s * 3.68;
    r.solid(x, floor, -3.32, 1.04, 0.79, 3.48, sea);
    m.box(x, 0.95, -3.32, 1.13, 0.074, 3.56, oak);
    m.frame(s * 4.344, -3.32, s < 0 ? 1 : 3);
    print(r, 0, 1.25, 0, 0xe27850, sea);
    m.frame();
    pendant(r, x, -3.32, brass);
    for (let j = -1; j <= 1; j++) {
      const z = -3.32 + j * 1.12;
      m.ring(x, 1.024, z, 0.245, 0.06, 0.09, brass);
      m.ring(x, 1.084, z, 0.09, 0.14, 0.095, brass);
      m.ring(x, 1.224, z, 0.36, 0.034, 0.37, cream, 12);
      for (let k = 0; k < 5; k++)
        m.ring(x, 1.258 + 0.054 * k, z, 0.285, 0.054, 0.285, k % 2 ? cream : j === 0 ? walnut : 0xe89b49, 12);
      for (let k = 0; k < 10; k++)
        tartBerry(m, x + 0.213 * Math.sin((k * Math.PI) / 5), 1.528, z + 0.213 * Math.cos((k * Math.PI) / 5));
    }
    planter(r, s * 3.55, -6.36);
  }
  r.sign('PANE', -1.91, 0.52, -5.68, 0.89, 0.26, sea, cream);
  r.sign('DOLCI', 1.91, 0.52, -5.68, 0.89, 0.26, sea, cream);
}
function tartBerry(m: Room['m'], x: number, y: number, z: number) {
  m.ring(x, y, z, 0.048, 0.062, 0.031, red, 6);
  m.ring(x, y + 0.062, z, 0.029, 0.022, 0, leaf, 5);
}

// Citrus still life, painted directly on the dark blue ground.
function citrus({ m }: Room, fruit: number) {
  m.box(0, 1.09, 0, 1.62, 1.64, 0.05, walnut);
  m.panel(0, 1.135, 0.027, 1.53, 1.55, cream);
  m.panel(0, 1.19, 0.03, 1.42, 1.44, ink);
  m.panel(0, 1.19, 0.032, 1.42, 0.43, sea);
  for (let i = 0; i < 3; i++) {
    const x = (i - 1) * 0.347,
      y = i === 1 ? 2.12 : 1.81,
      z = 0.034 + i * 0.004;
    for (let j = 0; j < 12; j++) {
      const a = (Math.PI * j) / 6,
        b = (Math.PI * (j + 1)) / 6;
      m.face(
        i === 1 ? 0xffd24c : fruit,
        [x, y, z],
        [x + 0.236 * Math.cos(a), y + 0.227 * Math.sin(a), z],
        [x + 0.236 * Math.cos(b), y + 0.227 * Math.sin(b), z],
      );
    }
    m.face(
      leaf,
      [x, y + 0.206, z + 0.002],
      [x + 0.132, y + 0.196, z + 0.002],
      [x + 0.31, y + 0.345, z + 0.002],
      [x + 0.106, y + 0.35, z + 0.002],
    );
  }
  m.face(cream, [-0.31, 1.365, 0.05], [0.31, 1.365, 0.05], [0.62, 1.77, 0.05], [-0.62, 1.77, 0.05]);
  m.panel(0, 1.62, 0.052, 0.996, 0.055, clay);
  m.panel(0, 1.285, 0.054, 0.675, 0.08, brass);
}
function oven(r: Room) {
  const { m } = r,
    x = -2.31;
  r.solid(x, floor, -8.55, 3.12, 0.97, 1.22, walnut);
  m.box(x, top, -8.55, 3.22, 0.11, 1.24, 0xdfb887);
  m.box(x, 1.24, -8.67, 2.96, 1.16, 0.94, clay);
  m.box(x, 2.4, -8.67, 3.04, 0.1, 0.97, cream);
  m.box(x, 2.5, -8.67, 2.67, 0.21, 0.86, red);
  m.box(x, 2.71, -8.67, 1.1, 0.42, 0.64, ink);
  // Radial voussoirs around the hearth. The black inset sits behind the fire.
  const arc = (a: number, rad: number, z: number): [number, number, number] => [
    x + rad * Math.cos(a),
    1.24 + 0.73 * rad * Math.sin(a),
    z,
  ];
  for (let i = 0; i < 17; i++) {
    const a = (i * Math.PI) / 17,
      b = ((i + 1) * Math.PI) / 17;
    m.face(0x391b17, [x, 1.24, -8.19], arc(a, 1.01, -8.19), arc(b, 1.01, -8.19));
    m.face(
      i % 2 ? 0xe59958 : cream,
      arc(a, 1.01, -8.18),
      arc(a, 1.29, -8.18),
      arc(b, 1.29, -8.18),
      arc(b, 1.01, -8.18),
    );
  }
  for (let i = -4; i <= 4; i++) {
    const u = x + i * 0.165,
      h = 0.265 + 0.21 * Math.cos(i * 2.6);
    m.face(0xff6924, [u - 0.082, 1.24, -8.16], [u + 0.082, 1.24, -8.16], [u + 0.06, 1.24 + h, -8.16]);
    m.face(0xffdf62, [u - 0.078, 1.24, -8.15], [u + 0.08, 1.24, -8.15], [u + 0.028, 1.24 + h * 0.68, -8.15]);
  }
  m.panel(x, 0.25, -7.936, 2.76, 0.74, 0x301a17);
  for (let i = 0; i < 11; i++)
    for (let j = 0; j < 3; j++) {
      const u = x + (i - 5) * 0.234 + (j % 2) * 0.077;
      m.box(u, 0.265 + j * 0.233, -7.922, 0.211, 0.212, 0.028, oak);
      m.panel(u, 0.295 + j * 0.233, -7.905, 0.148, 0.15, (i + j) % 3 ? 0xe39951 : 0xffc582);
    }
}

function pie({ m }: Room, x: number, y: number, z: number, kind: number) {
  m.ring(x, y, z, 0.247, 0.028, 0.253, cream, 16);
  m.ring(x, y + 0.028, z, 0.199, 0.048, 0.214, 0xe18a31, 16);
  m.ring(x, y + 0.076, z, 0.188, 0.006, 0.188, red, 16);
  for (let i = 0; i < 8; i++) {
    const a = i * 2.4,
      t = 0.052 + 0.014 * i,
      u = x + t * Math.sin(a),
      v = z + t * Math.cos(a);
    m.ring(u, y + 0.082, v, 0.038, 0.009, 0.036, kind === 1 ? 0xb4301c : 0xffe19b, 7);
    m.ring(u + 0.016, y + 0.091, v, 0.018, 0.011, 0.014, kind === 2 ? 0x372a23 : leaf, 5);
  }
}
function oil({ m }: Room, x: number, y: number, z: number, color: number) {
  m.ring(x, y, z, 0.064, 0.211, 0.064, color);
  m.ring(x, y + 0.211, z, 0.064, 0.048, 0.027, color);
  m.ring(x, y + 0.259, z, 0.027, 0.084, 0.027, color);
  m.ring(x, y + 0.343, z, 0.03, 0.03, 0.03, brass);
  m.ring(x, y + 0.055, z, 0.066, 0.105, 0.066, cream);
  m.ring(x, y + 0.072, z, 0.067, 0.018, 0.067, clay);
}
export function pizza(r: Room) {
  const { m } = r;
  counter(r, red, cream, walnut);
  oven(r);
  r.sign('FORNO A LEGNA', -2.31, 2.205, -8.191, 2.22, 0.18, red, cream);
  r.sign('PIZZERIA', 0.22, 2.18, -9.148, 1.74, 0.43, sea, cream);
  r.solid(2.55, floor, -8.79, 3.05, 0.86, 0.72, sea);
  m.box(2.55, 1.02, -8.79, 3.1, 0.11, 0.74, cream);
  for (const x of [1.18, 3.92]) m.box(x, top, -9.06, 0.095, 1.49, 0.175, walnut);
  for (let j = 0; j < 3; j++) {
    const y = 1.13 + 0.51 * j;
    if (j) m.box(2.55, y - 0.05, -8.81, 2.91, 0.05, 0.36, oak);
    for (let i = -6; i <= 6; i++) oil(r, 2.55 + i * 0.18, y, -8.77, (i + j) % 3 ? 0x4c651e : 0x752423);
  }
  for (let i = -3; i <= 3; i++) pie(r, i * 0.654, top, -6.06, (i + 3) % 3);
  for (const s of [-1, 1]) {
    const x = s * 2.68;
    const z = -3.11;
    r.block(x, floor, z, 1.36, 0.8, 2.45);
    m.ring(x, floor, z, 0.34, 0.085, 0.265, ink);
    m.ring(x, 0.245, z, 0.087, 0.63, 0.087, ink);
    m.box(x, 0.875, z, 1.36, 0.075, 1.34, walnut);
    // Woven checked cloth with a solid border.
    m.box(x, 0.95, z, 1.29, 0.022, 1.27, cream);
    for (let i = -4; i <= 4; i++)
      for (let j = -4; j <= 4; j++)
        if (i % 2 || j % 2)
          m.deck(x + i * 0.135, 0.974, z + j * 0.135, 0.135, 0.135, i % 2 && j % 2 ? red : 0xf09373);
    for (const d of [-1, 1]) {
      const seat = z + d * 0.95;
      for (const dx of [-0.227, 0.227]) {
        m.box(x + dx, floor, seat + d * 0.211, 0.058, 0.922, 0.058, sea);
        m.box(x + dx, floor, seat - d * 0.211, 0.058, 0.435, 0.058, sea);
      }
      m.box(x, 0.595, seat - d * 0.024, 0.53, 0.067, 0.408, oak);
      for (const y of [0.83, 0.977]) m.box(x, y, seat + d * 0.211, 0.4, 0.088, 0.053, sea);
      pie(r, x, 0.974, z + d * 0.365, d === s ? 0 : 2);
    }
    oil(r, x + 0.434, 0.974, z, 0x4d6428);
    pendant(r, x, z, sea);
    m.frame(s * 4.344, z, s < 0 ? 1 : 3);
    citrus(r, s === 1 ? 0xff8428 : 0xe33e24);
    m.frame();
    planter(r, s * 3.68, -5.68);
  }
}
const bindings = [
  0x8b2536, 0xd78427, 0x347e79, 0x284864, 0xe3b66e, 0x92432a, 0x427595, 0x52613f, 0xffe0a9, 0xb34930, 0x31243a,
];

// In a bookcase frame +Z faces the reader. Paint each binding on one solid
// row, with stepped groups of taller and shorter volumes and gilded bands.
function bookcase(r: Room, x: number, z: number, side: number, seed: number) {
  const { m } = r;
  r.block(x, floor, z, side ? 0.46 : 2.34, 2.48, side ? 2.34 : 0.46);
  m.frame(x, z, side);
  m.box(0, floor, -0.174, 2.26, 2.46, 0.07, 0x391f1d);
  for (const dx of [-1.099, 1.099]) m.box(dx, floor, 0, 0.08, 2.44, 0.42, walnut);
  m.box(0, floor, 0, 2.115, 0.22, 0.4, walnut);
  for (let j = 0; j <= 5; j++) {
    const y = 0.38 + 0.435 * j;
    m.box(0, y, 0, 2.116, 0.052, 0.443, oak);
    m.panel(0, y + 0.01, 0.224, 2.09, 0.012, brass);
    if (j === 5) continue;
    for (let k = 0; k < 6; k++) {
      const u = (k - 2.5) * 0.35,
        t = seed * 13 + j * 7 + k * 3,
        h = 0.26 + 0.026 * (t % 5),
        n = 4 + (t % 3),
        w = 0.348 / n;
      m.box(u, y + 0.052, 0.032, 0.349, h, 0.3, cream);
      for (let i = 0; i < n; i++) {
        const v = u + (i - (n - 1) / 2) * w,
          c = bindings[(t + i * (1 + (seed % 3))) % bindings.length];
        m.panel(v, y + 0.052, 0.185, w - 0.002, h, c);
        m.panel(v, y + 0.087, 0.187, w - 0.011, 0.012, brass);
        m.panel(v, y + h - 0.035, 0.187, w * 0.7, 0.043, c === cream || c === 0xffe0a9 ? ink : cream);
      }
    }
  }
  m.box(0, 2.607, 0, 2.34, 0.078, 0.46, walnut);
  m.frame();
}
function stack({ m }: Room, x: number, y: number, z: number, count: number, seed: number) {
  for (let i = 0; i < count; i++) {
    const u = x + 0.017 * Math.sin(i * 5),
      v = z + 0.013 * Math.cos(i * 2),
      c = bindings[(seed + i * 2) % bindings.length],
      base = y + 0.063 * i;
    m.box(u, base, v, 0.305, 0.063, 0.386, c);
    m.box(u - 0.01, base + 0.009, v, 0.289, 0.044, 0.39, cream);
    m.panel(u, base + 0.01, v + 0.197, 0.307, 0.044, c);
    m.panel(u, base + 0.021, v + 0.199, 0.16, 0.02, brass);
    if (i === count - 1) {
      m.deck(u, base + 0.065, v + 0.101, 0.237, 0.079, cream);
      m.deck(u, base + 0.067, v + 0.101, 0.156, 0.023, ink);
      m.deck(u, base + 0.065, v - 0.06, 0.102, 0.11, brass);
    }
  }
}
function readingLamp({ m }: Room, x: number, z: number) {
  m.ring(x, top, z, 0.147, 0.036, 0.114, brass);
  m.ring(x, top + 0.036, z, 0.032, 0.327, 0.032, brass);
  m.box(x, top + 0.363, z, 0.51, 0.029, 0.223, 0xffdd81);
  m.box(x, top + 0.392, z, 0.524, 0.107, 0.237, sea);
  m.box(x, top + 0.499, z, 0.455, 0.043, 0.191, sea);
  m.ring(x, top + 0.542, z, 0.04, 0.046, 0.024, brass);
}
export function books(r: Room) {
  const { m } = r;
  counter(r, ink, brass, oak);
  for (let i = 0; i < 3; i++) {
    const x = (i - 1) * 2.4;
    bookcase(r, x, -8.91, 0, i);
    r.sign(['VIAGGI', 'LIBRERIA', 'ROMANZI'][i], x, 2.43, -8.647, 1.57, 0.31, ink, cream);
  }
  for (const s of [-1, 1]) {
    for (let i = 0; i < 3; i++) bookcase(r, s * 4.1, -2.06 - i * 2.48, s < 0 ? 1 : 3, 4 + i + s);
    readingLamp(r, s * 2.27, -6.14);
    for (let i = 0; i < 3; i++) stack(r, s * (0.81 + i * 0.409), top, -6.02, 3 + i, 3 + i + s);
    const x = s * 2.45,
      z = -3.02;
    r.solid(x, floor, z, 1.21, 0.715, 2.21, walnut);
    m.box(x, 0.875, z, 1.31, 0.085, 2.31, oak);
    m.box(x, 0.96, z, 0.499, 0.235, 2.23, ink);
    for (let j = -2; j <= 2; j++) {
      for (const d of [-1, 1])
        stack(r, x + d * 0.448, 0.96, z + j * 0.44, 1 + Math.abs((j + s * d) % 3), 5 + j * 2 + s);
      stack(r, x, 1.195, z + j * 0.44, 2 + ((j + 2) % 2), 5 + j + s);
    }
    pendant(r, x, z, brass);
  }
  // Open atlas on the desk: map across two pages with a ribbon bookmark.
  m.box(0, top, -6.07, 1.04, 0.026, 0.673, 0x772331);
  for (const s of [-1, 1]) {
    m.box(s * 0.247, top + 0.026, -6.07, 0.487, 0.057, 0.635, cream);
    m.deck(s * 0.248, top + 0.085, -6.1, 0.43, 0.466, 0x76bcbc);
    for (let i = 0; i < 9; i++) {
      const w = 0.19 + 0.1 * Math.sin(i * 1.29 + s);
      m.deck(s * (0.46 - w / 2), top + 0.087, -6.3 + i * 0.05, w, 0.05, 0xe8c978);
    }
    for (let i = 0; i < 3; i++)
      m.deck(s * 0.23, top + 0.088, -5.821 + i * 0.019, 0.26 - i * 0.047, 0.009, walnut);
  }
  m.deck(0, top + 0.085, -6.039, 0.023, 0.69, red);
}
