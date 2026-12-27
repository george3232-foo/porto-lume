import * as T from 'three';
import type { StreetsWorld } from './spatial';

// Local +Z faces the room. The first two performers work behind the counters.
const cast = [
  [-262, -182.56, Math.PI, 0x63efef, 1.05],
  [-244, -182.53, Math.PI, 0xffe2ae, 1],
  [-258.05, -183.65, -1.92, 0xfc4976, 0.98],
  [-256.93, -182.16, -1.38, 0xffb949, 1.05],
  [-255.94, -183.65, -2.6, 0x9456fc, 1],
  [-260.03, -186.28, 1.3, 0x45e8cd, 0.99],
  [-258.32, -186.09, -0.77, 0xffeabb, 0.94],
  [-256.51, -186.39, -1.09, 0xf9773d, 1.04],
  [-250.55, -183.22, 1.6, 0xf07896, 0.98],
  [-249.17, -183.13, -1.65, 0x7ebfff, 1.06],
  [-241.48, -184.48, 2.74, 0x4be8be, 1],
];
const { sin, cos, PI } = Math;
export function performers(w: StreetsWorld) {
  const model = new T.Group();
  model.name = 'Miraggio • Residents';
  for (const [x, z, , , size] of cast) w.box(x, z, 0.5, 0.46, 0.16, 0.16 + size * 1.74);
  const tint = new T.Color(),
    local = new T.Matrix4(),
    world = new T.Matrix4(),
    direction = new T.Vector3(),
    up = new T.Vector3(0, 1, 0),
    rotation = new T.Quaternion(),
    position = new T.Vector3(),
    scale = new T.Vector3();
  // Shade the facets in a local softbox. The club's lights stay independent of the outside sky.
  function batch(g: T.BufferGeometry) {
    const normals = g.attributes.normal,
      paint = new Float32Array(normals.count * 3);
    for (let i = 0; i < normals.count; i++) {
      const side = normals.getX(i),
        v = 0.66 + normals.getY(i) * 0.26 + normals.getZ(i) * 0.12;
      paint.set([v + 0.23 * side, v - 0.13 * side, v - 0.24 * side], 3 * i);
    }
    g.setAttribute('color', new T.BufferAttribute(paint, 3));
    const mesh = new T.InstancedMesh(g, new T.MeshBasicMaterial({ vertexColors: true }), cast.length * 36);
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    mesh.frustumCulled = false;
    model.add(mesh);
    return mesh;
  }
  const oval = batch(new T.IcosahedronGeometry(0.5, 1)),
    rod = batch(new T.CylinderGeometry(0.46, 0.5, 1, 8));
  function piece(
    mesh: T.InstancedMesh,
    col: number,
    x: number,
    y: number,
    z: number,
    width: number,
    h: number,
    d: number,
  ) {
    if (mesh === oval) rotation.identity();
    local.compose(position.set(x, y, z), rotation, scale.set(width, h, d));
    local.premultiply(world);
    mesh.setMatrixAt(mesh.count, local);
    mesh.setColorAt(mesh.count++, tint.setHex(col));
  }
  function link(col: number, r: number, x: number, y: number, z: number, u: number, v: number, s: number) {
    direction.set(u - x, v - y, s - z);
    const h = direction.length();
    rotation.setFromUnitVectors(up, direction.normalize());
    piece(rod, col, (x + u) / 2, (y + v) / 2, (z + s) / 2, r, h + 0.016, r);
  }
  function pose(t: number, open: boolean) {
    oval.count = rod.count = 0;
    for (const [i, [x, z, angle, shirt, size]] of cast.entries()) {
      const staff = i < 2,
        dance = i >= 2 && i < 8,
        skin = [0xb76849, 0xe9a078, 0x92523e, 0xf0ab78][i % 4],
        hair = [0x272032, 0x632e32, 0x221932, 0xd58249, 0x381e24][i % 5],
        pants = i % 3 === 2 ? 0x4f315f : 0x242341;
      const phase = t * 2 * PI + i * 2.38,
        beat = 4 * PI * t + 0.3 * (i % 4),
        amount = open ? (dance ? 1 : staff ? 0.48 : 0.24) : 0,
        sway = 0.102 * amount * sin(phase),
        bob = amount * (0.034 * cos(beat) - 0.035),
        hip = 0.87 + bob,
        shoulder = 1.36 + bob,
        head = 1.57 + bob,
        hx = sway * 1.25;
      world
        .makeRotationY(angle + 0.22 * amount * cos(phase))
        .scale(scale.setScalar(size))
        .setPosition(x, 0.16, z);
      piece(oval, pants, sway, hip, 0, 0.355, 0.29, 0.277);
      piece(oval, shirt, sway, hip + 0.25, 0, 0.367, 0.59, 0.254);
      piece(oval, shirt, hx, shoulder - 0.075, 0, 0.47, 0.31, 0.285);
      piece(oval, 0xffc468, sway, hip + 0.075, 0, 0.365, 0.056, 0.288);
      link(skin, 0.136, hx, shoulder, 0, hx, head, 0);
      piece(oval, skin, hx, head, 0, 0.272, 0.34, 0.296);
      piece(oval, hair, hx, head + 0.104, -0.026, 0.314, 0.207, 0.326);
      if (i % 3 === 2) piece(oval, hair, hx, head - 0.027, -0.122, 0.33, 0.476, 0.207);
      if (i % 4 === 2) piece(oval, hair, hx, head + 0.207, -0.067, 0.172, 0.16, 0.161);
      piece(oval, skin, hx, head - 0.029, 0.14, 0.048, 0.072, 0.055);
      piece(oval, 0x8d3744, hx, head - 0.087, 0.128, 0.074, 0.018, 0.02);
      if (i === 1) {
        piece(oval, pants, hx, shoulder - 0.03, 0.123, 0.18, 0.1, 0.048);
        piece(oval, pants, sway, hip + 0.23, 0.103, 0.31, 0.428, 0.092);
      }
      for (const s of [-1, 1]) {
        const fx = s * (dance ? 0.191 : 0.136),
          fz = 0.047 * s,
          knee = s * 0.142 + sway * 0.5,
          kz = 0.044 - bob * 1.22 + fz;
        piece(oval, i % 2 ? 0xffdbae : 0x3e455f, fx, 0.0625, fz + 0.04, 0.155, 0.124, 0.286);
        link(pants, 0.139, fx, 0.082, fz, knee, 0.46, kz);
        link(pants, 0.173, knee, 0.46, kz, sway + s * 0.084, hip, 0);
        piece(oval, skin, hx + s * 0.134, head, 0, 0.048, 0.091, 0.068);
        piece(oval, 0x211837, hx + s * 0.057, head + 0.006, 0.134, 0.026, 0.032, 0.017);
        piece(oval, hair, hx + s * 0.058, head + 0.041, 0.128, 0.063, 0.014, 0.018);
        if (!i) {
          piece(oval, 0x1a203d, hx + s * 0.151, head, 0, 0.086, 0.17, 0.164);
          piece(oval, shirt, hx + s * 0.19, head, 0, 0.018, 0.1, 0.097);
          link(pants, 0.04, hx + s * 0.157, head, 0, hx + s * 0.085, head + 0.191, 0);
        } else if (i % 2 === 0) piece(oval, 0xffcf69, hx + s * 0.146, head - 0.059, 0.023, 0.036, 0.074, 0.04);
        const lift = dance && open ? 0.52 + 0.44 * sin(phase * 0.5 + s * 1.7) : 0,
          ax = hx + s * 0.185,
          ex = hx + s * (0.269 + 0.179 * lift),
          ey = shoulder - (staff ? 0.148 : 0.286) + 0.486 * lift,
          wx = hx + s * (0.241 + 0.108 * lift),
          wy = staff
            ? (i === 0 ? 1.306 : 1.166) / size + 0.028 * amount * sin(beat + s)
            : ey - 0.231 + 0.484 * lift,
          wz = staff ? 0.491 : 0.214 + 0.062 * cos(phase + s) * amount;
        link(shirt, 0.155, ax, shoulder, 0, ex, ey, 0.119);
        link(skin, 0.107, ex, ey, 0.119, wx, wy, wz);
        piece(oval, skin, wx, wy, wz, 0.119, 0.138, 0.119);
        piece(oval, 0xffcd6e, wx * 0.8 + ex * 0.2, wy * 0.8 + ey * 0.2, wz * 0.8 + 0.0238, 0.121, 0.052, 0.122);
      }
    }
    for (const m of [oval, rod]) {
      m.instanceMatrix.needsUpdate = true;
      m.instanceColor!.needsUpdate = true;
    }
  }
  pose(0, false);
  return { model, pose, cast };
}
