import { coaches, carStyle } from './roadCars';
import * as T from 'three';
import { umbrellas } from './umbrellas';
import type { StreetsWorld } from './spatial';
import { busDoors } from './serviceDoors';
import type { Motor, Resident } from './life';
import { rallyBall, type Visitor } from './visitors';
import type { Spot } from './layout';

const shirts = [0xcc5640, 0x1f8290, 0xffce57, 0xf7eee0, 0x458ca9, 0xdd8862, 0x657955];
const navy = 0x203346,
  ivory = 0xfff3cc,
  black = 0x17202b;

// Fade both footprints and lens glows with vertex alpha in one pass. The
// mesh follows the chassis pitch on the A1 and sits above the lane markings.
function headlamps() {
  const pos: number[] = [],
    rgba: number[] = [],
    indices: number[] = [];
  for (const side of [-1, 1]) {
    for (const lens of [false, true]) {
      for (let j = 0; j <= 10; j++)
        for (let i = 0; i <= 10; i++) {
          const u = i / 5 - 1,
            v = j / 10,
            k = pos.length / 3;
          if (lens) {
            pos.push(side * 0.659 + 0.63 * u, 0.725 + 0.93 * (v - 0.5), -2.074);
            rgba.push(1, 0.84, 0.52, 0.72 * Math.max(0, 1 - Math.hypot(u, 2 * v - 1)) ** 2);
          } else {
            pos.push(side * (0.659 + 0.38 * v) + (0.78 + 2.25 * v) * u, 0.056, -2.1 - 9 * v);
            const falloff = Math.min(1, 5 * v) * (1 - v) ** 1.6 * (1 - u * u) ** 2;
            rgba.push(1, 0.84, 0.52, 0.44 * falloff);
          }
          if (i && j) {
            if (lens) indices.push(k - 12, k - 1, k, k - 12, k, k - 11);
            else indices.push(k - 12, k - 11, k, k - 12, k, k - 1);
          }
        }
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new T.Float32BufferAttribute(rgba, 4));
  geo.setIndex(indices);
  return geo;
}
export function makeStreetCast(scene: T.Scene, source: T.Group, w?: StreetsWorld) {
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
  const bodies = coaches(scene);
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
    boxes = batch(cube, 12288),
    round = batch(new T.CylinderGeometry(0.5, 0.5, 1, 32).rotateZ(Math.PI / 2), 1600),
    lamps = batch(cube, 560, new T.MeshBasicMaterial({ toneMapped: false }));
  boxes.name = 'Street life • bodies';
  round.name = 'Street life • wheels';
  lamps.name = 'Street life • lamps';
  const shades = umbrellas(scene, w);
  const glow = new T.MeshBasicMaterial({
    transparent: true,
    depthWrite: false,
    vertexColors: true,
    blending: T.AdditiveBlending,
    toneMapped: false,
  });
  const lights = batch(headlamps(), 80, glow);
  lights.name = 'Street life • dipped beams';
  const groups = [boxes, round, lamps, shades.mesh, lights],
    local = new T.Object3D(),
    root = new T.Object3D(),
    contact = new T.Vector3(),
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
  function vehicle(c: Motor, near: boolean, parked = false) {
    if (c.id === 0) {
      bus.visible = true;
      board(c.doors ?? 0);
      bus.position.set(c.x, 0.008, c.z);
      bus.rotation.y = -Math.PI / 2 - c.yaw;
      for (const w of wheels) w.rotation.z = c.roll / 0.444;
      return;
    }
    root.position.set(c.x, c.y, c.z);
    root.rotation.set(c.pitch ?? 0, -c.yaw, c.bank ?? 0, 'YXZ');
    // Mirrors and wheel trim must fit inside the same 1.79 m as the collider.
    root.scale.set(0.95, 1, 1);
    root.updateMatrix();
    if (!parked && lights.visible && lights.count < lights.instanceMatrix.count)
      lights.setMatrixAt(lights.count++, root.matrix);
    bodies.draw(c, root.matrix);
    if (carStyle(c.id) === 12) part(0xffdc76, 0, 1.507, 0.08, 0.495, 0.124, 0.225, 0, lamps);
    for (const side of [-1, 1]) {
      part(
        lights.visible && !parked ? 0xfffdea : 0xffedb7,
        side * 0.567,
        0.728,
        -2.06,
        0.292,
        0.105,
        0.021,
        0,
        lamps,
      );
      part(
        c.braking ? 0xff3225 : lights.visible && !parked ? 0xe53021 : 0xa22a21,
        side * 0.57,
        0.709,
        2.044,
        0.265,
        0.097,
        0.022,
        0,
        lamps,
      );
      for (const axle of [-1, 1]) {
        let hub = 0.33;
        if (w && !parked && (Math.abs(c.x) > 336 || c.z < -640)) {
          contact.set(side * 0.8, 0, axle * 1.34).applyMatrix4(root.matrix);
          hub += (w.height(contact.x, contact.z, contact.y) - contact.y) / root.matrix.elements[5];
        }
        part(black, side * 0.8, hub, axle * 1.34, 0.224, 0.66, 0.66, c.roll / 0.33, round);
        part(0xb9c5bd, side * 0.912, hub, axle * 1.34, 0.019, 0.397, 0.397, c.roll / 0.33, round);
        if (near) {
          part(0x394556, side * 0.924, hub, axle * 1.34, 0.014, 0.267, 0.267, c.roll / 0.33, round);
          for (let j = 0; j < 3; j++)
            part(
              0xe0ddd2,
              side * 0.934,
              hub,
              axle * 1.34,
              0.015,
              0.294,
              0.042,
              c.roll / 0.33 + (j * Math.PI) / 3,
            );
        }
      }
    }
  }
  function person(p: Visitor, near: boolean, t: number) {
    const c = w?.climate;
    const umbrella = c && shades.exposed(p, c);
    const brace = c && !p.tennis ? Math.max(0, c.wind - 0.5) * 0.24 + c.rain * 0.055 : 0;
    const i = p.id,
      skin = [0xb97149, 0xedac78, 0x935537, 0xf6be89][i % 4],
      hair = [0x442a23, 0x30242a, 0xa66740][i % 3];
    const seated = p.activity === 'seated',
      shopping = p.activity === 'shopping',
      phone = umbrella ? 0 : (p.phone ?? 0),
      top = p.vendor ? ivory : p.jog ? 0xe04d3e : shirts[i % 7],
      pants = i % 3 ? navy : 0xa77352,
      scale = seated || p.tennis ? 1 : 0.92 + 0.02 * (i % 8);
    const swing = Math.sin(p.phase) * p.walk,
      panic = Math.min(1, p.alarm * 2);
    // Thigh underside at 0.630 on the timber; shoes touch the quay at 0.120.
    root.position.set(p.x, seated ? -0.181 : p.y + 0.027 * Math.abs(swing), p.z);
    root.rotation.set(0, -p.yaw, 0);
    root.scale.setScalar(scale);
    root.updateMatrix();
    part(top, 0, 1.133, 0, 0.419, 0.576, 0.266, panic * -0.16 - brace);
    const tuck = brace * 0.36;
    part(skin, 0, 1.562, -0.018 - tuck, 0.266, 0.32, 0.258);
    part(hair, 0, 1.714, 0.013 - tuck, 0.282, 0.117, 0.293);
    if (p.vendor) {
      part(0x17655e, 0, 1.003, -0.145, 0.409, 0.613, 0.044);
      part(0x184d50, 0, 1.698, -0.073, 0.319, 0.071, 0.392);
      part(0xf2a943, 0, 1.05, -0.173, 0.21, 0.032, 0.021);
    }
    if (p.jog) {
      part(ivory, 0, 1.635, -0.018 - tuck, 0.281, 0.056, 0.274);
      part(navy, 0, 0.89, 0, 0.434, 0.162, 0.293);
    }
    if (p.dog) {
      const coat = i % 2 ? 0xb96534 : 0x945738;
      part(coat, 0.216, 0.352, -1.044, 0.276, 0.29, 0.526);
      part(coat, 0.216, 0.532, -1.301, 0.263, 0.267, 0.268);
      part(ivory, 0.216, 0.474, -1.463, 0.169, 0.125, 0.14);
      part(black, 0.216, 0.515, -1.534, 0.092, 0.06, 0.062);
      part(0xd8422b, 0.216, 0.419, -1.239, 0.282, 0.07, 0.128);
      part(coat, 0.217, 0.53, -0.743, 0.064, 0.303, 0.087, 0.39 + 0.28 * Math.sin(6 * t));
      for (const s of [-1, 1]) {
        part(black, 0.216 + s * 0.133, 0.55, -1.253, 0.062, 0.195, 0.101, -0.44);
        for (const k of [-1, 1])
          part(ivory, 0.216 + s * 0.079, 0.142, -1.034 + k * 0.177, 0.083, 0.284, 0.088, s * k * swing * 0.49);
      }
    }
    if (near) {
      part(hair, 0, 1.602, 0.098 - tuck, 0.284, i % 3 ? 0.146 : 0.436, 0.113);
      part(skin, 0, 1.563, -0.159 - tuck, 0.065, 0.073, 0.057);
      part(ivory, 0, 1.373, 0, 0.283, 0.044, 0.29);
      if (!p.vendor && i % 4 === 1) part(top, 0, 1.713, -0.096 - tuck, 0.324, 0.049, 0.33);
      if (i % 5 === 2 && !seated) part(0x734430, 0, 1.097, 0.195, 0.323, 0.394, 0.133);
      if (i % 6 === 0 && !p.jog && !p.vendor) {
        part(0xe0a84f, 0, 1.704, -tuck, 0.49, 0.036, 0.48);
        part(0xffdc88, 0, 1.766, -tuck, 0.31, 0.116, 0.319);
      }
      if (i % 4 === 3) part(ivory, 0, 1.164, -0.134, 0.419, 0.079, 0.012);
    }
    for (const s of [-1, 1]) {
      const hip = seated ? Math.PI / 2 : s * swing * (0.466 + 0.223 * panic),
        bag = shopping && s === -1,
        lift = s === 1 ? Math.max(phone, p.gesture ?? 0) : 0,
        holding = umbrella && s === 1,
        arm =
          p.dog && s === 1
            ? 0.45
            : holding
              ? (p.activity === 'talking' ? -0.26 : 0.03) + 0.035 * swing
              : p.tennis && s === 1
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
      const bend = p.jog
        ? arm + 1.38
        : holding
          ? 2.29 + 0.045 * swing
          : p.tennis && s === 1
            ? arm + 0.2
            : arm + (seated ? 0.76 : 0) + lift * (seated ? 0.94 : 1.76);
      const elbowY = 1.324 - 0.27 * Math.cos(arm),
        elbowZ = -0.27 * Math.sin(arm);
      const handY = elbowY - 0.34 * Math.cos(bend),
        handZ = elbowZ - 0.34 * Math.sin(bend);
      part(skin, s * 0.257, (elbowY + handY) / 2, (elbowZ + handZ) / 2, 0.111, 0.367, 0.129, bend);
      if (holding && c) shades.hold(p, root.matrix, handY, handZ, c, t);
      if (p.dog && s === 1) {
        const dy = handY - 0.451,
          dz = handZ + 1.236;
        part(
          0x7f3330,
          0.257,
          handY - dy / 2,
          handZ - dz / 2,
          0.021,
          Math.hypot(dy, dz),
          0.021,
          Math.atan2(dz, dy),
        );
      }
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
      if (near) part(black, s * 0.061, 1.605, -0.149 - tuck, 0.027, 0.028, 0.012);
    }
  }
  return (cars: Motor[], people: Resident[], eye: Spot, t: number, hideBus = false, parked: Motor[] = []) => {
    bus.visible = false;
    const c = w?.climate;
    glow.opacity = c ? Math.min(1, Math.max(c.night, 1.15 * c.rain, c.mist - 0.1)) : 0;
    lights.visible = glow.opacity > 0.025;
    for (const b of groups) b.count = 0;
    bodies.reset();
    for (const c of cars) {
      const d = Math.hypot(c.x - eye.x, c.z - eye.z);
      if (!c.police && (!hideBus || c.id !== 0) && d < 112) vehicle(c, d < 40);
    }
    for (const c of parked) {
      const d = Math.hypot(c.x - eye.x, c.z - eye.z);
      if (d < 112) vehicle(c, d < 40, true);
    }
    bodies.finish();
    for (const p of people) {
      const d = Math.hypot(p.x - eye.x, p.z - eye.z);
      if (d < 68) person(p, d < 28, t);
    }
    if (Math.hypot(eye.x, eye.z + 495) < 52) {
      const ball = rallyBall(t);
      root.matrix.identity();
      part(0xf5f758, ball.x, ball.y, ball.z, 0.128, 0.128, 0.128, 0, round);
    }
    shades.mesh.visible = shades.mesh.count > 0;
    for (const b of groups) {
      if (!b.count) continue;
      b.instanceMatrix.clearUpdateRanges();
      b.instanceMatrix.addUpdateRange(0, b.count * 16);
      b.instanceMatrix.needsUpdate = true;
      if (b.instanceColor) {
        b.instanceColor.clearUpdateRanges();
        b.instanceColor.addUpdateRange(0, b.count * 3);
        b.instanceColor.needsUpdate = true;
      }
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
