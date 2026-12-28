import * as T from 'three';
import { Studio, ink, brass, milk, batch, finish, shade, type Pt } from './streetArt';
import { type Motor } from './life';

// Local -Z points along the lane. All models have a 2.68 m wheelbase and
// occupy the same collision envelope; neither paint nor trim affects driving.
const paints = [
  0xdc503b, 0xe6a735, 0x138f91, 0x476f9b, 0xffefd0, 0x7ba768, 0x913e53, 0x63bfc6, 0x326692, 0xf28c42, 0xf3e9ce,
  0x0d7073,
];
const rubber = 0x192129,
  silver = 0xb8c9c9,
  white = 0xfff5d4;
export function carStyle(id: number) {
  if (id >= 25 && id < 1200 && id % 7 === 0) return 12;
  return (id * 7 + Math.floor(id / 12) * 3) % 12;
}
export function coachwork(m: Studio, index: number) {
  const taxi = index === 12,
    kind = taxi ? 1 : index % 4,
    compact = kind === 0,
    saloon = kind === 1,
    estate = kind === 2,
    van = kind === 3;
  const color = taxi ? 0xffb424 : paints[index],
    highlight = shade(color, 1.28),
    dark = shade(color, 0.63);
  const high = van ? 1.93 : estate ? 1.57 : compact ? 1.5 : 1.392;
  const front = van ? -1.6 : -1.32,
    screen = van ? -1.03 : compact ? -0.65 : -0.57,
    back = saloon ? 1.43 : 1.88,
    roof = saloon ? 0.78 : compact ? 1.25 : van ? 1.74 : 1.57;
  const belt = van ? 0.98 : 0.912;
  m.loft([
    [0.185, 0.72, -1.88, 1.89, 0.18, rubber],
    [0.29, 0.836, -2, 2, 0.19, rubber],
    [0.49, 0.877, -2.032, 2.032, 0.197, dark],
    [0.61, 0.884, -2.035, 2.034, 0.19, color],
    [0.795, 0.89, -1.956, 1.945, 0.176, color],
    [belt, 0.826, front - 0.036, back + 0.026, 0.13, highlight],
  ]);
  m.loft([
    [belt - 0.007, 0.826, front, back, 0.118, ink],
    [belt + 0.046, 0.811, front + 0.034, back - 0.014, 0.115, rubber],
    [high - 0.091, 0.689, screen, roof, 0.106, 0x2a485b],
    [high - 0.044, 0.706, screen - 0.012, roof + 0.024, 0.146, color],
    [high, 0.629, screen + 0.05, roof - 0.036, 0.17, compact || taxi ? milk : highlight],
  ]);
  // Windscreen: sun strip, reflected skyline, two wipers and both pillars.
  const pane = (u: number, v: number, depth = 0): Pt => [
    u * (0.695 - 0.116 * v),
    belt + 0.048 + (high - belt - 0.137) * v,
    front + 0.024 + (screen - front - 0.037) * v - depth,
  ];
  m.face(0x47738a, pane(1, 0), pane(-1, 0), pane(-1, 0.94), pane(1, 0.94));
  m.face(
    0x99c6ce,
    pane(-0.88, 0.15, 0.009),
    pane(-1, 0.15, 0.009),
    pane(-1, 0.9, 0.009),
    pane(-0.22, 0.9, 0.009),
  );
  m.face(0x6797a9, pane(0.95, 0.35, 0.009), pane(-0.15, 0.85, 0.009), pane(0.9, 0.85, 0.009));
  for (const s of [-1, 1]) {
    const side = (u: number, v: number): Pt => [
      s * (0.818 - 0.122 * v),
      belt + 0.045 + v * (high - belt - 0.135),
      u,
    ];
    const glass = (a: number, b: number, d: number, e: number, col: number) => {
      const p = [side(a, 0.03), side(b, 0.03), side(d, 0.94), side(e, 0.94)];
      if (s === 1) p.reverse();
      m.face(col, p[0], p[1], p[2], p[3]);
    };
    const pillar = van ? -0.18 : compact ? 0.29 : 0.093;
    glass(front + 0.185, pillar - 0.039, pillar - 0.04, screen + 0.1, 0x41677b);
    glass(pillar + 0.03, back - 0.17, roof - 0.095, pillar + 0.025, van ? color : 0x34566c);
    m.rod(pane(s, 0), pane(s, 1), 0.043, color, 5);
    m.rod(side(pillar, 0), side(pillar, 1), 0.035, ink, 4);
    m.rod(side(back - 0.13, 0), side(roof - 0.09, 1), compact ? 0.095 : 0.066, color, 5);
    m.rod(side(front + 0.12, 0), side(back - 0.125, 0), 0.019, silver, 4);
    m.rod(side(screen + 0.084, 0.76), side(pillar - 0.04, 0.76), 0.012, 0xa6c5c6, 4);
    m.rod(pane(0.2 + s * 0.42, 0.07), pane(-0.24 + s * 0.42, 0.117), 0.015, rubber, 4);
    // A coach stripe, door cuts, rocker, chrome pulls and sculpted wheel brows.
    m.side(s, s * 0.893, 0.548, 0, 3.48, 0.045, dark);
    m.side(s, s * 0.893, 0.76, 0, 3.5, 0.025, highlight);
    m.side(s, s * 0.889, 0.292, 0, 1.84, 0.066, rubber);
    m.side(s, s * 0.892, 0.36, pillar, 0.014, 0.432, dark);
    m.box(s * 0.887, 0.766, pillar - 0.175, 0.044, 0.044, 0.194, silver);
    if (!compact) m.box(s * 0.89, 0.766, 1.017, 0.043, 0.042, 0.17, silver);
    m.box(s * 0.85, belt + 0.027, front + 0.41, 0.18, 0.106, 0.185, ink);
    m.box(s * 0.864, belt + 0.063, front + 0.397, 0.156, 0.086, 0.17, color);
    if (estate)
      m.rod([s * 0.51, high + 0.05, screen + 0.09], [s * 0.51, high + 0.05, roof - 0.1], 0.051, rubber, 5);
    if (van) {
      m.box(s * 0.754, 1.006, 0.803, 0.132, 0.798, 1.76, color);
      m.side(s, s * 0.824, 1.14, 0.81, 1.66, 0.398, white);
      for (let k = 0; k < 3; k++)
        m.side(s, s * 0.829, 1.22, 0.3 + k * 0.227, 0.14, 0.235, [0xe55637, brass, 0x197e74][k]);
      for (let k = 0; k < 3; k++) m.side(s, s * 0.829, 1.22 + k * 0.096, 1.068, 0.57 - k * 0.108, 0.038, ink);
    }
    for (const rear of [-1, 1]) {
      const z = rear * 1.34;
      const pt = (i: number, r: number): Pt => [
        s * 0.897,
        0.327 + r * Math.sin((i * Math.PI) / 9),
        z + r * Math.cos((i * Math.PI) / 9),
      ];
      for (let i = 0; i < 9; i++) {
        const a = s > 0 ? i + 1 : i,
          b = s > 0 ? i : i + 1;
        m.face(0x161e26, pt(a, 0.368), pt(b, 0.368), [s * 0.897, 0.327, z]);
        m.face(dark, pt(a, 0.401), pt(b, 0.401), pt(b, 0.365), pt(a, 0.365));
      }
    }
    if (taxi) {
      m.side(s, s * 0.895, 0.588, 0, 3.47, 0.145, rubber);
      for (let j = 0; j < 18; j++)
        m.side(s, s * 0.897, 0.588 + (j % 2) * 0.07, j * 0.182 - 1.54, 0.096, 0.071, milk);
    }
    m.box(s * 0.599, 0.619, -2.018, 0.411, 0.185, 0.066, ink);
    m.box(s * 0.756, 0.646, -2.05, 0.072, 0.109, 0.026, brass);
    m.box(s * 0.632, 0.583, 2.003, 0.376, 0.226, 0.082, 0x6e2631);
    m.box(s * 0.726, 0.648, 2.043, 0.094, 0.066, 0.018, 0xff9a30);
    m.box(s * 0.604, 0.356, 2.012, 0.24, 0.061, 0.067, 0xde3926);
  }
  for (const side of [-1, 1]) {
    m.box(0, 0.356, 2.007 * side, 1.615, 0.115, 0.092, ink);
    m.box(0, 0.446, 2.03 * side, 1.54, 0.04, 0.05, silver);
    m.box(0, 0.436, 2.061 * side, 0.467, 0.139, 0.028, milk);
    m.box(0.2, 0.441, 2.065 * side, 0.044, 0.126, 0.03, 0x2d6caa);
    for (let i = -3; i <= 2; i++) m.box(0.047 * i, 0.479, 2.068 * side, 0.028, 0.056, 0.023, ink);
  }
  m.box(0, 0.594, -2.032, 0.762, 0.219, 0.043, rubber);
  for (let i = 0; i < 3; i++) m.box(0, 0.614 + i * 0.07, -2.052, 0.714, 0.017, 0.023, silver);
  m.box(0, 0.644, -2.073, 0.13, 0.097, 0.014, brass);
  m.box(0, 0.714, 2.023, 0.14, 0.072, 0.042, silver);
  if (taxi) {
    m.box(0, high, 0.08, 0.57, 0.136, 0.21, rubber);
    m.box(0, high + 0.048, 0.08, 0.491, 0.127, 0.222, 0xffed9b);
    // Letter both sides of the roof lamp, readable without another texture.
    for (const dir of [1, -1]) {
      const letters = ['111010010010010', '010101111101101', '101101010101101', '111010010010111'];
      letters.forEach((rows, k) => {
        for (let j = 0; j < 15; j++)
          if (rows[j] === '1')
            m.box(
              dir * ((k - 1.5) * 0.105 + ((j % 3) - 1) * 0.024),
              high + 0.062 + (4 - Math.floor(j / 3)) * 0.021,
              0.08 + dir * 0.123,
              0.025,
              0.022,
              0.006,
              ink,
            );
      });
    }
  }
}
export function coaches(scene: T.Scene) {
  const m = new Studio(),
    mat = new T.MeshLambertMaterial({ vertexColors: true });
  const bodies = Array.from({ length: 13 }, (_, i) => {
    coachwork(m, i);
    return batch(
      scene,
      ['Fiocco', 'Salina', 'Riviera', 'Postale'][i % 4] + (i === 12 ? ' · Taxi' : ' · ' + i),
      m.mesh(mat),
      104,
    );
  });
  return {
    reset() {
      for (const b of bodies) b.count = 0;
    },
    draw(c: Motor, matrix: T.Matrix4) {
      const b = bodies[carStyle(c.id)];
      if (b.count >= b.instanceMatrix.count) throw Error('Coach capacity exceeded');
      b.setMatrixAt(b.count++, matrix);
    },
    finish() {
      for (const b of bodies) finish(b);
    },
  };
}
