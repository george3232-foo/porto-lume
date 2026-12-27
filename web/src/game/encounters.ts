import { inCountry } from './country';
import type { Pose, Spot, Target } from './layout';
import type { ActionPose, Fighter, Role } from './responseTypes';
import type { Input } from './controls';
import type { Player } from './player';
import type { Journey } from './journey';
import type { Soundscape } from './audio';
import { clamp, dist, easeAngle, turnBy, type StreetsWorld } from './spatial';
import { equipment, type Record5 } from './record';

export const heading = (p: Spot, q: Spot) => Math.atan2(q.x - p.x, p.z - q.z);
export function clearView(w: StreetsWorld, p: Pose, q: Pose, low = false) {
  const n = Math.ceil(dist(p, q) / 0.36);
  // Test the actual chest-height line, including the changing bridge grade.
  for (let i = 1; i < n; i++) {
    const u = i / n,
      x = p.x + (q.x - p.x) * u,
      z = p.z + (q.z - p.z) * u,
      y = p.y + 1.47 + (q.y - p.y - (low ? 0.72 : 0.22)) * u;
    if (w.viewBlocked(x, z, y, ('car' in q ? (q as Target).car : null) ?? undefined) || w.height(x, z, y) > y)
      return false;
  }
  return true;
}
export function actor(w: StreetsWorld, role: Role, x: number, z: number, yaw = 0): Fighter {
  return {
    role,
    x,
    z,
    y: w.height(x, z),
    yaw,
    stride: 0,
    speed: 0,
    flash: 0,
    stun: 0,
    fall: 0,
    hp: 100,
    strike: 0,
    guard: false,
  };
}
const beats = [
  [38, 10, 20, 0],
  [-74, 9.7, 28, 0],
  [89, -54, 24, 0],
  [-72, -89, 30, 0],
  [24, -125, 0, 18],
  [-25, -188, 42, 0],
  [41, -204, 29, 0],
  [-126, -281, 0, 19],
  [89, -307.7, 32, 0],
  [-39, -433, 25, 0],
  [141.7, -508, 0, 44],
  [-233.7, -535, 0, 30],
  [278, -188.3, 29, 0],
  [-310.4, -372, 0, 36],
];
type Agent = Fighter & {
  delay: number;
  lastStep: number;
  fallTime: number;
  home: Spot;
  path: number;
};
const make = (w: StreetsWorld, role: Role, x: number, z: number): Agent => ({
  ...actor(w, role, x, z),
  delay: 0.55,
  lastStep: 0,
  fallTime: 0,
  home: { x, z },
  path: 1,
});
export function protection(s: Journey, book: Record5, blow: number) {
  const absorb = Math.min(book.armour, Math.ceil(blow * 0.8));
  book.armour -= absorb;
  s.health = Math.max(0, s.health - blow + absorb);
}
export class Encounters {
  readonly people: Agent[] = [];
  readonly rivals: Agent[] = [];
  readonly officers: Agent[] = [];
  drawn = false;
  lock = false;
  cover = false;
  block = false;
  pose: ActionPose | null = null;
  focus?: Agent;
  hit = 0;
  hurt = 0;

