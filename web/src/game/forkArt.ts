import * as T from 'three';
import { Masonry } from './cityMesh';
import type { StreetsWorld } from './spatial';
import type { RigArt } from './fleetTypes';
import { home, bed, pickup, reach, bedHeight, type createFork } from './forkDuty';

const ink = 0x173a51,
  sea = 0x14666a,
  cream = 0xfff4da,
  amber = 0xffb338,
  rust = 0xaf4935,
  steel = 0x526270,
  blue = 0x54dced;
// Exporter kept the chevron tread and lug bolts in v4_body. Split only
// those triangles out of our copy, preserving normals and original atlas UVs.
function rollingGear(truck: T.Group) {
  const mesh = (name: string) => truck.getObjectByName(name) as T.Mesh;
  const body = mesh('v4_body'),
    wheels = [mesh('v4_wheel0'), mesh('v4_wheel1')];
  const geo = body.geometry,
    idx = geo.getIndex()!,
    v = geo.getAttribute('position');
  const bins: number[][] = [[], [], []];
  function part(i: number) {
    const x = v.getX(i),
      y = v.getY(i),
      z = Math.abs(v.getZ(i));
    const front = x < 0.6,
      c = wheels[front ? 0 : 1].position,
      r = Math.hypot(x - c.x, y - c.y);
    const tread = front
      ? z >= 0.413 && z <= 0.681 && ((r > 0.246 && r < 0.253) || (r > 0.35 && r < 0.3546))
      : z >= 0.408 && z <= 0.642 && ((r > 0.168 && r < 0.175) || (r > 0.274 && r < 0.278));
    const bolts = front ? z > 0.695 && r > 0.11 && r < 0.139 : z > 0.654 && r > 0.08 && r < 0.108;
    return tread || bolts ? (front ? 1 : 2) : 0;
  }
  for (let i = 0; i < idx.count; i += 3) {
    const a = idx.getX(i),
      b = idx.getX(i + 1),
      c = idx.getX(i + 2),
      k = part(a);
    bins[k && part(b) === k && part(c) === k ? k : 0].push(a, b, c);
  }
  body.geometry = geo.clone();
  body.geometry.setIndex(bins[0]);
  wheels.forEach((axle, i) => {
    const g = geo.clone();
    g.setIndex(bins[i + 1]);
    const tread = new T.Mesh(g, body.material);
    tread.name = 'Quay tread';
    tread.position.copy(axle.position).negate();
    axle.add(tread);
  });
  return wheels;
}
export function forkArt(w: StreetsWorld, fleet: T.Group[], rig: ReturnType<typeof createFork>): RigArt {
  const pier = new T.Group();
  pier.name = 'Molo Est · Officina 25';
  w.scene.add(pier);
  const truck = fleet[4].clone();
  truck.name = 'Quay 25 · Servizio';
  truck.visible = true;
  pier.add(truck);
  const wheels = rollingGear(truck),
    fork = truck.getObjectByName('v4_fork')!,
    driver = truck.getObjectByName('Stevedore')!;
  truck.traverse((o) => {
    if (o instanceof T.Mesh) o.castShadow = o.receiveShadow = true;
  });
  const m = new Masonry(),
    box = m.box.bind(m),
    deck = m.deck.bind(m);
  const paint = new T.MeshLambertMaterial({ vertexColors: true }),
    lamp = new T.MeshBasicMaterial({ vertexColors: true });
  function batch(name: string, material: T.Material = paint) {
    const a = m.mesh(material);
    a.name = name;
    a.castShadow = material === paint;
    pier.add(a);
    return a;
  }
  // Brine-darkened piles, concrete expansion joints, fenders and striped kerbs.
  box(110, -0.48, 31.25, 40, 0.6, 27.5, 0x918b80);
  for (let i = 0; i < 8; i++)
    for (let j = 0; j < 5; j++) {
      const x = 92.5 + 5 * i,
        z = 20.25 + 5.5 * j;
      deck(x, 0.121, z, 4.975, 5.475, [0xada698, 0xaba499, 0xb3aa9b, 0xaea794][(i + 3 * j) % 4]);
      if (i === 0 || i === 7 || j === 4 || j === 0) {
        m.ring(x, -2.6, z, 0.43, 2.12, 0.46, steel);
        m.ring(x, -0.89, z, 0.49, 0.33, 0.49, 0x8c6b52);
      }
    }
  for (const x of [90.32, 129.68])
    for (let i = 0; i < 13; i++) {
      const z = 18.6 + i * 2.1;
      box(x, 0.12, z, 0.35, 0.24, 2.08, i % 2 ? amber : ink);
      if (i % 2) {
        m.ring(x, 0.36, z, 0.14, 0.37, 0.13, ink);
        m.ring(x, 0.73, z, 0.2, 0.06, 0.2, amber);
      }
    }
  for (let i = 0; i < 40; i++) {
    const x = 90.5 + i;
    box(x, 0.12, 44.78, 0.994, 0.16, 0.36, i % 2 ? ink : amber);
    if (i % 4 === 1) {
      box(x, -0.91, 44.94, 0.53, 1.01, 0.12, ink);
      box(x, -0.6, 44.994, 0.3, 0.56, 0.012, steel);
      m.ring(x, 0.12, 44.28, 0.15, 0.51, 0.14, ink);
      m.ring(x, 0.63, 44.28, 0.21, 0.08, 0.21, amber);
    }
  }
  for (const z of [21.5, 28, 34.5, 41]) {
    const col = z === 28 ? rust : z === 41 ? 0xd48b37 : sea;
    box(92.18, 0.12, z, 2.38, 2.46, 5.88, col);
    for (let k = -9; k <= 9; k++) box(93.39, 0.22, z + k * 0.296, 0.08, 2.23, 0.104, col);
    for (const s of [-1, 1]) {
      box(93.39, 0.12, z + s * 2.86, 0.13, 2.46, 0.14, ink);
      box(93.39, 1.27 + s * 1.23, z, 0.13, 0.08, 5.84, steel);
      box(92.18, 0.2, z + s * 2.956, 2.22, 2.28, 0.045, col);
      for (const a of [-1, 1]) box(92.18 + a * 0.59, 0.29, z + s * 2.99, 0.042, 2.07, 0.04, 0xd4c3a0);
    }
    box(93.444, 1.89, z + 1.77, 0.025, 0.42, 1.5, cream);
    for (let i = 0; i < 9; i++) box(93.46, 1.935, z + 1.21 + i * 0.12, 0.012, 0.29, i % 3 ? 0.04 : 0.082, ink);
  }
  // Bed 02 has an inset chequer apron and corner reflectors.
  box(124.83, 0.12, 34, 3.34, bedHeight - 0.15, 2.77, ink);
  box(124.83, 0.12 + bedHeight - 0.15, 34, 3.46, 0.15, 2.92, steel);
  for (let k = -6; k <= 6; k++) box(123.094, 0.705, 34 + k * 0.215, 0.015, 0.107, 0.21, k % 2 ? amber : ink);
  for (const s of [-1, 1]) {
    deck(124.83, 0.845, 34 + s * 0.96, 3.42, 0.12, amber);
    box(126.32, 0.84, 34 + s * 1.29, 0.18, 0.63, 0.18, rust);
    box(126.32, 1.29, 34 + s * 1.29, 0.19, 0.1, 0.19, cream);
  }
  for (let k = 0; k < 9; k++) deck(125.6 + k * 0.065, 0.844, 34, 0.027, 1.57, ink);
  // Slip-resistant wayfinding: two painted lanes and a swept four metre turn.
  for (const s of [-1, 1]) {
    deck(home.x + s * 1.23, 0.132, 35, 0.104, 10, cream);
    deck(118.55, 0.132, bed.z + s * 1.23, 9.1, 0.104, cream);
    deck(home.x + s * 1.43, 0.133, 30, 0.14, 4.65, blue);
    deck(110, 0.133, 30 + s * 2.32, 2.98, 0.116, blue);
  }
  for (let k = 0; k < 10; k++) deck(110, 0.138, 30.65 + k, 0.13, 0.62, amber);
  for (let k = 0; k < 9; k++) deck(114.46 + k, 0.138, 34, 0.62, 0.13, amber);
  for (let k = 0; k < 24; k++) {
    const a = (k * Math.PI) / 48,
      b = a + Math.PI / 48;
    const pt = (angle: number, r: number): [number, number, number] => [
      114 - r * Math.cos(angle),
      0.136,
      30 + r * Math.sin(angle),
    ];
    for (const r of [2.77, 4, 5.23])
      if (r !== 4 || k % 4 < 3)
        m.face(r === 4 ? amber : blue, pt(a, r - 0.065), pt(a, r + 0.065), pt(b, r + 0.065), pt(b, r - 0.065));
  }
  for (let k = 0; k < 5; k++) deck(110, 0.136, 18.24 + k * 1.48, 2.12, 0.66, cream);
  // Inset directional triangles, readable even at low resolution.
  for (const z of [33, 36, 38]) m.face(amber, [109.51, 0.142, z], [110, 0.142, z + 0.54], [110.49, 0.142, z]);
  for (const x of [115, 118, 121]) m.face(amber, [x, 0.142, 34.49], [x + 0.54, 0.142, 34], [x, 0.142, 33.51]);
  // The staff portal straddles the existing promenade rail. All legs are
  // inside its collision strip or behind it, keeping the bench route open.
  for (const s of [-1, 1]) {
    const x = 110 + s * 1.37;
    box(x, 0.12, 17.22, 0.2, 3.16, 0.2, ink);
    box(x, 0.34, 17.22, 0.238, 0.82, 0.24, amber);
    for (let j = 0; j < 3; j++) box(x, 0.43 + j * 0.26, 17.22, 0.244, 0.12, 0.245, ink);
    box(x, 0.12, 18, 0.09, 1.04, 1.25, sea);
    box(x, 1.16, 18, 0.14, 0.09, 1.28, amber);
  }
  box(110, 2.54, 17.22, 3.15, 0.8, 0.28, sea);
  box(110, 3.34, 17.22, 3.27, 0.085, 0.39, amber);
  for (const [x, z] of [
    [98, 18.11],
    [127, 18.11],
    [96, 44.46],
    [127, 44.46],
  ]) {
    m.ring(x, 0.12, z, 0.187, 0.53, 0.187, amber);
    m.ring(x, 0.65, z, 0.09, 4.61, 0.066, ink);
    box(x, 5.26, z, 1.11, 0.36, 0.29, ink);
    for (const s of [-1, 1]) box(x + s * 0.46, 5.05, z, 0.074, 0.21, 0.08, steel);
  }
  box(110, 0.12, 44.44, 0.16, 2.14, 0.17, ink);
  box(110, 1.55, 44.44, 3.03, 0.85, 0.18, sea);
  box(129.52, 0.12, 34, 0.18, 1.8, 0.18, ink);
  box(129.52, 1.6, 34, 0.18, 0.85, 3.03, sea);
  batch('Cantieri · East freight apron');
  for (const [x, z] of [
    [98, 18.11],
    [127, 18.11],
    [96, 44.46],
    [127, 44.46],
  ])
    box(x, 5.29, z, 0.96, 0.24, 0.295, cream);
  for (const x of [108.63, 111.37]) box(x, 2.28, 17.22, 0.225, 0.13, 0.23, blue);
  const lamps = batch('Pier floodlights', lamp);
  // Pools of work light, independent of the city's dynamic light budget.
  const pool = document.createElement('canvas');
  pool.width = pool.height = 128;
  const brush = pool.getContext('2d')!;
  const gradient = brush.createRadialGradient(64, 64, 0, 64, 64, 64);
  gradient?.addColorStop(0, 'rgba(255,225,166,0.42)');
  gradient?.addColorStop(1, 'rgba(255,215,143,0)');
  brush.fillStyle = gradient;
  brush.fillRect(0, 0, 128, 128);
  const glow = new T.CanvasTexture(pool);
  glow.colorSpace = T.SRGBColorSpace;
  for (const x of [98, 123]) for (const z of [23, 39]) m.deck(x, 0.147, z, 13, 10, cream, [0, 0, 1023, 1023]);
  const pools = batch(
    'Sodium spill',
    new T.MeshBasicMaterial({ map: glow, transparent: true, depthWrite: false, blending: T.AdditiveBlending }),
  );
  // Local sign atlas, four faces, one draw.
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d')!;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ['25   MOLO EST', '01   CARICO', '02   SCARICO', 'STAFF   •   25'].forEach((text, j) => {
    const y = j * 256;
    ctx.fillStyle = '#14666a';
    ctx.fillRect(0, y, 1024, 256);
    ctx.fillStyle = '#fff4da';
    ctx.font = '900 122px sans-serif';
    ctx.fillText(text, 512, y + 125, 940);
    ctx.fillStyle = '#ffb338';
    ctx.fillRect(38, y + 222, 948, 9);
  });
  const atlas = new T.CanvasTexture(canvas);
  atlas.colorSpace = T.SRGBColorSpace;
  m.frame(110, 17.07, 2);
  m.panel(0, 2.56, 0, 3.09, 0.76, 0xffffff, [0, 0, 1023, 255]);
  m.frame(110, 44.34, 2);
  m.panel(0, 1.57, 0, 3, 0.81, 0xffffff, [0, 256, 1023, 511]);
  m.frame(129.42, 34, 3);
  m.panel(0, 1.62, 0, 3, 0.81, 0xffffff, [0, 512, 1023, 767]);
  m.frame();
  m.panel(110, 2.56, 17.37, 3.09, 0.76, 0xffffff, [0, 768, 1023, 1023]);
  batch('Enamel · 25', new T.MeshBasicMaterial({ map: atlas }));
  // A two-way timber skid, closed ends on neither channel. Underside at
  // 204 mm; the tapered blades seat against its first cross-board.
  for (const x of [-0.61, 0, 0.61]) {
    box(x, 0, 0, 0.122, 0.204, 1, 0xa46d42);
    box(x, 0.016, 0, 0.144, 0.041, 1, 0x764627);
  }
  for (let i = -3; i <= 3; i++) box(0, 0.204, i * 0.142, 1.38, 0.056, 0.135, i % 2 ? 0xd6a061 : 0xe3b57a);
  for (const x of [-0.33, 0.33]) {
    box(x, 0.26, 0, 0.638, 0.53, 0.935, 0xb97845);
    for (let i = 0; i < 4; i++) box(x, 0.28 + i * 0.126, 0, 0.649, 0.108, 0.945, i % 2 ? 0xd99753 : 0xe1a664);
    for (const s of [-1, 1]) {
      box(x + s * 0.248, 0.26, 0, 0.064, 0.548, 0.967, sea);
      box(x, 0.41, s * 0.482, 0.34, 0.22, 0.014, cream);
      for (let j = 0; j < 5; j++) box(x - 0.12 + j * 0.052, 0.45, s * 0.491, 0.021, 0.136, 0.006, ink);
    }
  }
  const pallet = batch('Freight 01 · Ligurian citrus');
  // A hydraulic stroke indicator on the right mast, visible from the seat.
  box(-0.365, 1.23, -0.354, 0.048, 0.64, 0.076, ink);
  for (let j = 0; j <= 8; j++)
    box(-0.337, 1.26 + j * 0.071, -0.354, 0.012, 0.008, 0.066, j === 7 ? amber : cream);
  truck.add(batch('Lift scale'));
  box(-0.324, 0, -0.354, 0.024, 0.026, 0.086, amber);
  const needle = batch('Stroke', lamp);
  truck.add(needle);
  box(-0.328, 1.858, -0.354, 0.04, 0.045, 0.085, 0x65ffb2);
  const ready = batch('Transfer ready', lamp);
  truck.add(ready);
  function update(first: boolean) {
    ready.visible = rig.seated;
    const p = rig.pose;
    truck.position.set(p.x, p.y, p.z);
    truck.rotation.set(0, -Math.PI / 2 - p.yaw, 0);
    driver.visible = !first;
    fork.position.y = rig.lift;
    needle.position.y = 1.26 + (0.568 * rig.lift) / 0.86;
    wheels.forEach((o) => (o.rotation.z = rig.distance / o.position.y));
    if (rig.carrying) {
      pallet.position.set(p.x + reach * Math.sin(p.yaw), p.y + rig.lift - 0.02, p.z - reach * Math.cos(p.yaw));
      pallet.rotation.y = -p.yaw;
    } else {
      const spot = rig.done ? bed : pickup;
      pallet.position.set(spot.x, p.y + (rig.done ? bedHeight : 0), spot.z);
      pallet.rotation.y = rig.done ? -Math.PI / 2 : Math.PI;
    }
  }
  update(false);
  return {
    draw({ cam, first, active, climate }) {
      pier.visible = active || Math.hypot(cam.position.x - 110, cam.position.z - 31) < 460;
      lamps.visible = pools.visible = climate.night > 0.12;
      pools.material.opacity = climate.night;
      update(first);
    },
  };
}
