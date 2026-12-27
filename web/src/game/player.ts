import type { Car, HeroPose, Pose, Spot, Target } from './layout';
import type { Input } from './controls';
import { StreetsWorld, clamp, dist, ease, easeAngle, turnBy } from './spatial';
import type { createDrive } from './driver';
import { doorSpec } from './driverArt';
import type { View } from './view';
import type { Soundscape } from './audio';

const { sin, cos, hypot, abs } = Math;
const smooth = (u: number) => u * u * (3 - 2 * u);
const mix = (a: number, b: number, u: number) => a + (b - a) * u;

// Only the step across the sill may intersect the vehicle itself.
function clear(w: StreetsWorld, c: Car, a: Spot, b: Spot, crossing = false) {
  const n = Math.max(1, Math.ceil(dist(a, b) / 0.09));
  for (let i = 0; i <= n; i++) {
    const x = mix(a.x, b.x, i / n),
      z = mix(a.z, b.z, i / n),
      y = w.height(x, z, c.y);
    if (abs(y - c.y) > 0.32 || w.blocked(x, z, 0.302, y, crossing ? c : undefined)) return false;
  }
  return true;
}

function passage(w: StreetsWorld, c: Car, from?: HeroPose) {
  const co = cos(c.yaw),
    si = sin(c.yaw),
    half = c.width / 2,
    end = c.length / 2;
  const point = (r: number, f: number) => ({ x: c.x + co * r + si * f, z: c.z + si * r - co * f });
  const dx = from ? from.x - c.x : 0,
    dz = from ? from.z - c.z : 0;
  const lateral = co * dx + si * dz,
    forward = si * dx - co * dz;
  const bike = c.id === 8,
    truck = c.id === 2,
    spec = doorSpec(truck);
  const seat = point(bike ? 0 : truck ? -0.46 : -0.4, bike ? -0.142 : truck ? 1.805 : -0.105);
  const preferred = lateral > 0.001 ? 1 : -1;
  for (const side of [preferred, -preferred]) {
    const sill = point(side * half, bike ? -0.14 : truck ? 1.63 : -0.24);
    // Keep the normal dismount where possible. In tight bays move closer
    // to the body or step back along it, never through the bonnet.
    for (const gap of [0.58, 0.39]) {
      const latch = point(side * (half + gap), bike ? -0.14 : spec.front - spec.length - 0.24);
      if (!clear(w, c, latch, sill, true) || !clear(w, c, sill, seat, true)) continue;
      const normal = point(side * (half + gap), truck ? 1.8 : 0);
      const start = from ? { x: from.x, z: from.z } : clear(w, c, normal, latch) ? normal : latch;
      if (!from && w.blocked(start.x, start.z, 0.35, w.height(start.x, start.z, c.y))) continue;
      let corner = start;
      if (!clear(w, c, start, latch)) {
        if (!from || abs(forward) < end) continue;
        corner = point(side * (half + gap), Math.sign(forward) * (end + 0.39));
        if (!clear(w, c, start, corner) || !clear(w, c, corner, latch)) continue;
      }
      // Sweep the panel out from the closed position, allowing for the
      // outer handle. Reject a gap too narrow to pass through.
      let angle = 0;
      if (!bike) {
        sweep: for (let j = 0; j <= 16; j++) {
          const a = (j * 1.08) / 16;
          for (let k = 0; k <= 14; k++) {
            const d = (spec.length * k) / 14;
            const { x, z } = point(side * (spec.side + d * sin(a)), spec.front - d * cos(a));
            if (w.blocked(x, z, 0.13, c.y + spec.bottom - 0.05, c)) break sweep;
          }
          angle = a;
        }
        if (angle < 0.47) continue;
      }
      const length = dist(start, corner) + dist(corner, latch);
      const walk = clamp(0.14 + length * 0.115, 0.14, 0.46);
      return { start, corner, latch, sill, seat, side, angle, walk, length };
    }
  }
  return null;
}

