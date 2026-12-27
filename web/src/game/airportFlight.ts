import * as T from 'three';
import type { Masonry } from './cityMesh';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Spot } from './layout';
import { ramp } from './skyState';

const pearl = 0xfff5da,
  teal = 0x087378,
  ink = 0x152e42,
  flame = 0xf05232,
  gold = 0xffb338;
const radius = 160,
  turnTime = (Math.PI * radius) / 30,
  half = 13 + turnTime + 348 / 30;
export const circuitSeconds = half * 2;

// Shared by the airport scene and the moving engine sound.
export function flightAt(t: number) {
  // Symmetric touch-and-go. Equal speed and tangent at every line/arc join.
  const u = ((t + half) % circuitSeconds) - half,
    sign = u < 0 ? -1 : 1,
    time = Math.abs(u),
    bend = Math.min(Math.PI, (Math.max(0, time - 13) * 30) / radius);
  const dx =
    time < 5
      ? 13.2 * time + 1.68 * time * time
      : time < 13
        ? 108 + 30 * (time - 5)
        : 348 + radius * Math.sin(bend) - 30 * Math.max(0, time - 13 - turnTime);
  const h = (time - 5) / 11,
    alt = 72 * ramp(h);
  return { x: 994 + sign * dx, z: -550 + radius * (1 - Math.cos(bend)), alt, time, sign, bend, h };
}

