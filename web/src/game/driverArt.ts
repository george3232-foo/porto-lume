import * as T from 'three';

const ink = 0x182332,
  slate = 0x344853,
  alloy = 0xb7c8c6,
  ivory = 0xffefd0,
  gold = 0xffb439,
  red = 0xf55235;
const { sin, cos, PI } = Math;
// Bake each rigid assembly once. Cab coordinates are metres from the eye, facing -Z.
type Point = [number, number, number];
export class Parts {
  positions: number[] = [];
  colors: number[] = [];
  add(g: T.BufferGeometry, color: number, x: number, y: number, z: number, rotation = new T.Quaternion()) {
    const c = new T.Color(color),
      p = g.getAttribute('position'),
      v = new T.Vector3();
    for (let i = 0; i < (g.index?.count ?? p.count); i++) {
      v.fromBufferAttribute(p, g.index ? g.index.getX(i) : i).applyQuaternion(rotation);
      this.positions.push(x + v.x, y + v.y, z + v.z);
      this.colors.push(c.r, c.g, c.b);
    }
    g.dispose();
  }
  box(color: number, x: number, y: number, z: number, w: number, h: number, d: number, a = 0, b = 0, c = 0) {
    this.add(new T.BoxGeometry(w, h, d), color, x, y, z, new T.Quaternion().setFromEuler(new T.Euler(a, b, c)));
  }
  rod(color: number, p: Point, q: Point, r: number, end = r, n = 8) {
    const a = new T.Vector3(...p),
      b = new T.Vector3(...q),
      m = a.clone().lerp(b, 0.5);
    this.add(
      new T.CylinderGeometry(end, r, a.distanceTo(b), n),
      color,
      m.x,
      m.y,
      m.z,
      new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), b.sub(a).normalize()),
    );
  }
  mesh(parent: T.Object3D, lit = true) {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(this.positions, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(this.colors, 3));
    g.computeVertexNormals();
    const m = new T.Mesh(
      g,
      lit
        ? new T.MeshLambertMaterial({ vertexColors: true, flatShading: true })
        : new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false }),
    );
    parent.add(m);
    return m;
  }
}

