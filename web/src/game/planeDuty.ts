import type { Rig, RigInput, RigStatus } from './fleetTypes';
import type { Spot, Target } from './layout';
import type { Climate } from './skyState';
import { clamp, dist, ease, turnBy } from './spatial';

const stand = { x: 924, y: 0.045, z: -364, yaw: 0, speed: 0, car: null };
// Cascata Azzurra, Bosco. Measured peak heights: city 84.34 m, Monte 84.58 m.
export const mail = { x: -566, z: -400 },
  join = { x: -90, z: -392 },
  runway = { x: 890, z: -550 };
const halfPi = Math.PI / 2,
  floor = 100,
  ceiling = 135;
const approach = (v: number, target: number, max: number) => v + clamp(target - v, -max, max);

// Tangent lines and signed quarter circles; the first S clears the apron mast
// at (936,-376) before passing between the Rondine wing and the boarding steps.
function taxiway() {
  let x = stand.x,
    z = stand.z,
    yaw = 0,
    length = 0;
  const legs: { x: number; z: number; yaw: number; start: number; curvature: number; limit: number }[] = [];
  function leg(distance: number, radius = 0, limit = 16) {
    legs.push({ x, z, yaw, start: length, curvature: radius ? 1 / radius : 0, limit });
    length += distance;
    if (radius) {
      const end = yaw + distance / radius;
      x += radius * (Math.cos(yaw) - Math.cos(end));
      z += radius * (Math.sin(yaw) - Math.sin(end));
      yaw = end;
    } else {
      x += distance * Math.sin(yaw);
      z -= distance * Math.cos(yaw);
    }
  }
  leg(10.5, 0, 5);
  leg(3.5 * halfPi, 3.5, 4);
  leg(3.5 * halfPi, -3.5, 4);
  leg(89.5);
  leg(14 * halfPi, 14, 10);
  leg(210);
  leg(14 * halfPi, -14, 10);
  leg(37);
  leg(14 * halfPi, -14, 10);
  const lineUp = length;
  // Roll east past the departure mark before turning south. The same path
  // runs backwards in distance, with the aircraft facing the opposite way.
  const turnIn = 10.5 + 7 * halfPi;
  function sample(p: Target, s: number, inbound: boolean) {
    let i = legs.length - 1;
    while (i > 0 && legs[i].start > s) i--;
    const a = legs[i],
      d = s - a.start,
      k = a.curvature,
      end = a.yaw + k * d;
    p.x = a.x + (k ? (Math.cos(a.yaw) - Math.cos(end)) / k : d * Math.sin(end));
    p.z = a.z + (k ? (Math.sin(a.yaw) - Math.sin(end)) / k : -d * Math.cos(end));
    p.yaw = turnBy(end + (inbound ? Math.PI : 0));
    p.y = p.z <= -532 ? 0.036 : p.z <= -494.5 ? 0.025 : p.z <= -477 ? 0.029 : 0.045;
  }
  function speed(s: number, inbound: boolean) {
    let cap = 16;
    for (let i = 0; i < legs.length; i++) {
      const gap = inbound ? s - (legs[i + 1]?.start ?? length) : legs[i].start - s;
      if (inbound ? s >= legs[i].start : s < (legs[i + 1]?.start ?? length))
        cap = Math.min(cap, Math.sqrt(legs[i].limit ** 2 + 8 * Math.max(0, gap)));
    }
    return cap;
  }
  return { lineUp, turnIn, sample, speed };
}
const track = taxiway();
type Stage =
  | 'stand'
  | 'taxi'
  | 'run'
  | 'climb'
  | 'fly'
  | 'return'
  | 'align'
  | 'final'
  | 'rollout'
  | 'in'
  | 'park'
  | 'ready';

