import type { Car, HeroPose, Pose, Spot, Target } from './layout';
import type { Input } from './controls';
import { StreetsWorld, clamp, dist, ease, easeAngle } from './spatial';
import type { createDrive } from './driver';
import type { View } from './view';
import type { Soundscape } from './audio';

const { sin, cos, hypot, abs } = Math;
export class Player {
  hero: HeroPose;
  car: Car | null = null;
  private vx = 0;
  private vz = 0;
  private hop = 0;
  private boarding = false;
  private door: Spot = { x: 0, z: 0 };
  private offset = 0;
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
      const right = cos(c.yaw),
        rz = sin(c.yaw),
        front = sin(c.yaw),
        fz = -cos(c.yaw);
      let exit: Spot | null = null;
      for (const f of [c.id === 2 ? 1.8 : 0, 0, -0.68, 0.68, -1.35]) {
        for (const s of [-1, 1]) {
          const x = c.x + right * s * (c.width * 0.5 + 0.58) + front * f,
            z = c.z + rz * s * (c.width * 0.5 + 0.58) + fz * f;
          if (this.w.blocked(x, z, 0.35, this.w.height(x, z, c.y))) continue;
          exit = { x, z };
          break;
        }
        if (exit) break;
      }
      if (!exit) return 'Both sides are blocked. Pull into a clear space.';
      c.speed = c.steer = 0;
      this.boarding = false;
      this.door = exit;
      this.offset = c.yaw;
      this.sfx.knock();
      this.view.reset(c.yaw);
    } else {
      const c = this.nearest();
      if (!c || !h.grounded) return 'Walk next to a parked vehicle to get in.';
      this.car = c;
      this.door = { x: h.x, z: h.z };
      this.offset = h.yaw;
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
      const u = (h.entry = clamp(h.entry + (this.boarding ? dt : -dt) / 0.7)),
        s = u * u * (3 - 2 * u);
      const slide = c.id === 2 ? 1.71 : 0;
      h.x = this.door.x * (1 - s) + (c.x + sin(c.yaw) * slide) * s;
      h.z = this.door.z * (1 - s) + (c.z - cos(c.yaw) * slide) * s;
      h.y = c.y + Math.sin(s * Math.PI) * (c.id === 2 ? 0.63 : 0.21);
      h.yaw = easeAngle(this.offset, c.yaw, 4, u);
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
