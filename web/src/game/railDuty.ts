import { STOP } from '../routes';
import type { buildHarbor } from './portGame';
import { berths, type Rig, type RigStatus } from './fleetTypes';
import type { Target } from './layout';
export { railArt } from './railArt';

export const lookout = -117.5,
  track = -14.98;
const dwell = 9.15,
  tolerance = 1.2,
  west = -144,
  east = 40;
const gate = berths.rail;
export function createRail(dock: ReturnType<typeof buildHarbor>) {
  const pose: Target = { x: STOP, y: 4.9, z: track, yaw: -Math.PI / 2, speed: 0, car: null };
  let wait = 0,
    departure = 0,
    homeward = false,
    finished = false,
    cycling = false,
    phase = dwell,
    reverse = false,
    braking = 3.4;
  const destination = () => (homeward ? STOP : lookout);
  const aligned = () => pose.speed === 0 && Math.abs(pose.x - destination()) <= tolerance;
  function status(): RigStatus {
    const point = { x: destination(), z: track };
    if (wait > 0)
      return {
        task: 'Wait on platform 1 · automatic boarding',
        gauge: `Departs in ${Math.ceil(wait)} s`,
        point: null,
        action: '',
      };
    const delta = point.x - pose.x,
      distance = Math.abs(delta),
      speed = pose.speed;
    const stopping = (speed * speed) / (2 * braking);
    const gauge = `${Math.round(Math.abs(speed) * 3.6)} km/h · brake ${stopping.toFixed(1)} m`;
    const name = homeward ? 'Centrale' : 'Belvedere';
    if (finished)
      return { task: `Centrale · hand over to collect €${gate.fee}`, gauge, point: null, action: '' };
    if (cycling)
      return {
        task:
          pose.x !== destination()
            ? 'Aligning both coaches'
            : `${name} · passenger stop ${Math.ceil(dwell - phase)} s`,
        gauge,
        point,
        action: '',
      };
    if (aligned()) return { task: `${name} · open both doors`, action: 'Doors', point, gauge };
    const command =
      speed && (speed * delta > 0 || distance <= stopping + 0.8)
        ? 'Brake now'
        : delta < 0
          ? 'W west'
          : 'S reverse';
    return { task: `${name} · ${distance.toFixed(1)} m · ${command}`, gauge, point, action: '' };
  }
  return {
    id: 'rail',
    pose,
    status,
    get waiting() {
      return wait > 0;
    },
    get reverse() {
      return reverse;
    },
    get exit() {
      return wait <= 0 && !cycling && pose.speed === 0 && Math.abs(pose.x - STOP) <= tolerance;
    },
    get done() {
      return finished;
    },
    start(clock) {
      departure = dock.rail.hold(clock);
      wait = Math.max(0, departure - clock);
      homeward = finished = cycling = reverse = false;
      phase = dwell;
      pose.x = STOP;
      pose.speed = 0;
    },
    stop() {
      dock.rail.release();
      wait = 0;
      finished = cycling = reverse = homeward = false;
      pose.x = STOP;
      pose.speed = 0;
    },
    act() {
      if (!wait && !cycling && !finished && aligned()) {
        cycling = true;
        phase = 0;
      }
    },
    step(input, dt, clock, climate) {
      if (wait > 0) {
        wait = Math.max(0, departure - clock);
        if (wait > 0) return;
      }
      braking = 3.4 - 0.55 * climate.wet;
      if (cycling) {
        // The guard accepts a short stop, then inches both doors onto their
        // authored thresholds before allowing anyone to cross the gap.
        const dx = destination() - pose.x;
        if (dx !== 0) {
          pose.x += Math.sign(dx) * Math.min(Math.abs(dx), dt * 0.72);
          pose.speed = pose.x === destination() ? 0 : -Math.sign(dx) * 0.72;
        } else {
          phase = Math.min(dwell, phase + dt);
          if (phase === dwell) {
            cycling = false;
            if (homeward) finished = true;
            else homeward = reverse = true;
          }
        }
      } else if (!finished) {
        const v = pose.speed,
          power = input.forward;
        const opposing = v * power < 0;
        let next =
          input.brake || opposing || !power
            ? Math.sign(v) *
              Math.max(0, Math.abs(v) - dt * (input.brake || opposing ? braking : 0.29 + 0.002 * v * v))
            : v + dt * power * (2.35 - 0.35 * climate.wet);
        // Independent line protection includes the length of the trailing
        // coaches. No wrapping, even under sustained power beyond the halt.
        const room = next > 0 ? pose.x - west : east - pose.x;
        const limit = Math.min(16, Math.sqrt(6 * Math.max(0, room)));
        next = Math.sign(next) * Math.min(Math.abs(next), limit);
        pose.x = Math.min(east, Math.max(west, pose.x - ((v + next) * dt) / 2));
        pose.speed = (pose.x === west && next > 0) || (pose.x === east && next < 0) ? 0 : next;
        if (pose.speed !== 0) reverse = pose.speed < 0;
      }
      const atDoors = pose.x === destination() && (cycling || finished);
      dock.rail.move(clock, pose.x, atDoors ? phase : dwell, homeward && atDoors);
    },
    frame() {
      if (wait > 0)
        return { eye: { x: gate.x + 1.42, y: 6.85, z: -13.39 }, yaw: -1.25, lift: 4.4, reach: 8, tilt: 0.35 };
      const yaw = reverse ? Math.PI / 2 : -Math.PI / 2;
      return {
        eye: {
          x: pose.x + (reverse ? 12.91 : 1.48),
          y: reverse ? 7.02 : 7.54,
          z: track + (reverse ? 0 : 0.59),
        },
        yaw,
        lift: 2.6,
        reach: 17,
        tilt: 0.36,
        pitch: -0.095,
      };
    },
  } satisfies Rig & { readonly waiting: boolean; readonly reverse: boolean };
}
