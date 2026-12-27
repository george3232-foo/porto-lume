import type { Rig, RigStatus } from './fleetTypes';
import type { Target } from './layout';
import { dist, ease, turnBy } from './spatial';
import { sails, tugBerth as home } from './seaTraffic';
import { faro } from './nightIsland';
export { tugArt } from './tugArt';
const { cos, sin, hypot, abs } = Math;
const distress = { x: home.x, z: 94 };
// Keep the entire turning circle clear, including tyres and rolling mast.
const radius = 3.05,
  skiff = 1.88,
  hawser = 7.5;
const shoals = [
  ...sails.map(({ x, z, h }) => ({ x, z, w: 0.435 * h, d: 0.12 * h })),
  { x: faro.x, z: faro.z, w: 20.1, d: 10.2 },
  { x: home.x, z: 18.6, w: 6.2, d: 1.16 },
  ...[-110, 110].map((x) => ({ x, z: 31.25, w: 20.1, d: 13.85 })),
];
function clear(x: number, z: number, r: number) {
  if (abs(x) > 215 - r || z < 18 + r || z > 200 - r) return false;
  for (const b of shoals) {
    const dx = Math.max(0, abs(x - b.x) - b.w),
      dz = Math.max(0, abs(z - b.z) - b.d);
    if (dx * dx + dz * dz < r * r) return false;
  }
  return true;
}
function lineClear(x: number, z: number, u: number, v: number) {
  for (let i = 1; i < 8; i++) if (!clear(x + ((u - x) * i) / 8, z + ((v - z) * i) / 8, 0.5)) return false;
  return true;
}
export function createTug() {
  const pose: Target = { ...home, y: -1.072, yaw: Math.PI, speed: 0, car: null },
    tender = { ...distress, yaw: 0 };
  let towing = false,
    helm = 0,
    drift = 0,
    contact = 0,
    secured = false;
  function reset() {
    Object.assign(pose, home, { yaw: Math.PI, speed: 0 });
    Object.assign(tender, distress, { yaw: 0 });
    towing = secured = false;
    helm = drift = contact = 0;
  }
  const slow = () => hypot(pose.speed, drift) < 0.51;
  const berthed = () => dist(pose, home) < 3 && slow();
  const near = () => dist(pose, tender) <= hawser && lineClear(pose.x, pose.z, tender.x, tender.z);
  function advance(x: number, z: number) {
    if (!clear(x, z, radius)) return false;
    const dx = x - tender.x,
      dz = z - tender.z,
      d = hypot(dx, dz);
    if (d < radius + skiff) return false;
    if (towing) {
      // A slack line lets the tug pivot in place. Only tension moves the tender.
      const f = Math.max(0, 1 - hawser / d),
        u = tender.x + dx * f,
        v = tender.z + dz * f;
      if (!clear(u, v, skiff) || !lineClear(x, z, u, v)) return false;
      tender.x = u;
      tender.z = v;
      tender.yaw = Math.atan2(dx, -dz);
    }
    pose.x = x;
    pose.z = z;
    return true;
  }
  return {
    id: 'tug',
    pose,
    tender,
    get towing() {
      return towing;
    },
    get helm() {
      return helm;
    },
    get exit() {
      return berthed();
    },
    get done() {
      return secured;
    },
    start(_clock: number) {
      reset();
    },
    stop: reset,
    act() {
      if (!slow() || secured) return;
      if (towing) {
        if (berthed()) {
          secured = true;
          pose.speed = drift = 0;
        }
      } else if (near()) {
        towing = true;
        tender.yaw = Math.atan2(pose.x - tender.x, tender.z - pose.z);
        contact = 0;
      }
    },
    step(input, dt, _clock, c) {
      if (secured) return;
      contact = Math.max(0, contact - dt);
      const load = towing ? 0.72 : 1;
      helm = ease(helm, input.right, 6, dt);
      // Twin screws give positive helm even at rest and on the astern bell.
      pose.yaw = turnBy(pose.yaw + helm * dt * (1.17 - 0.038 * abs(pose.speed)) * (towing ? 0.9 : 1));
      const thrust = input.brake ? 0 : input.forward;
      const limit = (thrust < 0 ? 4.2 : 9.2) * load * (1 - 0.14 * c.wind);
      pose.speed = ease(pose.speed, thrust * limit, input.brake ? 3.6 : thrust === 0 ? 0.52 : 0.59 * load, dt);
      const s = sin(pose.yaw),
        k = cos(pose.yaw);
      const leeway = 0.115 * c.wind * (k * c.windX + s * c.windZ) - 0.12 * pose.speed * helm;
      drift = ease(drift, input.brake ? 0 : leeway * Math.min(1, abs(pose.speed)), input.brake ? 4 : 1.7, dt);
      if (!advance(pose.x + (s * pose.speed + k * drift) * dt, pose.z + (s * drift - k * pose.speed) * dt)) {
        pose.speed = drift = 0;
        contact = 1.25;
      }
    },
    status(): RigStatus {
      const point = towing ? home : tender;
      const range = dist(pose, point);
      const close = towing ? range < 3 : near();
      const task = secured
        ? 'Tow secured · hand over Mira'
        : close
          ? !slow()
            ? 'Brake to under 1 kn'
            : towing
              ? 'Secure the tow at West quay'
              : 'Make fast · turn around after hooking'
          : contact
            ? 'Obstruction · turn or reverse clear'
            : towing && cos(pose.yaw) < 0 && dist(pose, home) > 55
              ? 'Turn toward West quay · tow astern'
              : towing
                ? 'Tow to West quay · brake inside 3 m'
                : 'Orange tender · brake within 7.5 m';
      return {
        task,
        point: secured ? null : point,
        gauge:
          (pose.speed * 1.94384).toFixed(1) +
          ' kn · ' +
          Math.round(range) +
          ' m · ' +
          (secured ? 'FAST' : towing ? 'TOW' : 'FREE'),
        action: secured ? '' : towing ? 'Secure' : 'Hook',
      };
    },
    frame() {
      return {
        eye: { x: pose.x + 0.59 * sin(pose.yaw), y: pose.y + 2.22, z: pose.z - 0.59 * cos(pose.yaw) },
        lift: 1.8,
        reach: towing ? 13 : 10,
        tilt: 0.44,
      };
    },
  } satisfies Rig & { tender: typeof tender; readonly towing: boolean; readonly helm: number };
}
