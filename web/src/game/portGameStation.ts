import * as T from 'three';
import type { World } from './layout';

export function stationExit(w: World) {
  const deck = 5.218,
    x = 2.48,
    top = -10.552,
    end = -3.32,
    n = 26;
  const tread = (end - top) / n,
    rise = deck / n;
  const teal = 0x145662,
    ink = 0x183743,
    gold = 0xffb93e,
    cream = 0xffefc8,
    stone = 0xc39f7d;
  // Batch the masonry, enamelled pickets and tactile strips into one draw.
  const cube = new T.BoxGeometry(),
    p = cube.getAttribute('position'),
    idx = cube.index!;
  const vertices: number[] = [],
    rgb: number[] = [],
    v = new T.Vector3(),
    c = new T.Color();
  function box(
    cx: number,
    y: number,
    z: number,
    width: number,
    h: number,
    d: number,
    color: number,
    angle = 0,
    yaw = 0,
  ) {
    c.setHex(color);
    const r = new T.Euler(angle, yaw, 0);
    for (let i = 0; i < idx.count; i++) {
      const k = idx.getX(i);
      v.set(p.getX(k) * width, p.getY(k) * h, p.getZ(k) * d).applyEuler(r);
      vertices.push(cx + v.x, y + v.y, z + v.z);
      rgb.push(c.r, c.g, c.b);
    }
  }
  w.floor(-3.023, -12.151, 9.174, 3.198, deck);
  w.box(-3.023, -12.151, 9.174, 3.198, 4.33, deck - 0.1);
  for (const pole of [-7.22, -4.49, -1.77, 1.16]) w.box(pole, -12.05, 0.19, 0.19, deck, 7.75);
  // Keep players on the passenger side of the live railway and behind the fascia.
  w.box(-3, -13.77, 9.4, 0.15, 4.5, 8);
  w.box(-7.61, -12.15, 0.09, 3.22, 4.5, 8);
  w.box(-3.03, top, 9.23, 0.11, 4.5, 8);
  w.box(1.56, -13.09, 0.09, 1.31, 4.5, 8);
  w.box(x, -12.51, 1.85, 0.1, 0, 8);
  w.floor(2.44, -11.53, 1.8, 1.99, deck);
  w.box(2.44, -11.53, 1.79, 1.95, 0, deck - 0.55);
  box(2.45, 2.53, -11.532, 1.77, 5.06, 1.96, stone);
  box(2.45, deck - 0.079, -11.532, 1.77, 0.158, 1.96, cream);
  function fence(x1: number, z1: number, x2: number, z2: number) {
    const len = Math.hypot(x2 - x1, z2 - z1),
      count = Math.ceil(len / 0.46);
    for (let i = 0; i <= count; i++)
      box(x1 + ((x2 - x1) * i) / count, deck + 0.47, z1 + ((z2 - z1) * i) / count, 0.047, 0.94, 0.047, teal);
    for (const y of [0.35, 0.91, 0.97])
      box(
        (x1 + x2) / 2,
        deck + y,
        (z1 + z2) / 2,
        Math.abs(x2 - x1) + 0.06,
        0.055,
        Math.abs(z2 - z1) + 0.06,
        y > 0.95 ? gold : teal,
      );
  }
  fence(-7.58, top, 1.65, top);
  fence(-7.58, -13.67, -7.58, top);
  fence(1.59, -12.49, 3.295, -12.49);
  fence(3.295, -12.49, 3.295, top);
  // Outbound arrow on the landing backboard and matching pavement chevrons.
  box(3.26, deck + 0.58, -11.54, 0.08, 0.64, 1.55, ink);
  box(3.21, deck + 0.58, -11.54, 0.032, 0.085, 0.94, cream);
  for (const s of [-1, 1]) box(3.21, deck + 0.58 + 0.095 * s, -11.16, 0.034, 0.09, 0.33, gold, s * 0.68);
  for (const cx of [-1, 0.21, 1.47])
    for (const s of [-1, 1]) {
      box(cx, deck + 0.009, -11.46 + s * 0.105, 0.33, 0.012, 0.085, gold, 0, s * 0.77);
    }
  // Continuous foot support through the tread centres keeps camera motion smooth.
  w.floor(
    x,
    (top + end) / 2,
    1.72,
    end - top + 0.005,
    (_, z) => deck * Math.min(1, Math.max(0, (end - z) / (end - top))),
  );
  for (let i = 0; i < n; i++) {
    const z = top + (i + 0.5) * tread,
      h = deck - (i + 0.5) * rise;
    box(x, h / 2, z, 1.71, h, tread, i % 2 ? stone : 0xdab891);
    box(x, h - 0.026, z + tread * 0.5 - 0.022, 1.66, 0.054, 0.05, i % 5 === 0 ? gold : cream);
    for (const s of [-1, 1]) {
      const side = x + s * 0.815;
      box(side, h + 0.47, z, 0.055, 0.94, 0.055, teal);
      w.box(side, z, 0.095, tread + 0.001, 0, h + 1.34);
    }
  }
  for (const side of [x - 0.815, x + 0.815]) {
    for (const y of [0.26, 0.86, 0.93])
      box(
        side,
        deck / 2 + y,
        (top + end) / 2,
        0.075,
        0.064,
        Math.hypot(deck, end - top),
        y > 0.9 ? gold : teal,
        Math.atan2(deck, end - top),
      );
    w.box(side, (top - 12.51) / 2, 0.095, 1.96, 0, side > x ? 7.5 : deck - 0.12);
  }
  function flush(name: string) {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(rgb, 3));
    g.computeVertexNormals();
    const part = new T.Mesh(g, new T.MeshLambertMaterial({ vertexColors: true, flatShading: true }));
    part.name = name;
    part.castShadow = part.receiveShadow = true;
    w.scene.add(part);
    vertices.length = rgb.length = 0;
  }
  flush('Centrale • Uscita Via Marina');
  // Enclosed galleries beyond the playable perimeter hide the return of the
  // train, coaches, steam and their passengers at x=±216 (rail ends at ±186).
  for (const s of [-1, 1]) {
    const z = -14.98;
    box(s * 198, 2, z, 82, 4, 6, stone);
    box(s * 198, 4.29, z, 82, 0.57, 4.23, ink);
    for (const side of [-1, 1]) {
      box(s * 198, 7.61, z + side * 2.77, 82, 7.23, 1.04, stone);
      box(s * 157, 7.61, z + side * 2.77, 0.68, 7.28, 1.26, cream);
      box(s * 198, 7.61, z + side * 2.23, 81.8, 7.21, 0.05, ink);
    }
    box(s * 198, 11.41, z, 82, 0.65, 7, teal);
    box(s * 157, 10.55, z, 0.68, 1.18, 6.82, cream);
    box(s * 157, 10.64, z, 0.75, 0.21, 6.86, gold);
    box(s * 176, 7.66, z, 0.4, 7.2, 4.52, 0x111927);
    for (let i = 0; i < 9; i++) box(s * (158 + i * 9.1), 9.61, z, 1, 2.88, 6.75, 0xb48068);
    flush('Harbour Line • covered approach ' + s);
  }
  cube.dispose();
  return { x: 0.36, z: -11.46, y: deck, yaw: Math.PI / 2 };
}
