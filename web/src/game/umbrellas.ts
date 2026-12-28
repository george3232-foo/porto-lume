import * as T from 'three';
import type { Climate } from './skyState';
import type { Visitor } from './visitors';
import type { StreetsWorld } from './spatial';

const fabric = [0xff4733, 0x11c6bd, 0xffbd16, 0x4786ff, 0xfc688e, 0x84c643, 0xbc72ef];

// One grip-relative mesh for the shaft, ferrule, striped canopy and edging.
function canopy() {
  const positions: number[] = [],
    colors: number[] = [];
  function band(r: number, y: number, R: number, Y: number, value: number, stripe = false) {
    for (let i = 0; i < 10; i++) {
      const shade = stripe && i % 2 ? value * 0.5 : value;
      function point(j: number, radius: number, height: number) {
        const a = (j * Math.PI) / 5;
        positions.push(radius * Math.sin(a), height, radius * Math.cos(a));
        colors.push(shade, shade, shade);
      }
      point(i, r, y);
      point(i, R, Y);
      point(i + 1, R, Y);
      point(i, r, y);
      point(i + 1, R, Y);
      point(i + 1, r, y);
    }
  }
  band(0.028, -0.115, 0.028, 0.075, 0.08);
  band(0.014, 0.075, 0.014, 0.98, 0.18);
  band(0.027, 0.965, 0.016, 1.03, 0.12);
  band(0.014, 0.975, 0.36, 0.906, 1.1, true);
  band(0.36, 0.906, 0.56, 0.79, 1.1, true);
  band(0.56, 0.79, 0.605, 0.735, 0.29);
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  return geo;
}

export function umbrellas(scene: T.Scene, w?: StreetsWorld) {
  const mesh = new T.InstancedMesh(
    canopy(),
    new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide, flatShading: true }),
    128,
  );
  mesh.name = 'Street life • umbrellas';
  mesh.frustumCulled = false;
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  mesh.count = 0;
  scene.add(mesh);
  const handle = new T.Object3D(),
    tint = new T.Color();
  function exposed(p: Visitor, c: Climate) {
    if (
      p.tennis ||
      p.vendor ||
      p.dog ||
      c.rain < 0.1 + (p.id % 8) * 0.045 ||
      mesh.count >= mesh.instanceMatrix.count
    )
      return false;
    // Stop passengers put umbrellas away before approaching the narrow door.
    if (p.id >= 180 && p.id < 200 && (p.walk > 0 || (p.x === 6.7 && p.z > 6))) return false;
    return !w?.staticBlocked(p.x, p.z, 0.18, p.y + 1.85, p.y + 7);
  }
  function hold(p: Visitor, root: T.Matrix4, y: number, z: number, c: Climate, t: number) {
    const gust = c.wind * (0.06 + 0.032 * Math.sin(3 * t + p.id));
    const cos = Math.cos(p.yaw),
      sin = Math.sin(p.yaw);
    // Transform downwind into the pedestrian frame, then brace into the gust.
    handle.position.set(0.257, y, z);
    handle.rotation.set(
      (p.activity === 'talking' ? 0.19 : 0.084) + gust * (sin * c.windX - cos * c.windZ),
      0.21 * Math.sin(t + p.id),
      (p.activity === 'talking' ? 0.035 : 0.112) +
        gust * (cos * c.windX + sin * c.windZ) +
        0.03 * Math.sin(p.phase) * p.walk,
      'ZXY',
    );
    handle.updateMatrix();
    mesh.setMatrixAt(mesh.count, handle.matrix.premultiply(root));
    mesh.setColorAt(mesh.count++, tint.setHex(fabric[p.id % fabric.length]));
  }
  return { mesh, exposed, hold };
}