export function cab(parent: T.Group, truck: boolean) {
  const p = new Parts(),
    trim = truck ? 0x265793 : 0xb92322,
    centre = truck ? 0.46 : 0.4;
  const width = truck ? 0.99 : 0.91,
    top = truck ? 0.39 : 0.32;
  p.box(ink, centre, -0.59, -0.81, width * 2, 0.38, 0.42);
  p.box(slate, centre, -0.393, -0.8, width * 2, 0.062, 0.47);
  p.box(trim, centre, -0.44, -0.582, width * 2, 0.048, 0.032);
  p.box(alloy, centre, -0.469, -0.579, width * 2, 0.009, 0.032);
  p.box(ink, centre, top + 0.06, -0.32, 2 * width, 0.12, 0.91);
  p.box(slate, centre, top - 0.02, -0.758, 2 * width, 0.065, 0.095);
  p.box(ink, centre, -0.75, 0.62, width * 2, 2.3, 0.1);
  if (!truck) {
    p.box(trim, centre, -0.52, -1.49, 1.73, 0.11, 0.99, -0.096);
    for (const side of [-1, 1]) p.box(0xe8442d, centre + side * 0.61, -0.467, -1.5, 0.048, 0.015, 0.96, -0.096);
  }
  for (const side of [-1, 1]) {
    const x = centre + side * width;
    p.rod(ink, [x, -0.41, -1], [x - side * 0.1, top, -0.69], 0.057, 0.043);
    p.rod(trim, [x, -0.41, -1.04], [x - side * 0.1, top, -0.73], 0.056, 0.047);
    p.box(slate, x, -0.68, -0.23, 0.105, 0.59, 1.66);
    p.box(ink, x, -0.37, -0.23, 0.12, 0.058, 1.66);
    p.box(ink, x, 0.02, 0.36, 0.108, 0.97, 0.17);
    p.box(alloy, x - side * 0.067, -0.48, -0.24, 0.038, 0.032, 0.19);
    p.box(ink, x + side * 0.1, -0.234, -0.74, 0.235, truck ? 0.35 : 0.135, 0.074, 0, -side * 0.27);
    p.box(0x90b9c3, x + side * 0.09, -0.233, -0.697, 0.207, truck ? 0.32 : 0.116, 0.011, 0, -side * 0.27);
    p.rod(ink, [centre + side * 0.45, -0.374, -0.988], [centre + side * 0.23, -0.349, -0.995], 0.009);
    p.box(ink, centre + side * 0.26, -0.345, -0.998, 0.46, 0.011, 0.014, 0, 0, side * 0.04);
  }
  // Mirror, heater, radio, and deep-set instrument binnacle.
  p.box(ink, centre, top - 0.07, -0.805, 0.018, 0.11, 0.025);
  p.box(ink, centre, top - 0.133, -0.795, 0.272, 0.091, 0.042);
  p.box(0x85a8b1, centre, top - 0.133, -0.771, 0.255, 0.072, 0.011);
  p.box(ink, 0, -0.378, -0.723, 0.47, 0.2, 0.194);
  p.box(slate, 0, -0.278, -0.73, 0.476, 0.024, 0.224);
  p.box(ink, centre + 0.045, -0.48, -0.55, 0.288, 0.192, 0.07);
  for (let i = 0; i < 4; i++) p.box(slate, centre + 0.045, -0.408 - i * 0.013, -0.511, 0.26, 0.006, 0.02);
  p.box(0x69d4bd, centre + 0.045, -0.502, -0.513, 0.153, 0.033, 0.009);
  for (const s of [-1, 1])
    p.rod(alloy, [centre + 0.045 + s * 0.107, -0.5, -0.52], [centre + 0.045 + s * 0.107, -0.5, -0.494], 0.021);
  p.box(red, centre + 0.045, -0.553, -0.5, 0.038, 0.022, 0.04);
  const needles: T.Mesh[] = [];
  for (const x of [-0.104, 0.104]) {
    p.rod(alloy, [x, -0.38, -0.63], [x, -0.38, -0.615], 0.091, 0.091, 24);
    p.rod(ink, [x, -0.38, -0.616], [x, -0.38, -0.61], 0.083, 0.083, 24);
    for (let i = -10; i <= 10; i++) {
      const a = i * 0.234;
      p.box(
        i > 7 ? red : ivory,
        x + sin(a) * 0.069,
        -0.38 + cos(a) * 0.069,
        -0.607,
        0.004,
        i % 2 ? 0.007 : 0.016,
        0.005,
        0,
        0,
        -a,
      );
    }
    const needle = new Parts();
    needle.box(gold, 0, 0.027, 0, 0.006, 0.076, 0.005);
    needle.box(red, 0, 0, 0, 0.018, 0.018, 0.009);
    const m = needle.mesh(parent, false);
    m.position.set(x, -0.38, -0.601);
    needles.push(m);
  }
  p.mesh(parent);
  const wheel = new Parts(),
    r = truck ? 0.213 : 0.18;
  wheel.add(new T.TorusGeometry(r, 0.019, 8, 32), ink, 0, 0, 0);
  for (const s of [-1, 1]) wheel.box(slate, s * r * 0.54, -0.018, 0, r, 0.04, 0.028, 0, 0, s * 0.18);
  wheel.box(slate, 0, -r * 0.54, 0, 0.044, r, 0.026);
  wheel.rod(ink, [0, 0, -0.07], [0, 0, 0.028], 0.04, 0.063, 12);
  wheel.rod(trim, [0, 0, 0.029], [0, 0, 0.035], 0.039, 0.039, 12);
  wheel.box(ivory, 0, 0, 0.036, 0.046, 0.009, 0.004);
  wheel.box(gold, 0, r, 0, 0.017, 0.042, 0.04);
  const rim = wheel.mesh(parent);
  rim.position.set(0, truck ? -0.487 : -0.452, -0.48);
  return (steer: number, speed: number, gas: number, disabled = false) => {
    rim.rotation.set(truck ? -0.53 : -0.29, 0, -steer * 3.1);
    needles[0].rotation.z = 2.34 - Math.min(1, Math.abs(speed) / 36) * 4.68;
    needles[1].rotation.z = disabled ? 2.34 : 1.99 - Math.abs(speed) * 0.075 - gas * 0.99;
  };
}

