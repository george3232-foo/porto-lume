import type { Rig, RigInput } from './fleetTypes';
import type { Target } from './layout';
import { clamp, dist, turnBy } from './spatial';
export { forkArt } from './forkArt';

// Metres above the pier, measured from the painted truck's tyre contact plane.
export const home = { x: 110, z: 30 },
  pickup = { x: 110, z: 40 },
  bed = { x: 124, z: 34 },
  bedHeight = 0.72,
  reach = 1.4;
const east = Math.PI / 2,
  south = Math.PI;
export function createFork() {
  const pose: Target = { ...home, y: 0.12, yaw: south, speed: 0, car: null };
  let rise = 0,
    travel = 0,
    loaded = false,
    delivered = false,
    backed = false,
    blocked = false,
    steer = 0;
  const atHome = () => dist(pose, home) < 1.65;
  const aligned = (x: number, z: number, yaw: number) =>
    Math.abs(turnBy(yaw - south)) < 0.014 && Math.abs(x - pickup.x) < 0.065 && z <= pickup.z - reach + 0.001;
  const inserted = () => aligned(pose.x, pose.z, pose.yaw) && pose.z >= pickup.z - reach - 0.005;
  const overBed = () =>
    Math.abs(turnBy(pose.yaw - east)) < 0.025 &&
    Math.abs(pose.z - bed.z) < 0.12 &&
    Math.abs(pose.x - (bed.x - reach)) < 0.006;
  const reset = () => {
    Object.assign(pose, home, { yaw: south, speed: 0 });
    rise = travel = steer = 0;
    loaded = delivered = backed = blocked = false;
  };
  const fork = {
    id: 'fork' as const,
    pose,
    get lift() {
      return rise;
    },
    get distance() {
      return travel;
    },
    get carrying() {
      return loaded;
    },
    get done() {
      return delivered;
    },
    get exit() {
      return atHome() && !loaded && rise < 0.005 && Math.abs(pose.speed) < 0.04;
    },
    start: reset,
    stop: reset,
    act() {},
    step(input: RigInput, dt: number) {
      const p = pose;
      // The pockets seat at the thick end of each tapered tine. Allow withdrawal
      // beneath the boards, but never lower through the steel platform.
      const bedZone =
        p.x > 121.055 &&
        Math.abs(p.z - bed.z) < 0.12 &&
        Math.abs(turnBy(p.yaw - east)) < 0.025 &&
        (loaded || delivered);
      const pocket =
        !loaded && !delivered && p.z > 37.48 && Math.abs(p.x - 110) < 0.07 && aligned(p.x, p.z, p.yaw);
      const min = bedZone ? (loaded && !overBed() ? 0.8 : bedHeight) : loaded ? 0.085 : 0;
      const max = pocket && !inserted() ? 0 : delivered && bedZone ? bedHeight : 0.86;
      rise = clamp(rise + input.up * 0.56 * dt, min, max);
      if (inserted() && !delivered && rise >= 0.085) loaded = true;
      if (loaded && overBed() && rise <= bedHeight + 0.02 && Math.abs(p.speed) < 0.04) {
        loaded = false;
        delivered = true;
        rise = bedHeight;
      }
      const reverse = input.forward < 0;
      const waiting = loaded && backed && dist(p, home) < 0.002 && input.right >= -0.1;
      const stopping =
        waiting ||
        (inserted() && !loaded && (!reverse || rise > 0)) ||
        (loaded && overBed() && !reverse) ||
        (delivered && atHome() && reverse) ||
        (loaded && !backed && !reverse && inserted());
      const target = input.brake || stopping ? 0 : input.forward * (loaded ? 2.65 : 3.65);
      const dv = dt * (input.brake ? 9 : target * p.speed <= 0 ? 6 : 3.2);
      p.speed += clamp(target - p.speed, -dv, dv);
      if (Math.abs(p.speed) < 1e-6) {
        p.speed = 0;
        blocked = false;
        return;
      }
      const d = p.speed * dt;
      // Rear steering: a full lock traces a four-metre front axle radius. The
      // painted quarter circle catches the turn once the driver commits left.
      let lock = Math.abs(input.right) < 0.14 ? 0 : input.right;
      // Dead band for one-thumb straight travel on the painted approaches.
      if (Math.abs(lock) < 0.36 && ((!loaded && aligned(p.x, p.z, p.yaw)) || (delivered && d < 0))) lock = 0;
      const inBend =
        p.x >= 109.85 &&
        p.x <= 114.07 &&
        p.z >= 29.9 &&
        p.z <= 34.1 &&
        Math.abs(Math.hypot(p.x - 114, p.z - 30) - 4) < 0.11;
      const angle = turnBy(p.yaw - east);
      if (
        loaded &&
        backed &&
        d > 0 &&
        inBend &&
        angle > 0 &&
        (input.right < -0.1 || angle < south / 2 - 0.00001)
      )
        lock = -1;
      if (delivered && d < 0 && inBend && p.x <= 114.001 && angle >= -0.01 && lock <= 0) lock = -1;
      if (
        loaded &&
        backed &&
        d > 0 &&
        p.x > 113.99 &&
        Math.abs(angle) < 0.002 &&
        Math.abs(p.z - bed.z) < 0.1 &&
        lock < 0.36
      )
        lock = 0;
      let yaw = p.yaw + (lock * d) / 4;
      if (
        inBend &&
        lock === -1 &&
        ((angle >= 0 && turnBy(yaw - east) < 0 && d > 0) ||
          (angle <= east && turnBy(yaw - east) > east && d < 0))
      )
        yaw = d > 0 ? east : south;

      // Once inside pockets, prohibit yaw until the tines are clear.
      if (pocket || bedZone || (loaded && !backed && d < 0 && Math.abs(p.x - 110) < 0.07)) yaw = p.yaw;
      const mid = (p.yaw + yaw) / 2;
      let x = p.x + Math.sin(mid) * d,
        z = p.z - Math.cos(mid) * d;
      let stop = false;
      if (loaded && !backed && d < 0 && z <= 30 && p.z >= 30 && Math.abs(x - 110) < 0.12) {
        z = 30;
        backed = true;
        stop = true;
      }
      if (!stop && loaded && backed && reverse && dist(p, home) < 0.12) {
        p.speed = 0;
        return;
      }
      const southLane = aligned(x, Math.min(z, 38.6), yaw);
      if (!loaded && !delivered && southLane && z >= 38.6 && p.z <= 38.6) {
        z = 38.6;
        stop = true;
      }
      const bedLane = Math.abs(turnBy(yaw - east)) < 0.025 && Math.abs(z - bed.z) < 0.12;
      if (loaded && bedLane && x >= 122.6 && p.x <= 122.6) {
        x = 122.6;
        stop = true;
      }
      const sn = Math.sin(yaw),
        cs = Math.cos(yaw);
      // Conservative oriented footprint against curbs and stock. Tool and body
      // are separate so a low blade can enter the pallet without the mast.
      const fx = x + reach * sn,
        fz = z - reach * cs;
      const rx = 0.74 * Math.abs(cs) + 2.025 * Math.abs(sn),
        rz = 0.74 * Math.abs(sn) + 2.025 * Math.abs(cs);
      const nearPallet = Math.abs(fx - pickup.x) < 1.59 && Math.abs(fz - pickup.z) < (southLane ? 1.12 : 1.43);
      const bodyX = x - 0.6 * sn,
        bodyZ = z + 0.6 * cs;
      const hitsLoad =
        !loaded &&
        !delivered &&
        ((nearPallet && (!southLane || (rise > 0 && !inserted()))) ||
          (Math.abs(bodyX - 110) < 2.32 && Math.abs(bodyZ - 40) < 2.13 && !(southLane && z <= 38.6)));
      const hitsBed =
        x + rx > 123.08 &&
        Math.abs(z - 34) < 3.25 &&
        (!(loaded || delivered) || !bedLane || rise < (delivered ? bedHeight : 0.8) || x > 122.601);
      blocked = x - rx < 94 || x + rx > 128.8 || z - rz < 19.3 || z + rz > 43.85 || hitsLoad || hitsBed;
      if (blocked) {
        p.speed = 0;
        return;
      }
      steer = ((yaw - p.yaw) * 4) / d;
      p.x = x;
      p.z = z;
      p.yaw = turnBy(yaw);
      travel += d;
      if (stop) p.speed = 0;
    },
    get steer() {
      return steer;
    },
    get seated() {
      return inserted() || (loaded && overBed());
    },
    frame() {
      return {
        eye: { x: pose.x - 0.78 * Math.sin(pose.yaw), y: pose.y + 1.91, z: pose.z + 0.78 * Math.cos(pose.yaw) },
        lift: 1.08,
        reach: 6.65,
        pitch: -0.21,
        tilt: 0.76,
      };
    },
    status() {
      let task: string,
        point = pickup;
      if (delivered) {
        point = home;
        task = atHome()
          ? rise > 0.005
            ? 'X · Lower forks to park'
            : 'F · Hand back Quay 25'
          : 'S · Reverse along blue guide to parking';
      } else if (loaded) {
        point = backed ? bed : home;
        task = !backed
          ? 'S · Reverse to the blue stop'
          : overBed()
            ? 'X · Lower pallet onto bed 02'
            : Math.abs(turnBy(pose.yaw - east)) > 0.04
              ? 'W + A · Follow left bend to bed 02'
              : rise < 0.8
                ? 'Q · Raise fully before bed 02'
                : 'W · Approach bed 02 until stopped';
      } else
        task = inserted()
          ? 'Q · Lift pallet clear of deck'
          : rise > 0
            ? 'X · Lower fully for pallet slots'
            : 'W · Follow yellow line into pallet 01';
      if (blocked && loaded && rise < 0.8 && pose.x > 120) task = 'Q · Raise fully before bed 02';
      else if (blocked && !(rise > 0 && !loaded)) task = 'Blocked · Back clear and align with lane';
      return {
        task,
        point,
        gauge: `${pose.speed.toFixed(1)} m/s · LIFT ${Math.round(rise * 100)} cm`,
        action: '',
      };
    },
  } satisfies Rig & { lift: number; distance: number; carrying: boolean; steer: number; seated: boolean };
  return fork;
}
