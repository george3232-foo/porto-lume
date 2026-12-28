import { countryApproaches, countryLoop, countryPaths, type Lane } from './countryLife';
import { countryY } from './country';
import type { Climate } from './skyState';
import type { Motor, Resident } from './life';
import type { Car, Pose, Spot, Target, Traffic } from './layout';
import { NX, NZ, a1, A1_LENGTH, blocks, deckY, flare, highway, avenues, type Block } from './region';
import { dist, type StreetsWorld } from './spatial';

const { abs, min, max, cos, sin, sqrt, PI } = Math;
export function regionalSides({ i, j }: Block) {
  return [(i + j) % 2 ? 0 : 2, (i + 2 * j) % 3 ? 1 : 3];
}
const paths = blocks.flatMap((b) => {
  const { x, z, w, d } = b,
    [across, along] = regionalSides(b);
  return [
    {
      horizontal: true,
      lo: x - w / 2 + 10.2,
      hi: x + w / 2 - 10.2,
      lane: z + (across === 0 ? 1 : -1) * (d / 2 - 7.65),
    },
    {
      horizontal: false,
      lo: z - d / 2 + 10.2,
      hi: z + d / 2 - 10.2,
      lane: x + (along === 1 ? 1 : -1) * (w / 2 - 7.65),
    },
  ];
});
const junctions = NZ.slice(1).flatMap((z) => NX.map((x) => ({ x, z })));
const sq = (a: Spot, b: Spot) => (a.x - b.x) ** 2 + (a.z - b.z) ** 2;

// Continue through both end junctions, returning via the boulevard at -518.
// Mirroring the loop also flips the offset and swaps tight and wide turns.
function express(way: number): Lane {
  const x = 318 - way * 2.25,
    z = -518 - way * 2.25,
    r = way > 0 ? 3.7 : 6.8;
  const leg = z + 598 - r,
    arc = (PI * r) / 2,
    straight = 2 * (x - r);
  const length = A1_LENGTH + 2 * (leg + arc) + straight;
  function sample(s: number) {
    if (s < A1_LENGTH) {
      // Stay on the outer lane; the inner lane is clear for passing.
      const f = flare(s),
        offset = ((2.25 + 4.1 * f) * 2) / (1 + f);
      const p = a1(way > 0 ? s : A1_LENGTH - s, way * offset);
      const turn = Math.atan(4.1 * (flare(s + 0.5) - flare(s - 0.5)));
      return { ...p, yaw: p.yaw + (way < 0 ? PI : 0) + turn, turn: false };
    }
    const back = s > (length + A1_LENGTH) / 2,
      scale = way * (back ? -1 : 1);
    const u = (back ? length - s : s - A1_LENGTH) - leg;
    const a = min(PI / 2, max(0, u / r));
    return {
      x: scale * (x - r + r * cos(a) - max(0, u - arc)),
      z: z - r + r * sin(a) + min(0, u),
      yaw: way * (back ? -a : PI + a),
      turn: u >= 0 && u < arc,
    };
  }
  return { length, sample };
}

// Dispatch on the nearest clear approach behind the player, respecting A1 travel direction.
export function regionalPatrol(p: Target, w: StreetsWorld): Pose | undefined {
  let best = Infinity,
    spot: Pose | undefined;
  function consider(x: number, z: number, yaw: number) {
    const d = Math.hypot(x - p.x, z - p.z),
      score =
        abs(d - 26) +
        0.46 * ((x - p.x) * sin(p.yaw) - (z - p.z) * cos(p.yaw)) +
        8 * (1 - cos(yaw - p.yaw)) +
        // A driver on a narrow trail cannot turn around in the lane.
        (abs(x) > 336 && (p.x - x) * sin(yaw) - (p.z - z) * cos(yaw) < 0 ? 24 : 0);
    if (d < 16 || score >= best) return;
    const y = w.height(x, z);
    if (
      w.blocked(x, z, 2.35, y) ||
      w.traffic.some((c) => sq(c, { x, z }) < 49) ||
      w.parked.some((c) => sq(c, { x, z }) < 49)
    )
      return;
    best = score;
    spot = { x, z, y, yaw };
  }
  for (const [a, b] of avenues) {
    for (const sign of [-1, 1]) {
      const yaw = Math.atan2(sign * (b.x - a.x), sign * (a.z - b.z));
      consider((a.x + b.x) / 2 + 2.25 * cos(yaw), (a.z + b.z) / 2 + 2.25 * sin(yaw), yaw);
    }
  }
  for (const [a, b] of highway) consider(a.x, a.z, Math.atan2(b.x - a.x, a.z - b.z));
  if (abs(p.x) > 318) for (const a of countryApproaches) consider(a.x, a.z, a.yaw);
  return spot;
}

