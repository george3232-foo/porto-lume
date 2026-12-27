import type { Rig, RigInput, RigStatus } from './fleetTypes';
import { berths } from './fleetTypes';
import { clamp } from './spatial';
export { diggerArt } from './diggerArt';
const rad = Math.PI / 180;
export const west = { x: berths.digger.x, y: berths.digger.y, z: 30 };
export const swing = 70,
  home = Math.PI - (swing * rad) / 2;
// Tool plane is 337 mm to the right of the slew axis.
export function station(angle: number, reach: number, right = 0.337) {
  const yaw = home + angle * rad;
  return {
    x: west.x + reach * Math.sin(yaw) + right * Math.cos(yaw),
    z: west.z - reach * Math.cos(yaw) + right * Math.sin(yaw),
  };
}
const near = 2.9,
  far = 4,
  low = 0.8,
  high = 1.95,
  carry = 1.63;
export const pit = station(0, far),
  skip = station(swing, near + 0.24),
  rest = station(0, near);
const open = -0.56,
  closed = 0.5;
export function createDigger() {
  const pose = { ...west, yaw: home, speed: 0, car: null };
  let angle = 0,
    reach = near,
    height = low,
    curl = open,
    elapsed = 0;
  let phase: 'empty' | 'scooping' | 'full' | 'dumping' | 'delivered' = 'empty';
  function reset() {
    angle = elapsed = 0;
    reach = near;
    height = low;
    curl = open;
    phase = 'empty';
    pose.yaw = home;
  }
  const ready = () =>
    phase === 'empty'
      ? angle <= 4 && reach >= 3.78 && height <= 0.95
      : phase === 'full' && angle >= 66 && reach <= 3.08 && height >= 1.82;
  const parked = () =>
    angle <= 4 && reach <= 3.02 && height <= 0.91 && (phase === 'empty' || phase === 'delivered');
  function step(input: RigInput, dt: number) {
    if (phase === 'scooping' || phase === 'dumping') {
      elapsed += dt;
      const scoop = phase === 'scooping',
        t = clamp(elapsed / (scoop ? 0.78 : 1.44));
      const ramp = (x: number) => {
        const u = clamp(x);
        return u * u * (3 - 2 * u);
      };
      curl = scoop
        ? open + (closed - open) * ramp(t)
        : closed - 1.82 * ramp(t * 2.4) + 0.76 * ramp((t - 0.7) / 0.3);
      if (t === 1) phase = scoop ? 'full' : 'delivered';
      return;
    }
    if (input.brake) return;
    // The swept bucket must clear the skip and gravel before slewing.
    reach = clamp(reach + input.forward * dt * 0.72, near, far);
    height = clamp(height + input.up * dt * 0.77, angle > 4 ? carry : low, high);
    if (height >= carry) angle = clamp(angle + input.right * dt * 35, 0, swing);
    pose.yaw = home + angle * rad;
  }
  function status(): RigStatus {
    const full = phase === 'full',
      done = phase === 'delivered';
    const task = () => {
      if (phase === 'scooping') return 'Curling bucket · hold steady';
      if (phase === 'dumping') return 'Tipping gravel · hold steady';
      if (full) {
        if (height < 1.82) return 'Q · Raise boom fully to clear the bin';
        if (angle < 66) return 'D · Slew right to the teal bin';
        if (reach > 3.08) return 'S · Retract stick over the bin';
        return 'Space · Tip gravel into the bin';
      }
      if (angle > 4) return 'A · Slew left to the amber lane';
      if (done) {
        if (reach > 3.02) return 'S · Retract stick to park';
        return parked() ? 'Parked · F to finish and collect €200' : 'X · Lower boom to park';
      }
      if (reach < 3.78) return 'W · Extend stick into amber gravel';
      if (height > 0.95) return 'X · Lower bucket into gravel';
      return 'Space · Curl bucket to scoop';
    };
    return {
      task: task(),
      gauge: `${Math.round(angle)}° · ${reach.toFixed(2)} m · ↑${height.toFixed(2)} m`,
      action: full ? 'Tip' : phase === 'empty' ? 'Curl' : '',
      point: done ? rest : full || phase === 'dumping' ? skip : pit,
    };
  }
  return {
    id: 'digger',
    pose,
    start: reset,
    stop: reset,
    step,
    act() {
      if (!ready()) return;
      elapsed = 0;
      phase = phase === 'empty' ? 'scooping' : 'dumping';
    },
    get exit() {
      return parked();
    },
    get done() {
      return phase === 'delivered';
    },
    get tool() {
      return { angle, reach, height, curl, phase, elapsed, ready: ready() };
    },
    status,
    frame() {
      return {
        eye: { ...station(angle, 0.55, -0.424), y: west.y + 2.19 },
        lift: 1.75,
        reach: 7.75,
        tilt: 0.97,
        pitch: -0.37,
        yaw: pose.yaw + 0.23,
      };
    },
  } satisfies Rig & { readonly tool: object };
}