type Passage = NonNullable<ReturnType<typeof passage>>;

// Both directions follow the same validated polyline. Hold the outside
// foot behind the trailing edge while the panel swings past it.
function transfer(h: HeroPose, c: Car, p: Passage, w: StreetsWorld, dt: number, boarding: boolean) {
  const u = h.entry,
    first = dist(p.start, p.corner);
  const travel = p.length * clamp(u / p.walk);
  const around = travel < first;
  const a = around ? p.start : p.corner,
    b = around ? p.corner : p.latch;
  const f = around ? travel / first : clamp((travel - first) / Math.max(0.00001, p.length - first));
  const x = mix(a.x, b.x, f),
    z = mix(a.z, b.z, f);
  const crossAt = p.walk + (c.id === 8 ? 0 : 0.1);
  const lift = smooth(clamp((u - crossAt) / (0.71 - crossAt)));
  const sit = smooth(clamp((u - 0.71) / 0.23));
  const step = hypot(x - h.x, z - h.z);
  h.speed = u > 0 && u < p.walk ? Math.min(step / dt, 6.64) : 0;
  if (h.speed) h.stride += step;
  h.x = mix(mix(x, p.sill.x, lift), p.seat.x, sit);
  h.z = mix(mix(z, p.sill.z, lift), p.seat.z, sit);
  const rise = c.id === 2 ? 0.93 : c.id === 8 ? 0.36 : 0.12;
  // The character rig bends the knees as entry increases. Compensate for
  // that hip drop while the feet are still on the pavement.
  const ground = w.height(x, z, c.y) + 0.345 * u + 0.066 * sin(Math.PI * u);
  h.y = mix(ground, c.y + rise, lift) + 0.08 * sin(Math.PI * lift);
  const face = c.yaw - p.side * 1.22;
  const walking = boarding && p.length > 0.55 && u < p.walk * 0.75;
  const heading = walking ? Math.atan2(b.x - a.x, a.z - b.z) : !boarding && u < p.walk ? c.yaw : face;
  h.yaw = easeAngle(h.yaw, heading + turnBy(c.yaw - heading) * lift, 21, dt);
  if (u === 0 || u === 1) h.yaw = c.yaw;
}