// Exclude the slight maritime haze in clear, cloudy and windy forecasts.
export function cruiseFactor(c?: Climate) {
  return c ? 1 - max(0.29 * c.rain, 0.36 * (c.mist - 0.1)) : 1;
}

export function createRegionalLife(
  w: StreetsWorld,
  all: Motor[],
  motor: (id: number, x: number, z: number, yaw: number) => Motor,
  circuit: (l: number, r: number, b: number, t: number, reverse: boolean, xs: number[], zs: number[]) => Lane,
  gap: (p: Spot, b: Traffic | Car) => number,
) {
  const residents: Resident[] = [],
    traffic: Motor[] = [];
  const countryTraffic: Motor[] = [];
  const drivers: { c: Motor; lane: Lane; s: number; cruise: number; fast: boolean }[] = [];
  const claims = new Map<Spot, Motor>();
  const lanes: Lane[] = [express(1), express(-1)];
  for (const [l, r, b, t, reverse] of [
    [0, 3, 1, 2, 1],
    [3, 6, 1, 3, 0],
    [6, 9, 1, 2, 0],
    [1, 4, 2, 4, 0],
    [5, 8, 2, 4, 1],
    [0, 2, 3, 5, 0],
    [3, 7, 3, 4, 1],
    [7, 9, 3, 5, 1],
    [1, 5, 4, 6, 1],
    [4, 8, 4, 6, 0],
    // Through services on each side of the spine, the cross-town shopping
    // streets and the outer neighbourhoods. Keep both directions in use.
    [2, 5, 1, 6, 0],
    [5, 7, 1, 6, 0],
    [3, 6, 1, 6, 1],
    [0, 4, 1, 5, 0],
    [6, 9, 2, 6, 1],
  ])
    lanes.push(circuit(l, r, b, t, !!reverse, NX, NZ));
  const firstCountry = lanes.length;
  for (const reverse of [false, true]) {
    lanes.push(countryLoop(circuit(0, 1, 1, 2, reverse, [-1112, -318], [0, -300, -518]), -1));
    lanes.push(countryLoop(circuit(0, 1, 1, 2, reverse, [318, 760], [0, -300, -518]), 1));
    lanes.push(circuit(0, 1, 1, 2, reverse, [856, 1140], [0, -236, -300]));
  }
  function pose(c: Motor, p: ReturnType<Lane['sample']>) {
    c.x = p.x;
    c.z = p.z;
    c.y = p.y ?? 0;
    c.yaw = p.yaw;
    if (abs(c.x) > 336) {
      c.y = w.height(c.x, c.z);
      const slope = (countryY(c.x + 1, c.z) - countryY(c.x - 1, c.z)) / 2;
      c.pitch = Math.atan(slope * sin(c.yaw));
      c.bank = Math.atan(slope * cos(c.yaw) * cos(c.pitch));
      return;
    }
    c.bank = 0;
    c.pitch = c.z < -640 ? Math.atan((deckY(c.x + sin(c.yaw)) - deckY(c.x - sin(c.yaw))) / 2) : 0;
  }
  function reset(player?: Target) {
    countryTraffic.length = residents.length = traffic.length = drivers.length = 0;
    claims.clear();
    lanes.forEach((lane, i) => {
      const fast = i < 2,
        rural = i >= firstCountry,
        count = fast ? 8 : rural ? 4 - ((i - firstCountry) % 3) : 5;
      for (let j = 0; j < count; j++) {
        const id = 25 + drivers.length;
        for (let k = 0; k < 90; k++) {
          const s = lane.length * (((((i * 0.38197 + 0.19) % 1) + j + k * 0.057) / count) % 1),
            p = lane.sample(s);
          if (
            p.turn ||
            (rural && abs(p.x) < 350) ||
            junctions.some((q) => sq(q, p) < 13 ** 2) ||
            all.some((q) => sq(q, p) < 12 ** 2) ||
            w.parked.some((q) => sq(q, p) < 8 ** 2) ||
            (player && sq(player, p) < 8 ** 2) ||
            w.staticBlocked(p.x, p.z, 1, p.y ?? 0)
          )
            continue;
          const c = motor(id, p.x, p.z, p.yaw),
            cruise = 8 + ((id * 7) % 13) * 0.21;
          pose(c, p);
          c.speed = cruise * 0.8;
          all.push(c);
          (rural ? countryTraffic : traffic).push(c);
          drivers.push({ c, lane, s, fast, cruise });
          break;
        }
      }
    });
  }
  function step(dt: number, player: Target) {
    for (const [q, c] of claims) {
      const ahead = (q.x - c.x) * sin(c.yaw) - (q.z - c.z) * cos(c.yaw);
      if (ahead < -7 || (ahead > 7 && c.speed < 0.1)) claims.delete(q);
    }
    const caution = cruiseFactor(w.climate);
    for (const d of drivers) {
      const { c, lane, s, fast, cruise } = d;
      const onRamp = fast && s < A1_LENGTH;
      let limit = onRamp ? min((cruise + 8) * caution, sqrt(100 + 9 * (A1_LENGTH - s))) : cruise * caution;
      if (lane.sample((s + 7) % lane.length).turn || lane.sample(s).turn) limit = min(limit, 5.2);
      const reach = 8 + (c.speed * c.speed) / 10;
      let room = Infinity;
      // Reserve the box before the stop line. An opposing movement may enter
      // as soon as the previous rear bumper clears the far side of the junction.
      if (c.z > -625 && abs(c.x) < 348) {
        const fx = sin(c.yaw),
          fz = -cos(c.yaw);
        for (const q of junctions) {
          const dx = q.x - c.x,
            dz = q.z - c.z;
          if (abs(dx) > 29 || abs(dz) > 29) continue;
          const ahead = dx * fx + dz * fz;
          if (ahead < 6 || abs(dx * fz - dz * fx) > 4) continue;
          const owner = claims.get(q);
          if (owner === c) continue;
          const px = q.x - player.x,
            pz = q.z - player.z;
          const approach = px * sin(player.yaw) - pz * cos(player.yaw);
          // A car claiming the box at 17 m still needs to clear the far lane.
          // Include that travel time before committing against a moving player.
          const clearance = min(4.6, (ahead + 7) / max(5.2, c.speed) + 0.4);
          const yieldToPlayer =
            abs(player.y - c.y) < 1.8 &&
            abs(px * cos(player.yaw) + pz * sin(player.yaw)) < 5.4 &&
            approach > -5 &&
            approach < 7 + max(0, player.speed) * clearance &&
            (abs(sin(player.yaw - c.yaw)) > 0.45 || abs(approach) < 6);
          if (owner || yieldToPlayer) room = min(room, ahead - 9);
          else if (ahead < 17 && (ahead < 12 || c.speed > 1)) claims.set(q, c);
        }
      }
      // Probe the real lane through bends, including the change in radius on A1.
      const probe = (b: Car | Traffic | Target) => {
        if (b === c || abs(b.x - c.x) > reach + 6 || abs(b.z - c.z) > reach + 6) return;
        const start = max(2, dist(c, b) - 4);
        for (let h = start; h < min(reach + 1, room + 2.1, start + 9); h += 0.85) {
          const p = lane.sample((s + h) % lane.length);
          if ('width' in b ? gap(p, b) < 1.24 : sq(p, b) < 1.65 ** 2 && abs(b.y - (p.y ?? 0)) < 1.8) {
            room = min(room, h - 2.1);
            break;
          }
        }
      };
      for (const b of traffic) probe(b);
      if (abs(c.x) > 265) for (const b of countryTraffic) probe(b);
      for (const b of w.parked) probe(b);
      for (const b of w.responders) probe(b);
      if (!player.car) probe(player);
      else if (!w.parked.includes(player.car)) probe(player.car);
      const last = all[all.length - 1];
      if (last?.police) probe(last);
      limit = min(limit, sqrt(max(0, 10 * (room - 0.65))));
      c.braking = c.speed > limit + 0.25 || limit === 0;
      c.speed = min(
        c.speed + (2.1 + (c.id % 5) * 0.16) * dt,
        max(limit, c.speed - 7 * dt),
        max(0, room - 0.35) / dt,
      );
      const ds = c.speed * dt;
      if (ds) {
        d.s = (s + ds) % lane.length;
        pose(c, lane.sample(d.s));
        c.roll += ds;
      }
    }
  }
  return { traffic, residents, paths, countryTraffic, countryPaths, step, reset };
}
