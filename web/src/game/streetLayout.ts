import type * as T from 'three';
import { hash, Studio } from './streetArt';
import { arcade, bench, bike, coffee, flowers, shopWindow, stand, tree, windowBox, vine } from './streetProps';
import { marketPaint } from './shopAtlas';
import type { Block } from './region';
import type { Spot } from './layout';
import type { Bounds, StreetsWorld } from './spatial';
import type { Motor } from './life';
import { approaches, locations, venues } from './venues';
import { platforms } from './services';

const dx = [0, 1, 0, -1],
  dz = [1, 0, -1, 0];
export function offset(p: Spot, s: number, u: number, v: number) {
  return { x: p.x + u * dz[s] + v * dx[s], z: p.z - u * dx[s] + v * dz[s] };
}
export function streetPoint(b: Block, s: number, u: number, inset: number) {
  return offset(b, s, u, (s % 2 ? b.w : b.d) / 2 - inset);
}
function area(p: Spot, s: number, width: number, depth: number) {
  const a = (s % 2 ? depth : width) * 0.5,
    b = (s % 2 ? width : depth) * 0.5;
  return { left: p.x - a, right: p.x + a, near: p.z - b, far: p.z + b };
}
const overlaps = (a: Bounds, b: Bounds, pad = 0) =>
  a.left < b.right + pad && a.right > b.left - pad && a.near < b.far + pad && a.far > b.near - pad;
// Protect the complete walk from the kerb, also when the sliding doors are shut.
const approachesToKeep = venues.map((key) => {
  const { x, z } = locations[key],
    south = approaches[key];
  return area({ x, z: (z + south) / 2 }, 0, key === 'bank' ? 10 : 4.5, south - z + 1);
});
approachesToKeep.push(
  area({ x: 0, z: -269 }, 0, 22, 36),
  area({ x: -56, z: -479 }, 0, 10, 78),
  area({ x: 0, z: -483 }, 0, 39, 46),
  area({ x: 0, z: -452 }, 0, 6.4, 25),
  ...platforms.map((p) => area(p, 0, 9, 7)),
);
const sizes = {
  // Tangent and outward space, including the crown, canopy and seating.
  tree: [4.85, 3.52],
  bench: [2.23, 1.4],
  bike: [2.05, 0.68],
  flowers: [1.54, 0.78],
  coffee: [3.36, 3.2],
  news: [3.28, 3.5],
  fruit: [3.18, 3.5],
  chat: [2.17, 1.25],
};
type Ground = keyof typeof sizes;
type Kind = Ground | 'shop' | 'box' | 'arcade' | 'parking' | 'vine';
export type Site = Spot & { b: Block; zone: number; s: number; seed: number; kind: Kind; brand: number };
type Candidate = Site & { span: number };
export function streetMap() {
  return { sites: [] as Site[], parked: [] as Motor[] };
}
export type StreetMap = ReturnType<typeof streetMap>;
// A 10.8 m avenue has a narrow parking strip beyond the two through lanes.
// Keep both approaches to the zebra clear, and leave loading bays, entrances
// and the bus and tram streets in the old grid entirely free.
function parallelParking(
  w: StreetsWorld,
  b: Block,
  s: number,
  seed: number,
  map: StreetMap,
  entries: Bounds[],
) {
  if ((b.j === 0 && s === 0) || seed % 10 < 4) return;
  const span = (s % 2 ? b.d : b.w) / 2 - 16;
  const first = ((hash(seed) % 200) / 100 - 1) * (span - 4);
  const count = span > 17 && seed % 3 === 1 ? 3 : seed % 2 === 0 ? 2 : 1;
  for (let i = 0; i < count; i++) {
    const u = first + 6.45 * (i - (count - 1) / 2);
    if (Math.abs(u) > span) continue;
    const p = streetPoint(b, s, u, 4.37);
    const approach = area(streetPoint(b, s, u, 9.75), s, 5.4, 12);
    if (entries.some((gate) => overlaps(gate, approach))) continue;
    if (venues.some((k) => Math.abs(p.x - locations[k].x) < 10 && Math.abs(p.z - approaches[k]) < 9)) continue;
    if (
      (Math.abs(p.x) < 10 || Math.abs(p.x + 56) < 10) &&
      s % 2 === 0 &&
      [-248, -440].some((z) => Math.abs(z - p.z) < 6)
    )
      continue;
    const yaw = (-(1 + s) * Math.PI) / 2;
    const id = 1200 + map.parked.length;
    map.parked.push({
      ...p,
      y: 0,
      yaw,
      id,
      speed: 0,
      width: 1.79,
      length: 4.16,
      police: false,
      roll: 0,
      braking: false,
    });
    w.box(p.x, p.z, s % 2 ? 1.79 : 4.16, s % 2 ? 4.16 : 1.79, 0, 1.95);
  }
}
const choice = <T>(list: readonly T[], seed: number) => list[seed % list.length];
const plaza: Ground[] = ['coffee', 'tree', 'bench', 'news', 'tree', 'coffee', 'bike', 'chat', 'fruit'];
const port: Ground[] = ['bike', 'flowers', 'chat', 'coffee', 'bench', 'flowers', 'fruit'];
const markets: Ground[] = ['fruit', 'bike', 'coffee', 'chat', 'flowers', 'tree', 'coffee', 'news'];
const gardens: Ground[] = ['tree', 'flowers', 'bike', 'tree', 'bench', 'flowers', 'chat', 'tree'];

