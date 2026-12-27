import * as T from 'three';
import { Masonry } from './cityMesh';
import { rescueSite } from './heliDuty';
import type { RigDraw } from './fleetTypes';

const cream = 0xfff3d6,
  coral = 0xf34424,
  ink = 0x14283c,
  teal = 0x086775,
  gold = 0xffba30,
  steel = 0x91adb6;
type P = [number, number, number];
const sides = [-1, 1];

// Gabbiano. Cross-sections in local Z; the lower crease carries the gold cheatline.
export function gabbiano(root: T.Group, m: Masonry, paint: T.Material, lamps: T.Material) {
  const panes: [number, P, P, P, P][] = [];
  function loft(stations: number[][], colors: number[], offset = 0, canopy = false) {
    const ring = (i: number, j: number): P => {
      const [z, y, w, h] = stations[i],
        a = (j * Math.PI) / 8;
      return [offset + w * Math.sin(a), y + h * Math.cos(a), z];
    };
    for (let i = 1; i < stations.length; i++)
      for (let j = 0; j < 16; j++) {
        const strip = Math.min(j, 15 - j),
          tint = colors[strip] ?? colors[0];
        // Replace the shell facets themselves so the bow cannot pierce the windscreen.
        if (canopy && i <= 3 && strip < 4) {
          panes.push([
            [0x45879d, 0x36748b, 0x23526b, 0x173952][strip],
            ring(i - 1, j),
            ring(i - 1, j + 1),
            ring(i, j + 1),
            ring(i, j),
          ]);
          continue;
        }
        m.face(tint, ring(i - 1, j), ring(i - 1, j + 1), ring(i, j + 1), ring(i, j));
      }
    if (canopy) {
      for (let i = 1; i <= 3; i++) {
        pipe(ring(i - 1, 0), ring(i, 0), 0.036, cream);
        for (const s of sides) pipe(ring(i - 1, 4 * s), ring(i, 4 * s), 0.025, ink);
      }
      for (let j = -4; j < 4; j++) pipe(ring(3, j), ring(3, j + 1), 0.043, cream);
    }
    for (const i of [0, stations.length - 1])
      for (let j = 0; j < 16; j++)
        m.face(colors[0], ring(i, j), ring(i, j + 1), [offset, stations[i][1], stations[i][0]]);
  }
  // A tube between two stations, with square-cut ends.
  function pipe(a: P, b: P, r: number, tint: number) {
    const start = new T.Vector3(...a),
      end = new T.Vector3(...b),
      axis = end.clone().sub(start).normalize();
    const u = new T.Vector3(0, Math.abs(axis.y) > 0.95 ? 0 : 1, Math.abs(axis.y) > 0.95 ? 1 : 0)
        .cross(axis)
        .normalize(),
      v = axis.clone().cross(u);
    const point = (o: T.Vector3, i: number): P =>
      o
        .clone()
        .addScaledVector(u, r * Math.cos((i * Math.PI) / 4))
        .addScaledVector(v, r * Math.sin((i * Math.PI) / 4))
        .toArray();
    for (let i = 0; i < 8; i++) {
      m.face(tint, point(start, i), point(start, i + 1), point(end, i + 1), point(end, i));
      m.face(tint, point(end, i), point(end, i + 1), b);
      m.face(tint, point(start, i + 1), point(start, i), a);
    }
  }
  loft(
    [
      [-2.48, 1.5, 0.18, 0.21],
      [-2.29, 1.54, 0.58, 0.55],
      [-1.79, 1.66, 0.89, 0.84],
      [-1.12, 1.74, 1, 0.99],
      [0.94, 1.74, 1, 0.99],
      [1.54, 1.8, 0.83, 0.83],
      [2.14, 1.95, 0.48, 0.5],
      [2.5, 2.05, 0.31, 0.32],
    ],
    [coral, cream, cream, cream, coral, gold, coral, teal],
    0,
    true,
  );
  loft(
    [
      [1.72, 1.99, 0.46, 0.42],
      [2.7, 2.09, 0.29, 0.32],
      [4.25, 2.26, 0.19, 0.21],
      [5.46, 2.39, 0.12, 0.145],
    ],
    [cream, cream, coral, coral, coral, gold, teal, teal],
  );
  for (const s of sides) {
    // Swept fin, fin flash, tailplane and endplates.
    const fin = (y: number, z: number, x = 0.085): P => [s * x, y, z];
    m.face(coral, fin(1.55, 5.42), fin(1.55, 5.68), fin(3.6, 5.61), fin(3.6, 5.27));
    m.face(coral, fin(1.55, 5.42), fin(3.6, 5.27), fin(2.25, 4.68));
    m.face(cream, fin(2.93, 4.99, 0.093), fin(3.13, 5.07, 0.093), fin(3.3, 5.62, 0.093), fin(3.1, 5.62, 0.093));
    m.box(1.08 * s, 2.19, 4.02, 0.065, 0.33, 0.51, coral);
    // Carbon skids, boarding step and angled saddle legs.
    pipe([0.91 * s, 0.07, 1.69], [0.91 * s, 0.07, -1.58], 0.07, ink);
    pipe([0.91 * s, 0.07, -1.58], [0.91 * s, 0.31, -2.02], 0.069, ink);
    for (const z of [-1.04, 0.95]) {
      pipe([0.91 * s, 0.095, z], [0.47 * s, 1.05, z], 0.064, steel);
      pipe([0.75 * s, 0.41, z], [1.08 * s, 0.41, z], 0.04, ink);
    }
    pipe([1.08 * s, 0.41, 0.98], [1.08 * s, 0.41, -1.08], 0.045, gold);
    // Twin turboshaft nacelles with dark annular intakes, vents and exhausts.
    loft(
      [
        [-0.64, 2.62, 0.23, 0.215],
        [-0.38, 2.62, 0.34, 0.32],
        [0.9, 2.61, 0.33, 0.36],
        [1.54, 2.53, 0.22, 0.21],
      ],
      [coral],
      0.41 * s,
    );
    pipe([0.41 * s, 2.62, -0.64], [0.41 * s, 2.62, -0.66], 0.18, ink);
    pipe([0.41 * s, 2.53, 1.48], [0.41 * s, 2.62, 1.8], 0.175, steel);
    pipe([0.41 * s, 2.62, 1.8], [0.41 * s, 2.624, 1.81], 0.137, ink);
    for (let i = 0; i < 6; i++) m.box(0.74 * s, 2.56, 0.23 + i * 0.096, 0.026, 0.143, 0.047, ink);
    // Sliding cabin doors, recessed seals, rescue cross and handles.
    m.box(0.923 * s, 1.23, 0.43, 0.16, 1.08, 0.97, coral);
    m.box(1.009 * s, 1.36, 0.42, 0.018, 0.132, 0.41, cream);
    m.box(1.01 * s, 1.223, 0.42, 0.019, 0.41, 0.13, cream);
    m.box(1.02 * s, 1.51, 0.77, 0.047, 0.045, 0.17, ink);
    m.box(1.002 * s, 1.68, 0.43, 0.044, 0.573, 0.85, ink);
    m.box(0.984 * s, 1.59, -0.63, 0.048, 0.71, 0.92, ink);
  }
  m.box(0, 2.2, 4, 2.18, 0.094, 0.49, teal);
  m.box(0, 1.56, 5.53, 0.17, 2.045, 0.16, coral);
  pipe([-0.1, 2.47, 5.34], [0.29, 2.47, 5.34], 0.106, ink);
  for (const [y, r, h, c] of [
    [2.67, 0.29, 0.33, ink],
    [2.96, 0.15, 0.44, steel],
    [3.12, 0.3, 0.09, ink],
    [3.36, 0.265, 0.13, coral],
  ])
    m.ring(0, y, 0, r, h, r, c, 12);
  m.ring(0, 0.75, 0, 0.18, 0.1, 0.22, ink);
  const body = m.mesh(paint);
  body.name = 'Gabbiano • SAR';
  body.castShadow = true;
  root.add(body);
  // Subtle reflected sky by day, warm cabin illumination at dusk.
  const glass = new T.MeshLambertMaterial({ side: T.DoubleSide, vertexColors: true });
  for (const pane of panes) m.face(...pane);
  for (const s of sides) {
    m.box(1.01 * s, 1.65, -0.63, 0.015, 0.59, 0.835, 0x214563);
    m.box(1.029 * s, 1.73, 0.43, 0.015, 0.467, 0.75, 0x315776);
    m.box(1.043 * s, 2.102, 0.43, 0.01, 0.035, 0.74, 0x87b4bf);
  }
  root.add(m.mesh(glass));
  // A dark leading edge, silver root cuff and twin high-visibility tip bands.
  for (let i = 0; i < 4; i++) {
    m.frame(0, 0, i);
    for (const [a, b, c] of [
      [0.16, 0.55, steel],
      [0.55, 3.98, ink],
      [3.98, 4.11, cream],
      [4.11, 4.24, ink],
      [4.24, 4.49, gold],
    ]) {
      m.deck((a + b) / 2, 0, 0, b - a, 0.255, c);
      m.deck((a + b) / 2, 0.004, -0.104, b - a, 0.033, steel);
    }
  }
  m.frame();
  const rotor = m.mesh(paint);
  rotor.position.y = 3.4;
  rotor.name = 'Gabbiano • rotor';
  root.add(rotor);
  for (const s of sides) {
    m.panel(0, s * 0.335 - 0.335, 0, 0.135, 0.67, ink);
    m.panel(0, s * 0.732 - 0.062, 0, 0.136, 0.124, gold);
  }
  const tail = m.mesh(paint);
  tail.position.set(0.285, 2.47, 5.34);
  tail.rotation.y = Math.PI / 2;
  tail.name = 'Gabbiano • tail rotor';
  root.add(tail);
  for (const s of sides) m.box(s * 1.085, 2.49, 4.03, 0.094, 0.084, 0.11, s < 0 ? 0xff2415 : 0x32ff92);
  m.box(0, 1.34, -2.476, 0.26, 0.128, 0.064, cream);
  root.add(m.mesh(lamps));
  m.ring(0, 3.6, 5.47, 0.07, 0.11, 0.055, 0xff3215);
  const beacon = m.mesh(lamps);
  root.add(beacon);
  return (angle: number, night: number, pulse: boolean) => {
    rotor.rotation.y = angle + 0.36;
    tail.rotation.z = -angle * 3;
    beacon.visible = pulse;
    glass.emissive.setRGB(0.22 * night, 0.14 * night, 0.053 * night);
  };
}
// Disabled fishing launch. The clear afterdeck and the hoist share one datum.
export function winch(scene: T.Scene, m: Masonry, paint: T.Material, lamps: T.Material) {
  const boat = new T.Group();
  boat.position.copy(rescueSite);
  boat.name = 'S.O.S. • Vela';
  scene.add(boat);
  for (const s of sides) {
    const edge = (x: number, y: number, z: number): P => [x * s, y, z];
    for (const [y, h, c] of [
      [-1.9, -0.47, teal],
      [-0.47, -0.34, gold],
      [-0.34, 0, cream],
    ]) {
      const r = (u: number) => 1.61 + u * 0.26;
      m.face(c, edge(r(y), y, 2.3), edge(r(y), y, -3.5), edge(r(h), h, -3.5), edge(r(h), h, 2.3));
      m.face(c, edge(r(y), y, -3.5), edge(0, y, -5.65), edge(0, h, -5.65), edge(r(h), h, -3.5));
      m.face(c, edge(0, y, 2.3), edge(r(y), y, 2.3), edge(r(h), h, 2.3), edge(0, h, 2.3));
    }
    m.box(s * 1.54, 0, -0.6, 0.13, 0.18, 5.8, cream);
    for (let i = 0; i < 6; i++) m.box(s * 1.54, 0.18, 2.21 - i * 1.11, 0.05, 0.48, 0.05, steel);
    m.box(s * 1.54, 0.66, -0.6, 0.07, 0.067, 5.8, teal);
    for (const z of [-3, -0.8, 1.6]) m.box(s * 1.62, -0.69, z, 0.16, 0.77, 0.31, ink);
    m.box(s * 0.97, 0.025, -2.39, 0.082, 1.89, 0.09, teal);
  }
  m.deck(0, 0, -0.6, 3.22, 5.8, 0xc4844e);
  m.face(cream, [-1.61, 0, -3.5], [1.61, 0, -3.5], [0, 0, -5.65]);
  m.box(0, 0, -2.96, 2.1, 1, 0.99, cream);
  m.box(0, 1, -2.96, 2.12, 0.87, 1.01, ink);
  m.box(0, 1.87, -2.96, 2.43, 0.16, 1.52, teal);
  m.ring(0.68, 2, -2.95, 0.05, 1, 0.035, steel);
  m.box(0.36, 2.65, -2.95, 0.6, 0.34, 0.04, coral);
  const hull = m.mesh(paint);
  hull.castShadow = true;
  boat.add(hull);
  m.ring(0.68, 3, -2.95, 0.127, 0.169, 0.11, gold);
  const distress = m.mesh(lamps);
  boat.add(distress);
  // Harness, oilskins and personal flotation device.
  for (const s of sides) {
    m.box(s * 0.12, 0, 0, 0.16, 0.71, 0.19, ink);
    m.box(s * 0.264, 0.87, 0, 0.14, 0.58, 0.16, gold);
    m.box(s * 0.12, 0.64, 0.135, 0.062, 0.56, 0.05, cream);
  }
  m.box(0, 0.63, 0, 0.424, 0.58, 0.27, coral);
  m.ring(0, 1.21, 0, 0.168, 0.29, 0.16, 0xc98353);
  m.ring(0, 1.45, 0, 0.194, 0.12, 0.12, gold);
  const sailor = m.mesh(paint);
  sailor.name = 'Vela • survivor';
  boat.add(sailor);
  m.ring(0, -1, 0, 0.026, 1, 0.026, ink, 6);
  const wire = m.mesh(paint);
  wire.name = 'Gabbiano • cable';
  scene.add(wire);
  m.ring(0, 0, 0, 0.48, 0.13, 0.48, gold, 12);
  m.ring(0, 0.55, 0, 0.48, 0.069, 0.48, coral, 12, false);
  for (const s of sides) m.box(s * 0.44, 0.1, 0, 0.05, 0.48, 0.05, steel);
  const basket = m.mesh(paint);
  basket.name = 'Gabbiano • basket';
  scene.add(basket);
  let caught = false,
    evacuated = false;
  return ({ active, clock, reduced, cam }: RigDraw, root: T.Group, cable: number, done: boolean) => {
    boat.visible = Math.hypot(cam.position.x - rescueSite.x, cam.position.z - rescueSite.z) < 420;
    // stop() resets the rig on handoff. Keep the deck empty until a new call.
    if (active) evacuated = done;
    distress.visible = !evacuated && (reduced || clock % 1.1 < 0.72);
    wire.visible = basket.visible = active && cable > 0.015;
    wire.position.set(0, 0.75, 0).applyQuaternion(root.quaternion).add(root.position);
    wire.scale.y = cable;
    basket.position.copy(wire.position);
    basket.position.y -= cable;
    basket.scale.y = Math.min(1, cable / 0.65);
    if (!active || cable === 0) caught = false;
    else if (
      Math.abs(basket.position.y - rescueSite.y) < 0.04 &&
      Math.hypot(basket.position.x - rescueSite.x, basket.position.z - rescueSite.z) < 0.4
    )
      caught = true;
    sailor.visible = !evacuated && (!caught || cable > 1.7);
    if (caught) {
      sailor.position.copy(basket.position).sub(boat.position);
      sailor.position.y += 0.13;
    } else sailor.position.set(0, 0, 0);
  };
}