export class Player {
  hero: HeroPose;
  car: Car | null = null;
  private vx = 0;
  private vz = 0;
  private hop = 0;
  private boarding = false;
  private path!: Passage;
  constructor(
    private w: StreetsWorld,
    private drive: ReturnType<typeof createDrive>,
    private input: Input,
    private view: View,
    private sfx: Soundscape,
    start: Pose,
  ) {
    this.hero = { ...start, speed: 0, stride: 0, grounded: true, vy: 0, first: false, entry: 0, time: 0 };
    this.reset(start);
  }
  get seated() {
    return this.car !== null && this.hero.entry >= 1 && this.boarding;
  }
  get busy() {
    return !!this.car && !this.seated;
  }
  get target(): Target {
    const p = this.car ?? this.hero;
    return { x: p.x, y: p.y, z: p.z, yaw: p.yaw, speed: p.speed, car: this.car };
  }
  reset(p: Pose, c: Car | null = null) {
    this.car = c;
    this.boarding = !!c;
    this.vx = this.vz = this.hop = 0;
    Object.assign(this.hero, {
      x: p.x,
      y: p.y,
      z: p.z,
      yaw: p.yaw,
      vy: 0,
      grounded: true,
      speed: 0,
      entry: c ? 1 : 0,
    });
    this.view.reset(c?.yaw ?? p.yaw, !!c);
  }
  nearest() {
    let d = Infinity,
      c: Car | null = null;
    for (const a of this.w.parked) {
      const sep = dist(a, this.hero);
      if (sep <= Math.max(a.length * 0.5 + 0.95, 2.54) && Math.abs(a.y - this.hero.y) < 1 && sep < d) {
        d = sep;
        c = a;
      }
    }
    return c;
  }
  interact() {
    if (this.busy) return '';
    const h = this.hero;
    if (this.car) {
      const c = this.car;
      if (abs(c.speed) > 2) return 'Slow down before leaving the vehicle.';
      const path = passage(this.w, c);
      if (!path) return 'Both sides are blocked. Pull into a clear space.';
      c.speed = c.steer = 0;
      this.boarding = false;
      this.path = path;
      this.drive.setDoor(c, path.side, path.angle, path.walk);
      this.sfx.knock();
      this.view.reset(c.yaw);
    } else {
      const c = this.nearest();
      if (!c || !h.grounded) return 'Walk next to a parked vehicle to get in.';
      const path = passage(this.w, c, h);
      if (!path) return 'Move closer to a clear side of the vehicle.';
      this.car = c;
      this.path = path;
      this.drive.setDoor(c, path.side, path.angle, path.walk);
      this.boarding = true;
      this.vx = this.vz = h.speed = 0;
      this.sfx.knock();
      this.view.reset(c.yaw, true);
    }
    return '';
  }
  jump() {
    if (!this.car) this.hop = 0.16;
  }
  step(dt: number, t: number) {
    const h = this.hero,
      i = this.input,
      c = this.car;
    h.time = t;
    if (c) {
      if (this.seated) return this.drive.step(c, dt, i.forward, i.right, i.down('Space'));
      const u = (h.entry = clamp(h.entry + (this.boarding ? dt : -dt) / 0.7));
      const p = this.path;
      // A moving vehicle can occupy a previously safe landing during exit.
      if (!this.boarding && (!clear(this.w, c, p.start, p.latch) || !clear(this.w, c, p.latch, p.sill, true))) {
        this.boarding = true;
      }
      transfer(h, c, p, this.w, dt, this.boarding);
      if (this.seated) this.sfx.note(68, 0.54, 0.24, 165);
      else if (!this.boarding && u === 0) {
        this.car = null;
        h.y = this.w.height(h.x, h.z, c.y);
        this.sfx.knock(0.12);
      }
      return 0;
    }
    const a = i.yaw,
      side = i.right,
      forward = i.forward,
      m = Math.max(1, hypot(side, forward));
    const speed = (i.down('ShiftLeft', 'ShiftRight') ? 6.64 : i.down('KeyB') ? 1.48 : 3.27) / m;
    const weight = h.grounded ? 17 : 4;
    this.vx = ease(this.vx, (sin(a) * forward + cos(a) * side) * speed, weight, dt);
    this.vz = ease(this.vz, (-cos(a) * forward + sin(a) * side) * speed, weight, dt);
    if (h.grounded && this.hop > 0) {
      this.hop = 0;
      h.grounded = false;
      h.vy = 5.48;
      this.sfx.knock(0.071);
    }
    this.hop -= dt;
    const pos = this.w.move(h.x, h.z, this.vx * dt, this.vz * dt, 0.302, h.y, 'player');
    const travel = Math.min(hypot(pos.x - h.x, pos.z - h.z), hypot(this.vx, this.vz) * dt);
    h.speed = travel / dt;
    if (h.grounded) h.stride += travel;
    if (this.view.first) h.yaw = a;
    else if (h.speed > 0.12) h.yaw = easeAngle(h.yaw, Math.atan2(this.vx, -this.vz), 16, dt);
    const support = this.w.height(pos.x, pos.z, h.y);
    h.x = pos.x;
    h.z = pos.z;
    if (h.grounded && support >= h.y - 0.32) h.y = support;
    else {
      h.grounded = false;
      h.vy -= 16 * dt;
      const y = h.y + h.vy * dt;
      if (h.vy > 0 && this.w.staticBlocked(h.x, h.z, 0.25, h.y + 1.71, y + 1.77)) h.vy = 0;
      else h.y = y;
      if (h.y <= support) {
        h.y = support;
        h.grounded = true;
        if (h.vy < -3.1) this.sfx.knock(0.125);
        h.vy = 0;
      }
    }
    return 0;
  }
}