// Collect sockets while laying out the plots. Fit street furniture only once all
// the piers, gardens and gateposts of this block have real collision shapes.
export class StreetBlock {
  private reserved: Bounds[] = [];
  private mounts: Candidate[] = [];
  private key: number;
  constructor(
    private b: Block,
    private zone = b.j >> 1,
  ) {
    this.key = hash(4000 * zone + 71 * b.j + 37 * b.i + 7);
  }
  private site(p: Spot, s: number, kind: Kind, seed: number): Site {
    const brand =
      kind === 'news'
        ? choice([4, 9, 15, 8], seed)
        : kind === 'fruit'
          ? choice([0, 3, 12], seed)
          : kind === 'coffee'
            ? choice([2, 10, 13], seed)
            : seed % 16;
    return { ...p, b: this.b, zone: this.zone, s, seed, kind, brand };
  }
  private world(x: number, z: number) {
    return { x: this.b.x + x, z: this.b.z + z };
  }
  keep(x: number, z: number, s: number, width: number, depth: number) {
    this.reserved.push(area(offset(this.world(x, z), s, 0, depth / 2), s, width, depth));
  }
  driveway(x: number, z: number, s: number, seed: number) {
    // The concrete strip goes from the garage to the garden wall. Leave the
    // two wheel tracks free at the gate, even on plots without a parked car.
    if (seed % 4 !== 2)
      this.mounts.push({ ...this.site(this.world(x, z), s, 'parking', hash(seed + this.key)), span: 0 });
  }
  bay(
    x: number,
    z: number,
    s: number,
    u: number,
    pitch: number,
    variant: 'window' | 'door' | 'pier',
    balcony = false,
  ) {
    const p = offset(this.world(x, z), s, u, 0);
    if (variant === 'door') {
      this.reserved.push(area(offset(p, s, 0, 2.25), s, 2.56, 4.5));
      return;
    }
    const seed = hash(this.key + Math.round(17 * p.x + 1031 * p.z) + s * 137);
    const depth = (s % 2 ? this.b.w : this.b.d) / 2 - (p.x - this.b.x) * dx[s] - (p.z - this.b.z) * dz[s];
    if (variant === 'pier') {
      if (seed % 3 !== 0) this.mounts.push({ ...this.site(p, s, 'arcade', seed), span: 0 });
      return;
    }
    // Trade on the outside elevations and occasional courtyard windows. Skip
    // bays narrower than the old sill, and never attach a box to a balcony.
    const shop = seed % 10 < (depth > 13 ? 4 : 5);
    if (shop && pitch > 2.63)
      this.mounts.push({ ...this.site(p, s, 'shop', seed), span: Math.min(3.49, pitch - 0.43) });
    if (!balcony && seed % 3 === 1) this.mounts.push({ ...this.site(p, s, 'box', seed), span: 0 });
    if (!shop && pitch >= 3.15 && seed % 3 !== 0) {
      // A narrow gap between shutters can take a climbing pot without
      // projecting another canopy across a laundry alley.
      this.mounts.push({ ...this.site(offset(p, s, pitch * 0.5 - 0.34, 0), s, 'vine', seed), span: 0 });
    }
  }
  build(w: StreetsWorld, m: Studio, group: T.Group, map: StreetMap, promenade = false) {
    const b = this.b,
      zone = this.zone,
      limits = area(b, 0, b.w - 16.16, b.d - 16.16);
    const existing = w.solids.filter((q) => overlaps(q, limits, 2));
    const occupied: Bounds[] = [];
    const fits = (a: Bounds, top: number, low = 0.12) =>
      a.left >= limits.left &&
      a.right <= limits.right &&
      a.near >= limits.near &&
      a.far <= limits.far &&
      !approachesToKeep.some((q) => overlaps(a, q)) &&
      !this.reserved.some((q) => overlaps(a, q)) &&
      !occupied.some((q) => overlaps(a, q, 0.12)) &&
      !existing.some((q) => q.hi > low && q.lo < top && overlaps(a, q, 0.025));
    const meshes: T.Mesh[] = [];
    function flush() {
      if (!m.usedVertices) return;
      const mesh = m.mesh(marketPaint().material);
      mesh.name = 'Street ' + meshes.length;
      mesh.castShadow = true;
      mesh.userData.staticFaces = true;
      group.add(mesh);
      meshes.push(mesh);
    }
    function frame(p: Site) {
      if (m.usedVertices > 56500 || m.usedIndices > 84200) flush();
      m.frame(p.x - b.x, p.z - b.z, p.s);
      map.sites.push(p);
    }
    function solid(p: Site, u: number, v: number, width: number, depth: number, hi: number, lo = 0.12) {
      const q = offset(p, p.s, u, v);
      w.box(q.x, q.z, p.s % 2 ? depth : width, p.s % 2 ? width : depth, lo, hi);
    }
    for (const p of this.mounts) {
      const { s, span, kind, seed, brand } = p;
      const width =
        kind === 'parking'
          ? 2.18
          : kind === 'shop'
            ? span + 0.23
            : kind === 'arcade'
              ? 0.48
              : kind === 'vine'
                ? 0.64
                : 1.48;
      const depth =
        kind === 'parking'
          ? 4.39
          : kind === 'shop'
            ? 1.54
            : kind === 'arcade'
              ? 1.41
              : kind === 'vine'
                ? 0.51
                : 0.59;
      // Start just beyond the existing wall collider. The mounting brackets
      // themselves start at its actual rendered plane, not this clearance box.
      const a = area(offset(p, s, 0, kind === 'parking' ? 0 : depth / 2 + 0.132), s, width, depth);
      if (!fits(a, kind === 'box' ? 5.5 : kind === 'parking' ? 2.2 : 3.95, kind === 'box' ? 4.35 : 0.12))
        continue;
      if (kind === 'box') {
        frame(p);
        windowBox(m, seed);
        continue;
      }
      occupied.push(a);
      frame(p);
      if (kind === 'shop') {
        shopWindow(m, brand, span, seed);
        solid(p, 0, 0.216, span, 0.27, 3.85);
        solid(p, 0, 0.91, span, 1.12, 3.12, 2.32);
        if (brand === 1 || brand === 0 || brand === 12) solid(p, 0, 0.48, 1.38, 0.264, 1, 0.43);
      } else if (kind === 'vine') {
        vine(m, seed);
        solid(p, 0, 0.352, 0.52, 0.49, 0.72);
      } else if (kind === 'arcade') {
        arcade(m, brand, seed);
      } else if (kind === 'parking') {
        const yaw = Math.PI - (s * Math.PI) / 2 + (seed % 2) * Math.PI;
        const id = 1200 + map.parked.length;
        map.parked.push({
          x: p.x,
          z: p.z,
          y: 0.14,
          yaw,
          id,
          speed: 0,
          width: 1.79,
          length: 4.16,
          police: false,
          roll: 0,
          braking: false,
        });
        solid(p, 0, 0, 1.89, 4.16, 2);
      }
    }
    function place(p: Site, kind: Ground) {
      const [width, depth] = sizes[kind],
        { s, seed, brand } = p;
      const a = area(p, s, width, depth);
      if (!fits(a, kind === 'tree' ? 6.5 : 3.29)) return false;
      occupied.push(a);
      frame(p);
      switch (kind) {
        case 'coffee':
          coffee(m, seed);
          solid(p, 0, 0, 0.88, 0.88, 1);
          for (const sign of [-1, 1]) solid(p, sign * 1.021, 0, 0.432, 0.447, 1.12);
          if (seed % 3) solid(p, 0, 0, 2.81, 2.81, 2.9, 2.25);
          break;
        case 'fruit':
        case 'news': {
          const kiosk = kind === 'news';
          stand(m, brand, kiosk);
          solid(p, 0, 0.49, 2.51, 0.85, 1.37);
          solid(p, 0, 0, 2.8, 1.96, 2.96, 2.13);
          if (kiosk) {
            solid(p, 0, -0.78, 2.694, 0.19, 2.7);
            for (const sign of [-1, 1]) solid(p, sign * 1.304, -0.024, 0.132, 1.61, 2.7);
          }
          break;
        }
        case 'tree':
          tree(m, seed);
          solid(p, 0, 0, 1.62, 1.62, 0.78);
          solid(p, 0, 0, 0.48, 0.48, 3.8, 0.78);
          break;
        case 'flowers':
          flowers(m, seed);
          solid(p, 0, 0, 1.39, 0.61, 0.77);
          break;
        case 'bench':
          bench(m);
          solid(p, 0, 0, 1.93, 0.55, 1.14);
          break;
        case 'bike':
          bike(m, seed);
          solid(p, 0, 0, 1.79, 0.37, 1.19);
          break;
      }
      return true;
    }
    if (promenade) {
      const family: Ground[] = ['tree', 'coffee', 'chat', 'bike', 'bench', 'tree', 'news', 'fruit', 'chat'];
      // The promenade lies between the north kerb and the A1 retaining
      // wall. Leave a continuous pedestrian lane in front of every site.
      const s = 0,
        span = b.w - 23,
        count = Math.floor(span / 7);
      for (let j = 0; j < count; j++) {
        const seed = hash(this.key + j * 253),
          kind = family[(j + 2 * b.i) % family.length];
        const q = streetPoint(b, s, span * ((j + 0.5) / count - 0.5), 9.835);
        place(this.site(q, s, kind, seed), kind);
      }
      flush();
      return meshes;
    }
    // The school groups stand between the pencil piers and the outer path.
    const school = zone === 2 && b.j === 4 && b.i === 4;
    if (school)
      for (const sign of [-1, 1]) {
        place(this.site(streetPoint(b, 0, sign * 4.48, 9.54), 0, 'chat', hash(this.key + sign)), 'chat');
        place(this.site(streetPoint(b, 0, sign * 8.34, 9.22), 0, 'bike', hash(this.key + sign + 10)), 'bike');
      }
    for (let s = 0; s < 4; s++) {
      if (zone >= 0) parallelParking(w, b, s, hash(this.key + s * 151), map, this.reserved);
      const edge = (s % 2 ? b.d : b.w) / 2 - 11.1;
      let u = -edge + (hash(this.key + s) % 42) / 10;
      for (let i = 0; u < edge; i++) {
        const seed = hash(this.key + s * 401 + i * 23);
        const homes = zone === 2,
          shops = homes && ((b.i === 1 && b.j === 4 && s === 0) || (b.i === 7 && b.j === 5 && s === 2));
        const family = zone === 1 ? plaza : zone === -1 ? port : shops || !homes ? markets : gardens;
        const preferred = shops
          ? choice(['coffee', 'news', 'fruit', 'chat'] as const, seed)
          : choice(family, seed);
        for (const kind of [
          preferred,
          choice(family, hash(seed)),
          choice(['chat', 'flowers', 'bike'] as const, (seed >> 8) & 255),
        ]) {
          const depth = sizes[kind][1];
          const inset = 8.21 + depth / 2 + (zone === 1 ? (seed % 27) * 0.093 : (seed % 8) * 0.054);
          const p = streetPoint(b, s, u, inset);
          if (place(this.site(p, s, kind, seed), kind)) break;
        }
        u += (zone === 1 ? 6.15 : homes ? 7.32 : 6.41) + (seed % 36) * 0.116;
      }
    }
    flush();
    return meshes;
  }
}
