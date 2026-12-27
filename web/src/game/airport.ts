import * as T from 'three';
import { Masonry } from './cityMesh';
import { attendant } from './staff';
import { airTraffic } from './airportFlight';
import { airfield } from './airportField';
import type { StreetsWorld } from './spatial';
import type { Climate } from './skyState';
import type { Spot } from './layout';
import type { Tile } from './cityPaint';

const cream = 0xffedc2,
  pearl = 0xfff7df,
  teak = 0xae5936,
  teal = 0x14666a,
  ink = 0x173a51,
  gold = 0xffb338,
  coral = 0xe15839,
  steel = 0x87a0ae;
const mint = '#87edcd',
  paper = '#fff5d7',
  navy = '#102f47',
  saffron = '#ffb338';
function paintSigns() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 1024;
  const c = canvas.getContext('2d')!;
  function fill(x: number, y: number, w: number, h: number, color = navy) {
    c.fillStyle = color;
    c.fillRect(x, y, w, h);
  }
  function line(x: number, y: number, size: number, text: string, color = paper, width = 1000, left = false) {
    c.textBaseline = 'middle';
    c.textAlign = left ? 'left' : 'center';
    c.fillStyle = color;
    c.font = `bold ${size}px sans-serif`;
    c.fillText(text, x, y, width);
  }
  fill(0, 0, 1024, 1024, 'white');
  fill(0, 0, 1024, 126);
  fill(0, 113, 1024, 8, saffron);
  // The swallow motif repeats the painted tail of the regional fleet.
  for (let i = 0; i < 3; i++) {
    c.fillStyle = [saffron, paper, mint][i];
    c.beginPath();
    c.moveTo(25 + i * 11, 86 + i * 5);
    c.lineTo(127 - i * 8, 13 + 30 * i);
    c.lineTo(64 + i * 6, 83 + 6 * i);
    c.fill();
  }
  line(563, 60, 72, 'AEROPORTO  PORTO LUME', paper, 834);
  fill(0, 136, 1024, 90, '#106966');
  line(512, 182, 55, '↑    PARTENZE     /     DEPARTURES', paper, 930);
  fill(0, 236, 1024, 332);
  fill(0, 236, 1024, 62, saffron);
  line(23, 270, 38, 'PARTENZE    /    Departures', navy, 700, true);
  line(898, 270, 31, 'T  01', navy);
  for (const [i, row] of [
    ['07:20', 'AL 208', 'Isola Rossa', 'A1', 'IMBARCO'],
    ['08:15', 'PL 726', 'Vallechiara', 'B2', 'IN ORARIO'],
    ['09:40', 'AL 113', 'San Pietro', 'A3', 'IN ORARIO'],
    ['10:05', 'VT 341', 'Costa d’Oro', 'B1', 'RITARDO'],
    ['10:55', 'AL 506', 'Porto Nuovo', 'A1', 'IN ORARIO'],
  ].entries()) {
    const y = 302 + i * 52;
    fill(7, y, 1010, 49, i % 2 ? '#1e4458' : '#16364b');
    row.forEach((s, j) =>
      line(
        [28, 174, 358, 684, 788][j],
        y + 26,
        j === 4 ? 26 : 32,
        s,
        j === 3 || (i === 3 && j === 4) ? saffron : j === 4 ? mint : paper,
        310,
        true,
      ),
    );
  }
  for (const [i, text] of ['01   •   CHECK-IN', '02   •   CHECK-IN', '←  A1 – A3', 'B1 – B3  →'].entries()) {
    const x = (i % 2) * 512,
      y = 580 + Math.floor(i / 2) * 104;
    fill(x, y, 512, 97, i > 1 ? saffron : navy);
    line(x + 256, y + 50, 53, text, i > 1 ? navy : paper, 452);
  }
  for (const [i, text] of [
    '01   TECNICA',
    '02   CARGO',
    '03   CARGO',
    '← A   09',
    '27   B →',
    'PLM   TWR',
  ].entries()) {
    const x = [0, 341, 681, 0, 321, 645][i],
      y = i < 3 ? 796 : 888,
      w = [339, 338, 342, 320, 320, 378][i];
    fill(x, y, w, i < 3 ? 86 : 98, i < 3 ? navy : saffron);
    line(x + w / 2, y + (i < 3 ? 44 : 49), i < 3 ? 46 : 58, text, i < 3 ? paper : navy, w - 20);
  }
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