class Waypost implements Rig {
  readonly id = 'plane';
  readonly pose: Target = { ...stand };
  pitch = 0;
  roll = 0;
  power = 0;
  private stage: Stage = 'stand';
  private distance = 0;
  release: (Target & { age: number }) | null = null;
  private edge: Spot | null = null;
  private guided = false;
  private committed = false;
  private get inZone() {
    return dist(this.pose, mail) <= 100;
  }
  get done() {
    return !!this.release && this.stage === 'ready';
  }
  get exit() {
    return this.stage === 'stand' || this.stage === 'ready';
  }
  start(_clock: number) {
    this.stop();
  }
  stop() {
    Object.assign(this.pose, stand);
    this.stage = 'stand';
    this.distance = this.pitch = this.roll = this.power = 0;
    this.release = null;
    this.guided = this.committed = false;
    this.edge = null;
  }
  act() {
    if (this.stage === 'fly') {
      if (this.release) {
        this.stage = 'return';
        this.guided = false;
      } else if (this.inZone) this.release = { ...this.pose, age: 0 };
    } else if (this.stage === 'return' || this.stage === 'align') this.stage = 'fly';
  }
  step(input: RigInput, dt: number, clock: number, c: Climate) {
    if (this.release) this.release.age += dt;
    const p = this.pose;
    switch (this.stage) {
      case 'ready':
        return;
      case 'stand':
        if (input.forward > 0 && !input.brake) this.stage = 'taxi';
        return;
      case 'taxi':
      case 'in': {
        const inbound = this.stage === 'in',
          end = inbound ? track.turnIn : track.lineUp;
        const cap = Math.min(
          track.speed(this.distance, inbound),
          inbound ? Math.sqrt(16 + 8 * (this.distance - end)) : 16,
        );
        const target = inbound ? cap : input.brake || input.forward < 0 ? 0 : cap * clamp(input.forward * 1.5);
        this.power = ease(this.power, target / 32, 4, dt);
        p.speed = approach(p.speed, target, dt * (target < p.speed ? 6 : 4));
        this.distance = approach(this.distance, end, dt * p.speed);
        track.sample(p, this.distance, inbound);
        if (this.distance === end) {
          this.stage = inbound ? 'park' : 'run';
          this.distance = 0;
        }
        return;
      }
      case 'park': {
        // Right U-turn south of the parked wing, then tow backwards to the mark.
        const arc = 3.5 * Math.PI;
        if (this.distance < arc) {
          p.speed = Math.min(4, Math.sqrt(6 * (arc - this.distance)));
          this.distance = Math.min(arc, this.distance + p.speed * dt);
          const a = this.distance / 3.5;
          p.yaw = a - Math.PI;
          p.x = 927.5 + 3.5 * Math.cos(a);
          p.z = -381.5 + 3.5 * Math.sin(a);
          if (this.distance === arc) p.speed = 0;
        } else {
          p.speed = approach(p.speed, -Math.min(4, Math.sqrt(6 * (stand.z - p.z))), dt * 4);
          p.z = Math.min(stand.z, p.z - p.speed * dt);
          if (p.z === stand.z) {
            Object.assign(p, stand);
            this.stage = 'ready';
            this.power = 0;
          }
        }
        this.power = ease(this.power, 0, 3, dt);
        return;
      }
      case 'run': {
        const rotate = input.up > 0 && input.forward > 0 && !input.brake;
        // Stop on the runway if rotation was missed. A fresh W+Q
        // commits to full thrust even if the player releases either key.
        if (rotate) this.committed = true;
        const thrust = this.committed ? 1 : input.brake || p.x < 1050 ? 0 : clamp(input.forward * 1.5);
        this.power = ease(this.power, thrust, 5, dt);
        p.speed = approach(p.speed, 30 * thrust, (thrust ? 4.5 : 6 - c.wet) * dt);
        p.x -= p.speed * dt;
        if (this.committed && p.speed >= 22) this.stage = 'climb';
        return;
      }
      case 'climb': {
        this.power = ease(this.power, 1, 3, dt);
        p.speed = approach(p.speed, 32, 3 * dt);
        this.pitch = approach(
          this.pitch,
          Math.min(0.31, Math.sqrt(Math.max(0, floor - p.y) * 0.009)),
          0.22 * dt,
        );
        p.x -= p.speed * dt * Math.cos(this.pitch);
        p.y = Math.min(floor, p.y + p.speed * dt * Math.sin(this.pitch));
        if (p.y === floor) {
          this.stage = 'fly';
          this.power = 0.72;
        }
        return;
      }
      case 'fly':
      case 'return':
      case 'align':
        this.flight(input, dt, clock, c);
        return;
      case 'final': {
        const previous = p.y;
        p.speed = approach(p.speed, 21 + c.wind, dt * 2);
        p.yaw += clamp(turnBy(halfPi - p.yaw), -0.4 * dt, 0.4 * dt);
        this.roll = approach(this.roll, 0, dt);
        p.z = approach(p.z, runway.z, 2 * dt);
        p.x = Math.min(runway.x, p.x + p.speed * dt);
        // Linear glide between a rounded entry and flare, zero sink at contact.
        const u = (runway.x - p.x) / 490;
        const glide = u < 0.1 ? 5 * u * u : u > 0.9 ? 0.9 - 5 * (1 - u) ** 2 : u - 0.05;
        p.y = 0.036 + ((floor - 0.036) * glide) / 0.9;
        this.pitch = Math.atan2(p.y - previous, p.speed * dt);
        this.power = ease(this.power, 0.26, 3, dt);
        if (p.x === runway.x) {
          this.stage = 'rollout';
          this.pitch = 0;
        }
        return;
      }
      case 'rollout': {
        this.power = ease(this.power, 0.15, 3, dt);
        p.speed = approach(p.speed, 10, (1.6 - 0.35 * c.wet) * dt);
        p.x = Math.min(1155, p.x + p.speed * dt);
        if (p.x === 1155) {
          this.distance = track.lineUp;
          this.stage = 'in';
        }
      }
    }
  }
  private flight(input: RigInput, dt: number, t: number, c: Climate) {
    const p = this.pose,
      auto = this.stage !== 'fly';
    this.guided = !auto && !this.release && input.brake;
    if (this.stage === 'return' && dist(p, join) < 85) {
      this.stage = 'align';
      this.edge = null;
    }
    const align = this.stage === 'align';
    const east = Math.sin(p.yaw),
      south = -Math.cos(p.yaw);
    // Reserve more than a full turn radius, including roll reversal and wind.
    // Latch an inward course until clear so holding the wrong key is harmless.
    if (!this.edge && !align) {
      const side = (p.x < -1050 && east < 0.1) || (p.x > 1080 && east > -0.1);
      const end = (p.z < -480 && south < 0.1) || (p.z > -310 && south > -0.1);
      if (side || end)
        this.edge = { x: clamp(p.x + (side ? -Math.sign(p.x) : Math.sign(east)) * 130, -940, 970), z: -395 };
    }
    if (this.edge && p.z > -475 && p.z < -315 && p.x > -1040 && p.x < 1070) this.edge = null;
    const point = this.edge ?? (auto ? join : mail);
    const assisted = auto || this.guided || !!this.edge;
    const heading = align ? halfPi + Math.atan2(runway.z - p.z, 42) : Math.atan2(point.x - p.x, p.z - point.z);
    const steer = assisted ? clamp(turnBy(heading - p.yaw) * 2, -1, 1) : input.right;
    if (auto || this.guided) this.power = approach(this.power, 0.38, dt * 0.5);
    else this.power = clamp(this.power + input.forward * dt * 0.4);
    const gust = c.wind * Math.sin(t * 1.7);
    p.speed = approach(p.speed, 18 + this.power * 18 - 1.5 * c.rain, dt * 5);
    this.roll = ease(this.roll, 0.69 * steer + (assisted ? 0 : 0.045 * gust), 7, dt);
    p.yaw = turnBy(p.yaw + this.roll * (this.edge ? 1.42 : 1.03) * dt);
    const climb = auto ? -1 : input.up;
    const desired = clamp(climb * 0.29, -Math.sqrt((p.y - floor) * 0.01), Math.sqrt((ceiling - p.y) * 0.01));
    this.pitch = approach(this.pitch, desired, 0.3 * dt);
    p.y = clamp(p.y + p.speed * Math.sin(this.pitch) * dt, floor, ceiling);
    const speed = p.speed * Math.cos(this.pitch),
      wind = assisted ? 0 : c.wind * (2 + 0.65 * gust);
    p.x += (speed * Math.sin(p.yaw) + wind * c.windX) * dt;
    p.z += (-speed * Math.cos(p.yaw) + wind * c.windZ) * dt;
    if (align && p.x >= 400) this.stage = 'final';
  }
  status(): RigStatus {
    const p = this.pose;
    const gauge = `${Math.round(p.y)} m · ${Math.round(Math.abs(p.speed))} m/s · ${Math.round(100 * this.power)}%`;
    const show = (task: string, point: Spot | null = null, action = '') => ({ task, point, action, gauge });
    switch (this.stage) {
      case 'stand':
      case 'taxi':
        return show('Hold W to taxi to 27 · Shift to brake', { x: 1155, z: -550 });
      case 'run':
        return show(this.committed ? 'Takeoff power · rotating at 22 m/s' : 'Hold W + Q to lift off at 22 m/s');
      case 'climb':
        return show('Climbing to 100 m · A/D bank after level-off', mail);
      case 'fly': {
        if (this.release) return show('Mail away · Space for auto landing', runway, 'Land');
        if (this.inZone) return show('In range · Space to drop mail', mail, 'Drop');
        if (this.edge) return show('Airspace limit · turning back', mail);
        const angle = turnBy(Math.atan2(mail.x - p.x, p.z - mail.z) - p.yaw);
        const turn =
          Math.abs(angle) < 0.06
            ? 'Ahead'
            : `${angle > 0 ? 'D right' : 'A left'} ${Math.round((Math.abs(angle) * 180) / Math.PI)}°`;
        return show(
          this.guided ? 'Bosco mail · keep holding until in range' : `${turn} · hold Shift / Brake for mail`,
          mail,
        );
      }
      case 'return':
      case 'align':
        return show(
          'Auto approach 09 · Space resumes flight',
          this.stage === 'return' ? join : runway,
          'Cancel',
        );
      case 'final':
        return show('Final 09 · auto landing', runway);
      case 'rollout':
      case 'in':
      case 'park':
        return show('Ground crew returning to gate 1', stand);
      case 'ready':
        return show('Parked · F to hand over');
    }
  }
  frame() {
    const p = this.pose,
      h = 1.74;
    const side = h * Math.sin(this.roll),
      back = h * Math.cos(this.roll) * Math.sin(this.pitch);
    const x = p.x + side * Math.cos(p.yaw) - back * Math.sin(p.yaw),
      z = p.z + side * Math.sin(p.yaw) + back * Math.cos(p.yaw);
    return {
      eye: { x, y: p.y + h * Math.cos(this.roll) * Math.cos(this.pitch), z },
      pitch: this.pitch,
      roll: -this.roll,
      yaw: p.yaw,
      lift: 1.25,
      reach: 11,
      tilt: 0.26,
    };
  }
}
export function createPlane() {
  return new Waypost();
}
