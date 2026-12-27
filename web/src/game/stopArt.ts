import * as T from 'three';
import type { Resident } from './life';
import type { StreetsWorld } from './spatial';
import type { Stop } from './services';

const petrol = 0x173a51,
  gold = 0xf4ad4b,
  ivory = 0xfff1ce;

// Each cell includes a gutter of the same enamel colour as its outer border.
function paintPlate(c: CanvasRenderingContext2D, stop: Stop, i: number) {
  c.save();
  c.translate((i % 2) * 512, Math.floor(i / 2) * 256);
  const tram = stop.line === '03',
    ink = '#173a51',
    cream = '#fff1ce',
    sun = '#f4ad4b';
  c.fillStyle = ink;
  c.fillRect(0, 0, 512, 256);
  function panel(x: number, y: number, w: number, h: number, r: number, color: string) {
    c.beginPath();
    c.roundRect(x, y, w, h, r);
    c.fillStyle = color;
    c.fill();
  }
  function label(text: string, x: number, y: number, size: number, width: number, color: string) {
    c.fillStyle = color;
    c.font = `800 ${size}px Outfit, system-ui, sans-serif`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(text, x, y, width);
  }
  panel(15, 15, 482, 226, 20, cream);
  panel(20, 20, 472, 216, 16, ink);
  panel(27, 27, 458, 78, 11, cream);
  panel(27, 113, 139, 116, 10, tram ? '#14666a' : sun);
  label(stop.name, 256, 65, 61, 428, ink);
  label(stop.line, 96, 172, 87, 126, tram ? cream : ink);
  label(tram ? 'TRAM' : 'BUS', 236, 148, 36, 114, sun);
  label('PORTO LUME', 345, 202, 24, 170, cream);
  // Low sun between two waves, followed by the actual line's stop sequence.
  c.fillStyle = sun;
  c.beginPath();
  c.arc(218, 202, 17, Math.PI, 2 * Math.PI);
  c.fill();
  c.strokeStyle = cream;
  c.lineWidth = 4;
  for (const y of [207, 216]) {
    c.beginPath();
    c.moveTo(185, y);
    c.bezierCurveTo(209, y - 11, 224, y + 11, 249, y);
    c.stroke();
  }
  const n = tram ? 3 : 5;
  c.fillStyle = cream;
  c.fillRect(320, 146, 142, 4);
  for (let j = 0; j < n; j++) {
    const active = j === (tram ? i - 5 : i);
    c.beginPath();
    c.arc(320 + (142 * j) / (n - 1), 148, active ? 13 : 7, 0, Math.PI * 2);
    c.fillStyle = active ? sun : cream;
    c.fill();
  }
  c.restore();
}