  dodge = -1;
  reload = -1;
  attack = -1;
  private side = 0;
  private swing = 0;
  private buffer = 0;
  private cadence = 0;
  private danger = 0;
  private heatDelay = 0;
  private press = false;
  constructor(
    private w: StreetsWorld,
    private input: Input,
    private fx: Soundscape,
    private player: Player,
    private story: Journey,
  ) {
    this.reset();
  }
  reset() {
    this.people.length = this.rivals.length = this.officers.length = 0;
    for (const [x, z] of beats) {
      const p = make(this.w, 'officer', x, z);
      this.officers.push(p);
      this.people.push(p);
    }
    this.hit = this.hurt = this.heatDelay = this.danger = 0;
    this.holster();
  }
  holster() {
    this.drawn = this.lock = this.cover = this.block = this.press = false;
    this.focus = undefined;
    this.pose = null;
    this.dodge = this.reload = this.attack = -1;
    this.buffer = this.cadence = 0;
  }
  choose(r: Record5, i: number) {
    if (!equipment[i]) return;
    this.holster();
    this.drawn = true;
    r.slot = i;
  }
  crew(active: boolean) {
    if (active === !!this.rivals.length) return;
    if (!active) {
      this.people.splice(this.officers.length);
      this.rivals.length = 0;
      this.focus = undefined;
      return;
    }
    for (const [x, z] of [
      [47, 10.15],
      [50, 11.3],
    ]) {
      const a = make(this.w, 'rival', x, z);
      a.yaw = -Math.PI / 2;
      this.rivals.push(a);
      this.people.push(a);
    }
  }
  private slide(a: Agent, dx: number, dz: number, dt: number) {
    const m = this.w.move(a.x, a.z, dx, dz, 0.31, a.y, 'player');
    const travel = dist(a, m);
    a.speed = Math.min(6.5, travel / dt);
    a.stride += travel;
    a.x = m.x;
    a.z = m.z;
    a.y = this.w.height(a.x, a.z, a.y);
    return travel;
  }
  private walk(a: Agent, to: Spot, speed: number, dt: number) {
    const d = dist(a, to);
    if (d < 0.14) {
      a.speed = 0;
      return;
    }
    const angle = heading(a, to),
      step = Math.min(d, speed * dt);
    a.yaw = easeAngle(a.yaw, angle, 10, dt);
    for (const other of this.people) {
      if (other === a || other.hp <= 0 || Math.abs(other.x - a.x) > 1) continue;
      const gap = dist(a, other);
      if (gap < 0.67 && gap > 0.001) {
        this.slide(a, ((a.x - other.x) * 0.02) / gap, ((a.z - other.z) * 0.02) / gap, dt);
        break;
      }
    }
    if (this.slide(a, Math.sin(angle) * step, -Math.cos(angle) * step, dt) < step * 0.1) {
      const side = Math.sin(this.story.clock * 0.78 + a.home.x) > 0 ? 1 : -1;
      this.slide(a, side * Math.cos(angle) * step, side * Math.sin(angle) * step, dt);
    }
  }
  private best(p: Target, freeAim: boolean) {
    let best: Agent | undefined,
      score = Infinity;
    for (const a of this.people) {
      if (a.hp <= 0 || a.fall > 0.1 || (a.role === 'officer' && this.rivals.length && !this.story.wanted))
        continue;
      const d = dist(p, a),
        delta = Math.abs(turnBy(heading(p, a) - this.input.yaw));
      if (d > 46 || delta > (freeAim ? Math.min(1.18, 0.068 + 0.54 / Math.max(0.4, d)) : 1.65)) continue;
      const dy = Math.atan2(a.y - p.y - 0.26, Math.max(1, d));
      if (freeAim && d > 3 && Math.abs(this.input.pitch - dy) > 0.14 + 1 / d) continue;
      const cost = d + delta * 13 + (a.role === 'officer' && this.rivals.length ? 24 : 0);
      if (cost >= score || !clearView(this.w, p, a)) continue;
      best = a;
      score = cost;
    }
    return best;
  }
  key(code: string, r: Record5) {
    if (code === 'KeyJ') {
      this.drawn = true;
      this.buffer = 0.2;
      this.press = true;
    } else if (code === 'KeyK') {
      this.drawn = true;
      this.lock = !this.lock;
    } else if (code === 'KeyQ') {
      if (this.dodge < 0 && this.cadence <= 0 && this.reload < 0 && this.player.hero.grounded) {
        this.drawn = true;
        this.dodge = 0;
        this.side = this.input.right < 0 ? -1 : 1;
        this.cadence = 0.7;
        this.cover = false;
      }
    } else if (code === 'KeyX') {
      this.drawn = true;
      if (!this.cover && !this.atWall())
        this.story.say({ title: 'Cover', body: 'Stand beside a wall or a parked vehicle.' });
      this.cover = !this.cover && this.atWall();
    } else if (code === 'KeyU') this.reloadGear(r);
    else return false;
    return true;
  }
  atWall() {
    const p = this.player.hero;
    return this.w.blocked(p.x, p.z, 1.12, p.y);
  }
  private reloadGear(r: Record5) {
    const i = r.slot;
    if (this.reload < 0 && r.spare[i] && r.ammo[i] < equipment[i].size && this.dodge < 0) {
      this.reload = 0;
      this.attack = -1;
      this.fx.knock(0.09);
    }
  }
  private hurtActor(a: Agent, damage: number, p: Target, stun: boolean) {
    const blocked = a.guard && !stun && Math.abs(turnBy(heading(a, p) - a.yaw)) < 1.1;
    a.hp = Math.max(0, a.hp - Math.round(damage * (blocked ? 0.34 : 1)));
    a.flash = 0.22;
    a.stun = stun ? 2.25 : blocked ? 0.09 : 0.28;
    a.guard = false;
    this.hit = 0.21;
    const angle = heading(p, a),
      kick = a.hp <= 0 ? 0.48 : 0.12;
    this.slide(a, Math.sin(angle) * kick, -Math.cos(angle) * kick, 1 / 60);
    if (!a.hp) a.fallTime = 18;
  }
  private strike(r: Record5, p: Target, report: (a: Agent | undefined, gun: boolean) => void) {
    const i = r.slot,
      tool = equipment[i],
      gun = tool.size > 0;
    if (gun && !r.ammo[i]) {
      this.reloadGear(r);
      if (!r.spare[i] && this.press)
        this.story.say({ title: 'Empty', body: 'Open Dispatch to restock or select fists.' });
      return;
    }
    if (gun) r.ammo[i]--;
    this.cadence = tool.interval;
    this.attack = 0;
    this.swing = tool.interval;
    const a = this.focus && dist(p, this.focus) <= tool.range ? this.focus : undefined;
    if (a) {
      if (a.role === 'rival') r.stage = 1;
      this.hurtActor(a, tool.power, p, i === 2);
    }
    if (gun) {
      this.fx.note(i === 2 ? 940 : 205, 0.095, 0.17, i === 2 ? 180 : 44);
      this.fx.knock(0.22);
    } else this.fx.knock(a ? 0.28 : 0.09);
    if (this.heatDelay <= 0 && (a || gun)) {
      report(a, i >= 3);
      this.heatDelay = 0.88;
    }
  }
  private controls(dt: number, r: Record5, p: Target, report: (a: Agent | undefined, gun: boolean) => void) {
    const input = this.input,
      i = r.slot;
    this.cadence -= dt;
    this.heatDelay -= dt;
    this.hit = Math.max(0, this.hit - dt);
    this.hurt = Math.max(0, this.hurt - dt);
    if (!this.drawn || p.car || this.player.busy) {
      this.holster();
      return;
    }
    this.cover = this.cover && this.atWall();
    const aim = this.lock || input.down('Mouse2');
    this.block = input.down('KeyG') && this.reload < 0 && this.dodge < 0;
    if (this.reload >= 0) {
      this.reload += dt / (i === 4 ? 1.52 : 1.1);
      if (this.reload >= 1) {
        const add = Math.min(equipment[i].size - r.ammo[i], r.spare[i]);
        r.ammo[i] += add;
        r.spare[i] -= add;
        this.reload = -1;
        this.fx.knock(0.16);
      }
    }
    if (this.attack >= 0) {
      this.attack += dt / this.swing;
      if (this.attack >= 1) this.attack = -1;
    }
    if (this.dodge >= 0) {
      this.dodge += dt / 0.38;
      const h = this.player.hero;
      const speed = Math.sin(Math.min(1, this.dodge) * Math.PI) * 6.9 * this.side;
      const m = this.w.move(
        h.x,
        h.z,
        Math.cos(input.yaw) * speed * dt,
        Math.sin(input.yaw) * speed * dt,
        0.302,
        h.y,
        'player',
      );
      const y = this.w.height(m.x, m.z, h.y);
      if (Math.abs(y - h.y) < 0.31) {
        h.x = m.x;
        h.z = m.z;
        h.y = y;
      }
      if (this.dodge >= 1) this.dodge = -1;
    }
    Object.assign(p, this.player.target);
    const target = this.best(p, !aim && i >= 2);
    this.focus = target;
    if (aim && target) {
      input.yaw = easeAngle(input.yaw, heading(p, target), 17, dt);
      input.pitch = clamp(Math.atan2(target.y - p.y - 0.26, Math.max(1, dist(p, target))), -0.65, 0.65);
    }
    if (
      (this.buffer > 0 || input.down('KeyJ', 'Mouse0')) &&
      this.cadence <= 0 &&
      this.dodge < 0 &&
      this.reload < 0 &&
      !this.block
    ) {
      this.strike(r, p, report);
      this.buffer = 0;
    }
    this.buffer -= dt;
    this.press = false;
    const yaw = target && i < 2 && this.attack >= 0 ? heading(p, target) : input.yaw;
    this.player.hero.yaw = yaw;
    this.pose = {
      gear: equipment[i].id,
      aim,
      guard: this.block,
      cover: this.cover,
      attack: this.attack,
      dodge: this.dodge,
      reload: this.reload,
      yaw,
      pitch: input.pitch,
    };
  }
  step(dt: number, r: Record5, p: Target, report: (a: Agent | undefined, gun: boolean) => void) {
    this.controls(dt, r, p, report);
    const t = this.story.clock,
      lvl = this.story.active ? 0 : this.story.wanted,
      known = r.known;
    if (!lvl && this.officers.length > beats.length) {
      this.people.splice(beats.length, 1);
      this.officers.pop();
    }
    let seen = false,
      nearest = Infinity;
    this.danger -= dt;
    // Pull the nearest available officer into a reported incident from a
    // clear pavement when the nearest regular beat is in another district.
    if (
      lvl &&
      known &&
      this.officers.length === beats.length &&
      !this.officers.some((a) => dist(a, known) < 23)
    ) {
      for (let k = 0; k < 24; k++) {
        const a = k * 2.4,
          x = known.x + 14 * Math.cos(a),
          z = known.z + 14 * Math.sin(a);
        if (
          (!inCountry(x, z) && (Math.abs(x) > 333 || z > 16 || z < -596 || this.w.height(x, z) < 0.1)) ||
          this.w.blocked(x, z, 0.45, this.w.height(x, z))
        )
          continue;
        if (Math.hypot(p.x - x, p.z - z) < 10) continue;
        const officer = make(this.w, 'officer', x, z);
        this.officers.push(officer);
        this.people.splice(this.officers.length - 1, 0, officer);
        break;
      }
    }
    for (const [i, a] of this.people.entries()) {
      a.flash = Math.max(0, a.flash - dt);
      a.stun = Math.max(0, a.stun - dt);
      a.delay -= dt;
      a.strike = Math.max(0, a.strike - 4.5 * dt);
      a.speed = 0;
      const cop = a.role === 'officer';
      if (a.hp <= 0) {
        a.fall = Math.min(1, a.fall + dt * 2.7);
        a.fallTime -= dt;
        if (cop && a.fallTime <= 0) {
          a.hp = 100;
          a.stun = 0.8;
        }
        continue;
      }
      if (a.fall > 0) a.fall = Math.max(0, a.fall - dt * 1.55);
      if (a.stun > 0 || a.fall > 0) continue;
      const d = dist(a, p);
      if (cop && !lvl) {
        const route = beats[i];
        if (!route) continue;
        const [x, z, u, v] = route;
        const end = a.path > 0 ? { x: x + u, z: z + v } : a.home;
        if (dist(a, end) < 0.24 || a.lastStep > 2) {
          a.path *= -1;
          a.lastStep = 0;
        }
        this.walk(a, end, 1.1, dt);
        a.lastStep = a.speed < 0.08 ? a.lastStep + dt : 0;
        a.guard = false;
        continue;
      }
      if (!cop && r.stage !== 1) {
        a.yaw = heading(a, p);
        continue;
      }
      const sight =
        d < (cop ? levelSight(lvl) : 24) && Math.abs(a.y - p.y) < 3 && clearView(this.w, a, p, this.cover);
      if (cop && sight) {
        nearest = Math.min(nearest, d);
        seen = true;
      }
      const to = sight ? p : cop ? known : a.home;
      if (!to || dist(a, to) > 62) continue;
      if (sight && d < 1.62 && !p.car) {
        a.yaw = heading(a, p);
        a.guard = a.delay > 0.37 && a.delay < 0.81;
        if (a.delay <= 0 && this.danger <= 0) {
          a.delay = cop ? 2.35 : 1.55;
          a.strike = 1;
          this.danger = 0.68;
          if (this.dodge < 0) {
            const guarded = this.block && Math.abs(turnBy(heading(p, a) - this.input.yaw)) < 1.4;
            protection(this.story, r, guarded ? 1 : this.cover ? 3 : cop ? 6 : 10);
            this.hurt = guarded ? 0.04 : 0.23;
            this.fx.knock(0.23);
          }
        }
      } else {
        a.guard = false;
        if (!sight && dist(a, to) < 1.2) a.yaw += 0.86 * dt;
        else if (!p.car || d > 3.6) this.walk(a, to, sight ? (cop ? 4.44 : 3.34) : 2.6, dt);
      }
    }
    return { seen, nearest };
  }
}
const levelSight = (n: number) => (n === 1 ? 17 : 23);
