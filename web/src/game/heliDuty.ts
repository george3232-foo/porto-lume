import type { Rig } from './fleetTypes';
import type { Spot, Target } from './layout';
import { clamp, dist, ease, turnBy } from './spatial';

export const rescueSite = { x: 0, y: 0.45, z: 250 };
const pad = { x: 960, y: 0.045, z: -364 },
  junction = { x: 0, z: -300 };
// Reserve six metres above the skids for a tilted disc inside the 130 m ceiling.
const cruise = 100,
  ceiling = 124,
  hover = 14,
  winchTime = 6;
const { sin, cos, abs, min, max, hypot } = Math;

// Brake normal to the boundary while preserving tangential velocity.
function limit(v: number, position: number, low: number, high: number) {
  const approach = (d: number) => min(2 * d, Math.sqrt(24 * d));
  return clamp(v, -approach(position - low), approach(high - position));
}

type Helicopter = Rig & { pitch: number; roll: number; power: number; cable: number };
export function createHeli(): Helicopter {
  const pose: Target = { ...pad, yaw: 0, speed: 0, car: null };
  let vx = 0,
    vz = 0,
    vy = 0,
    turn = 0,
    elapsed = 0,
    assisted = false,
    rescued = false;
  // Below the cruise floor, centre inside a protected vertical approach.
  let column: typeof pad | null = pad;
  function reset() {
    Object.assign(pose, pad, { yaw: 0, speed: 0 });
    vx = vz = vy = turn = elapsed = rig.pitch = rig.roll = rig.power = rig.cable = 0;
    column = pad;
    assisted = rescued = false;
  }
  function route(): Spot {
    if (rescued) return pose.z > -220 ? junction : pad;
    return abs(pose.x) > 90 ? junction : rescueSite;
  }
  const rig: Helicopter = {
    id: 'heli',
    pose,
    pitch: 0,
    roll: 0,
    power: 0,
    cable: 0,
    get done() {
      return rescued;
    },
    get exit() {
      return column === pad && pose.y === pad.y && vy === 0 && pose.speed < 0.05;
    },
    start: reset,
    stop: reset,
    act() {
      assisted = !assisted;
    },
    step({ forward, right, up, brake }, dt, clock, c) {
      if (brake || abs(forward) + abs(right) > 0.06) assisted = false;
      const target = route(),
        range = dist(pose, target),
        home = dist(pose, pad),
        sea = dist(pose, rescueSite);
      if (!column && up < 0 && pose.speed < 3 && min(home, sea) < 5) column = home < sea ? pad : rescueSite;
      const steer = column ?? (assisted ? target : null);
      const heading = Math.atan2(target.x - pose.x, pose.z - target.z);
      const yawCommand =
        column === pad && pose.y < 45
          ? clamp(-2 * pose.yaw, -1.3, 1.3)
          : assisted && !column && range > 2
            ? clamp(2 * turnBy(heading - pose.yaw), -1.3, 1.3)
            : right * 1.5;
      turn = ease(turn, yawCommand, 6, dt);
      pose.yaw = turnBy(pose.yaw + turn * dt);
      const s = sin(pose.yaw),
        f = cos(pose.yaw);
      const gust = c.wind * (2.4 + 0.8 * sin(clock * 1.76) + 0.45 * sin(clock * 3.5));
      const thrust = forward * (forward >= 0 ? 44 : 14) * (1 - 0.14 * c.rain);
      let dx = thrust * s + gust * c.windX,
        dz = -thrust * f + gust * c.windZ;
      if (steer) {
        const d = dist(pose, steer);
        const speed = min(column ? 3 : 42 - 6 * c.rain, Math.sqrt(18 * d), 1.35 * d);
        const scale = speed / max(0.001, d);
        dx = (steer.x - pose.x) * scale;
        dz = (steer.z - pose.z) * scale;
      } else if (brake) {
        dx = dz = 0;
      }
      // Limit vector acceleration so hard yaw cannot reverse momentum instantly.
      const gain = min(
        1,
        dt * (brake || steer ? 5 : 1.3),
        (dt * (brake ? 19 : 12)) / max(0.001, hypot(dx - vx, dz - vz)),
      );
      const ax = ((dx - vx) * gain) / dt,
        az = ((dz - vz) * gain) / dt;
      vx += ax * dt;
      vz += az * dt;
      const width = pose.z > -190 ? 130 : Infinity;
      vx = limit(vx, pose.x, max(-1170, -width), min(1200, width));
      pose.x += vx * dt;
      vz = limit(vz, pose.z, -594, abs(pose.x) <= 130 ? 420 : -190);
      pose.z += vz * dt;
      pose.speed = hypot(vx, vz);
      const floor =
        column && (pose.y < cruise || (dist(pose, column) < 0.12 && pose.speed < 0.25))
          ? column === pad
            ? pad.y
            : hover
          : cruise;
      const collective = brake ? 0 : up;
      const demand = collective * (collective > 0 ? 15 - 2 * c.rain : min(12, 1.25 + 0.85 * (pose.y - floor)));
      vy = ease(vy, demand, brake ? 10 : 5, dt);
      pose.y = clamp(pose.y + vy * dt, floor, ceiling);
      if ((pose.y === floor && vy < 0) || (pose.y === ceiling && vy > 0)) vy = 0;
      if (column && pose.y >= cruise && (up >= 0 || abs(forward) > 0.05)) column = null;
      const level = clamp((pose.y - pad.y) / 5);
      rig.pitch =
        level *
        ease(rig.pitch, clamp(-0.015 * (ax * s - az * f) - 0.003 * (vx * s - vz * f), -0.28, 0.22), 4, dt);
      rig.roll = level * ease(rig.roll, clamp(0.021 * (ax * f + az * s) + 0.04 * turn, -0.3, 0.3), 4, dt);
      rig.power = ease(rig.power, clamp(0.55 + vy * 0.022 + pose.speed * 0.004 + 0.05 * c.wind), 3, dt);
      if (!rescued) {
        const stable =
          column === rescueSite &&
          sea < 0.2 &&
          pose.y <= 18 &&
          abs(up) < 0.05 &&
          abs(vy) < 0.35 &&
          pose.speed < 0.15 &&
          abs(turn) < 0.15;
        elapsed = stable ? min(winchTime, elapsed + dt) : 0;
        const length = pose.y + 0.75 - rescueSite.y;
        const request = stable ? length * clamp(min(elapsed, winchTime - elapsed) / 2.5) : 0;
        rig.cable = clamp(request, max(0, rig.cable - 9 * dt), min(length, rig.cable + 9 * dt));
        if (elapsed === winchTime && rig.cable === 0) {
          rescued = true;
          assisted = false;
        }
      }
    },
    status() {
      const target = route(),
        goal = rescued ? pad : rescueSite;
      let task: string;
      if (rig.exit && rescued) task = 'Rescue complete · F to hand over';
      else if (elapsed > 0 && !rescued) task = `Hold hover · winch ${(winchTime - elapsed).toFixed(1)} s`;
      else if (column === goal)
        task = rescued
          ? 'Hold X to land on the pad'
          : pose.y > 18
            ? 'Hold X to descend to 14 m'
            : 'Release controls · hold hover';
      else if (column)
        task = assisted ? 'Route set · hold Q to 100 m' : 'Hold Q to 100 m · Space for route assist';
      else if (dist(pose, goal) < 5)
        task = pose.speed < 3 ? 'Hold X to descend · automatic centring' : 'Brake to hover · below 3 m/s';
      else if (assisted)
        task =
          target === junction
            ? 'Following route via city · Space cancels'
            : rescued
              ? 'Returning to pad · Space cancels'
              : 'Approaching boat · Space cancels';
      else task = 'W/S fly · A/D yaw · Space follows route';
      return {
        task,
        gauge: `ALT ${Math.floor(pose.y)} m · ${pose.speed.toFixed(1)} m/s`,
        action: assisted ? 'Manual' : 'Guide',
        point: target,
      };
    },
    frame() {
      const lateral = 1.98 * sin(rig.roll),
        height = 1.98 * cos(rig.roll),
        ahead = cos(rig.pitch) - height * sin(rig.pitch);
      const eye = {
        x: pose.x + ahead * sin(pose.yaw) + lateral * cos(pose.yaw),
        y: pose.y + height * cos(rig.pitch) + sin(rig.pitch),
        z: pose.z - ahead * cos(pose.yaw) + lateral * sin(pose.yaw),
      };
      const hoist = clamp(1 - dist(pose, rescueSite) / 20) * clamp((40 - pose.y) / 16);
      return {
        eye,
        lift: 1.6 - 5.6 * hoist,
        reach: 15 + 7 * hoist,
        pitch: rig.pitch - 0.08,
        roll: -rig.roll,
        tilt: 0.32 + 0.24 * hoist,
      };
    },
  };
  return rig;
}
