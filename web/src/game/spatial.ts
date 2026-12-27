import { countryRoad, countryY, inCountry, retaining } from './country';
import type { Climate } from './skyState';
import * as T from 'three';
import { deckY, onAvenue } from './region';
import {
  HALF,
  X,
  Z,
  type Car,
  type Mover,
  type Move,
  type Spot,
  type Traffic,
  type Target,
  type World,
} from './layout';

export const clamp = (n: number, l = 0, h = 1) => Math.min(h, Math.max(l, n));
export const dist = (a: Spot, b: Spot) => Math.hypot(a.x - b.x, a.z - b.z);
export const turnBy = (r: number) => Math.atan2(Math.sin(r), Math.cos(r));
export const ease = (a: number, b: number, rate: number, dt: number) =>
  a + (b - a) * (1 - Math.exp(-rate * dt));
export const easeAngle = (a: number, b: number, rate: number, dt: number) =>
  a + turnBy(b - a) * (1 - Math.exp(-rate * dt));
export type Bounds = { left: number; right: number; near: number; far: number };
export type Barrier = Bounds & { lo: number; hi: number; vehiclesOnly?: 1 };
type Support = Bounds & { rise: number | ((x: number, z: number) => number) };
const CELL = 6;
const key = (i: number, j: number) => i * 1000 + j;
function store<V extends Bounds>(map: Map<number, V[]>, b: V) {
  for (let i = Math.floor(b.left / CELL); i <= Math.floor(b.right / CELL); i++) {
    for (let j = Math.floor(b.near / CELL); j <= Math.floor(b.far / CELL); j++) {
      const n = key(i, j),
        list = map.get(n);
      if (list) list.push(b);
      else map.set(n, [b]);
    }
  }
}
function area(x: number, z: number, w: number, d: number) {
  return { left: x - w * 0.5, right: x + w * 0.5, near: z - d * 0.5, far: z + d * 0.5 };
}
export function road(x: number, z: number) {
  if (Math.abs(x) > 318 && countryRoad(x, z)) return true;
  if (z <= -196 || Math.abs(x) > 150) return onAvenue(x, z);
  if (Math.abs(x) <= 24 && z >= -17.5 && z <= 17.5)
    return (z >= -2.6 && z <= 6) || (x > 1.72 && x < 8.13 && z < 0);
  return (
    X.some((i) => Math.abs(x - i) < HALF) ||
    Z.some((j) => Math.abs(z - j) < HALF) ||
    (z < -17.45 && z > -46 && x >= 1.72 && x <= 8.13)
  );
}
export function terrain(x: number, z: number) {
  if (inCountry(x, z)) return countryY(x, z);
  if (road(x, z)) return z < -640 ? deckY(x) : 0;
  if (Math.abs(x) <= 24 && z >= -17.5 && z <= 17.5) {
    if (z < 0) return x < -14.53 ? 0.11 : 0.115;
    if (x >= 10.98) return 0.04;
    if (x <= -13.84 && z >= 8.17) return 0.05;
    return 0.14;
  }
  return 0.12;
}

