import type { Local } from './residents';
import type { Target, Spot } from './layout';
import { clamp } from './spatial';

export type Visitor = Local & { tennis?: boolean; dog?: boolean; jog?: boolean; vendor?: boolean };
const east = Math.PI / 2,
  west = -east;
const period = 1.85;
// The clay court is at (0, -495), with the run-off behind both baselines.
// Players have time to move to the next return while the ball is in flight.
const landing = [-1.9, 1.55, 0.42, -1.22, 2.27, -0.86, 1.6, 0.18];
const target = (k: number) => landing[(k + landing.length) % landing.length];
export function rallyBall(t: number) {
  const n = t / period,
    k = Math.floor(n),
    u = n - k,
    bounce = 0.78;
  const h = u < bounce ? u / bounce : (u - bounce) / (1 - bounce);
  const base = 0.214 + (u < bounce ? 1 - h : h) * 1.05;
  return {
    x: (k % 2 ? -1 : 1) * (u * 2 - 1) * 10.97,
    y: base + h * (1 - h) * (u < bounce ? 7.35 : 1),
    z: -495 + target(k) + (target(k + 1) - target(k)) * u,
  };
}

export function plazaVisitors() {
  const people: Visitor[] = [],
    routines: ((time: number) => void)[] = [];
  function at(x: number, z: number, yaw: number, activity: Local['activity'] = 'talking') {
    const id = 700 + people.length;
    const p: Visitor = { id, x, z, y: 0.12, phase: id * 0.57, yaw, activity, gesture: 0, walk: 0, alarm: 0 };
    people.push(p);
    return p;
  }
  function pair(x: number, z: number) {
    at(x - 0.63, z, east - 0.08);
    at(x + 0.63, z, west + 0.1);
  }
  // Wait at each end, turn, then walk back across the square. All endpoints
  // lie inside the pavement loops of the regional street population.
  function stroll(x: number, z1: number, z2: number, speed: number, shop = false) {
    const p = at(x, z1, 0, shop ? 'shopping' : 'walking'),
      leg = Math.abs(z2 - z1) / speed;
    routines.push((t) => {
      const a = (t + p.id * 3.41) % (2 * leg + 5),
        second = a >= leg + 2.5;
      const s = second ? a - leg - 2.5 : a,
        u = clamp(s / leg),
        ang = Math.PI * clamp((s - leg - 1.65) / 0.79);
      p.z = second ? z2 + u * (z1 - z2) : z1 + u * (z2 - z1);
      p.yaw = (z2 < z1 ? 0 : Math.PI) + (second ? Math.PI : 0) + ang;
      p.walk = clamp(Math.min(s, leg - s) * 4);
      p.phase = Math.min(s, leg) * speed * 5.82;
    });
  }
  for (const s of [-1, 1]) {
    for (const z of [-263, -270]) {
      at(s * 7.35, z, -s * east);
      at(s * 4.18, z + s * 0.4, s * east, 'shopping');
    }
    stroll(s * 2.48, -258.8, -277, 1.12, true);
    stroll(s * 10.1, -259.8, -283, 1.32);
    stroll(57 + s * 1.84, -380, -400, 1.45);
    at(57 + s * 5.3, -391.4, Math.PI, 'walking');
    pair(57 + s * 11.65, -390.3);
    stroll(-56 + s * 1.87, -454, -474.3, 1.65);
    stroll(-56 + s * 4.29, -471, -486, 1.1, true);
    pair(-56 + s * 6.88, -479);
  }
  pair(-4.64, -276.8);
  pair(61.95, -384);
  pair(-59.77, -487.55);
  for (let i = 0; i < 2; i++) {
    const s = i === 0 ? 1 : -1;
    const p = at(-s * 11.85, -495, s * east, 'walking');
    p.y = 0.15;
    p.tennis = true;
    routines.push((t) => {
      const f = t / period,
        k = 2 * Math.floor((f + 2 - i) / 2) + i,
        u = clamp((f - k + 1.6) / 1.24);
      p.z = -495 + target(k - 2) + (target(k) - target(k - 2)) * u - s * 0.257;
      p.walk = u <= 0 || u >= 1 ? 0 : 0.54;
      p.phase = f * 11;
      p.gesture = clamp(1 - Math.min(k - f, f - k + 2) * 4);
    });
  }
  function react(p: Visitor, q: Spot) {
    const dx = p.x - q.x,
      dz = p.z - q.z;
    return dx * dx + dz * dz < 5.2;
  }
  function update(t: number, player: Target) {
    for (const p of people) {
      p.gesture = p.activity === 'talking' ? 0.56 + 0.36 * Math.sin(t * 3 + p.id) : 0;
      p.phone =
        p.activity === 'walking' && !p.tennis && p.id % 4 === 0
          ? clamp(1.5 + Math.sin(t * 0.51 + p.id) * 2)
          : 0;
      p.alarm = player.car && Math.abs(player.speed) > 2 && react(p, player) ? 0.52 : 0;
    }
    for (const updatePose of routines) updatePose(t);
  }
  return { people, update };
}
