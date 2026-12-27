import * as T from 'three';
import { busDoors } from './serviceDoors';
import type { Motor, Resident } from './life';
import { rallyBall, type Visitor } from './visitors';
import type { Spot } from './layout';

const paints = [0xd6553b, 0xf6bc3c, 0x72b9b2, 0x355077, 0xffecc7, 0x8aa56a, 0x81394a, 0x4586a7];
const shirts = [0xcc5640, 0x1f8290, 0xffce57, 0xf7eee0, 0x458ca9, 0xdd8862, 0x657955];
const navy = 0x203346,
  glass = 0x284962,
  ivory = 0xfff3cc,
  black = 0x17202b;

export function makeStreetCast(scene: T.Scene, source: T.Group) {
  const bus = source.clone(),
    wheels: T.Object3D[] = [];
  bus.name = 'Harbour 08 • waterfront circuit';
  const materials = new Map<T.Material, T.Material>();
  function clean(m: T.Material) {
    let copy = materials.get(m);
    if (!copy) {
      copy = m.clone();
      copy.clippingPlanes = null;
      copy.clipShadows = false;
      materials.set(m, copy);
    }
    return copy;
  }
  bus.traverse((o) => {
    if (o instanceof T.Mesh) o.material = Array.isArray(o.material) ? o.material.map(clean) : clean(o.material);
    if (o.name.startsWith('v1_wheel')) wheels.push(o);
    if (o.name.startsWith('v1_door')) o.position.set(0, 0, 0);
  });
  scene.add(bus);
  const board = busDoors(bus);
  const mat = new T.MeshLambertMaterial({ flatShading: true });
  function batch(g: T.BufferGeometry, n: number, m: T.Material = mat) {
    const b = new T.InstancedMesh(g, m, n);
    b.count = 0;
    b.frustumCulled = false;
    b.instanceMatrix.setUsage(T.DynamicDrawUsage);
    b.castShadow = m === mat;
    b.receiveShadow = m === mat;
    scene.add(b);
    return b;
  }
  const cube = new T.BoxGeometry(),
    boxes = batch(cube, 4608),
    round = batch(new T.CylinderGeometry(0.5, 0.5, 1, 12).rotateZ(Math.PI / 2), 576),
    lamps = batch(cube, 300, new T.MeshBasicMaterial({ toneMapped: false }));
  boxes.name = 'Street life • bodies';
  round.name = 'Street life • wheels';
  lamps.name = 'Street life • lamps';
  const groups = [boxes, round, lamps],
    local = new T.Object3D(),
    root = new T.Object3D(),
    matrix = new T.Matrix4(),
    tint = new T.Color();
  function part(
    color: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    pitch = 0,
    b = boxes,
  ) {
    if (b.count >= b.instanceMatrix.count) throw new Error('Street cast instance capacity exceeded');
    local.position.set(x, y, z);
    local.scale.set(w, h, d);
    local.rotation.x = pitch;
    local.updateMatrix();
    matrix.multiplyMatrices(root.matrix, local.matrix);
    b.setMatrixAt(b.count, matrix);
    b.setColorAt(b.count++, tint.setHex(color));
  }
  function vehicle(c: Motor, t: number, near: boolean) {
    if (c.id === 0) {
      bus.visible = true;
      board(c.doors ?? 0);
      bus.position.set(c.x, 0.008, c.z);
      bus.rotation.y = -Math.PI / 2 - c.yaw;
      for (const w of wheels) w.rotation.z = c.roll / 0.444;
      return;
    }
    root.position.set(c.x, c.y, c.z);
    root.rotation.set(c.pitch ?? 0, -c.yaw, 0, 'YXZ');
    root.scale.setScalar(1);
    root.updateMatrix();
    const patrol = c.police,
      taxi = c.id >= 25 && c.id % 7 === 0,
      paint = patrol ? 0x195698 : taxi ? 0xffbc35 : paints[c.id % 8],
      wagon = !patrol && c.id % 3 === 1;
    const high = wagon ? 1.58 : 1.42,
      rear = wagon ? 1.53 : 1.07;
    part(black, 0, 0.34, 0, 1.67, 0.22, 3.91);
    part(paint, 0, 0.66, 0, 1.78, 0.53, 4.04);
    part(glass, 0, (high + 0.9) / 2, 0.22, 1.54, high - 0.9, 2.12);
    part(glass, 0, 1.12, -0.94, 1.52, 0.65, 0.19, 0.55);
    part(glass, 0, (high + 0.88) / 2, rear, 1.52, high - 0.8, wagon ? 0.44 : 0.5, -0.29);
    part(patrol ? ivory : paint, 0, high, 0.25 + (wagon ? 0.17 : 0), 1.59, 0.1, wagon ? 2.48 : 2.09);
    part(black, 0, 0.6, -2.034, 0.91, 0.23, 0.04);
    part(ivory, 0, 0.53, 2.035, 0.46, 0.14, 0.035);
    if (taxi) {
      part(black, 0, high + 0.09, 0.07, 0.65, 0.09, 0.22);
      part(ivory, 0, high + 0.175, 0.07, 0.53, 0.12, 0.18);
    }
    for (const side of [-1, 1]) {
      if (taxi) {
        part(navy, side * 0.895, 0.78, 0, 0.024, 0.11, 3.78);
        if (near) for (let k = -3; k <= 3; k++) part(ivory, side * 0.91, 0.78, k * 0.22, 0.014, 0.106, 0.106);
      }
      part(0xffedb0, side * 0.659, 0.725, -2.04, 0.38, 0.16, 0.041, 0, lamps);
      part(c.braking ? 0xff3020 : 0x96201e, side * 0.66, 0.725, 2.04, 0.4, 0.17, 0.046, 0, lamps);
      part(paint, side * 0.78, (high + 0.9) / 2, 0.19, 0.063, high - 0.84, 0.106);
      if (near) {
        part(paint, side * 0.931, 0.998, -0.799, 0.188, 0.125, 0.163);
        part(black, side * 0.896, 0.825, 0.022, 0.022, 0.041, 0.195);
        part(0x9bbcc9, side * 0.773, high - 0.11, -0.349, 0.017, 0.045, 0.8);
        part(paint, side * 0.77, 1.146, -0.92, 0.086, 0.62, 0.083, 0.55);
      }
      for (const axle of [-1, 1]) {
        part(black, side * 0.818, 0.33, axle * 1.34, 0.235, 0.66, 0.66, c.roll / 0.33, round);
        if (near) part(0xb9c5bd, side * 0.941, 0.33, axle * 1.34, 0.025, 0.39, 0.39, c.roll / 0.33, round);
      }
      if (patrol) {
        part(ivory, side * 0.895, 0.71, 0, 0.03, 0.18, 3.75);
        part(0xffbf35, side * 0.921, 0.718, 0.1, 0.03, 0.355, 0.31);
        const on = (Math.floor(t * 8) % 2 === 0) === side > 0;
        part(
          on ? (side > 0 ? 0x51deff : 0xff4430) : navy,
          side * 0.383,
          1.613,
          0.08,
          0.53,
          0.15,
          0.286,
          0,
          lamps,
        );
      }
    }
    if (patrol) part(black, 0, 1.516, 0.08, 1.36, 0.073, 0.297);
  }
  function person(p: Visitor, near: boolean) {
    const i = p.id,
      skin = [0xb97149, 0xedac78, 0x935537, 0xf6be89][i % 4],
      hair = [0x442a23, 0x30242a, 0xa66740][i % 3];
    const seated = p.activity === 'seated',
      shopping = p.activity === 'shopping',
      phone = p.phone ?? 0,
      top = shirts[i % 7],
      pants = i % 3 ? navy : 0xa77352,
      scale = seated || p.tennis ? 1 : 0.92 + 0.02 * (i % 8);
    const swing = Math.sin(p.phase) * p.walk,
      panic = Math.min(1, p.alarm * 2);
    // Thigh underside at 0.630 on the timber; shoes touch the quay at 0.120.
    root.position.set(p.x, seated ? -0.181 : p.y + 0.027 * Math.abs(swing), p.z);
    root.rotation.set(0, -p.yaw, 0);
    root.scale.setScalar(scale);
    root.updateMatrix();
    part(top, 0, 1.133, 0, 0.419, 0.576, 0.266, panic * -0.16);
    part(skin, 0, 1.562, -0.018, 0.266, 0.32, 0.258);
    part(hair, 0, 1.714, 0.013, 0.282, 0.117, 0.293);
    if (near) {
      part(hair, 0, 1.602, 0.098, 0.284, i % 3 ? 0.146 : 0.436, 0.113);
      part(skin, 0, 1.563, -0.159, 0.065, 0.073, 0.057);
      part(ivory, 0, 1.373, 0, 0.283, 0.044, 0.29);
      if (i % 4 === 1) part(top, 0, 1.713, -0.096, 0.324, 0.049, 0.33);
      if (i % 5 === 2 && !seated) part(0x734430, 0, 1.097, 0.195, 0.323, 0.394, 0.133);
      if (i % 6 === 0) {
        part(0xe0a84f, 0, 1.704, 0, 0.49, 0.036, 0.48);
        part(0xffdc88, 0, 1.766, 0, 0.31, 0.116, 0.319);
      }
      if (i % 4 === 3) part(ivory, 0, 1.164, -0.134, 0.419, 0.079, 0.012);
    }
    for (const s of [-1, 1]) {
      const hip = seated ? Math.PI / 2 : s * swing * (0.466 + 0.223 * panic),
        bag = shopping && s === -1,
        lift = s === 1 ? Math.max(phone, p.gesture ?? 0) : 0,
        arm =
          p.tennis && s === 1
            ? 0.46 + 0.66 * lift
            : bag
              ? 0.12 - hip * 0.24
              : seated
                ? 0.79
                : panic * 1.22 - hip + lift * 0.76;
      const x = s * 0.115,
        kneeY = 0.9 - 0.407 * Math.cos(hip),
        kneeZ = -0.407 * Math.sin(hip);
      const shin = seated ? 0 : hip - 0.46 * Math.max(0, -s * Math.cos(p.phase)) * p.walk;
      part(pants, x, (0.9 + kneeY) * 0.5, kneeZ * 0.5, 0.166, 0.443, 0.178, hip);
      if (seated) part(pants, x, 0.65, kneeZ, 0.144, 0.51, 0.149);
      else
        part(
          pants,
          x,
          kneeY - 0.196 * Math.cos(shin),
          kneeZ - 0.196 * Math.sin(shin),
          0.144,
          0.42,
          0.149,
          shin,
        );
      part(
        black,
        x,
        seated ? 0.3625 : kneeY - 0.431 * Math.cos(shin),
        kneeZ - 0.431 * Math.sin(shin) - 0.053,
        0.164,
        0.123,
        0.268,
      );
      part(top, s * 0.257, 1.324 - 0.131 * Math.cos(arm), -0.131 * Math.sin(arm), 0.129, 0.316, 0.18, arm);
      const bend = p.tennis && s === 1 ? arm + 0.2 : arm + (seated ? 0.76 : 0) + lift * (seated ? 0.94 : 1.76);
      const elbowY = 1.324 - 0.27 * Math.cos(arm),
        elbowZ = -0.27 * Math.sin(arm);
      const handY = elbowY - 0.34 * Math.cos(bend),
        handZ = elbowZ - 0.34 * Math.sin(bend);
      part(skin, s * 0.257, (elbowY + handY) / 2, (elbowZ + handZ) / 2, 0.111, 0.367, 0.129, bend);
      if (p.tennis && s === 1) {
        // Follow the palm on the approach swing. Full extension meets the
        // ball at the same instant on either side of the net.
        const swing = (1 - lift) * 0.93;
        const dy = -0.31 * Math.sin(swing),
          dz = -0.31 * Math.cos(swing);
        part(black, 0.257, handY + dy / 2, handZ + dz / 2, 0.049, 0.048, 0.33, -swing);
        for (const side of [-1, 1]) {
          part(0xf7ae42, 0.257 + side * 0.115, handY + dy, handZ + dz, 0.025, 0.34, 0.035);
          part(ivory, 0.257, handY + dy + side * 0.16, handZ + dz, 0.24, 0.024, 0.035);
          part(0xdedbc9, 0.257 + side * 0.04, handY + dy, handZ + dz, 0.009, 0.32, 0.009);
          part(0xdedbc9, 0.257, handY + dy + side * 0.06, handZ + dz, 0.23, 0.012, 0.009);
        }
      }
      if (bag) {
        part(i % 2 ? 0xe4aa51 : 0x268776, -0.343, handY - 0.295, handZ, 0.208, 0.35, 0.33);
        part(ivory, -0.302, handY - 0.06, handZ, 0.037, 0.158, 0.104);
        if (near) part(0x6c9545, -0.357, handY - 0.101, handZ + 0.082, 0.103, 0.12, 0.112, 0.27);
      }
      if (near && s === 1 && phone > 0.05) {
        part(black, 0.221, handY + 0.061, handZ - 0.04, 0.092, 0.18, 0.021, -0.35);
        part(0x88e2ea, 0.221, handY + 0.081, handZ - 0.034, 0.075, 0.121, 0.008, -0.35);
      }
      if (near) part(black, s * 0.061, 1.605, -0.149, 0.027, 0.028, 0.012);
    }
  }
  return (cars: Motor[], people: Resident[], eye: Spot, t: number, hideBus = false) => {
    bus.visible = false;
    for (const b of groups) b.count = 0;
    for (const c of cars) {
      const d = Math.hypot(c.x - eye.x, c.z - eye.z);
      if ((!hideBus || c.id !== 0) && (d < 112 || c.police)) vehicle(c, t, d < 48);
    }
    for (const p of people) {
      const d = Math.hypot(p.x - eye.x, p.z - eye.z);
      if (d < 68) person(p, d < 28);
    }
    if (Math.hypot(eye.x, eye.z + 495) < 52) {
      const ball = rallyBall(t);
      root.matrix.identity();
      part(0xf5f758, ball.x, ball.y, ball.z, 0.128, 0.128, 0.128, 0, round);
    }
    for (const b of groups) {
      b.instanceMatrix.needsUpdate = true;
      if (b.instanceColor) b.instanceColor.needsUpdate = true;
    }
  };
}

