import * as T from 'three';
import { Masonry } from './cityMesh';
import { tugBerth } from './seaTraffic';
import { berths, type RigArt } from './fleetTypes';
import type { StreetsWorld } from './spatial';
import type { createTug } from './tugDuty';

const ink = 0x173a51,
  milk = 0xfff4da,
  gold = 0xffb338,
  teal = 0x14666a,
  red = 0xdd4833,
  orange = 0xff691e,
  black = 0x112735;
const { sin, cos, PI, abs } = Math;
const sides = [-1, 1];

function lettering() {
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 160;
  const c = canvas.getContext('2d')!;
  c.fillStyle = '#173a51';
  c.fillRect(0, 0, 768, 160);
  c.strokeStyle = '#ffb338';
  c.lineWidth = 6;
  c.strokeRect(6, 6, 756, 148);
  c.fillStyle = '#fff4da';
  c.font = '900 86px sans-serif';
  c.textAlign = 'center';
  c.fillText('MIRA   /   09', 384, 94);
  c.font = 'bold 36px sans-serif';
  c.fillStyle = '#ffbd55';
  c.fillText('WEST QUAY    •    HARBOUR TOW', 384, 139);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return new T.Mesh(new T.PlaneGeometry(3.36, 0.7), new T.MeshBasicMaterial({ map }));
}
function landing(m: Masonry, paint: T.Material, light: T.Material) {
  const gate = new T.Group();
  gate.position.x = berths.tug.x;
  gate.name = 'Mira • West quay';
  m.box(0, -0.36, 18.49, 12, 0.33, 1.98, ink);
  for (let i = 0; i < 10; i++)
    m.box(0, -0.03, 17.6 + i * 0.198, 12, 0.15, 0.19, [0xc58654, 0xd39b67, 0xdbab76][i % 3]);
  m.box(0, -0.48, 19.49, 12, 0.57, 0.14, teal);
  for (let i = -11; i <= 11; i++) m.box(i * 0.5, -0.21, 19.57, 0.49, 0.24, 0.04, i % 2 ? gold : ink);
  for (const s of sides) {
    // Bollards with rubber skirts and contrasting caps; paired entrance lamps.
    for (const k of [2.3, 5.6]) {
      const x = s * k;
      m.ring(x, -1.62, 19.28, 0.28, 1.76, 0.28, black, 12);
      m.ring(x, -0.5, 19.28, 0.4, 0.46, 0.4, black, 16);
      m.ring(x, 0.14, 19.28, 0.135, 0.32, 0.135, gold);
      m.ring(x, 0.46, 19.28, 0.22, 0.09, 0.22, ink);
    }
    m.box(s * 5.6, 0.12, 18.1, 0.19, 2.22, 0.19, ink);
    for (let j = 0; j < 4; j++) m.box(s * 5.6, 0.24 + j * 0.49, 18.1, 0.2, 0.24, 0.2, milk);
    m.ring(s * 5.6, 2.34, 18.1, 0.25, 0.1, 0.25, ink);
    m.ring(s * 5.6, 2.87, 18.1, 0.26, 0.16, 0.085, ink);
    m.box(s * 1.48, 0.12, 17.69, 0.12, 1.51, 0.14, teal);
    // Painted boarding lane stops before the lamppost west of the gate.
    m.deck(s * 0.72, 0.134, 15.86, 0.075, 1.57, gold);
    for (let j = 0; j < 3; j++) m.deck(s * 0.44, 0.134, 15.22 + j * 0.23, 0.28, 0.102, milk);
  }
  m.box(0, 0.83, 17.67, 3.46, 0.79, 0.14, teal);
  const sign = lettering(),
    back = sign.clone();
  sign.rotation.y = PI;
  sign.position.set(0, 1.225, 17.594);
  back.position.set(0, 1.225, 17.746);
  gate.add(sign, back);
  const quay = m.mesh(paint);
  quay.castShadow = true;
  gate.add(quay);
  for (const s of sides) m.ring(s * 5.6, 2.44, 18.1, 0.165, 0.43, 0.165, s < 0 ? 0xff4035 : 0x35ffac, 10);
  gate.add(m.mesh(light));
  return gate;
}