// Seated courier. The hands follow the original Riva headset pivot.
export function courier(parent: T.Group, headset: T.Group) {
  const p = new Parts(),
    blue = 0x116477,
    navy = 0x19334b;
  p.rod(navy, [0.238, 0.88, 0], [0.226, 1.02, 0], 0.158, 0.156);
  p.rod(blue, [0.226, 0.99, 0], [0.128, 1.397, 0], 0.159, 0.197);
  p.rod(gold, [0.161, 1.267, 0], [0.15, 1.309, 0], 0.194, 0.197);
  p.rod(0xba794f, [0.115, 1.39, 0], [0.084, 1.54, 0], 0.077);
  p.add(new T.SphereGeometry(0.161, 12, 9), ivory, 0.074, 1.604, 0);
  p.add(new T.SphereGeometry(0.136, 12, 8), navy, 0.026, 1.59, 0);
  p.box(red, 0.218, 1.607, 0, 0.032, 0.049, 0.091);
  p.box(navy, 0.35, 1.177, 0, 0.137, 0.316, 0.32, 0, 0, 0.217);
  p.box(gold, 0.425, 1.211, 0, 0.027, 0.053, 0.307, 0, 0, 0.217);
  const gloves = new Parts();
  for (const s of [-1, 1]) {
    p.rod(navy, [0.231, 0.919, s * 0.107], [-0.154, 0.773, s * 0.19], 0.099, 0.086);
    p.rod(navy, [-0.154, 0.784, s * 0.19], [-0.076, 0.365, s * 0.16], 0.085, 0.061);
    p.box(ink, -0.132, 0.341, s * 0.16, 0.246, 0.106, 0.127);
    p.box(ivory, -0.132, 0.296, s * 0.16, 0.249, 0.03, 0.13);
    p.rod(blue, [0.136, 1.337, s * 0.143], [-0.131, 1.162, s * 0.263], 0.087, 0.067);
    gloves.rod(blue, [0.369, 1.162, s * 0.263], [0.102, 1.148, s * 0.335], 0.067, 0.054);
    gloves.rod(gold, [0.156, 1.151, s * 0.322], [0.119, 1.15, s * 0.33], 0.056);
    gloves.box(ink, 0.06, 1.153, s * 0.335, 0.112, 0.105, 0.103);
  }
  const rider = p.mesh(parent),
    hands = gloves.mesh(headset);
  rider.castShadow = true;
  return (on: boolean, first: boolean) => {
    rider.visible = on && !first;
    hands.visible = on;
  };
}

// Distances from the vehicle origin in metres. The model faces local -X;
// +Z is the driver's side. The clearance sweep uses these same pivots.
export function doorSpec(truck: boolean) {
  return truck
    ? { front: 2.72, side: 1.035, bottom: 0.99, length: 1.43, glass: 0.79 }
    : { front: 0.814, side: 1.035, bottom: 0.39, length: 1.37, glass: 0.46 };
}

