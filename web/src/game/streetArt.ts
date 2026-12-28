import * as T from 'three';
import { Masonry } from './cityMesh';
import type { Tile } from './cityPaint';

export type Pt = [number, number, number];
export const milk = 0xffefcd,
  ink = 0x203341,
  teal = 0x135759,
  brass = 0xecab40,
  walnut = 0x82432c;
export const accents = [0xd74630, 0x118982, 0xf8aa24, 0x265b97, 0xc14465, 0x43743d, 0x963647, 0x267c9d];
export function hash(n: number) {
  n = Math.imul(n ^ (n >>> 16), 0x7feb352d);
  n = Math.imul(n ^ (n >>> 15), 0x846ca68b);
  return (n ^ (n >>> 16)) >>> 0;
}
export const shade = (color: number, k: number) => new T.Color(color).multiplyScalar(k).getHex();
// The shared Masonry staging buffer is reset after each prototype. Geometry
// is indexed, in metres, and uses the same packed UV/normal format as the city.
export class Studio extends Masonry {
  rod(a: Pt, b: Pt, r: number, color: number, n = 5, top = r) {
    const axis = new T.Vector3(...b).sub(new T.Vector3(...a)).normalize();
    const u = new T.Vector3(Math.abs(axis.y) > 0.9 ? 1 : 0, Math.abs(axis.y) > 0.9 ? 0 : 1, 0)
      .cross(axis)
      .normalize();
    const v = new T.Vector3().crossVectors(axis, u);
    const at = (p: Pt, i: number, r: number): Pt => {
      const w = (i * Math.PI * 2) / n;
      return new T.Vector3(...p)
        .addScaledVector(u, r * Math.cos(w))
        .addScaledVector(v, r * Math.sin(w))
        .toArray();
    };
    for (let i = 0; i < n; i++) {
      const l = at(a, i, r),
        m = at(a, i + 1, r),
        h = at(b, i + 1, top),
        g = at(b, i, top);
      this.face(color, l, m, h, g);
      this.face(color, h, b, g);
      this.face(color, m, l, a);
    }
  }
  oval(x: number, y: number, z: number, a: number, b: number, d: number, col: number, n = 6, twist = 0) {
    const pt = (i: number, j: number): Pt => {
      const t = ((i + 0.31 * j) * Math.PI * 2) / n + twist,
        r = j ? 0.72 : 0.93;
      return [x + a * r * Math.sin(t), y + b * (j ? 0.46 : -0.33), z + d * r * Math.cos(t)];
    };
    for (let i = 0; i < n; i++) {
      const l = pt(i, 0),
        r = pt(i + 1, 0),
        u = pt(i + 1, 1),
        v = pt(i, 1);
      this.face(shade(col, 0.69), r, l, [x, y - b, z]);
      this.face(col, l, r, u, v);
      this.face(shade(col, 1.24), v, u, [x, y + b, z]);
    }
  }
  // Rectangle with clipped corners. Section widths, shoulder positions and
  // rake are independent; caps and beltlines follow the same winding.
  loft(rows: [number, number, number, number, number, number][], cap = true) {
    let prev: Pt[] | undefined;
    for (const [y, a, f, b, r, tint] of rows) {
      const pts: Pt[] = [
        [-a + r, y, f],
        [-a, y, f + r],
        [-a, y, b - r],
        [-a + r, y, b],
        [a - r, y, b],
        [a, y, b - r],
        [a, y, f + r],
        [a - r, y, f],
      ];
      for (let i = 0; i < 8; i++) {
        const j = (i + 1) % 8;
        if (prev) this.face(tint, prev[i], prev[j], pts[j], pts[i]);
        else if (y > 0) this.face(tint, pts[j], pts[i], [0, y, (f + b) * 0.5]);
        if (cap && y === rows[rows.length - 1][0]) this.face(tint, pts[i], pts[j], [0, y, (f + b) * 0.5]);
      }
      prev = pts;
    }
  }
  side(sign: number, x: number, y: number, z: number, w: number, h: number, c: number, t?: Tile) {
    const f = z + w * 0.5 * sign,
      b = z - w * 0.5 * sign;
    this.face(c, [x, y, f], [x, y, b], [x, y + h, b], [x, y + h, f], t);
  }
  plaque(x: number, y: number, z: number, a: number, h: number, tile: Tile) {
    this.panel(x, y, z, a, h, 0xffffff, tile);
  }
}
export function batch(scene: T.Scene, name: string, model: T.Mesh, capacity: number, shadows = true) {
  const b = new T.InstancedMesh(model.geometry, model.material, capacity);
  b.name = name;
  b.count = 0;
  b.frustumCulled = false;
  b.instanceMatrix.setUsage(T.DynamicDrawUsage);
  b.castShadow = shadows;
  b.receiveShadow = true;
  b.userData.streetArt = true;
  scene.add(b);
  return b;
}
export function finish(b: T.InstancedMesh) {
  b.visible = !!b.count;
  if (!b.count) return;
  b.instanceMatrix.clearUpdateRanges();
  b.instanceMatrix.addUpdateRange(0, 16 * b.count);
  b.instanceMatrix.needsUpdate = true;
}