// Local +X is the nose. Construct the pressure hull and two nacelles from
// transverse stations; separate axles, propeller hubs and wing lights.
export function airTraffic(m: Masonry, parent: T.Group, paint: T.Material, light: T.Material) {
  type P = [number, number, number];
  const plane = new T.Group();
  plane.name = 'AL 208 • Rondine';
  parent.add(plane);
  function loft(stations: number[][], z: number, palette: number[], n = 16) {
    for (let i = 1; i < stations.length; i++) {
      function p(j: number, k: number): P {
        const [x, y, r, w = r] = stations[j],
          a = (k * 2 * Math.PI) / n;
        return [x, y + r * Math.cos(a), z + w * Math.sin(a)];
      }
      for (let k = 0; k < n; k++)
        m.face(
          palette.length === 1 ? palette[0] : palette[Math.min(k, n - 1 - k)],
          p(i - 1, k),
          p(i - 1, k + 1),
          p(i, k + 1),
          p(i, k),
        );
    }
  }
  loft(
    [
      [-9.7, 3.46, 0.04],
      [-8.4, 3.22, 0.42],
      [-5.7, 2.7, 0.99],
      [-4.5, 2.55, 1.23],
      [5.2, 2.55, 1.23],
      [6.6, 2.46, 1.09],
      [7.64, 2.27, 0.76],
      [8.45, 2.18, 0.37],
      [8.72, 2.18, 0.025],
    ],
    0,
    [pearl, pearl, pearl, teal, pearl, gold, teal, teal],
  );
  // A closed, tapered aerofoil, with a swept leading edge and a painted tip.
  function foil(a: P[], b: P[], color: number) {
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      m.face(color, a[i], a[j], b[j], b[i]);
    }
    m.face(color, b[0], b[1], b[2], b[3]);
  }
  for (const s of [-1, 1]) {
    const chord = (z: number, x: number, y: number, w: number, h: number): P[] => [
      [x, y, z * s],
      [x + w * 0.7, y + h, z * s],
      [x + w, y, z * s],
      [x + w * 0.7, y - h, z * s],
    ];
    const tip = chord(10, -1.58, 4.12, 1.36, 0.09);
    foil(chord(0, -2.1, 3.65, 3.55, 0.28), tip, pearl);
    foil(tip, chord(10.65, -1.52, 4.33, 1.2, 0.06), flame);
    foil(chord(0, -9.6, 5.83, 2.95, 0.18), chord(3.85, -9.5, 5.96, 1.2, 0.075), teal);
    loft(
      [
        [-1.96, 3.57, 0.025],
        [-0.52, 3.36, 0.59],
        [1.8, 3.31, 0.7],
        [2.44, 3.31, 0.55],
      ],
      s * 3.9,
      [teal],
      12,
    );
    loft(
      [
        [2.44, 3.31, 0.55],
        [2.57, 3.31, 0.53],
        [2.62, 3.31, 0.02],
      ],
      s * 3.9,
      [ink],
      12,
    );
    m.box(1.87, 2.85, s * 4.36, 0.63, 0.23, 0.28, ink);
    for (let i = 0; i < 11; i++) m.box(-3.73 + i * 0.77, 2.6, 1.207 * s, 0.47, 0.37, 0.085, ink);
    for (const x of [-4.62, 4.8]) {
      m.box(x, 1.93, 1.169 * s, 0.73, 1.37, 0.094, teal);
      m.box(x, 1.96, 1.18 * s, 0.66, 1.31, 0.1, pearl);
      m.box(x, 2.65, 1.226 * s, 0.3, 0.28, 0.045, ink);
      m.box(x + 0.18, 2.33, 1.235 * s, 0.15, 0.05, 0.04, flame);
    }
    m.face(ink, [5.5, 2.7, s * 1.21], [6.5, 2.65, s * 1.12], [6.36, 3.2, s * 0.91], [5.5, 3.24, s * 1.04]);
    m.face(ink, [6.57, 2.65, s * 1.1], [7.62, 2.65, s * 0.035], [7.05, 3.19, s * 0.035], [6.43, 3.2, s * 0.89]);
    m.face(
      teal,
      [-9.3, 3.47, 0.14 * s],
      [-5.78, 3.41, 0.14 * s],
      [-7.91, 6.62, 0.14 * s],
      [-9.38, 6.62, 0.14 * s],
    );
    m.face(gold, [-9.27, 4.26, 0.15 * s], [-7.65, 4.54, 0.15 * s], [-8.92, 5.54, 0.15 * s]);
    m.face(pearl, [-9.28, 4.08, 0.16 * s], [-6.93, 4.48, 0.16 * s], [-8.94, 4.73, 0.16 * s]);
  }
  m.box(-8.64, 6.61, 0, 1.49, 0.15, 0.31, flame);
  m.box(-9.28, 3.45, 0, 0.13, 3.18, 0.29, teal);
  const hull = m.mesh(paint);
  hull.castShadow = true;
  plane.add(hull);
  // Wheel radius and contact plane are shared by all three legs.
  const legs: T.Mesh[] = [];
  for (const z of [0, -3.9, 3.9]) {
    const x = z === 0 ? 5.92 : -0.64;
    m.box(x, 0.37, z, 0.14, z === 0 ? 1.43 : 2.92, 0.16, 0xc0ccce);
    m.box(x, 0.39, z, 0.24, 0.58, 0.213, ink);
    for (let k = 0; k < 16; k++) {
      const rim = (i: number, side: number, r = 0.37): P => [
        x + r * Math.cos((i * Math.PI) / 8),
        0.37 + r * Math.sin((i * Math.PI) / 8),
        z + side,
      ];
      m.face(0x20212a, rim(k, -0.18), rim(k + 1, -0.18), rim(k + 1, 0.18), rim(k, 0.18));
      for (const s of [-1, 1]) {
        m.face(
          0x20212a,
          rim(k, s * 0.18),
          rim(k + 1, s * 0.18),
          rim(k + 1, s * 0.18, 0.18),
          rim(k, s * 0.18, 0.18),
        );
        m.face(0xb9c4c8, rim(k, s * 0.18, 0.18), rim(k + 1, s * 0.18, 0.18), [x, 0.37, z + s * 0.18]);
      }
    }
    if (z !== -3.9) {
      const gear = m.mesh(paint);
      gear.name = z === 0 ? 'Ruotino' : 'Carrello';
      plane.add(gear);
      legs.push(gear);
    }
  }
  loft(
    [
      [-0.06, 0, 0.25],
      [0.25, 0, 0.2],
      [0.5, 0, 0.025],
    ],
    0,
    [gold],
    10,
  );
  for (let i = 0; i < 4; i++) {
    const fan = (r: number, k: number): P => {
      let a = (i * Math.PI) / 2;
      return [0, r * Math.cos(a) - k * Math.sin(a), r * Math.sin(a) + k * Math.cos(a)];
    };
    m.face(ink, fan(0.12, -0.08), fan(1.58, -0.08), fan(1.58, 0.12), fan(0.12, 0.18));
    m.face(gold, fan(1.58, -0.08), fan(1.78, -0.06), fan(1.78, 0.09), fan(1.58, 0.12));
  }
  const left = m.mesh(paint),
    right = left.clone();
  left.position.set(2.72, 3.31, -3.9);
  right.position.set(2.72, 3.31, 3.9);
  left.name = 'Elica';
  plane.add(left, right);
  // Bake both static examples into a single local batch.
  const stands: T.BufferGeometry[] = [];
  for (const [x, z, a] of [
    [913, -397, 1.36],
    [984, -404, 1.89],
  ])
    for (const o of [hull, ...legs, left, right]) {
      o.updateMatrix();
      stands.push(o.geometry.clone().applyMatrix4(o.matrix).rotateY(a).translate(x, 0.045, z));
    }
  const parked = new T.Mesh(mergeGeometries(stands)!, paint);
  parked.name = 'Rondine • stands';
  parked.castShadow = parked.receiveShadow = true;
  parent.add(parked);
  m.box(-0.87, 4.31, -10.65, 0.3, 0.21, 0.22, 0xfd291a);
  m.box(-0.87, 4.31, 10.65, 0.3, 0.21, 0.22, 0x1cff90);
  m.box(-9.66, 3.4, 0, 0.18, 0.17, 0.18, pearl);
  const nav = m.mesh(light);
  plane.add(nav);
  m.box(-8.44, 6.76, 0, 0.23, 0.19, 0.23, 0xff3215);
  const pulse = m.mesh(light);
  pulse.name = 'Anticollisione';
  plane.add(pulse);
  // The moving shadow map only covers the player's street. Carry a cheap
  // contact silhouette on the distant strip and fade it out as the gear lifts.
  m.deck(0, 0, 0, 14, 2.28, ink);
  for (const s of [-1, 1]) {
    m.face(ink, [7, 0, 1.14 * s], [8.74, 0, 0], [7, 0, 0]);
    m.face(ink, [-7, 0, 1.14 * s], [-9.65, 0, 0], [-7, 0, 0]);
    m.face(ink, [-2, 0, 1.14 * s], [1.28, 0, 1.14 * s], [-0.32, 0, 10.65 * s], [-1.55, 0, 10.65 * s]);
    m.face(ink, [-9.58, 0, 0.86 * s], [-7.12, 0, 0.86 * s], [-8.3, 0, 3.85 * s], [-9.53, 0, 3.85 * s]);
  }
  const shade = new T.MeshBasicMaterial({
    color: 0x17253b,
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
  });
  shade.forceSinglePass = true;
  const contact = m.mesh(shade);
  contact.name = 'Ombra';
  parent.add(contact);
  return (t: number, reduced: boolean, eye: Spot, range: number, reserved = false) => {
    parked.visible = range < 180;
    if (reserved) {
      plane.visible = contact.visible = false;
      return;
    }
    const { x, z, alt, time, sign, bend, h } = flightAt(t);
    plane.position.set(x, 0.036 + alt, z);
    const pitch = h > 0 && h < 1 ? Math.atan((72 * 6 * h * (1 - h)) / 330) * ramp(alt / 0.8) : 0;
    plane.rotation.set(
      0.47 * ramp((time - 12) / 2) * ramp((14 + turnTime - time) / 2),
      -sign * bend,
      sign * pitch,
      'YZX',
    );
    const distance = Math.hypot(eye.x - plane.position.x, eye.z - plane.position.z),
      close = distance < 370 && range < 235;
    plane.visible = distance < 610;
    contact.visible = close && alt < 6;
    contact.position.set(plane.position.x, 0.075, -550);
    shade.opacity = 0.38 * (1 - ramp(alt / 6));
    left.visible = right.visible = nav.visible = close;
    const stow = ramp((alt - 4) / 13);
    for (let j = 0; j < 2; j++) {
      const gear = legs[j];
      gear.scale.y = 1 - stow * 0.98;
      gear.position.y = (j === 0 ? 1.72 : 3.26) * stow;
      gear.visible = close && stow < 1;
    }
    left.rotation.x = right.rotation.x = ((reduced ? 26 : 514) * Math.PI * 2 * t) / circuitSeconds;
    pulse.visible = close && (reduced || t % (circuitSeconds / 60) < 0.14);
  };
}
