import { countryEdges, countryName, inCountry } from './country';
import { avenues, highway, a1, A1_LENGTH, onHighway } from './region';
import { X, Z, type Spot, PLACES } from './layout';
import { clamp, dist } from './spatial';

export const roads: [Spot, Spot][] = [];
for (const x of X)
  for (let i = 1; i < Z.length; i++)
    roads.push([
      { x, z: Z[i - 1] },
      { x, z: Z[i] },
    ]);
for (const z of Z) {
  const line = z === Z[0] || z === Z[1] ? [...X, 4.93].sort((a, b) => a - b) : X;
  for (let i = 1; i < line.length; i++)
    roads.push([
      { x: line[i - 1], z },
      { x: line[i], z },
    ]);
}
roads.push([
  { x: 4.93, z: Z[0] },
  { x: 4.93, z: Z[1] },
]);
roads.push(...avenues, ...countryEdges);
const divided = roads.length;
roads.push(...highway);

const bridge = a1(A1_LENGTH / 2, 4.5);
export const destinations = [
  { district: 'A1', name: 'Ponte del Sole', p: { x: bridge.x, z: bridge.z }, color: '#ffab7c' },
  { district: 'San Marco', name: 'Parco degli Aranci', p: { x: -56, z: -440 }, color: '#8ee7ae' },
  { district: 'Distretto Finanziario', name: 'Torre Aurora', p: { x: 57, z: -370 }, color: '#89daff' },
  { district: 'Centro Storico', name: 'Piazza dell’Orologio', p: { x: 0, z: -248 }, color: '#ffce89' },
];
export const stops = [
  { p: PLACES.home, id: 'A', name: 'Via Forno • Home' },
  { p: PLACES.garage, id: 'G', name: 'Garage' },
  { p: PLACES.fuel, id: 'F', name: 'Fuel station' },
  { p: PLACES.police, id: 'P', name: 'Police' },
  { p: { x: -2, z: -11 }, id: 'S', name: 'Centrale' },
  { p: PLACES.pier, id: 'M', name: 'Marina' },
];
export const placeName = (x: number, z: number) => {
  if (inCountry(x, z)) return countryName(x, z);
  if (z > 6) return x < -24 ? 'Lido Ponente' : x > 24 ? 'Costa Bella' : 'Molo Tre';
  if (z > -4) return 'Via Marina';
  if (onHighway(x, z, 1)) return Math.abs(x) < 170 ? 'A1 · Ponte del Sole' : 'A1';
  if (z < -606) return 'Cintura Verde';
  if (z <= -440) return 'San Marco';
  if (z <= -300) return 'Distretto Finanziario';
  if (z < -202 || Math.abs(x) > 150) return 'Centro Storico';
  if (z < -181) return 'Viale del Sole';
  if (z < -101) return x < 0 ? 'Via San Marco' : 'Via Monte Alto';
  if (z < -41) return x < 0 ? 'Borgo Ovest' : 'Piazza Nuova';
  return Math.abs(x) < 30 ? 'Lume Centrale' : x < 0 ? 'Officine' : 'Via Forno';
};
const nodes: Spot[] = [];
const ids = new Map<string, number>();
const inbound: { node: number; length: number }[][] = [];
function id(p: Spot) {
  const key = `${p.x},${p.z}`;
  const index = ids.get(key);
  if (index !== undefined) return index;
  ids.set(key, nodes.length);
  inbound.push([]);
  return nodes.push(p) - 1;
}
const edges = roads.map(([a, b], i) => {
  const start = id(a),
    end = id(b),
    dx = b.x - a.x,
    dz = b.z - a.z,
    squared = dx * dx + dz * dz,
    length = Math.sqrt(squared);
  inbound[end].push({ node: start, length });
  if (i < divided) inbound[start].push({ node: end, length });
  return { a, b, start, end, dx, dz, squared };
});
export function snap(p: Spot) {
  let best = Infinity,
    edge = 0,
    x = p.x,
    z = p.z;
  for (let i = 0; i < edges.length; i++) {
    const { a, b, dx, dz, squared } = edges[i];
    const t = clamp(((p.x - a.x) * dx + (p.z - a.z) * dz) / squared, 0, 1);
    const px = t === 1 ? b.x : a.x + dx * t,
      pz = t === 1 ? b.z : a.z + dz * t;
    const d = (px - p.x) ** 2 + (pz - p.z) ** 2;
    if (d < best) {
      best = d;
      edge = i;
      x = px;
      z = pz;
    }
  }
  return { q: { x, z }, edge };
}

// The waypoint stays still while the player moves. Compute the shortest paths
// back from the destination once, then follow successor links at radar speed.
const costs = new Float64Array(nodes.length),
  next = new Int32Array(nodes.length);
let target: ReturnType<typeof snap> | undefined;
function directions(b: ReturnType<typeof snap>) {
  if (target && target.edge === b.edge && target.q.x === b.q.x && target.q.z === b.q.z) return;
  target = b;
  costs.fill(Infinity);
  next.fill(-1);
  const { start, end } = edges[b.edge];
  costs[start] = dist(nodes[start], b.q);
  if (b.edge < divided || dist(nodes[end], b.q) < 1e-7) costs[end] = dist(nodes[end], b.q);
  const closed = new Uint8Array(nodes.length);
  for (;;) {
    let v = -1,
      lowest = Infinity;
    for (let i = 0; i < costs.length; i++)
      if (!closed[i] && costs[i] < lowest) {
        v = i;
        lowest = costs[i];
      }
    if (v < 0) break;
    closed[v] = 1;
    for (const { node, length } of inbound[v])
      if (lowest + length < costs[node]) {
        costs[node] = lowest + length;
        next[node] = v;
      }
  }
}
export function route(from: Spot, to: Spot): Spot[] {
  const a = snap(from),
    b = snap(to);
  if (a.edge < divided && b.edge < divided && dist(from, to) < 12) return [from, to];
  const { start, end, dx, dz } = edges[a.edge];
  if (a.edge === b.edge && (a.edge < divided || (b.q.x - a.q.x) * dx + (b.q.z - a.q.z) * dz >= 0))
    return [from, a.q, b.q, to];
  directions(b);
  const back = dist(nodes[start], a.q);
  let v =
    (a.edge < divided || back < 1e-7) && back + costs[start] < dist(nodes[end], a.q) + costs[end] ? start : end;
  const path = [from, a.q];
  for (; v >= 0; v = next[v]) path.push(nodes[v]);
  path.push(b.q, to);
  return path;
}