// The courier who closes the final job is waiting on the promenade. The
// reddish jacket, rolled chart and waving hand distinguish her in the crowd.
export function pierContact(scene: T.Scene) {
  const group = new T.Group(),
    hand = new T.Group();
  group.add(hand);
  scene.add(group);
  group.name = 'Alba • Molo Tre';
  group.position.set(94, 0.12, 10.72);
  const shape = new T.BoxGeometry(),
    mats = new Map<number, T.MeshLambertMaterial>();
  function block(parent: T.Group, c: number, x: number, y: number, z: number, a: number, b: number, d: number) {
    let mat = mats.get(c);
    if (!mat) {
      mat = new T.MeshLambertMaterial({ color: c });
      mats.set(c, mat);
    }
    const m = new T.Mesh(shape, mat);
    parent.add(m);
    m.position.set(x, y, z);
    m.scale.set(a, b, d);
    m.castShadow = true;
    return m;
  }
  for (const s of [-1, 1]) {
    block(group, navy, s * 0.105, 0.48, 0, 0.184, 0.85, 0.179);
    block(group, ivory, s * 0.105, 0.062, -0.034, 0.193, 0.123, 0.297);
    block(group, navy, s * 0.069, 1.61, -0.157, 0.045, 0.037, 0.014);
  }
  block(group, 0xd64732, 0, 1.18, 0, 0.45, 0.62, 0.26);
  block(group, 0xffbf39, 0, 1.39, -0.01, 0.47, 0.08, 0.29);
  block(group, 0xae6a49, 0, 1.612, -0.012, 0.287, 0.316, 0.284);
  block(group, 0x4f302a, 0, 1.632, 0.05, 0.33, 0.387, 0.217);
  block(group, ivory, 0, 1.765, 0, 0.346, 0.095, 0.343);
  block(group, ivory, 0, 1.736, -0.16, 0.31, 0.027, 0.23);
  block(group, 0xd64732, -0.29, 1.159, 0, 0.154, 0.557, 0.152);
  block(group, 0xae6a49, -0.29, 0.87, 0, 0.132, 0.166, 0.132);
  block(group, ivory, -0.3, 0.83, -0.04, 0.066, 0.086, 0.527);
  hand.position.set(0.245, 1.36, 0);
  block(hand, 0xd64732, 0, 0.17, 0, 0.149, 0.45, 0.15);
  block(hand, 0xae6a49, 0, 0.468, 0, 0.113, 0.176, 0.098);
  return (p: Spot, t: number, show: boolean) => {
    group.visible = show;
    if (!show) return;
    group.rotation.y = Math.atan2(94 - p.x, 10.72 - p.z);
    hand.rotation.z = -0.48 + 0.42 * Math.cos(5 * t);
  };
}