export function buildStopArt(w: StreetsWorld, stops: readonly Stop[]) {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 256 * Math.ceil(stops.length / 2);
  const ctx = canvas.getContext('2d')!;
  const metal: number[][] = [],
    paint: number[][] = [];
  const vertices: number[] = [],
    uv: number[] = [],
    indices: number[] = [];
  const riders = stops.map((stop, i) => {
    const { x, z } = stop,
      tram = stop.line === '03',
      central = Math.abs(x) < 24;
    const side = z > 0 ? 1 : -1; // from carriageway toward pavement
    const curb = central ? (tram ? -2.6 : 6) : tram ? -3.7 : side > 0 ? 7.1 : -101.4;
    const door = tram ? -2.07 : side > 0 ? 3.1 : -99.33;
    // Centrale: west of the old shelter canopy (starts at 4.16), and behind
    // the tram bollards. Keep terminal boards inboard of the zebra crossings.
    const sx = central ? (tram ? 9.91 : 3.32) : x + (tram ? -Math.sign(x) : 1) * 1.56;
    const sz = central ? (tram ? -3.65 : 7.54) : curb + side * 0.57;
    const y = w.height(sx, sz);
    function part(bottom: number, width: number, height: number, depth: number, color: number) {
      metal.push([sx, y + bottom + height / 2, sz, width, height, depth, color]);
    }
    part(0, 0.24, 0.065, 0.24, petrol);
    part(0.065, 0.155, 0.35, 0.155, 0x14666a);
    part(0.415, 0.17, 0.045, 0.17, gold);
    part(0.46, 0.085, 1.55, 0.085, petrol);
    part(2.01, 0.14, 0.07, 0.14, gold);
    part(2.08, 1.34, 0.66, 0.084, petrol);
    part(2.74, 1.35, 0.024, 0.098, gold);
    w.box(sx, sz, 0.24, 0.24, y, y + 2.08);
    w.box(sx, sz, 1.35, 0.098, y + 2.08, y + 2.764);
    paintPlate(ctx, stop, i);
    for (const face of [-1, 1]) {
      const k = vertices.length / 3;
      for (const v of [-1, 1])
        for (const u of [-1, 1]) {
          vertices.push(sx + face * u * 0.66, y + 2.41 + v * 0.324, sz + face * 0.044);
          uv.push(
            ((i % 2) * 512 + 256 + u * 248) / canvas.width,
            1 - (Math.floor(i / 2) * 256 + 128 - v * 122) / canvas.height,
          );
        }
      indices.push(k, k + 1, k + 2, k + 2, k + 1, k + 3);
    }
    // A pair of broken corner marks frames the door. At the old tram stop
    // tuck the line against the kerb lip, ahead of the palm's stone collar.
    const lip = central && tram ? 0.113 : 0.32;
    for (const s of [-1, 1]) {
      const px = x + s * 0.78;
      paint.push([px, y + 0.009, curb + side * lip, 0.55, 1, 0.065, gold]);
      if (!(central && tram)) {
        paint.push([px + s * 0.24, y + 0.009, curb + side * 0.49, 0.07, 1, 0.27, gold]);
        paint.push([px + s * 0.24, y + 0.009, curb + side * 0.735, 0.07, 1, 0.13, ivory]);
      }
    }
    // Bend toward the entrance only after passing the player's waiting disc.
    // At Centrale the gap east of the palm is for the other commuters.
    // Pass between the two original bus passengers at x=6.155 and 7.248.
    // Monte Alto has a palm immediately west of the landing.
    const wx = central
      ? tram
        ? 12.18
        : 6.7
      : stop.name === 'Monte Alto'
        ? x + 0.94
        : x + (tram ? Math.sign(x) : -1) * 1.09;
    const wz = central ? (tram ? -4.26 : 6.92) : z + side * 0.12;
    const bend = central && tram ? -2.49 : z - side * 0.99;
    const first = Math.abs(wz - bend),
      last = Math.hypot(x - wx, door - bend);
    const p: Resident = { id: 180 + i, x: wx, z: wz, y, yaw: 0, alarm: 0, phase: i, walk: 0 };
    return { p, tram, side, wx, wz, bend, first, last, door, lastTime: 0, swapped: false };
  });

  function batch(rows: number[][], geo: T.BufferGeometry, material: T.Material, name: string) {
    const mesh = new T.InstancedMesh(geo, material, rows.length);
    const matrix = new T.Matrix4(),
      color = new T.Color();
    rows.forEach(([x, y, z, width, height, depth, tint], i) => {
      mesh.setMatrixAt(i, matrix.makeScale(width, height, depth).setPosition(x, y, z));
      mesh.setColorAt(i, color.setHex(tint));
    });
    mesh.name = name;
    mesh.receiveShadow = true;
    mesh.castShadow = rows === metal;
    w.scene.add(mesh);
  }
  batch(metal, new T.BoxGeometry(), new T.MeshPhongMaterial({ shininess: 32 }), 'Fermate • smalto');
  batch(
    paint,
    new T.PlaneGeometry().rotateX(-Math.PI / 2),
    new T.MeshLambertMaterial({ polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
    'Fermate • salita',
  );
  const atlas = new T.CanvasTexture(canvas);
  atlas.colorSpace = T.SRGBColorSpace;
  atlas.anisotropy = 4;
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  const signs = new T.Mesh(
    geo,
    new T.MeshLambertMaterial({ map: atlas, emissiveMap: atlas, emissive: 0x525252 }),
  );
  signs.name = 'Porto Lume • 08 / 03';
  w.scene.add(signs);

  const people: Resident[] = [];
  return (t: number, index: number, busTime: number, tramIndex: number, tramTime: number): Resident[] => {
    people.length = 0;
    for (let i = 0; i < riders.length; i++) {
      const r = riders[i];
      const { p, tram, side, wx, wz, bend, first, last, door } = r;
      // Drive both legs from actual dwell time. A newly rendered stop, a
      // reloaded clock or a 10× wait can begin on any frame of the exchange.
      const present = tram ? tramIndex === i : index === i;
      const elapsed = present ? Math.max(0, (tram ? tramTime : busTime) - 0.23) : 0;
      if (!present || elapsed < r.lastTime) r.swapped = false;
      r.lastTime = elapsed;
      const length = first + last,
        duration = length / (tram ? 1.85 : 2.25);
      // One narrow doorway: finish boarding before the next rider steps out.
      const returning = elapsed >= duration + 0.16;
      if (returning && !r.swapped) {
        p.id = p.id === 180 + i ? 188 + i : 180 + i;
        r.swapped = true;
      }
      if (elapsed >= duration && !returning) continue;
      const d = length * Math.max(0, returning ? 2 - (elapsed - 0.16) / duration : elapsed / duration);
      const u = Math.max(0, (d - first) / last);
      const dx = stops[i].x - wx;
      p.x = wx + u * dx;
      p.z = d <= first ? wz - side * d : bend + (door - bend) * u;
      p.y = w.height(p.x, p.z) + 0.19 * Math.max(0, 1 - (length - d) / 0.36);
      p.walk = Math.min(1, d * 4);
      p.phase = i + (returning ? 2 * length - d : d) * 4.7;
      const facing = side > 0 ? 0 : Math.PI;
      const turn = Math.atan2(side * dx, Math.abs(door - bend));
      const glance = 0.23 * Math.sin(0.79 * t + 3 * i);
      p.yaw =
        facing +
        turn * Math.min(1, Math.max(0, (d - first + 0.15) / 0.3)) +
        (returning ? Math.PI * Math.min(1, d / 0.55) : 0) +
        (1 - p.walk) * glance;
      people.push(p);
    }
    return people;
  };
}
