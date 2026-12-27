import * as T from 'three';
import type { Climate } from './skyState';
import type { StreetsWorld } from './spatial';
import type { Masonry } from './cityMesh';
import type { Tile } from './cityPaint';

const white = 0xfff4da,
  red = 0xdd4833,
  gold = 0xffb338,
  petrol = 0x173a51,
  teal = 0x14666a,
  metal = 0x81929b;
export function airfield(
  w: StreetsWorld,
  root: T.Group,
  m: Masonry,
  paint: T.Material,
  signs: T.Material,
  lamps: T.Material,
) {
  const b = m.box.bind(m),
    d = m.deck.bind(m),
    ring = m.ring.bind(m);
  function flush(name: string, mat = paint) {
    const mesh = m.mesh(mat);
    mesh.name = name;
    root.add(mesh);
    return mesh;
  }
  // Parallel taxiway, three turnoffs, two thresholds and touchdown bars.
  d(994, 0.036, -550, 380, 36, 0x484e5a);
  d(994, 0.029, -485, 362, 19, 0x686e75);
  d(994, 0.045, -415.5, 380, 123, 0xa59f94);
  for (const x of [822, 994, 1166]) {
    d(x, 0.025, -515, 19, 61, 0x686e75);
    d(x, 0.059, -497, 0.25, 78, gold);
    for (let i = -7; i <= 7; i++) d(x + i, 0.06, -519, 0.62, 0.6, gold);
    d(x, 0.06, -520.2, 15, 0.4, gold);
  }
  d(994, 0.057, -485, 344, 0.26, gold);
  for (let i = 0; i < 38; i++) d(809 + i * 10, 0.051, -415.5, 0.042, 123, 0x837f79);
  for (let i = 0; i < 12; i++) d(994, 0.053, -470 + i * 10, 380, 0.045, 0x837f79);
  for (let x = 871; x < 1130; x += 14) d(x, 0.057, -550, 7, 0.5, white);
  for (const s of [-1, 1]) {
    d(994, 0.057, -550 + s * 17, 377, 0.34, white);
    for (let i = 0; i < 10; i++) d(994 + 176 * s, 0.057, -564.4 + i * 3.2, 16, 1.56, white);
    for (const v of [-1, 1]) {
      d(994 + 135 * s, 0.057, -550 + v * 9, 16, 3.3, white);
      for (let i = 0; i < 3; i++) d(994 + 108 * s, 0.057, -550 + v * (7 + i * 1.9), 9, 0.88, white);
    }
  }
  // West threshold reads 09 looking east, opposite end 27.
  const digits = ['1111110', '1111011', '1101101', '1110000'];
  for (let i = 0; i < 4; i++) {
    m.frame(i < 2 ? 838 : 1150, -550, i < 2 ? 3 : 1);
    const x = i % 2 ? 3.1 : -3.1;
    for (const [j, [u, v]] of [
      [0, -5],
      [2, -2.5],
      [2, 2.5],
      [0, 5],
      [-2, 2.5],
      [-2, -2.5],
      [0, 0],
    ].entries())
      if (digits[i][j] === '1') d(x + u, 0.065, v, u ? 1.05 : 5.05, u ? 4.02 : 1, white);
  }
  m.frame();
  for (const x of [848, 913, 984, 1055, 1125]) {
    d(x, 0.063, -447, 0.3, 76, gold);
    d(x, 0.063, -409, 6, 0.31, gold);
    for (const s of [-1, 1]) {
      d(x + s * 17, 0.062, -405, 0.27, 43, white);
      for (let i = 0; i < 16; i++) d(x + s * 18, 0.064, -425 + i * 2.7, 0.53, 1.5, red);
    }
  }
  for (const z of [-385, -432]) {
    d(994, 0.065, z, 360, 0.36, white);
    d(994, 0.065, z - 7, 360, 0.36, white);
    for (let x = 818; x < 1172; x += 6) d(x, 0.065, z - 3.5, 2.8, 0.18, white);
  }
  flush('Pista 09 / 27');
  // The terminal itself closes the gap between the two landside fence runs.
  function fence(x: number, z: number, len: number, vertical = false) {
    const n = Math.ceil(len / 4);
    m.frame(x, z, vertical ? 1 : 0);
    for (let i = 0; i <= n; i++) b((len * i) / n - len / 2, 0, 0, 0.145, 3.32, 0.145, petrol);
    b(0, 0, 0, len, 0.24, 0.27, 0xa69983);
    for (let i = 0; i < 9; i++) b(0, 0.47 + i * 0.34, 0, len, 0.043, 0.045, metal);
    m.frame();
    w.box(x, z, vertical ? 0.27 : len, vertical ? len : 0.27, 0, 3.32);
  }
  fence(994, -594, 412);
  fence(788, -474, 240, true);
  fence(1200, -474, 240, true);
  fence(847, -354, 118);
  fence(1089, -354, 222);
  // Full-height stack of splayed tower floors and a glazed control room.
  const tx = 1015,
    tz = -371;
  ring(tx, 0, tz, 6.8, 3, 6.5, teal, 12);
  ring(tx, 3, tz, 4.2, 22, 3.1, white, 12);
  for (let j = 0; j < 3; j++) ring(tx, 21 + j * 1.35, tz, 3.48 - j * 0.065, 0.57, 3.46 - j * 0.065, red, 12);
  ring(tx, 25, tz, 3.2, 4, 7.6, petrol, 12);
  ring(tx, 29, tz, 7.6, 0.8, 7.6, white, 12);
  ring(tx, 29.8, tz, 6.03, 4.7, 7.24, 0x367589, 12);
  ring(tx, 34.5, tz, 7.98, 0.6, 7.98, petrol, 12);
  ring(tx, 35.1, tz, 7.98, 1.04, 5.6, white, 12);
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6,
      x = Math.cos(a),
      z = Math.sin(a);
    m.face(
      petrol,
      [tx + 6.1 * x - 0.14 * z, 29.8, tz + 6.1 * z + 0.14 * x],
      [tx + 6.1 * x + 0.14 * z, 29.8, tz + 6.1 * z - 0.14 * x],
      [tx + 7.3 * x + 0.14 * z, 34.5, tz + 7.3 * z - 0.14 * x],
      [tx + 7.3 * x - 0.14 * z, 34.5, tz + 7.3 * z + 0.14 * x],
    );
    b(tx + 7.35 * x, 29.8, tz + 7.35 * z, 0.1, 1.1, 0.1, metal);
  }
  ring(tx, 30.84, tz, 7.38, 0.09, 7.38, white, 12, false);
  ring(tx, 36.14, tz, 1.1, 1.52, 1.1, red);
  ring(tx, 37.66, tz, 0.24, 4, 0.19, petrol);
  for (const x of [-4, 4]) {
    b(tx + x, 36.14, tz, 0.16, 5, 0.16, white);
    b(tx + x, 41.14, tz, 0.18, 1, 0.18, red);
  }
  w.box(tx, tz, 13, 13, 0, 36.14);
  for (const [x, width, depth, color] of [
    [836, 54, 42, teal],
    [1084, 58, 42, red],
    [1151, 56, 42, teal],
  ]) {
    const z = -380;
    b(x, 0, z, width, 12, depth, 0xddccb0);
    w.box(x, z, width, depth, 0, 16);
    for (const s of [-1, 1]) {
      b(x, 1, z + s * 21, width - 5, 10, 0.38, petrol);
      for (let j = 0; j < 9; j++) {
        const u = x + ((j - 4) * (width - 6)) / 9;
        b(u, 0.08, z + s * 21.23, (width - 6) / 9 - 0.2, 10, 0.2, 0x8ba1a8);
        b(u, 6.6, z + s * 21.36, (width - 6) / 9 - 0.35, 1.5, 0.09, petrol);
      }
      b(x, 10.8, z + s * 21, width + 0.32, 1.8, 0.93, color);
      m.face(white, [x - width / 2, 12, z + s * 21], [x + width / 2, 12, z + s * 21], [x, 17, z + s * 21]);
      m.face(
        0x637885,
        [x, 17, z - 21.7],
        [x, 17, z + 21.7],
        [x + s * (width / 2 + 0.7), 12, z + 21.7],
        [x + s * (width / 2 + 0.7), 12, z - 21.7],
      );
      for (let j = -5; j <= 5; j++) b(x + (s * width) / 2, 0, z + j * 3.8, 0.48, 12, 0.42, white);
    }
    b(x, 16.9, z, 0.52, 0.32, 43.8, color);
  }
  flush('Torre • perimeter • hangars').castShadow = true;
  // Reefer pallets, lashing bands, ULD containers and a tractor train.
  function pallet(x: number, z: number, h: number, c: number) {
    b(x, 0.045, z, 2.51, 0.19, 2.13, 0x916142);
    b(x, 0.235, z, 2.42, h, 2.04, c);
    for (const s of [-1, 1]) b(x + s * 0.7, 0.23, z, 0.11, h + 0.045, 2.095, petrol);
    b(x + 0.33, h * 0.62, z + 1.038, 0.5, 0.33, 0.04, white);
  }
  for (const x of [827, 858, 1060, 1132, 1165])
    for (let j = 0; j < 5; j++)
      for (let k = 0; k < 3; k++)
        pallet(
          x + 3 * j,
          -407 - 3 * k,
          1.2 + ((j * 17 + k * 13) % 3) * 0.64,
          [0xe5a563, metal, white, red][(j + k) % 4],
        );
  for (const x of [881, 950, 1035, 1105]) {
    b(x, 0.045, -416, 3.6, 0.48, 6.2, 0x383d49);
    b(x, 0.525, -416, 3.3, 1.8, 5.8, gold);
    for (let i = 0; i < 9; i++) b(x, 2.32, -418.4 + i * 0.58, 2.43, 0.25 + i * 0.24, 0.58, white);
    for (const s of [-1, 1]) {
      for (let j = 0; j < 5; j++) b(x + s * 1.14, 2.5 + j * 0.48, -418.4 + j * 1.16, 0.08, 1.21, 0.08, metal);
      m.face(
        red,
        [x + s * 1.14, 3.6, -418.45],
        [x + s * 1.14, 5.58, -413.72],
        [x + s * 1.14, 5.71, -413.72],
        [x + s * 1.14, 3.73, -418.45],
      );
    }
  }
  for (const x of [876, 936, 1006, 1047, 1183]) {
    ring(x, 0.045, -376, 0.36, 17, 0.18, metal);
    b(x, 17, -376, 5.8, 0.45, 0.56, petrol);
  }
  for (const x of [842, 1146]) {
    b(x, 0, -503, 0.21, 1.34, 0.2, petrol);
    b(x, 1, -503, 5.22, 1.62, 0.36, petrol);
  }
  ring(1042, 0, -508, 0.13, 8, 0.1, white);
  ring(1042, 7, -508, 0.14, 1, 0.14, red);
  flush('Scalo merci').castShadow = true;
  for (const x of [836, 1084, 1151]) {
    const tile: Tile =
      x === 836 ? [4, 800, 335, 878] : x === 1084 ? [345, 800, 675, 878] : [685, 800, 1019, 878];
    m.panel(x, 6, -358.54, 18, 4.25, white, tile);
    m.frame(x, -401.46, 2);
    m.panel(0, 6, 0, 18, 4.25, white, tile);
    m.frame();
  }
  for (const x of [842, 1146])
    m.panel(x, 1.04, -502.8, 5.14, 1.54, white, x === 842 ? [4, 892, 316, 982] : [325, 892, 637, 982]);
  m.panel(tx, 6, tz + 4.1, 6.9, 2.16, white, [649, 892, 1019, 982]);
  b(tx, 5.98, tz + 3.83, 7, 2.2, 0.46, petrol);
  flush('Scalo • ident', signs);
  for (let x = 804; x <= 1184; x += 10) {
    for (const s of [-1, 1]) {
      b(x, 0.036, -550 + s * 17.8, 0.46, 0.29, 0.42, white);
      if (x > 808 && x < 1180) b(x, 0.029, -485 + s * 9, 0.42, 0.24, 0.42, 0x347cff);
    }
  }
  for (let z = -566; z <= -534; z += 2) {
    b(805, 0.036, z, 0.48, 0.25, 0.46, 0x29ff8a);
    b(1183, 0.036, z, 0.48, 0.25, 0.46, 0xff3212);
  }
  for (const x of [876, 936, 1006, 1047, 1183])
    for (let j = -2; j <= 2; j++) b(x + j * 1.12, 16.69, -376, 0.92, 0.33, 0.51, white);
  for (const x of [-4, 4]) b(tx + x, 42.14, tz, 0.26, 0.26, 0.26, red);
  ring(tx, 29.83, tz, 6.09, 0.29, 6.16, gold, 12, false);
  flush('Luci pista', lamps);
  b(0, 0, 0, 3.64, 0.54, 0.65, petrol);
  for (const s of [-1, 1]) b(s * 1.87, 0.05, 0, 0.42, 0.44, 0.57, s > 0 ? white : 0x10ff89);
  const beacon = flush('Faro rotante', lamps);
  beacon.position.set(tx, 39, tz);
  // Tapered fabric tube with an open mouth on the mast swivel.
  for (let i = 0; i < 6; i++)
    for (let j = 0; j < 10; j++) {
      const p = (u: number, k: number): [number, number, number] => [
        u * 0.77,
        Math.cos((k * Math.PI) / 5) * (0.72 - 0.075 * u),
        Math.sin((k * Math.PI) / 5) * (0.72 - 0.075 * u),
      ];
      m.face(i % 2 ? white : red, p(i, j), p(i, j + 1), p(i + 1, j + 1), p(i + 1, j));
    }
  const sock = flush('Manica a vento');
  sock.position.set(1042, 8, -508);
  b(0, 0.42, 0, 3.6, 0.82, 1.88, gold);
  b(0.17, 1.24, 0, 1.86, 1.16, 1.75, petrol);
  b(0.17, 2.4, 0, 2.03, 0.14, 1.92, white);
  b(0.22, 2.54, 0, 0.3, 0.26, 0.34, red);
  for (let i = 1; i <= 3; i++) {
    b(-i * 3.78 + 1.89, 0.5, 0, 3.78, 0.14, 0.24, metal);
    b(-i * 3.78, 0.52, 0, 3.24, 0.35, 1.84, teal);
    for (let j = -1; j <= 1; j++) b(-i * 3.78 + j, 0.87, 0, 0.95, j ? 1.02 : 0.79, 1.56, j === 0 ? red : white);
  }
  for (let i = 0; i < 4; i++)
    for (const s of [-1, 1])
      for (const a of [-1, 1]) b(-i * 3.78 + a * 1.03, 0.045, s * 0.85, 0.7, 0.72, 0.33, 0x222933);
  const tug = flush('Bagagli');
  tug.castShadow = true;
  return (c: Climate, t: number, reduced: boolean) => {
    beacon.rotation.y = t * (reduced ? 0.23 : 2.2);
    sock.rotation.set(
      0,
      -Math.atan2(c.windZ, c.windX),
      -0.82 + 0.72 * c.wind + (reduced ? 0 : 0.055 * Math.sin(t * 3)),
      'YXZ',
    );
    // Constant-speed baggage road with generous semi-circular turns.
    if (w.scene.userData.airborne) {
      tug.visible = false;
      return;
    }
    const leg = 214 + Math.PI * 14,
      dist = (t * 5) % (2 * leg),
      way = dist < leg ? 1 : -1,
      u = dist % leg,
      a = Math.max(0, u - 214) / 14;
    tug.position.set(
      952 + way * (u < 214 ? u - 107 : 107 + 14 * Math.sin(a)),
      0,
      -452 + way * 14 * Math.cos(a),
    );
    tug.rotation.y = a + (way < 0 ? Math.PI : 0);
  };
}