function lifeboat(m: Masonry, paint: T.Material, light: T.Material) {
  const group = new T.Group();
  group.name = 'Tender • SOS';
  // A deep inflatable collar, cream grab straps and a raised towing eye.
  m.box(0, -0.22, 0.07, 1.14, 0.42, 2.42, ink);
  m.box(0, 0.2, 0.07, 1.05, 0.045, 2.38, 0xa4b5b2);
  for (const s of sides) {
    m.box(s * 0.57, 0.01, 0.07, 0.34, 0.42, 2.45, orange);
    m.box(s * 0.57, 0.43, 0.07, 0.265, 0.07, 2.45, gold);
    m.box(s * 0.74, 0.16, 0.07, 0.05, 0.072, 2.45, black);
    for (const z of [-0.89, -0.08, 0.94]) m.box(s * 0.57, 0.09, z, 0.37, 0.425, 0.093, milk);
    if (s === 1) for (const z of [-0.47, 0.58]) m.box(0, 0.39, z, 0.94, 0.072, 0.27, 0xc6854a);
  }
  m.box(0, 0.02, -1.22, 1.25, 0.43, 0.26, orange);
  m.box(0, 0.18, -1.42, 0.83, 0.31, 0.19, orange);
  m.ring(0, 0.42, -1.38, 0.065, 0.14, 0.065, black);
  m.ring(0, 0.56, -1.38, 0.092, 0.05, 0.092, gold);
  m.box(0, 0.05, 1.18, 1.15, 0.4, 0.16, orange);
  m.box(0, -0.12, 1.38, 0.19, 0.76, 0.2, black);
  m.box(0, 0.46, 1.38, 0.41, 0.4, 0.47, ink);
  m.box(0, 0.67, 1.38, 0.42, 0.062, 0.48, milk);
  m.ring(0.54, 0.46, 0.88, 0.035, 2.26, 0.029, ink);
  m.box(0.93, 2.02, 0.88, 0.78, 0.56, 0.026, orange);
  m.box(0.93, 2.22, 0.88, 0.79, 0.14, 0.032, ink);
  m.ring(0.54, 2.69, 0.88, 0.13, 0.07, 0.13, ink);
  const boat = m.mesh(paint);
  boat.castShadow = true;
  group.add(boat);
  m.ring(0.54, 2.76, 0.88, 0.104, 0.21, 0.104, gold);
  group.add(m.mesh(light));
  return group;
}

