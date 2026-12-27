import * as T from 'three';
import { Masonry } from './cityMesh';
import { home, west, pit, skip, swing, type createDigger } from './diggerDuty';
import type { RigArt } from './fleetTypes';
import type { StreetsWorld } from './spatial';

const ink = 0x173a51,
  teal = 0x14666a,
  gold = 0xffb338,
  ivory = 0xfff4da,
  rust = 0xb85032,
  steel = 0x668391;
const sides = [-1, 1];
function group(parent: T.Object3D, name: string, x = 0, y = 0, z = 0) {
  const g = new T.Group();
  g.name = name;
  parent.add(g);
  g.position.set(x, y, z);
  return g;
}
function gate(root: T.Group) {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#173a51';
  ctx.fillRect(0, 0, 1024, 256);
  ctx.strokeStyle = '#ffb338';
  ctx.lineWidth = 8;
  ctx.strokeRect(10, 10, 1004, 236);
  ctx.fillStyle = '#ffb338';
  ctx.fillRect(36, 36, 196, 184);
  ctx.fillStyle = '#173a51';
  ctx.font = '900 134px sans-serif';
  ctx.fillText('07', 42, 179, 182);
  ctx.fillStyle = '#fff4da';
  ctx.font = '900 83px sans-serif';
  ctx.fillText('QUARRY HX', 272, 120, 700);
  ctx.fillStyle = '#ffcf71';
  ctx.font = 'bold 46px sans-serif';
  ctx.fillText('WEST PIER   /   STAFF ONLY', 275, 193, 694);
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 8;
  const sign = new T.Mesh(new T.PlaneGeometry(2.68, 0.67), new T.MeshBasicMaterial({ map, toneMapped: false }));
  sign.name = 'West pier • staff entrance';
  sign.position.set(0, 2.47, -12.449);
  sign.rotation.y = Math.PI;
  root.add(sign);
}
export function diggerArt(w: StreetsWorld, fleet: T.Group[], rig: ReturnType<typeof createDigger>): RigArt {
  const root = group(w.scene, 'West pier • Quarry HX 07', west.x, west.y, west.z);
  const m = new Masonry(),
    paint = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }),
    bulbs = new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
  function flush(parent: T.Object3D, name: string, material: T.Material = paint) {
    const mesh = m.mesh(material);
    mesh.name = name;
    parent.add(mesh);
    mesh.castShadow = material === paint;
    return mesh;
  }
  // Salt-streaked perimeter beams, paired mooring bitts and black rubber fenders.
  m.box(0, -0.65, 1.25, 40, 0.63, 27.5, 0x797b7a);
  for (let j = 0; j < 5; j++)
    for (let i = 0; i < 8; i++) {
      const x = -17.5 + i * 5,
        z = -9.75 + j * 5.5;
      m.box(
        x,
        -0.04,
        z,
        4.982,
        0.04,
        5.482,
        [0xb1a995, 0xaba593, 0xb5ad9d, 0xafa89b][(j * 7 + i * 3 + i * j) % 4],
      );
      for (const d of sides) m.deck(x + 2.35 * d, 0.002, z + 2.6, 0.072, 0.072, steel);
    }
  for (const d of sides) {
    m.deck(d * 18.94, 0.005, 1.25, 0.16, 26.8, gold);
    m.deck(d * 1.33, 0.005, -8.6, 0.105, 7.6, ivory);
    m.box(d * 1.12, 0, -12.35, 0.15, 2.91, 0.16, ink);
    for (let j = 0; j < 5; j++) m.box(d * 1.12, 0.1 + j * 0.4, -12.35, 0.16, 0.17, 0.17, gold);
    for (let j = 0; j < 6; j++) {
      const z = -10 + j * 4.7;
      m.ring(d * 19.15, -2.5, z, 0.53, 1.85, 0.53, 0x384954);
      m.box(d * 19.8, -1.12, z, 0.398, 1.17, 0.82, 0x24343c);
      m.box(d * 19.78, 0.05, z, 0.39, 0.07, 0.82, gold);
    }
    for (const x of [7, 15]) {
      m.ring(d * x, -2.5, 14, 0.6, 1.85, 0.6, ink);
      m.box(d * x, 0, 13, 1, 0.13, 0.57, ink);
      for (const i of sides) {
        m.ring(d * x + i * 0.26, 0.13, 13, 0.135, 0.34, 0.16, ink);
        m.ring(d * x + i * 0.26, 0.47, 13, 0.2, 0.08, 0.2, gold);
      }
    }
    for (const z of [-9, 10]) {
      const x = d * 16;
      m.box(x, 0, z, 0.79, 0.56, 0.79, ink);
      m.ring(x, 0.56, z, 0.14, 5.8, 0.078, steel);
      m.box(x, 6.31, z, 1.64, 0.11, 0.19, ink);
      for (const i of sides) m.box(x + i * 0.56, 6.06, z, 0.62, 0.47, 0.28, ink);
    }
  }
  m.box(0, 2.11, -12.35, 2.74, 0.72, 0.18, ink);
  gate(root);
  for (let i = -19; i <= 19; i++) m.deck(i, 0.005, 14.38, 0.74, 0.21, i % 2 ? gold : ink);
  // Stack corrugated freight boxes with recessed doors, hinges and rubbed edges.
  for (const d of sides)
    for (let i = 0; i < 3; i++) {
      const x = d * (11.3 + 2.68 * (i % 2)),
        y = i === 2 ? 2.56 : 0,
        z = d * 3;
      const color = [teal, rust, 0xcd8534][d < 0 ? i : 2 - i];
      m.box(x, y, z, 2.39, 2.56, 6.1, color);
      for (const s of sides) {
        for (let k = 0; k < 20; k++) m.box(x + s * 1.2, y + 0.1, z - 2.85 + k * 0.3, 0.06, 2.36, 0.12, color);
        for (const h of [0, 2.47]) m.box(x, y + h, z + s * 3.05, 2.48, 0.09, 0.08, ink);
        for (const t of [-0.99, -0.19, 0.19, 0.99])
          m.box(x + t, y + 0.12, z + s * 3.08, 0.046, 2.32, 0.052, steel);
        m.box(x - 0.57, y + 1.81, z + s * 3.054, 0.49, 0.31, 0.007, ivory);
      }
      for (let k = -4; k <= 4; k++) if (i !== 0) m.box(x + k * 0.24, y + 2.56, z, 0.115, 0.028, 5.9, color);
    }
  for (let i = 0; i < 72; i++) {
    const a = (i * Math.PI) / 36,
      b = a + 0.061;
    m.face(
      i % 2 ? ivory : gold,
      [5.9 * Math.sin(a), 0.008, 5.9 * Math.cos(a)],
      [5.9 * Math.sin(b), 0.008, 5.9 * Math.cos(b)],
      [6.14 * Math.sin(b), 0.008, 6.14 * Math.cos(b)],
      [6.14 * Math.sin(a), 0.008, 6.14 * Math.cos(a)],
    );
  }
  flush(root, 'Molo Ovest • breakwater & freight');
  for (const d of sides) {
    m.ring(d * 1.12, 2.91, -12.35, 0.099, 0.15, 0.082, gold);
    for (const z of [-9, 10])
      for (const i of sides) m.box(d * 16 + i * 0.56, 6.1, z - Math.sign(z) * 0.15, 0.54, 0.36, 0.044, ivory);
  }
  flush(root, 'Floodlights', bulbs);
  const bin = group(root, 'Teal receiving skip', skip.x - west.x, 0, skip.z - west.z);
  bin.rotation.y = -home - (swing * Math.PI) / 180;
  m.box(0, 0, 0, 2.28, 0.11, 2.28, ink);
  for (const s of sides) {
    m.box(s * 1.1, 0.11, 0, 0.078, 0.58, 2.28, teal);
    m.box(0, 0.11, s * 1.1, 2.1, 0.58, 0.078, teal);
    m.box(s * 1.1, 0.69, 0, 0.12, 0.06, 2.3, 0x43ddcd);
    m.box(0, 0.69, s * 1.1, 2.06, 0.06, 0.12, 0x43ddcd);
    for (let i = -2; i <= 2; i++) m.box(i * 0.42, 0.11, s * 1.15, 0.07, 0.58, 0.06, teal);
  }
  flush(bin, 'Reinforced side rails');
  const stock = group(root, 'Amber dig lane', pit.x - west.x, 0, pit.z - west.z);
  stock.rotation.y = -home;
  for (const s of sides) m.deck(s * 1.29, 0.01, 0, 0.14, 2.62, gold);
  m.deck(0, 0.01, -1.31, 2.72, 0.14, gold);
  const gravel = [0xb87a3f, 0xd29b56, 0xf9c473, 0xe8ac5e];
  m.ring(0, 0, -0.18, 1.05, 0.45, 0.51, gravel[0], 11);
  for (let i = 0; i < 58; i++) {
    const r = Math.sqrt(i / 58),
      x = r * Math.sin(i * 2.4),
      z = r * Math.cos(i * 2.4) - 0.18;
    m.ring(x, 0, z, 0.16, 0.19 + 0.43 * (1 - r * r) + 0.065 * Math.sin(i * 12), 0.09, gravel[i % 4], 5);
  }
  const mound = flush(stock, 'Limestone fines');
  // Reuse GLB paint and the wrist-local bucket from animatePort. All axes
  // below use native -X forward, +Y up, with the slew bearing at (0,0,0).
  const crane = group(root, 'HX 07 • turntable');
  function part(name: string, parent: T.Group) {
    const mesh = fleet[5].getObjectByName('v5_' + name)!.clone(false);
    mesh.name = 'Quarry • ' + name;
    mesh.position.set(-1.02, 0, 0);
    mesh.rotation.set(0, 0, 0);
    parent.add(mesh);
    return mesh;
  }
  const tracks = part('body', root);
  tracks.rotation.y = Math.PI * 1.5 - home;
  tracks.position.applyQuaternion(tracks.quaternion);
  const upper = part('upper', crane);
  const cab = group(crane, 'HX 07 • operator station');
  m.box(-0.97, 1.19, 0.424, 0.12, 0.21, 0.88, gold);
  m.box(-0.97, 1.4, 0.424, 0.14, 0.053, 0.88, ink);
  m.box(-0.42, 2.62, 0.424, 1.13, 0.095, 0.91, ink);
  for (const s of sides) {
    const z = 0.424 + s * 0.408;
    m.box(-0.97, 1.42, z, 0.055, 1.2, 0.039, ink);
    m.box(-0.54, 1.42, z, 0.87, 0.035, 0.047, gold);
    m.box(-0.79, 1.31, 0.424 + s * 0.29, 0.14, 0.21, 0.14, ink);
    m.ring(-0.79, 1.52, 0.424 + s * 0.29, 0.022, 0.19, 0.018, steel);
    m.ring(-0.79, 1.71, 0.424 + s * 0.29, 0.041, 0.091, 0.038, ink);
    m.ring(-0.79, 1.801, 0.424 + s * 0.29, 0.035, 0.015, 0.028, s === 1 ? gold : rust);
  }
  m.box(-0.998, 1.453, 0.424, 0.081, 0.14, 0.25, ink);
  for (let i = 0; i < 6; i++)
    m.box(-0.954, 1.49, 0.324 + i * 0.04, 0.01, 0.055, 0.023, i < 4 ? 0x41ddc5 : gold);
  flush(cab, 'Twin hydraulic controls');
  const boomLength = Math.hypot(1.666, 0.978),
    stickLength = Math.hypot(0.235, 1.622);
  const boom = group(crane, 'HX 07 • boom', -1.238, 1.281, -0.337),
    stick = group(boom, 'HX 07 • stick', -boomLength),
    bucket = part('bucket', stick);
  bucket.position.set(-stickLength, 0, 0);
  // Closed side plates, axle bosses and chrome rams, batched per rigid link.
  function link(parent: T.Group, length: number, width: number, h: number) {
    m.box(-length / 2, -h / 2, 0, length, h, width, gold);
    for (const d of sides) {
      m.box(-length / 2, -h * 0.3, d * width * 0.5, length - 0.27, h * 0.6, 0.022, 0xffcd57);
      m.box(-length * 0.65, -0.029, d * (width * 0.5 + 0.016), length * 0.28, 0.058, 0.012, ink);
      const z = d * (width * 0.5 + 0.035);
      m.box(-length * 0.34, h * 0.31, z, length * 0.54, 0.082, 0.075, ink);
      m.box(-length * 0.33, h * 0.32, z, length * 0.4, 0.084, 0.078, gold);
      m.box(-length * 0.785, h * 0.36, z, length * 0.35, 0.045, 0.043, 0xc6d2ce);
      for (const x of [0, -length]) m.box(x, h * 0.17, z, 0.16, 0.12, 0.086, steel);
    }
    function boss(x: number, r: number, depth: number, color: number) {
      for (let i = 0; i < 12; i++) {
        const p = (j: number, z: number): [number, number, number] => [
          x + Math.cos((j * Math.PI) / 6) * r,
          Math.sin((j * Math.PI) / 6) * r,
          z,
        ];
        m.face(color, p(i, -depth), p(i + 1, -depth), p(i + 1, depth), p(i, depth));
        for (const d of sides) m.face(color, [x, 0, d * depth], p(i, d * depth), p(i + 1, d * depth));
      }
    }
    boss(0, h * 0.62, width * 0.5 + 0.084, ink);
    boss(0, h * 0.38, width * 0.5 + 0.091, steel);
    boss(0, h * 0.17, width * 0.5 + 0.097, ink);
    if (parent === stick) boss(-length, 0.079, 0.242, steel);
    flush(parent, 'Hydraulic link');
  }
  link(boom, boomLength, 0.296, 0.276);
  link(stick, stickLength, 0.206, 0.209);
  for (let j = 0; j < 3; j++)
    for (let i = 0; i < 5; i++)
      m.ring(
        -0.17 + j * 0.145,
        -0.43,
        -0.26 + i * 0.13,
        0.093,
        0.23 + 0.045 * Math.sin(i + 3 * j),
        0.056,
        gravel[(j + i) % 4],
        6,
      );
  const load = flush(bucket, 'Bucket • limestone');
  const fall = group(crane, 'Gravel discharge');
  for (let i = 0; i < 20; i++)
    m.ring(0.22 * Math.sin(i * 2), i * 0.024, 0.28 * Math.cos(i * 3), 0.07, 0.12, 0.04, gravel[i % 4], 5);
  flush(fall, 'Falling stone');
  m.ring(0, 0.11, 0, 0.59, 0.245, 0.28, gravel[0], 10);
  for (let i = 0; i < 28; i++)
    m.ring(
      0.47 * Math.sin(i * 2),
      0.11,
      0.42 * Math.cos(i * 3),
      0.15,
      0.21 + 0.09 * Math.sin(i),
      0.06,
      gravel[i % 4],
      5,
    );
  const receipt = flush(bin, 'Delivered stone');
  const guideMat = new T.MeshBasicMaterial({ toneMapped: false });
  const guide = new T.Mesh(new T.RingGeometry(0.35, 0.39, 32), guideMat);
  guide.name = 'Tool plumb mark';
  guide.rotation.x = -Math.PI / 2;
  crane.add(guide);

  for (const d of sides) {
    m.ring(d * 1.34, 0, -0.79, 0.085, 0.64, 0.069, ink);
    m.ring(d * 1.34, 0.64, -0.79, 0.094, 0.16, 0.094, ivory);
  }
  const amber = new T.MeshBasicMaterial({ vertexColors: true }),
    mint = amber.clone();
  const left = flush(stock, 'Dig lamps', amber),
    right = left.clone();
  right.material = mint;
  right.name = 'Bin lamps';
  bin.add(right);
  return {
    draw({ active, first, cam, climate }) {
      const range = Math.hypot(cam.position.x - west.x, cam.position.z - west.z);
      root.visible = active || range < 390;
      if (!root.visible) return;
      const { angle, reach, height, curl, phase, elapsed, ready } = rig.tool;
      const dumped = phase === 'delivered',
        dumping = phase === 'dumping',
        full = phase === 'full' || dumping;
      upper.visible = !first;
      cab.visible = first;
      crane.rotation.y = Math.PI * 1.5 - rig.pose.yaw;
      // Elbow-up two-link solution. Height and reach are wrist coordinates;
      // levelling the bucket in world space holds the load throughout the lift.
      const dx = reach - 1.238,
        dy = height - 1.281,
        r = Math.hypot(dx, dy);
      const alpha =
        Math.atan2(dy, dx) + Math.acos((boomLength ** 2 + r * r - stickLength ** 2) / (2 * boomLength * r));
      const beta = Math.atan2(dy - boomLength * Math.sin(alpha), dx - boomLength * Math.cos(alpha));
      boom.rotation.z = -alpha;
      stick.rotation.z = alpha - beta;
      bucket.rotation.z = curl + beta;
      load.visible = phase === 'scooping' ? elapsed > 0.31 : full && (!dumping || elapsed < 0.58);
      mound.scale.y = phase === 'empty' || (phase === 'scooping' && elapsed < 0.31) ? 1 : 0.68;
      fall.visible = dumping && elapsed >= 0.58 && elapsed < 1.12;
      fall.position.set(-reach - 0.32, Math.max(0.11, height - 0.61 - 4.905 * (elapsed - 0.58) ** 2), -0.337);
      receipt.visible = dumped || (dumping && elapsed >= 1.05);
      guide.visible = active && !dumped;
      amber.color.setHex(ready && !full ? 0x53ff90 : active && !full && !dumped ? gold : steel);
      mint.color.setHex(ready && full ? 0x53ff90 : active && full ? 0x55ffe4 : steel);
      guide.position.set(-reach, angle <= 4 ? 0.015 : angle >= 55 ? 0.13 : 0.014, -0.337);
      guideMat.color.setHex(ready ? 0x51ff90 : full ? 0x61ffe2 : gold);
      bulbs.color.setScalar(1 + climate.night * 0.75);
    },
  };
}
