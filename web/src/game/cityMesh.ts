import * as T from 'three';
import { paper, type Tile } from './cityPaint';

type Point = [number, number, number];
const colors = new Map<number, T.Color>();
// Reuse the staging arrays across lots. All coordinates are relative to the
// block centre, so Three can use the same local origin for detail LODs.
export class Masonry {
  constructor(private solidTile: Tile = paper) {}
  private p = new Float32Array(60000 * 3);
  private n = new Int8Array(60000 * 3);
  private c = new Uint8Array(60000 * 3);
  private uv = new Uint16Array(60000 * 2);
  private indices = new Uint16Array(90000);
  private v = 0;
  private count = 0;
  get usedVertices() {
    return this.v;
  }
  get usedIndices() {
    return this.count;
  }
  private x = 0;
  private z = 0;
  private sin = 0;
  private cos = 1;
  frame(x = 0, z = 0, side = 0) {
    this.x = x;
    this.z = z;
    this.sin = [0, 1, 0, -1][side];
    this.cos = [1, 0, -1, 0][side];
  }
  face(color: number, a: Point, b: Point, c: Point, d?: Point, t: Tile = this.solidTile) {
    const ax = b[0] - a[0],
      ay = b[1] - a[1],
      az = b[2] - a[2];
    const bx = c[0] - a[0],
      by = c[1] - a[1],
      bz = c[2] - a[2];
    const nx = ay * bz - az * by,
      ny = az * bx - ax * bz,
      nz = ax * by - ay * bx;
    const l = 127 / Math.sqrt(nx * nx + ny * ny + nz * nz);
    let paint = colors.get(color);
    if (!paint) {
      paint = new T.Color(color);
      colors.set(color, paint);
    }
    const start = this.v,
      points = d ? [a, b, c, d] : [a, b, c];
    if (start + points.length > 60000) throw new Error('City block vertex budget exceeded');
    for (let k = 0; k < points.length; k++) {
      const [x, y, z] = points[k],
        i = this.v++,
        j = i * 3;
      this.p[j] = this.x + x * this.cos + z * this.sin;
      this.p[j + 1] = y;
      this.p[j + 2] = this.z + z * this.cos - x * this.sin;
      this.n[j] = Math.round((nx * this.cos + nz * this.sin) * l);
      this.n[j + 1] = Math.round(ny * l);
      this.n[j + 2] = Math.round((nz * this.cos - nx * this.sin) * l);
      this.c[j] = Math.round(paint.r * 255);
      this.c[j + 1] = Math.round(paint.g * 255);
      this.c[j + 2] = Math.round(paint.b * 255);
      this.uv[i * 2] = (k === 1 ? t[2] : k === 2 ? (d ? t[2] : (t[0] + t[2]) / 2) : t[0]) * 64;
      this.uv[i * 2 + 1] = 65535 - (k < 2 ? t[3] : t[1]) * 64;
    }
    this.indices[this.count++] = start;
    this.indices[this.count++] = start + 1;
    this.indices[this.count++] = start + 2;
    if (d) {
      this.indices[this.count++] = start;
      this.indices[this.count++] = start + 2;
      this.indices[this.count++] = start + 3;
    }
  }
  panel(x: number, y: number, z: number, w: number, h: number, color: number, t?: Tile) {
    const a = x - w / 2,
      b = x + w / 2;
    this.face(color, [a, y, z], [b, y, z], [b, y + h, z], [a, y + h, z], t);
  }
  deck(x: number, y: number, z: number, w: number, d: number, color: number, t?: Tile) {
    const a = x - w / 2,
      b = x + w / 2,
      f = z + d / 2,
      r = z - d / 2;
    this.face(color, [a, y, f], [b, y, f], [b, y, r], [a, y, r], t);
  }
  box(x: number, y: number, z: number, w: number, h: number, d: number, color: number) {
    const a = x - w / 2,
      b = x + w / 2,
      f = z + d / 2,
      r = z - d / 2,
      u = y + h;
    this.panel(x, y, f, w, h, color);
    this.deck(x, u, z, w, d, color);
    this.face(color, [b, y, f], [b, y, r], [b, u, r], [b, u, f]);
    this.face(color, [a, y, r], [a, y, f], [a, u, f], [a, u, r]);
    this.face(color, [b, y, r], [a, y, r], [a, u, r], [b, u, r]);
    if (y > 0.13) this.face(color, [a, y, r], [b, y, r], [b, y, f], [a, y, f]);
  }
  ring(x: number, y: number, z: number, r: number, h: number, top: number, color: number, n = 8, cap = true) {
    for (let i = 0; i < n; i++) {
      const a = (i * 2 * Math.PI) / n,
        b = ((i + 1) * 2 * Math.PI) / n;
      const point = (angle: number, radius: number, height: number): Point => [
        x + Math.sin(angle) * radius,
        height,
        z + Math.cos(angle) * radius,
      ];
      const u = point(b, top, y + h),
        v = point(a, top, y + h);
      this.face(color, point(a, r, y), point(b, r, y), u, top ? v : undefined);
      if (top && cap) this.face(color, v, u, [x, y + h, z]);
    }
  }
  mesh(material: T.Material) {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(this.p.slice(0, this.v * 3), 3));
    g.setAttribute('normal', new T.BufferAttribute(this.n.slice(0, this.v * 3), 3, true));
    g.setAttribute('color', new T.BufferAttribute(this.c.slice(0, this.v * 3), 3, true));
    g.setAttribute('uv', new T.BufferAttribute(this.uv.slice(0, this.v * 2), 2, true));
    g.setIndex(new T.BufferAttribute(this.indices.slice(0, this.count), 1));
    this.v = this.count = 0;
    const m = new T.Mesh(g, material);
    m.receiveShadow = true;
    return m;
  }
}
