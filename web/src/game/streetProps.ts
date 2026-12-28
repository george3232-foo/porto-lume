import { Studio, type Pt, accents, brass, ink, milk, walnut, shade } from './streetArt';
import { lamp, livery, tile } from './shopAtlas';

// The active frame is at the foot of the fixture; +Z faces the pavement.
const base = 0.12,
  plaster = 0xf9e7bf,
  iron = 0x164957,
  deep = 0x133443,
  gold = 0xe7ad49,
  clay = 0x944339;
const sides = [-1, 1];
function fabric(m: Studio, width: number, col: number, back: number, front: number, y: number, rise: number) {
  const stripes = Math.ceil(width / 0.34) | 1;
  for (let i = 0; i < stripes; i++) {
    const x = (i / stripes - 0.5) * width,
      r = x + width / stripes,
      c = i % 2 ? milk : col;
    const a: Pt = [x, y, front],
      b: Pt = [r, y, front],
      p: Pt = [r, y + rise, back],
      q: Pt = [x, y + rise, back];
    m.face(c, a, b, p, q);
    m.face(c, q, p, b, a);
    m.panel((x + r) / 2, y - 0.165, front, r - x, 0.165, c);
    m.face(c, [x, y - 0.165, front], [(x + r) / 2, y - 0.245, front], [r, y - 0.165, front]);
  }
  for (const s of sides)
    m.rod(
      [s * (width / 2 - 0.08), y - 0.015, back],
      [s * (width / 2 - 0.08), y - 0.015, front],
      0.024,
      iron,
      4,
    );
}
function badge(m: Studio, x: number, z: number, y: number, id: number) {
  m.box(x, y + 0.92, z + 0.64, 0.077, 0.086, 1.36, deep);
  m.rod([x, y + 0.92, z + 1.09], [x, y + 0.63, z], 0.03, iron, 4);
  m.box(x, y + 0.72, z + 0.75, 0.065, 0.24, 0.064, gold);
  m.box(x, y, z + 0.75, 0.092, 0.77, 0.77, brass);
  for (const s of sides)
    m.side(s, x + s * 0.052, y + 0.018, z + 0.75, 0.735, 0.735, 0xffffff, tile(id, 'round'));
}
function bulbs(m: Studio, width: number, y: number, z: number) {
  const point = (i: number): Pt => [((i - 3) * width) / 6, y + 0.034 * (i - 3) ** 2, z];
  for (let k = 0; k < 6; k++) {
    const p = point(k),
      q = point(k + 1);
    m.rod(p, q, 0.014, ink, 3);
    if (k) {
      m.box(p[0], p[1] - 0.09, z, 0.05, 0.093, 0.05, ink);
      m.ring(p[0], p[1] - 0.198, z, 0.061, 0.114, 0.038, 0xffbb55, 5);
      m.plaque(p[0], p[1] - 0.17, z + 0.055, 0.071, 0.074, lamp);
    }
  }
}
function bloom(m: Studio, x: number, y: number, z: number, seed: number) {
  const tone = [0xfa503d, 0xff9fb0, 0xffdb45, 0xf0794d][seed % 4];
  for (let i = -2; i <= 2; i++) {
    const u = x + i * 0.218,
      v = y + 0.085 * (i % 2 ? 1 : 0);
    m.oval(u, v, z, 0.21, 0.21, 0.18, i % 2 ? 0x4d8443 : 0x79a844, 5, i);
    m.oval(u, v + 0.107, z + 0.088, 0.106, 0.105, 0.106, i % 3 ? tone : milk, 4);
  }
}
export function flowers(m: Studio, seed: number, y = base) {
  m.box(0, y, 0, 1.27, 0.37, 0.51, clay);
  m.box(0, y + 0.37, 0, 1.39, 0.1, 0.61, 0xd97347);
  m.box(0, y + 0.065, 0, 1.32, 0.045, 0.55, milk);
  m.deck(0, y + 0.474, 0, 1.28, 0.52, walnut);
  bloom(m, 0, y + 0.52, 0, seed);
}
export function shopWindow(m: Studio, id: number, w: number, seed: number) {
  const c = livery[id],
    a = w * 0.5;
  // A recessed painted display; stone plinth wraps the former shutter sill.
  m.box(0, base, 0.116, w, 0.92, 0.234, c);
  m.box(0, 0.31, 0.184, w + 0.05, 0.105, 0.196, plaster);
  m.box(0, 0.415, 0.142, w - 0.12, 2.37, 0.214, deep);
  m.plaque(0, 0.46, 0.257, w - 0.3, 2.25, tile(id, 'store'));
  m.box(0, 0.414, 0.195, w, 0.066, 0.28, gold);
  for (const s of sides) {
    m.box(s * (a - 0.095), base, 0.154, 0.187, 2.97, 0.308, c);
    m.box(s * (a - 0.102), 0.23, 0.318, 0.052, 2.48, 0.022, gold);
    m.box(s * (a - 0.116), 2.716, 0.173, 0.253, 0.138, 0.372, plaster);
  }
  m.box(0, 2.78, 0.11, w, 0.32, 0.22, c);
  m.box(0, 3.1, 0.135, w + 0.08, 0.69, 0.27, plaster);
  m.plaque(0, 3.15, 0.281, w - 0.06, 0.59, tile(id, 'sign'));
  m.box(0, 3.79, 0.14, w + 0.17, 0.074, 0.33, c);
  if (seed % 4 !== 0) fabric(m, w + 0.03, seed % 3 ? c : accents[seed % 8], 0.21, 1.51, 2.61, 0.48);
  else {
    m.box(0, 2.96, 0.49, w, 0.115, 1, c);
    m.box(0, 2.89, 0.955, w, 0.07, 0.08, gold);
  }
  if (seed % 3 === 0) badge(m, a - 0.11, 0.265, 2.84, id);
  if (seed % 4 === 1) {
    m.box(0, 2.52, 1.39, w - 0.1, 0.096, 0.061, iron);
    bulbs(m, w - 0.22, 2.23, 1.39);
  }
  if (id === 1 || id === 0 || id === 12) {
    m.box(0, 0.44, 0.414, 1.38, 0.245, 0.36, walnut);
    bloom(m, 0, 0.707, 0.431, id);
  } else if (seed % 2 === 1) {
    m.box(-a + 0.43, 0.53, 0.308, 0.49, 0.875, 0.08, walnut);
    m.plaque(-a + 0.43, 0.57, 0.355, 0.417, 0.802, tile(id, 'menu'));
  }
}
export function windowBox(m: Studio, seed: number) {
  for (const s of sides) m.box(s * 0.45, 4.39, 0.108, 0.08, 0.34, 0.245, iron);
  m.box(0, 4.56, 0.24, 1.39, 0.31, 0.35, clay);
  m.box(0, 4.813, 0.24, 1.45, 0.085, 0.41, 0xe8784d);
  bloom(m, 0, 4.935, 0.29, seed);
}
export function vine(m: Studio, seed: number) {
  m.ring(0, base, 0.355, 0.177, 0.46, 0.267, clay);
  m.ring(0, 0.58, 0.355, 0.28, 0.081, 0.28, 0xd77651);
  m.ring(0, 0.661, 0.355, 0.242, 0.009, 0.242, walnut);
  for (const s of sides) {
    m.box(0.167 * s, 0.371, 0.139, 0.026, 3.137, 0.04, iron);
    for (const y of [0.84, 2.85, 3.32]) m.box(0.167 * s, y, 0.072, 0.05, 0.055, 0.169, iron);
  }
  m.rod([0, 0.655, 0.34], [0, 1.124, 0.167], 0.042, walnut, 4);
  const petals = [0xe65650, 0xe392a4, 0xc9344e, 0xffcf3e][seed % 4];
  for (let i = 0; i < 11; i++) {
    const x = Math.sin(i * 2.43 + seed) * 0.113,
      y = 1.014 + i * 0.231;
    if (i % 2 === 0) m.box(0, y, 0.146, 0.351, 0.025, 0.031, iron);
    m.oval(x, y, 0.207, 0.225, 0.263, 0.154, i % 2 ? 0x51843d : 0x4a7648, 5, i);
    if (i % 3 !== 0) m.oval(x + 0.071, y + 0.059, 0.301, 0.103, 0.107, 0.093, petals, 5, i);
  }
}
export function arcade(m: Studio, id: number, seed: number) {
  // The front of the gallery pier is the attachment plane.
  m.box(0, 0.885, 0.032, 0.446, 1.04, 0.064, iron);
  m.plaque(0, 0.935, 0.073, 0.413, 0.935, tile(id, 'poster'));
  if (seed % 2) badge(m, 0, 0, 2.76, id);
  else {
    for (const y of [2.76, 3.68]) m.box(0, y, 0.45, 0.065, 0.063, 0.91, brass);
    for (const s of sides) m.side(s, s * 0.019, 2.821, 0.54, 0.66, 0.86, 0xffffff, tile(id, 'poster'));
  }
}
export function tree(m: Studio, seed: number) {
  const h = 3.61 + (seed % 6) * 0.24,
    lean = seed % 2 ? 0.36 : -0.27;
  const foliage = [0x578739, 0x639d62, 0x478554, 0x759d42, 0x428669][seed % 5];
  m.ring(0, base, 0, 0.75, 0.32, 0.835, seed % 2 ? plaster : clay, 9);
  m.ring(0, 0.44, 0, 0.855, 0.096, 0.855, plaster, 9);
  m.ring(0, 0.536, 0, 0.723, 0.012, 0.723, walnut, 9);
  m.rod([0, 0.547, 0], [lean, h - 0.61, 0], 0.202, walnut, 7, 0.108);
  for (const s of sides) {
    m.rod([lean * 0.66, 2.19, 0], [s * 1.11, h + 0.12, s * 0.12], 0.116, 0x684131, 6, 0.064);
    m.oval(
      s * 0.963,
      h + 0.21 * s,
      s * 0.182,
      1.36,
      1.06 + (s < 0 ? 0.27 : 0),
      1.32,
      shade(foliage, s < 0 ? 0.79 : 1.08),
      7,
      seed % 5,
    );
    for (let k = 0; k < 3; k++)
      m.oval(s * (0.56 - k * 0.11), 0.648, k * 0.32 - 0.32, 0.26, 0.195, 0.241, 0x769438, 5, k);
  }
  m.oval(lean, h + 0.64, 0, 1.66, 1.43, 1.53, shade(foliage, 1.27), 8);
  m.oval(-0.37, h - 0.21, 0.81, 1.03, 0.82, 0.88, foliage, 6);
  if (seed % 3 === 0)
    for (let k = 0; k < 8; k++)
      m.oval(
        1.46 * Math.cos(k * 2.3),
        h + 0.26 * (k % 4) - 0.42,
        1.2 * Math.sin(k * 2.3),
        0.132,
        0.159,
        0.13,
        0xff9923,
        5,
      );
}
export function bench(m: Studio) {
  for (const s of sides) {
    m.box(s * 0.813, base, 0, 0.106, 0.42, 0.516, iron);
    m.box(s * 0.813, 0.53, -0.212, 0.096, 0.641, 0.075, iron);
    m.box(s * 0.813, 0.51, 0.192, 0.065, 0.315, 0.069, iron);
    m.box(s * 0.813, 0.815, 0, 0.084, 0.053, 0.495, iron);
  }
  for (let j = 0; j < 3; j++) {
    m.box(0, 0.54, (j - 1) * 0.172, 1.93, 0.09, 0.151, 0xb4693d);
    m.box(0, 0.702 + j * 0.165, -0.253, 1.93, 0.139, 0.079, 0x995032);
  }
}
export function coffee(m: Studio, seed: number) {
  const c = accents[seed % 8];
  m.ring(0, base, 0, 0.32, 0.059, 0.25, iron);
  m.ring(0, 0.179, 0, 0.051, 0.715, 0.046, iron);
  m.ring(0, 0.88, 0, 0.482, 0.061, 0.482, walnut, 12);
  m.ring(0, 0.941, 0, 0.471, 0.03, 0.471, milk, 12);
  for (const s of sides) {
    for (const k of sides) {
      m.box(s * 0.852, base, k * 0.18, 0.045, 0.451, 0.045, iron);
      m.box(s * 1.18, base, k * 0.18, 0.044, 1, 0.044, iron);
    }
    m.box(s * 1.021, 0.559, 0, 0.431, 0.071, 0.447, c);
    for (let k = 0; k < 2; k++) m.box(s * 1.18, 0.86 + k * 0.15, 0, 0.054, 0.114, 0.441, c);
    m.ring(s * 0.27, 0.971, 0.093 * s, 0.117, 0.015, 0.13, milk);
    m.ring(s * 0.27, 0.986, 0.093 * s, 0.065, 0.115, 0.089, c);
    m.ring(s * 0.27, 1.101, 0.093 * s, 0.068, 0.003, 0.068, walnut);
  }
  if (seed % 3) {
    m.ring(0, 0.971, 0, 0.036, 1.948, 0.034, walnut);
    for (let i = 0; i < 10; i++) {
      const tip: Pt = [0, 2.937, 0],
        edge = (k: number, y: number): Pt => [
          1.52 * Math.sin((k * Math.PI) / 5),
          y,
          1.52 * Math.cos((k * Math.PI) / 5),
        ];
      const a = edge(i, 2.418),
        b = edge(i + 1, 2.418),
        col = i % 2 ? c : milk;
      m.face(col, a, b, tip);
      m.face(col, b, a, tip);
      m.face(col, edge(i, 2.25), edge(i + 1, 2.25), b, a);
    }
    m.ring(0, 2.917, 0, 0.057, 0.11, 0.03, gold);
  } else {
    m.ring(0, 0.971, 0, 0.086, 0.21, 0.064, iron);
    m.oval(0, 1.23, 0, 0.122, 0.13, 0.128, c);
  }
}
export function stand(m: Studio, id: number, kiosk: boolean) {
  const c = livery[id];
  if (kiosk) {
    m.box(0, base, -0.778, 2.7, 2.56, 0.19, c);
    for (const s of sides) {
      m.box(s * 1.303, base, -0.05, 0.109, 2.58, 1.64, c);
      m.side(s, s * 1.363, 0.267, -0.274, 0.975, 1.91, 0xffffff, tile(id, 'poster'));
      m.box(s * 1.301, base, 0.711, 0.145, 2.58, 0.154, gold);
      m.box(s * 1.295, base, -0.751, 0.151, 2.58, 0.156, iron);
      m.plaque(s * 0.616, 0.47, -0.671, 1.223, 2.09, tile(id, 'store'));
    }
    m.box(0, 2.686, 0, 2.967, 0.165, 1.996, iron);
    m.box(0, 2.851, 0, 2.796, 0.167, 1.82, c);
    m.box(0, 2.676, 0.86, 2.659, 0.535, 0.21, gold);
    m.plaque(0, 2.7, 0.972, 2.61, 0.49, tile(id, 'sign'));
    fabric(m, 2.683, c, 0.85, 1.36, 2.49, 0.179);
    for (let i = -1; i <= 1; i++)
      m.face(
        0xffffff,
        [-i * 0.811 + 0.353, 0.48, -0.883],
        [-i * 0.811 - 0.353, 0.48, -0.883],
        [-i * 0.811 - 0.353, 1.9, -0.883],
        [-i * 0.811 + 0.353, 1.9, -0.883],
        tile((id + i + 16) % 16, 'poster'),
      );
  } else {
    for (const s of sides) {
      m.box(s * 1.14, base, 0.36, 0.079, 2.45, 0.079, walnut);
      m.rod([s * 1.14, 2.877, -0.76], [s * 1.14, 2.35, 1.05], 0.041, walnut, 4);
    }
    m.box(0, 2.824, -0.76, 2.69, 0.085, 0.081, walnut);
    m.box(0, 2.353, 0.78, 2.71, 0.099, 0.09, walnut);
    fabric(m, 2.852, c, -0.791, 1.068, 2.371, 0.549);
    m.box(0, 2.112, 1.068, 1.776, 0.354, 0.076, milk);
    m.plaque(0, 2.129, 1.114, 1.734, 0.321, tile(id, 'sign'));
    for (const s of sides) m.rod([s * 1.14, 2.104, 0.36], [s * 1.14, 2.366, 1.061], 0.037, walnut);
  }
  m.box(0, base, 0.482, 2.398, 0.825, 0.73, kiosk ? c : walnut);
  m.box(0, 0.945, 0.49, 2.512, 0.089, 0.844, plaster);
  for (let i = -3; i <= 3; i++) {
    m.panel(i * 0.326, 0.19, 0.856, 0.299, 0.665, i % 2 === 0 ? c : shade(c, 1.14));
    m.panel(i * 0.326, 0.73, 0.861, 0.297, 0.054, gold);
  }
  m.plaque(0, 0.268, 0.868, 1.759, 0.356, tile(id, 'sign'));
  for (let i = -1; i <= 1; i++) {
    const x = i * 0.786;
    m.box(x, 1.034, 0.475, 0.751, 0.109, 0.646, 0xb66a42);
    for (let k = -1; k <= 1; k++) {
      if (kiosk) {
        m.box(
          x + 0.204 * k,
          1.143,
          0.567,
          0.189,
          0.227 + (k + 1) * 0.058,
          0.153,
          accents[(i + k + id + 8) % 8],
        );
        m.plaque(x + 0.204 * k, 1.154, 0.65, 0.169, 0.209, tile((id + i + k + 16) % 16, 'poster'));
      } else {
        for (let j = 0; j < 2; j++) {
          const col = id === 3 ? 0xde863a : [0xef4d2b, 0xffb42e, 0x89ba3d][i + 1];
          m.oval(x + 0.217 * k, 1.264, 0.321 + j * 0.282, 0.12, 0.128, id === 3 ? 0.19 : 0.132, col, 5, k);
        }
      }
    }
    m.box(x, 1.143, 0.78, 0.738, 0.099, 0.045, walnut);
    m.panel(x, 1.148, 0.806, 0.231, 0.083, milk);
  }
}
export function bike(m: Studio, seed: number) {
  const c = accents[seed % 8];
  for (const s of sides) {
    const x = s * 0.56;
    for (let k = 0; k < 12; k++) {
      const pt = (j: number, r: number, z: number): Pt => [
        x + r * Math.cos((j * Math.PI) / 6),
        base + 0.34 + r * Math.sin((j * Math.PI) / 6),
        z,
      ];
      for (const t of sides) {
        const a = t === 1 ? k : k + 1,
          b = 2 * k + 1 - a;
        m.face(
          ink,
          pt(a, 0.34, t * 0.025),
          pt(b, 0.34, t * 0.025),
          pt(b, 0.29, t * 0.025),
          pt(a, 0.29, t * 0.025),
        );
        m.face(
          ink,
          pt(a, 0.34, -t * 0.025),
          pt(b, 0.34, -t * 0.025),
          pt(b, 0.34, t * 0.025),
          pt(a, 0.34, t * 0.025),
        );
        if (k % 2 === 0) m.face(0xc6c3b3, pt(a, 0.29, 0), pt(a + 0.23 * t, 0.29, 0), [x, 0.46, 0]);
      }
    }
  }
  const joint: Pt = [-0.094, 0.405, 0],
    bar: Pt = [0.388, 0.935, 0],
    seat: Pt = [-0.261, 0.941, 0],
    rear: Pt = [-0.56, 0.46, 0];
  for (const [a, b] of [
    [joint, bar],
    [bar, seat],
    [seat, joint],
    [rear, joint],
    [rear, seat],
  ])
    m.rod(a, b, 0.031, c, 4);
  m.rod([0.56, 0.46, 0], [0.326, 1.173, 0], 0.029, iron, 4);
  m.rod(joint, [-0.15, base, 0.19], 0.021, iron, 4);
  m.box(0.326, 1.16, 0, 0.054, 0.052, 0.488, ink);
  m.box(-0.259, 0.94, 0, 0.246, 0.078, 0.155, ink);
  m.box(0.591, 0.861, 0, 0.32, 0.196, 0.313, 0xc69049);
  m.box(0.591, 1.057, 0, 0.336, 0.051, 0.336, walnut);
}