export function buildAirport(w: StreetsWorld) {
  const root = new T.Group(),
    detail = new T.Group(),
    field = new T.Group();
  root.name = 'Aeroporto Internazionale';
  w.scene.add(root);
  root.add(detail, field);
  const solid = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }),
    signs = new T.MeshBasicMaterial({ map: paintSigns(), vertexColors: true }),
    glass = new T.MeshBasicMaterial({
      color: 0x4faabc,
      transparent: true,
      opacity: 0.17,
      side: T.DoubleSide,
      depthWrite: false,
    }),
    lamps = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }),
    interior = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
  glass.forceSinglePass = true;
  const m = new Masonry(),
    b = m.box.bind(m),
    ring = m.ring.bind(m),
    deck = m.deck.bind(m);
  const updateField = airfield(w, field, m, solid, signs, lamps);
  const flight = new T.Group();
  w.scene.add(flight);
  flight.name = 'Circuito PLM';
  const fly = airTraffic(m, flight, solid, lamps);
  function batch(name: string, material: T.Material = solid, parent = root, cast = false) {
    const mesh = m.mesh(material);
    mesh.name = name;
    mesh.castShadow = cast;
    parent.add(mesh);
    return mesh;
  }
  function block(x: number, z: number, width: number, depth: number, h: number, color: number) {
    b(x, 0, z, width, h, depth, color);
    w.box(x, z, width, depth, 0, h);
  }
  // Slab and tiled thresholds. A removable centre post is omitted to keep a
  // continuous wheelchair route from the kerb to the two counters.
  deck(942, 0.014, -312.98, 80, 10.06, 0xb9ac9a);
  deck(942, 0.018, -336, 72, 36, 0xe5d6be);
  for (let x = 908; x < 978; x += 2) deck(x, 0.022, -331, 0.022, 46, 0xa69888);
  for (let z = -310; z > -354; z -= 2) deck(942, 0.023, z, 72, 0.021, 0xa69888);
  for (const s of [-1, 1]) {
    deck(942 + s * 2.92, 0.027, -322, 0.18, 27, teal);
    deck(942 + s * 2.72, 0.028, -322, 0.075, 27, gold);
    for (let j = 0; j < 6; j++) {
      const z = -311.45 - 4.1 * j,
        x = 942 + s * 0.45;
      m.face(teal, [942, 0.03, z - 0.5], [x, 0.03, z], [x, 0.03, z + 0.24], [942, 0.03, z - 0.26]);
    }
  }
  batch('Atrio • terrazzo', interior);
  // Three barrel vaults with expressed radial timber ribs. A separate shell
  // keeps the interior illuminated while the building casts a street shadow.
  type P = [number, number, number];
  for (const x of [918, 942, 966]) {
    // Twelve strips follow the barrel vault. The same surfaces stop camera
    // travel, exclude precipitation and shelter travellers under the arch.
    const point = (i: number, z: number, off = 0): P => [
      x - 12 + 2 * i,
      7.8 + 4 * Math.sin((Math.PI * i) / 12) + off,
      z,
    ];
    for (let i = 0; i < 12; i++) {
      const j = i + 1;
      const a = point(i, -336),
        end = point(j, -336);
      w.box(a[0] + 1, -336, 2, 40, Math.min(a[1], end[1]) - 0.72, Math.max(a[1], end[1]));
      m.face(i % 2 ? 0x66a39c : 0x5a938e, point(i, -316), point(j, -316), point(j, -356), point(i, -356));
      m.face(cream, point(i, -316, -0.24), point(j, -316, -0.24), point(j, -356, -0.24), point(i, -356, -0.24));
      for (const z of [-316, -356]) {
        m.face(pearl, point(i, z), point(j, z), point(j, z, -0.68), point(i, z, -0.68));
        m.face(teal, point(i, z, -0.68), point(j, z, -0.68), point(j, z, -0.79), point(i, z, -0.79));
      }
      for (let z = -318; z >= -354; z -= 6) {
        m.face(teak, point(i, z, -0.23), point(j, z, -0.23), point(j, z, -0.72), point(i, z, -0.72));
        m.face(
          0xd68a54,
          point(i, z, -0.72),
          point(j, z, -0.72),
          point(j, z - 0.24, -0.72),
          point(i, z - 0.24, -0.72),
        );
      }
      if (i > 0)
        for (const z of [-318, -354]) b(x - 12 + 2 * i, 7.17, z, 0.105, point(i, 0)[1] - 7.41, 0.22, 0xd8985a);
    }
  }
  for (const x of [906, 930, 954, 978]) {
    b(x, 7.05, -336, 0.73, 0.72, 40, ink);
    for (let z = -318; z >= -354; z -= 6) {
      block(x, z, 0.56, 0.56, 7.08, pearl);
      b(x, 0, z, 0.67, 0.84, 0.67, teal);
      b(x, 6.48, z, 0.89, 0.59, 0.89, teak);
      w.box(x, z, 0.67, 0.67, 0, 0.84);
    }
  }
  for (const z of [-318, -354]) {
    b(942, 7.06, z, 72, 0.48, 0.5, ink);
    b(942, 4.85, z, 72, 0.19, 0.33, ink);
    for (let i = -12; i <= 12; i++) {
      if (z === -318 && Math.abs(i) < 2) continue;
      b(942 + i * 3, 0, z, 0.15, 7.11, 0.2, ink);
    }
    if (z === -354) {
      b(942, 0, z, 72, 0.4, 0.31, teal);
      w.box(942, z, 72, 0.32, 0, 7.54);
    } else {
      for (const s of [-1, 1]) {
        b(942 + s * 21, 0, z, 30, 0.4, 0.31, teal);
        w.box(942 + s * 21, z, 30, 0.32, 0, 7.54);
        block(942 + s * 5.98, z, 0.42, 0.52, 5, teal);
      }
      w.box(942, z, 12, 0.4, 4.85, 7.55);
      w.vehicleStop(942, z, 12);
    }
  }
  for (const x of [906, 930, 954, 978]) w.box(x, -336, 0.73, 40, 7.05, 7.77);
  for (const x of [906, 978]) {
    block(x, -336, 0.34, 36, 7.12, cream);
    b(x, 1.07, -336, 0.42, 0.31, 36, teal);
    b(x, 5.57, -336, 0.42, 0.52, 36, teak);
  }
  // Arrivals curb with high contrast bollards and projecting sunshade.
  b(942, 5.44, -314, 35, 0.41, 9, cream);
  b(942, 5.83, -314, 35.3, 0.27, 9.2, teal);
  b(942, 4.51, -317.86, 11.64, 1.035, 0.29, ink);
  w.box(942, -317.86, 11.64, 0.29, 4.51, 5.55);
  b(942, 6.1, -310, 25.4, 3.14, 0.42, ink);
  w.box(942, -314, 35, 9, 5.44, 6.1);
  for (const s of [-1, 1]) {
    for (const offset of [7.6, 15.5]) {
      const x = 942 + offset * s;
      ring(x, 0, -310.8, 0.31, 5.44, 0.24, teal);
      w.box(x, -310.8, 0.62, 0.62, 0, 5.44);
      ring(x, 0, -310.8, 0.39, 0.65, 0.37, ink);
      ring(x, 0.65, -310.8, 0.37, 0.18, 0.37, gold);
    }
    for (let i = 0; i < 8; i++) {
      const x = 942 + s * (3.7 + i * 2.6);
      ring(x, 0, -308.8, 0.17, 1, 0.15, ink);
      ring(x, 0.72, -308.8, 0.175, 0.16, 0.175, gold);
      w.box(x, -308.8, 0.34, 0.34, 0, 1);
    }
    for (const x of [942 + s * 25, 942 + s * 34]) {
      ring(x, 0, -313, 1.18, 1.07, 1.47, teak, 12);
      ring(x, 1.07, -313, 1.52, 0.19, 1.52, cream, 12);
      ring(x, 1.26, -313, 1.38, 0.025, 1.38, 0x644338, 12);
      w.box(x, -313, 2.98, 2.98, 0, 1.27);
      for (let i = 0; i < 15; i++)
        ring(x, 1.28 + i * 0.27, -313, 0.29 - i * 0.006, 0.28, 0.22 - i * 0.006, 0x915534);
      for (let i = 0; i < 18; i++) {
        const p = (r: number, h: number, q: number): P => [
          x + r * Math.cos(i * 2.4 + q),
          5.32 + h,
          -313 + r * Math.sin(i * 2.4 + q),
        ];
        const l = 3.72 - i * 0.116,
          h = 0.38 + i * 0.098;
        for (const v of [-1, 1]) {
          const a = p(l * 0.59, h, 0.21 * v);
          m.face(i % 3 ? 0x478141 : 0x6aa448, p(0, 0, 0), a, p(l * 0.59, h + 0.21, 0));
          m.face(i % 3 ? 0x438342 : 0x81ab49, a, p(l, h - l * 0.46, 0), p(l * 0.59, h + 0.21, 0));
        }
      }
    }
  }
  batch('T1 • volte e portico', solid, root, true);
  for (const z of [-318.04, -354.04]) {
    if (z === -354.04) m.panel(942, 0.4, z, 72, 6.7, pearl);
    else {
      for (const s of [-1, 1]) m.panel(942 + 21 * s, 0.4, z, 30, 6.7, pearl);
      m.panel(942, 5, z, 12, 2.1, pearl);
    }
    for (const x of [918, 942, 966])
      for (let i = 0; i < 12; i++) {
        const p = (j: number): P => [x - 12 + 2 * j, 7.54 + 4 * Math.sin((Math.PI * j) / 12), z];
        m.face(pearl, [x - 12 + 2 * i, 7.1, z], [x - 10 + 2 * i, 7.1, z], p(i + 1), p(i));
      }
  }
  batch('Vetrate panoramiche', glass);
  // Check-in island, queue lanes, two banks of seats and the gate lounges.
  for (const s of [-1, 1]) {
    const x = 942 + s * 2;
    block(x, -336, 3.92, 0.95, 1.02, teal);
    b(x, 1.02, -336, 3.99, 0.13, 1.08, cream);
    b(x, 0.18, -335.51, 3.9, 0.065, 0.03, gold);
    for (let i = 0; i < 23; i++) b(x - 1.81 + i * 0.164, 0.28, -335.512, 0.085, 0.67, 0.033, 0x22838a);
    b(x + s * 0.68, 1.15, -336, 0.1, 0.31, 0.11, steel);
    b(x + s * 0.68, 1.35, -336, 0.69, 0.39, 0.08, ink);
    b(x + s * 0.68, 1.38, -336.047, 0.62, 0.32, 0.024, 0x56bfc4);
    b(x - s * 1.2, 1.15, -335.93, 0.36, 0.17, 0.31, ink);
    b(x - s * 1.2, 1.32, -335.93, 0.25, 0.04, 0.18, pearl);
    block(x, -338.8, 3.97, 0.57, 0.91, teak);
    b(x, 0.91, -338.8, 4, 0.11, 0.6, cream);
    for (const j of [-1, 1])
      b(x + j * 1.43, 3.48, -336, 0.07, 8.12 - 0.064 * Math.abs(x + j * 1.43 - 942) ** 2, 0.07, ink);
    b(x, 2.79, -336, 3.98, 0.78, 0.22, ink);
    w.box(x, -336, 4, 0.22, 2.79, 3.57);
    for (const a of [942 + s * 3.73, 942 + s * 5.68]) {
      for (let j = 0; j < 4; j++) {
        const z = -326 - j * 2.6;
        ring(a, 0, z, 0.22, 0.087, 0.2, ink);
        ring(a, 0.08, z, 0.054, 0.94, 0.054, steel);
        ring(a, 0.95, z, 0.084, 0.11, 0.084, gold);
      }
      b(a, 0.85, -329.9, 0.029, 0.101, 7.8, coral);
      w.box(a, -329.9, 0.22, 8.18, 0, 1.06);
    }
    const board = 942 + s * 10;
    block(board, -328, 6.53, 0.41, 0.18, ink);
    for (const v of [-1, 1]) b(board + v * 2.63, 0.18, -328, 0.16, 3.33, 0.24, ink);
    b(board, 1.59, -328, 6.58, 2.28, 0.38, ink);
    b(board, 3.88, -328, 5.01, 1, 0.28, ink);
    w.box(board, -328, 6.58, 0.42, 0, 3.87);
    w.box(board, -328, 5.01, 0.28, 3.88, 4.88);
    for (const j of [-1, 1]) b(board + j * 1.96, 3.79, -328, 0.09, 0.11, 0.1, ink);
    for (const offset of [13, 23]) {
      const a = 942 + s * offset;
      for (const z of [-333, -339, -345, -349]) {
        b(a, 0.29, z, 6.32, 0.12, 0.12, steel);
        w.box(a, z, 6.46, 0.82, 0, 1.06);
        for (const v of [-1, 1]) {
          b(a + v * 2.47, 0, z, 0.16, 0.36, 0.21, ink);
          b(a + v * 2.47, 0.018, z, 0.19, 0.08, 0.74, steel);
        }
        for (let i = -4; i <= 4; i++) {
          const u = a + i * 0.72,
            side = z >= -339 ? -1 : 1,
            cloth = i === -4 ? coral : z === -345 ? teal : 0x275775;
          b(u, 0.41, z, 0.676, 0.12, 0.63, cloth);
          b(u, 0.49, z + 0.306 * side, 0.676, 0.55, 0.11, cloth);
          b(u, 0.97, z + 0.306 * side, 0.678, 0.09, 0.115, 0xe3b66e);
          b(u - 0.346, 0.34, z, 0.048, 0.36, 0.07, steel);
          b(u - 0.346, 0.69, z, 0.064, 0.063, 0.56, ink);
        }
      }
    }
    // Slatted wooden planters with fans of broad leaves.
    for (const [u, z] of [
      [9, -321],
      [18, -328],
      [29, -343],
      [8, -345],
      [29, -323],
      [29, -350],
    ]) {
      const a = 942 + s * u;
      block(a, z, 2.33, 1.35, 0.79, teak);
      b(a, 0.79, z, 2.38, 0.09, 1.42, cream);
      b(a, 0.88, z, 2.22, 0.045, 1.26, 0x613529);
      for (let i = 0; i < 21; i++) {
        b(a - 1.11 + i * 0.111, 0.14, z, 0.04, 0.6, 1.402, 0xda854a);
        const y = 1.68 + 0.7 * Math.sin(i * 3.9),
          angle = 2.4 * i,
          p = (r: number, h: number, q: number): P => [
            a + 0.65 * Math.sin(i * 1.2) + r * Math.cos(angle + q),
            h,
            z + r * Math.sin(angle + q),
          ];
        m.face(
          i % 2 ? 0x4d853c : 0x87ab4d,
          p(0, 0.89, 0),
          p(0.36, y, 0.48),
          p(0.64, y + 0.17, 0),
          p(0.36, y, -0.48),
        );
      }
    }
    // Brass baggage carousel with parallel rubber slats and raised outer lip.
    const belt = 942 + s * 30.9;
    block(belt, -333, 3.45, 10, 0.49, ink);
    b(belt, 0.49, -333, 3.62, 0.17, 10.2, steel);
    b(belt, 0.66, -333, 3.41, 0.055, 10, ink);
    b(belt, 0.715, -333, 0.94, 0.48, 7.5, teal);
    for (let i = 0; i < 40; i++) b(belt, 0.715, -337.87 + i * 0.25, 3.38, 0.023, 0.218, 0x4b5359);
    w.box(belt, -333, 3.62, 10.2, 0.49, 1.24);
  }
  batch('Imbarchi • arredi', interior, detail, true);
  // Passengers seated against the shared bench backs. Soles are on the
  // terrazzo; the full seated leg projection participates in collision.
  for (const [i, [x, z]] of [
    [928.28, -333],
    [929, -333],
    [918.28, -339],
    [965, -349],
    [965.72, -349],
    [954.28, -345],
    [956.44, -333],
    [919.72, -333],
    [929.72, -349],
    [954.28, -339],
  ].entries()) {
    const dir = z >= -339 ? 1 : -1,
      cloth = [coral, teal, ink, gold, cream, 0xb65c77][i % 6],
      skin = [0x965036, 0xdf915a, 0xf5b17a, 0xbd6940][i % 4],
      hair = [0x33252c, 0x663731, 0x302332, 0xcca070, 0x958c82][i % 5];
    m.frame(x, z, dir === 1 ? 0 : 2);
    ring(0, 0.47, -0.04, 0.177, 0.425, 0.225, cloth);
    ring(0, 0.895, -0.04, 0.225, 0.087, 0.104, cloth);
    ring(0, 0.966, -0.04, 0.084, 0.089, 0.078, skin);
    ring(0, 1.021, -0.01, 0.094, 0.118, 0.143, skin);
    ring(0, 1.139, -0.01, 0.143, 0.128, 0.134, skin);
    ring(0, 1.23, -0.027, 0.156, 0.088, 0.093, hair);
    b(0, 1.1, -0.094, 0.227, 0.15, 0.121, hair);
    if (i % 3 === 1) ring(0, 1.281, -0.11, 0.083, 0.092, 0.071, hair);
    for (const s of [-1, 1]) {
      b(s * 0.097, 0.47, 0.219, 0.151, 0.133, 0.457, ink);
      b(s * 0.097, 0.113, 0.409, 0.133, 0.373, 0.135, ink);
      b(s * 0.097, 0.018, 0.463, 0.141, 0.12, 0.235, 0x473735);
      ring(s * 0.21, 0.683, -0.018, 0.061, 0.226, 0.078, cloth);
      b(s * 0.21, 0.613, 0.087, 0.096, 0.108, 0.318, skin);
      b(s * 0.052, 1.145, 0.122, 0.026, 0.019, 0.023, ink);
    }
    b(0, 1.077, 0.108, 0.05, 0.013, 0.018, 0xa04c3d);
    if (i % 2 === 0) {
      b(0, 0.604, 0.233, 0.385, 0.038, 0.236, cream);
      b(0, 0.635, 0.232, 0.039, 0.013, 0.239, teak);
    }
    m.frame();
    w.box(x, z + 0.42 * dir, 0.49, 0.36, 0, 0.62);
  }
  batch('Sala d’attesa', interior, detail, true);
  function bag(x: number, y: number, z: number, i: number) {
    const color = [coral, ink, gold, teal, 0x98536a][i % 5],
      h = 0.47 + (i % 3) * 0.08;
    for (const s of [-1, 1]) {
      b(x + s * 0.17, y, z, 0.084, 0.1, 0.24, ink);
      b(x + s * 0.14, y + 0.09, z, 0.05, h, 0.337, 0x583d39);
      b(x + s * 0.084, y + h + 0.08, z, 0.028, 0.103, 0.073, steel);
    }
    b(x, y + 0.09, z, 0.51, h, 0.31, color);
    b(x, y + h + 0.175, z, 0.212, 0.035, 0.072, ink);
    b(x + 0.09, y + h - 0.06, z + 0.169, 0.114, 0.101, 0.009, pearl);
    w.box(x, z, 0.51, 0.34, y, y + h + 0.21);
  }
  for (const s of [-1, 1]) {
    for (let i = 0; i < 8; i++) bag(942 + (30.9 + (i % 2 ? 1.1 : -1.1)) * s, 0.738, -337.12 + i * 1.15, i);
    for (let i = 0; i < 3; i++) bag(942 + s * (4.68 + i * 0.54), 0.018, -336.13, i + 2);
    for (const x of [942 + s * 9.12, 942 + s * 19.1])
      for (const z of [-345, -333]) bag(x, 0.018, z, z === -333 ? 1 : 2);
  }
  batch('Valigie', interior, detail, true);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 8; i++) b(942 + s * (1.12 + 2.13 * i), 5.387, -313.91, 0.115, 0.06, 6.87, pearl);
    for (const x of [942 + s * 7, 942 + s * 17, 942 + s * 27])
      for (const z of [-321, -327, -333, -339, -345, -351]) {
        b(x, 6.66, z, 5.4, 0.12, 0.38, cream);
      }
    b(942 + s * 2, 0.914, -335.49, 3.87, 0.05, 0.032, cream);
  }
  batch('T1 • luce', lamps);
  for (const s of [-1, 1])
    for (const x of [942 + s * 7, 942 + s * 17, 942 + s * 27])
      for (const z of [-321, -327, -333, -339, -345, -351]) {
        b(x, 6.78, z, 5.52, 0.18, 0.44, ink);
        for (const v of [-1, 1])
          b(
            x + v * 2.21,
            6.96,
            z,
            0.05,
            0.66 + 4 * Math.sin((Math.PI * ((x + v * 2.21 - 906) % 24)) / 24),
            0.05,
            ink,
          );
      }
  batch('T1 • sospensioni', interior);
  function sign(x: number, y: number, z: number, width: number, h: number, tile: Tile) {
    m.panel(x, y, z, width, h, 0xffffff, tile);
  }
  sign(942, 6.14, -309.76, 25.22, 3.03, [4, 4, 1019, 122]);
  sign(942, 4.53, -317.68, 11.5, 0.99, [4, 140, 1019, 222]);
  for (const s of [-1, 1]) {
    const x = 942 + s * 10,
      offset = s > 0 ? 512 : 0;
    sign(x, 1.68, -327.789, 6.33, 2.07, [4, 240, 1019, 564]);
    sign(x, 3.91, -327.84, 4.93, 0.94, [offset + 4, 688, offset + 507, 777]);
    sign(942 + 2 * s, 2.82, -335.87, 3.9, 0.71, [offset + 4, 584, offset + 507, 673]);
  }
  batch('Partenze • T1', signs);
  const agents = [1, 3].map((id, i) => {
    const x = 940 + 4 * i;
    const clerk = attendant(m, interior, id, teal);
    clerk.pivot.position.set(x, -0.142, -337.12);
    detail.add(clerk.pivot);
    w.box(x, -337.12, 0.66, 0.54, 0, 1.8);
    return clerk;
  });
  const far = [
    root.getObjectByName('Partenze • T1')!,
    root.getObjectByName('T1 • volte e portico')!,
    field.getObjectByName('Torre • perimeter • hangars')!,
    field.getObjectByName('Pista 09 / 27')!,
    field.getObjectByName('Luci pista')!,
  ];
  function update(c: Climate, eye: Spot, t: number, reduced: boolean) {
    const range = Math.hypot(
      Math.max(0, Math.abs(eye.x - 994) - 206),
      Math.max(0, Math.abs(eye.z + 451) - 143),
    );
    root.visible = range < 540;
    detail.visible = Math.hypot(eye.x - 942, eye.z + 336) < 133;
    fly(t, reduced, eye, range, w.scene.userData.airborne);
    for (const o of root.children) if (o !== detail && o !== field) o.visible = range < 235 || far.includes(o);
    for (const o of field.children) o.visible = range < 235 || far.includes(o);
    if (!root.visible) return;
    lamps.color.setScalar(0.65 + 1.4 * c.night + 0.35 * c.mist);
    interior.emissive.setRGB(0.012 + 0.125 * c.night, 0.011 + 0.084 * c.night, 0.009 + 0.048 * c.night);
    updateField(c, t, reduced);
    if (detail.visible)
      for (const agent of agents)
        agent.watch(eye.x - agent.pivot.position.x, eye.z + 337.12 - 7.36, reduced ? 0 : t);
  }
  root.userData.updateAirport = update;
  return update;
}