// Mira is one painted primitive. Share its attributes and keep the original
// deck, bulwarks, lights and funnel, replacing just the opaque bridge shell.
function openBridge(body: T.Mesh) {
  const g = body.geometry,
    index = g.index!,
    p = g.getAttribute('position'),
    idx: number[] = [];
  for (let i = 0; i < index.count; i += 3) {
    const a = index.getX(i),
      b = index.getX(i + 1),
      c = index.getX(i + 2);
    const x = (p.getX(a) + p.getX(b) + p.getX(c)) / 3,
      y = (p.getY(a) + p.getY(b) + p.getY(c)) / 3;
    if (y > 1.72 && y < 2.53 && x < 0.27) continue;
    idx.push(a, b, c);
  }
  const trim = new T.BufferGeometry();
  for (const k in g.attributes) trim.setAttribute(k, g.attributes[k]);
  trim.setIndex(idx);
  return new T.Mesh(trim, body.material);
}
function bridge(m: Masonry, paint: T.Material) {
  const cab = new T.Group();
  cab.name = 'Mira • helm';
  for (const s of sides) {
    m.box(s * 0.686, 1.69, -0.61, 0.078, 0.25, 1.76, orange);
    for (const z of [-1.46, -0.63, 0.21]) m.box(s * 0.686, 1.91, z, 0.057, 0.67, 0.058, ink);
    m.box(0, 1.69, -0.625 + s * 0.845, 1.38, 0.245, 0.085, orange);
    m.box(0, 2.49, -0.625 + s * 0.845, 1.45, 0.09, 0.092, ink);
    m.box(s * 0.39, 1.91, -1.465, 0.032, 0.62, 0.041, ink);
    m.box(s * 0.43, 1.93, -1.28, 0.27, 0.064, 0.27, teal);
    for (let j = 0; j < 4; j++)
      m.box(s * (0.327 + 0.067 * j), 1.942, -1.14, 0.035, 0.029, 0.019, [milk, gold, red, milk][j]);
  }
  m.box(0, 1.61, -1.26, 1.33, 0.29, 0.38, ink);
  m.box(0, 1.9, -1.26, 1.33, 0.029, 0.38, 0xc9894e);
  m.box(0, 1.83, -1.029, 0.31, 0.144, 0.085, black);
  cab.add(m.mesh(paint));
  // Build the wheel flat and tip into the vertical plane around its spindle.
  for (let i = 0; i < 32; i++) {
    const point = (j: number, r: number): [number, number, number] => [
      r * sin((j * PI) / 16),
      0,
      r * cos((j * PI) / 16),
    ];
    m.face(i < 2 ? gold : ink, point(i, 0.149), point(i, 0.171), point(i + 1, 0.171), point(i + 1, 0.149));
  }
  m.box(0, -0.012, 0, 0.318, 0.023, 0.016, gold);
  m.box(0, -0.012, 0, 0.016, 0.023, 0.318, gold);
  m.ring(0, 0, 0, 0.043, 0.035, 0.038, teal, 16);
  const rim = m.mesh(paint);
  rim.rotation.x = PI / 2;
  const wheel = new T.Group();
  wheel.add(rim);
  wheel.position.set(0, 1.865, -0.973);
  cab.add(wheel);
  // A repeater in the binnacle points to the tender, then the home berth.
  m.ring(0, 1.926, 0, 0.115, 0.048, 0.115, gold, 24);
  m.ring(0, 1.974, 0, 0.105, 0.006, 0.105, ink, 24);
  for (let i = 0; i < 12; i++)
    m.ring(0.088 * sin((i * PI) / 6), 1.98, 0.088 * cos((i * PI) / 6), 0.005, 0.005, 0.005, milk, 5);
  m.face(red, [-0.024, 1.987, 0], [0.024, 1.987, 0], [0, 1.987, -0.096]);
  m.face(milk, [0.024, 1.987, 0], [-0.024, 1.987, 0], [0, 1.987, 0.066]);
  const compass = m.mesh(paint);
  compass.position.z = -1.23;
  cab.add(compass);
  return { cab, wheel, compass };
}
export function tugArt(w: StreetsWorld, fleet: T.Group[], rig: ReturnType<typeof createTug>): RigArt {
  const m = new Masonry(),
    paint = new T.MeshLambertMaterial({ vertexColors: true }),
    light = new T.MeshBasicMaterial({ vertexColors: true });
  const group = new T.Group();
  group.name = 'West quay • marine service';
  w.scene.add(group);
  const gate = landing(m, paint, light),
    skiff = lifeboat(m, paint, light),
    { cab, wheel, compass } = bridge(m, paint);
  const tug = new T.Group();
  tug.name = 'Mira • harbour tow';
  const hull = fleet[9].clone();
  hull.name = 'Mira • painted hull';
  hull.position.set(0, 0, 0);
  hull.rotation.set(0, -PI / 2, 0);
  const body = hull.getObjectByName('v9_body') as T.Mesh;
  body.castShadow = true;
  const cut = openBridge(body);
  cut.rotation.y = -PI / 2;
  cab.add(cut);
  m.ring(0, 3.54, -0.46, 0.061, 0.09, 0.061, milk);
  for (const s of sides) m.ring(s * 0.694, 2.74, -0.98, 0.083, 0.107, 0.083, s === 1 ? 0x37ff9b : 0xff3731);
  const lamps = m.mesh(light);
  tug.add(hull, cab, lamps);
  const line = new T.Mesh(
    new T.CylinderGeometry(0.036, 0.036, 1, 7),
    new T.MeshLambertMaterial({ color: gold }),
  );
  line.name = 'Mira • hawser';
  const a = new T.Vector3(),
    b = new T.Vector3(),
    up = new T.Vector3(0, 1, 0);
  const foam = new T.InstancedMesh(
    new T.PlaneGeometry(),
    new T.MeshBasicMaterial({ color: 0xd7fffa, transparent: true, opacity: 0.7, depthWrite: false }),
    96,
  );
  foam.name = 'Mira • wash';
  foam.instanceMatrix.setUsage(T.DynamicDrawUsage);
  foam.frustumCulled = false;
  const chip = new T.Object3D();
  let last = 0,
    phase = 0;
  group.add(gate, skiff, tug, line, foam);
  return {
    draw({ clock, climate, reduced, first, active, cam }) {
      const p = rig.pose,
        t = rig.tender;
      const range = (x: number, z: number) => Math.hypot(cam.position.x - x, cam.position.z - z);
      gate.visible = range(gate.position.x, 18) < 265;
      tug.visible = active || range(p.x, p.z) < 210;
      skiff.visible = active || range(t.x, t.z) < 240;
      if (!tug.visible && !skiff.visible) {
        foam.visible = line.visible = false;
        return;
      }
      const sea = reduced ? 0 : 0.018 + 0.046 * climate.wind;
      const wave = clock * 2.38 + 0.057 * p.x + 0.11 * p.z;
      const heave = sea * sin(wave),
        roll = sea * (0.54 * cos(wave * 0.69) - rig.helm * p.speed * 0.07);
      tug.position.set(p.x, p.y + heave, p.z);
      tug.rotation.set(0.26 * sea * cos(wave), -p.yaw, roll, 'YXZ');
      hull.visible = !first;
      cab.visible = first;
      wheel.rotation.z = -rig.helm * 1.84;
      if (first) {
        const goal = rig.towing ? tugBerth : t;
        compass.rotation.y = p.yaw - Math.atan2(goal.x - p.x, p.z - goal.z);
      }
      light.color.setScalar(1 + climate.night * 1.45);
      skiff.position.set(t.x, -0.81 + 0.99 * sea * sin(wave + 1.2), t.z);
      skiff.rotation.set(0.44 * sea * sin(wave), -t.yaw, sea * cos(wave), 'YXZ');
      line.visible = rig.towing;
      if (line.visible) {
        // Lead from the stern staple under tension, around the rubbing strake
        // while the tractor swings through the turn on a slack line.
        const lateral = sin(t.yaw - p.yaw),
          astern = cos(t.yaw - p.yaw);
        const factor = 1 / Math.sqrt((lateral / 1.09) ** 2 + (astern / 2.36) ** 2);
        tug.updateMatrix();
        skiff.updateMatrix();
        a.set(-lateral * factor, astern > 0.85 ? 1.37 : 1.14, astern * factor).applyMatrix4(tug.matrix);
        b.set(0, 0.58, -1.38).applyMatrix4(skiff.matrix);
        line.position.lerpVectors(a, b, 0.5);
        line.scale.y = b.distanceTo(a);
        line.quaternion.setFromUnitVectors(up, b.sub(a).normalize());
      }
      const speed = abs(p.speed);
      if (!reduced) phase = (phase + Math.min(0.1, Math.max(0, clock - last)) * (0.33 + speed * 0.056)) % 1;
      last = clock;
      foam.visible = active && speed > 0.24;
      if (foam.visible) {
        foam.position.set(p.x, -0.768, p.z);
        foam.rotation.y = -p.yaw;
        for (let i = 0; i < foam.count; i++) {
          const f = (i * 0.618034 + phase) % 1,
            s = i % 2 ? 1 : -1;
          const length = 4.4 + speed * 0.78;
          chip.position.set(
            s * (0.28 + Math.min(0.85, f * 6) + f * f * speed * 0.23 + 0.09 * sin(i * 4)),
            (i % 7) * 0.001,
            Math.sign(p.speed) * (f * length - 2.46),
          );
          chip.rotation.set(-PI / 2, 0, s * (0.09 + 0.61 * Math.exp(-f * 10)));
          chip.scale.set(0.036 + 0.035 * cos(i * 1.84), (0.23 + 0.067 * speed) * (1 - f), 1);
          chip.updateMatrix();
          foam.setMatrixAt(i, chip.matrix);
        }
        foam.instanceMatrix.needsUpdate = true;
      }
    },
  };
}