export function door(parent: T.Group, truck: boolean) {
  const hinge = new T.Group(),
    p = new Parts(),
    { front, side, bottom, length: size, glass } = doorSpec(truck);
  hinge.name = 'Cab door';
  hinge.position.set(-front, bottom, side);
  parent.add(hinge);
  p.box(truck ? 0x253d83 : 0x9b2123, size / 2, 0.316, 0, size, 0.629, 0.066);
  p.box(slate, size / 2, 0.309, -0.039, size - 0.034, 0.565, 0.021);
  p.box(ink, size / 2, 0.589, 0, size, 0.046, 0.084);
  p.box(0x30313d, size * 0.56, 0.626 + glass / 2, 0, size * 0.837, glass, 0.031);
  p.box(ink, size * 0.56, 0.626 + glass, 0, size * 0.85, 0.038, 0.044);
  p.box(ink, size - 0.035, 0.626 + glass / 2, 0, 0.042, glass, 0.046);
  p.box(alloy, size - 0.19, 0.49, 0.043, 0.19, 0.035, 0.026);
  p.box(ink, size / 2, 0.276, -0.082, 0.43, 0.058, 0.083);
  p.mesh(hinge);
  return hinge;
}
// Forward lamps, tail and reversing lights, and individual flashers.
export function lamps(parent: T.Group, headset: T.Group, id: number) {
  const truck = id === 2,
    bike = id === 8,
    front = new Parts(),
    tail = new Parts(),
    back = new Parts();
  const signals: T.Mesh[] = [];
  if (bike) {
    front.rod(ivory, [-0.1, 1.17, 0], [-0.114, 1.17, 0], 0.079, 0.075, 16);
    tail.box(0xff3022, 1.059, 0.535, 0, 0.012, 0.065, 0.159);
  }
  for (const s of [-1, 1]) {
    const blink = new Parts();
    if (!bike) {
      const x = truck ? -3.16 : -1.96,
        y = truck ? 0.864 : 0.636,
        z = s * (truck ? 0.693 : 0.64);
      front.rod(0xfff6c5, [x + 0.017, y, z], [x - 0.006, y + (truck ? 0 : 0.005), z], 0.124, 0.115, 16);
      tail.box(
        0xff2112,
        truck ? 2.934 : 1.99,
        truck ? 1.033 : 0.859,
        s * (truck ? 0.804 : 0.686),
        0.024,
        0.09,
        truck ? 0.293 : 0.42,
        0,
        0,
        truck ? 0 : -0.34,
      );
      back.box(
        ivory,
        truck ? 2.938 : 1.95,
        truck ? 1.033 : 0.755,
        s * (truck ? 0.581 : 0.583),
        0.027,
        0.067,
        0.125,
      );
    }
    blink.box(
      gold,
      bike ? 0.995 : truck ? 2.94 : 1.95,
      bike ? 0.491 : truck ? 1.033 : 0.753,
      s * (bike ? 0.233 : truck ? 0.927 : 0.835),
      0.028,
      0.073,
      bike ? 0.067 : 0.131,
    );
    blink.box(
      gold,
      bike ? -0.587 : truck ? -3.119 : -1.92,
      bike ? 0.85 : truck ? 1.107 : 0.598,
      s * (bike ? 0.227 : truck ? 0.729 : 0.819),
      0.039,
      0.067,
      bike ? 0.06 : 0.1,
    );
    signals.push(blink.mesh(parent, false));
  }
  const headlights = front.mesh(bike ? headset : parent, false),
    brakes = tail.mesh(parent, false),
    reverse = bike ? null : back.mesh(parent, false);
  return (on: boolean, stop: boolean, speed: number, steer: number, time: number, broken = false) => {
    // Positive-Z lamp is the second lens baked into this private assembly.
    headlights.geometry.setDrawRange(
      0,
      broken ? headlights.geometry.getAttribute('position').count / 2 : Infinity,
    );
    headlights.visible = on && !(bike && broken);
    brakes.visible = on || stop;
    brakes.material.color.setScalar(stop ? 1 : 0.46);
    if (reverse) reverse.visible = speed < -0.12;
    const flash = time % 0.72 < 0.36;
    signals[0].visible = flash && steer > 0.16;
    signals[1].visible = flash && steer < -0.16;
  };
}
