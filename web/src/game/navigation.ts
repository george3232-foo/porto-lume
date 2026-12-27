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
export const stops = [
  { p: PLACES.home, id: 'A', name: 'Via Forno • Home' },
  { p: PLACES.garage, id: 'G', name: 'Garage' },
  { p: PLACES.fuel, id: 'F', name: 'Fuel station' },
  { p: PLACES.police, id: 'P', name: 'Police' },
  { p: { x: -2, z: -11 }, id: 'S', name: 'Centrale' },
  { p: PLACES.pier, id: 'M', name: 'Marina' },
];
export const placeName = (x: number, z: number) => {
  if (z > 6) return x < -24 ? 'Lido Ponente' : x > 24 ? 'Costa Bella' : 'Molo Tre';
  if (z > -4) return 'Via Marina';
  if (z < -181) return 'Viale del Sole';
  if (z < -101) return x < 0 ? 'San Marco' : 'Monte Alto';
  if (z < -41) return x < 0 ? 'Borgo Ovest' : 'Piazza Nuova';
  return Math.abs(x) < 30 ? 'Lume Centrale' : x < 0 ? 'Officine' : 'Via Forno';
};
const nodes: Spot[] = [];
function id(p: Spot) {
  const index = nodes.findIndex((q) => q.x === p.x && q.z === p.z);
  if (index >= 0) return index;
  nodes.push(p);
  return nodes.length - 1;
}
const ends = roads.map(([a, b]) => [id(a), id(b)]);
export function snap(p: Spot) {
  let best = Infinity,
    q = p,
    edge = 0;
  roads.forEach(([a, b], i) => {
    const x = clamp(p.x, Math.min(a.x, b.x), Math.max(a.x, b.x)),
      z = clamp(p.z, Math.min(a.z, b.z), Math.max(a.z, b.z));
    const d = dist(p, { x, z });
    if (d < best) {
      best = d;
      q = { x, z };
      edge = i;
    }
  });
  return { q, edge };
}
// Connect both endpoints to their nearest street segments, then route by actual road length.
export function route(from: Spot, to: Spot): Spot[] {
  if (dist(from, to) < 12) return [from, to];
  const a = snap(from),
    b = snap(to);
  if (a.edge === b.edge) return [from, a.q, b.q, to];
  const costs = nodes.map(() => Infinity),
    prev = nodes.map(() => -1),
    done = new Set<number>();
  for (const i of ends[a.edge]) costs[i] = dist(nodes[i], a.q);
  while (done.size < nodes.length) {
    let v = -1;
    for (let i = 0; i < costs.length; i++) if (!done.has(i) && (v < 0 || costs[i] < costs[v])) v = i;
    if (v < 0 || costs[v] === Infinity) break;
    done.add(v);
    for (const [i, j] of ends) {
      const k = v === i ? j : v === j ? i : -1;
      if (k < 0) continue;
      const next = costs[v] + dist(nodes[v], nodes[k]);
      if (next < costs[k]) {
        costs[k] = next;
        prev[k] = v;
      }
    }
  }
  let v = ends[b.edge].reduce((i, j) =>
    costs[i] + dist(nodes[i], b.q) < costs[j] + dist(nodes[j], b.q) ? i : j,
  );
  const chain = [b.q, to];
  while (v >= 0) {
    chain.unshift(nodes[v]);
    v = prev[v];
  }
  return [from, a.q, ...chain];
}