// Uniform bins bound query work to the handful of buildings near the active body.
export class StreetsWorld implements World {
  climate?: Climate;
  scene = new T.Scene();
  parked: Car[] = [];
  player?: Spot;
  responders: Traffic[] = [];
  traffic: Traffic[] = [];
  tram: Traffic = {
    x: 0,
    z: -1.02,
    y: 0,
    yaw: Math.PI / 2,
    width: 2.08,
    length: 6.75,
    speed: 0,
    police: false,
  };
  solids: Barrier[] = [];
  approach?: (p: Target, dt: number) => void;
  // Index each sliding door once by its whole travel. Only the occupied
  // interval changes at 60 Hz, so a retracted leaf leaves no stale wall.
  slider(x: number, z: number, width: number, travel: number) {
    const b = { ...area(x + travel / 2, z, width + Math.abs(travel), 0.064), lo: 0.16, hi: 2.71 };
    store(this.cells, b);
    this.solids.push(b);
    return (amount: number) => {
      b.left = x + amount * travel - width / 2;
      b.right = b.left + width;
    };
  }
  vehicleStop(x: number, z: number, width: number) {
    const b = { ...area(x, z, width, 0.12), lo: 0, hi: 2.74, vehiclesOnly: 1 as const };
    store(this.cells, b);
    this.solids.push(b);
  }
  private cells = new Map<number, Barrier[]>();
  private planes = new Map<number, Support[]>();
  box(x: number, z: number, width: number, depth: number, lo = 0, hi = 4) {
    const b = { ...area(x, z, width, depth), lo, hi };
    this.solids.push(b);
    store(this.cells, b);
  }
  floor(x: number, z: number, w: number, d: number, rise: Support['rise']) {
    store(this.planes, { ...area(x, z, w, d), rise });
  }
  height(x: number, z: number, y = 0) {
    let h = terrain(x, z);
    if (inCountry(x, z)) y = Math.max(y, h);
    const planes = this.planes.get(key(Math.floor(x / CELL), Math.floor(z / CELL)));
    if (planes)
      for (const f of planes) {
        if (x < f.left || x > f.right || z < f.near || z > f.far) continue;
        const step = typeof f.rise === 'number' ? f.rise : f.rise(x, z);
        if (step > h && step <= y + 0.31) h = step;
      }
    return h;
  }
  // Query circle vs. boxes and oriented moving traffic. Reuse the separation vector.
  private px = 0;
  private pz = 0;
  private pushout(
    x: number,
    z: number,
    r: number,
    y: number,
    top: number,
    actor: Mover | 'camera',
    ignore?: Car,
  ) {
    let deepest = 0;
    this.px = 0;
    this.pz = 0;
    const test = (dx: number, dz: number, radius: number) => {
      const sq = dx * dx + dz * dz;
      if (sq >= radius * radius) return;
      const d = Math.sqrt(sq),
        sep = radius - d;
      if (sep <= deepest) return;
      deepest = sep;
      this.px = d > 1e-7 ? (dx * sep) / d : sep;
      this.pz = d > 1e-7 ? (dz * sep) / d : 0;
    };
    const i0 = Math.floor((x - r) / CELL),
      i1 = Math.floor((x + r) / CELL),
      j0 = Math.floor((z - r) / CELL),
      j1 = Math.floor((z + r) / CELL);
    for (let i = i0; i <= i1; i++)
      for (let j = j0; j <= j1; j++) {
        const objects = this.cells.get(key(i, j));
        if (!objects) continue;
        for (const b of objects) {
          if (
            (b.vehiclesOnly && actor !== 'vehicle' && actor !== 'traffic') ||
            y >= b.hi - 0.001 ||
            top <= b.lo ||
            x + r <= b.left ||
            x - r >= b.right ||
            z + r <= b.near ||
            z - r >= b.far
          )
            continue;
          const dx = x - clamp(x, b.left, b.right),
            dz = z - clamp(z, b.near, b.far);
          if (dx || dz) {
            test(dx, dz, r);
            continue;
          }
          const side = Math.min(x - b.left, b.right - x, z - b.near, b.far - z);
          if (side + r <= deepest) continue;
          deepest = side + r;
          this.px = side === x - b.left ? -deepest : side === b.right - x ? deepest : 0;
          this.pz = this.px ? 0 : side === z - b.near ? -deepest : deepest;
        }
      }
    const vehicle = (c: Car | Traffic) => {
      if (c === ignore || Math.abs(c.x - x) > 7 + r || Math.abs(c.z - z) > 7 + r || c.y >= top) return;
      const roof = 'root' in c ? (c.id === 2 ? 3.1 : 1.56) : c.length > 6 ? 3.1 : 1.95;
      if (c.y + roof < y) return;
      const co = Math.cos(c.yaw),
        si = Math.sin(c.yaw),
        xv = x - c.x,
        zv = z - c.z;
      const lateral = co * xv + si * zv,
        longitudinal = si * xv - co * zv;
      if (actor === 'vehicle' || actor === 'traffic') {
        // Use the same rounded bumpers on both sides of a collision. A box
        // for the other vehicle would let a turning patrol car hook the side
        // of a truck, preventing either one from pulling away.
        const cap = c.width * 0.5,
          spine = c.length * 0.5 - cap;
        const v = clamp(longitudinal, -spine, spine);
        test(xv - v * si, zv + v * co, r + cap);
        return;
      }
      const u = clamp(lateral, -c.width * 0.5, c.width * 0.5),
        v = clamp(longitudinal, -c.length * 0.5, c.length * 0.5);
      if (u !== lateral || v !== longitudinal) {
        test(xv - u * co - v * si, zv - u * si + v * co, r);
        return;
      }
      const side = c.width * 0.5 - Math.abs(u),
        end = c.length * 0.5 - Math.abs(v);
      const sep = r + Math.min(side, end);
      if (sep > deepest) {
        deepest = sep;
        const signed = sep * Math.sign((side <= end ? u : v) || 1);
        this.px = (side <= end ? co : si) * signed;
        this.pz = (side <= end ? si : -co) * signed;
      }
    };
    if (actor !== 'camera') {
      for (const c of this.parked) vehicle(c);
      if (actor !== 'traffic') {
        for (const c of this.traffic) vehicle(c);
        for (const c of this.responders) vehicle(c);
      }
      vehicle(this.tram);
    }
    return deepest > 1e-5;
  }
  viewBlocked(x: number, z: number, y: number, ignore?: Car) {
    return this.pushout(x, z, 0.045, y - 0.036, y + 0.042, 'player', ignore);
  }
  staticBlocked(x: number, z: number, r: number, y: number, top = y + 1.62) {
    return this.pushout(x, z, r, y + 0.05, top, 'camera');
  }
  blocked(x: number, z: number, r: number, y: number, ignore?: Car) {
    return this.pushout(x, z, r, y + 0.025, y + 1.69, 'player', ignore);
  }
  // Two wings meet the coast at the return walls. The bridge has its own crash rails.
  bounds() {
    this.box(0, -609.9, 625.4, 0.6, -4, 5);
    for (const side of [-1, 1]) {
      this.box(side * 329.72, -609.9, 12.64, 0.6, -4, 5);
      for (const [a, b] of retaining) this.box(side * 335.85, (a + b) * 0.5, 0.6, b - a, -4, 7);
      for (const z of [-609.89, -180.11]) this.box(side * 778, z, 884.2, 0.55, -4, 72);
      this.box(side * 1219.88, -395, 0.56, 430, -4, 72);
      this.box(side * 243, -180.1, 187, 0.6, -4, 7);
      this.box(side * 149.85, -81.25, 0.75, 198, -4, 12);
    }
    this.box(0, 17.87, 310, 0.85, -4, 2.6);
    this.box(0.54, 14.5, 20.74, 7.25, -3, 1.42);
  }
  move(
    x: number,
    z: number,
    dx: number,
    dz: number,
    r: number,
    y: number,
    actor: Mover,
    yaw = 0,
    length = 0,
    ignore?: Car,
  ): Move {
    const ox = x,
      oz = z,
      amount = Math.hypot(dx, dz),
      n = 1 + Math.floor(amount / Math.max(0.12, r * 0.6));
    const half = Math.max(0, length * 0.5 - r),
      nx = Math.sin(yaw) * half,
      nz = -Math.cos(yaw) * half;
    const low = y + 0.05,
      top = y + (actor === 'player' ? 1.7 : ignore?.id === 2 ? 3.1 : 1.52);
    let hit = false;
    for (let i = 0; i < n; i++) {
      x += dx / n;
      z += dz / n;
      for (let iter = 0; iter < 4; iter++) {
        let adjusted = false;
        for (let j = half ? -1 : 0; j <= (half ? 1 : 0); j++) {
          if (this.pushout(x + j * nx, z + j * nz, r, low, top, actor, ignore)) {
            x += this.px;
            z += this.pz;
            adjusted = true;
            hit = true;
          }
        }
        if (!adjusted) break;
      }
    }
    return {
      x,
      z,
      hit,
      impact: hit && amount > 1e-6 ? clamp(1 - ((x - ox) * dx + (z - oz) * dz) / (amount * amount)) : 0,
    };
  }
  // Keep the chase camera on the near side of arches and facades.
  boomLength(a: T.Vector3, b: T.Vector3) {
    const len = a.distanceTo(b),
      n = Math.ceil(len / 0.125);
    for (let i = 1; i <= n; i++) {
      const f = i / n,
        x = a.x + (b.x - a.x) * f,
        z = a.z + (b.z - a.z) * f,
        y = a.y + (b.y - a.y) * f;
      if (y < this.height(x, z, y) + 0.15 || this.staticBlocked(x, z, 0.145, y - 0.19, y + 0.15))
        return Math.max(0.07, (len * (i - 1)) / n);
    }
    return len;
  }
}
