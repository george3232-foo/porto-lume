import { platforms, routeName, canBoardAt, type Stop, type Service, platformPoint } from './services';
import type { StreetsWorld } from './spatial';
import type { Journey } from './journey';
import type { Player } from './player';
import type { Pose, Target } from './layout';
import type { createLife } from './life';

// The courier's ordinary pose stays at the last safe kerb. Saves made while
// travelling can be resumed there without restoring the entire traffic pool.
export class Passage {
  waiting = -1;
  aboard: Stop['line'] | null = null;
  requested = false;

  private departed = false;
  private direction = Math.PI / 2;
  private announced = -1;
  constructor(
    private w: StreetsWorld,
    private life: ReturnType<typeof createLife>,
    private player: Player,
    private story: Journey,
    private tell: (title: string, body: string) => void,
    private chime: () => void,
    private save: () => void,
  ) {}
  get fare() {
    return this.story.daily.pass ? 0 : 2;
  }
  get active() {
    return this.waiting >= 0 || this.aboard !== null;
  }
  get service(): Service | null {
    const line = this.aboard ?? platforms[this.waiting]?.line;
    return line ? this.life.service(line, this.story.clock) : null;
  }
  get target(): Target {
    if (!this.aboard) return this.player.target;
    const v = this.service!.vehicle;
    return {
      x: v.x,
      z: v.z,
      y: v.y,
      yaw: this.aboard === '03' ? this.direction : v.yaw,
      speed: Math.abs(v.speed),
      car: null,
    };
  }
  reset() {
    this.waiting = this.announced = -1;
    this.aboard = null;
    this.requested = this.departed = false;
  }
  private pickup() {
    if (!this.story.allowToggle || this.player.car || !this.player.hero.grounded || this.player.hero.y > 0.5)
      return -1;
    return platforms.findIndex((_, i) => canBoardAt(i, this.player.hero));
  }
  prompt() {
    if (this.waiting >= 0) return 'Cancel wait';
    if (this.aboard) {
      const s = this.service!;
      if (s.at >= 0 && s.doors >= 0.65) return 'Get off · ' + platforms[s.at].name;
      return this.requested ? 'Cancel stop' : 'Request stop';
    }
    const i = this.pickup();
    if (i < 0) return '';
    const stop = platforms[i],
      s = this.life.service(stop.line, this.story.clock);
    return (
      (s.at === i && s.doors >= 0.65 ? 'Board ' : 'Wait for ') +
      routeName(stop.line) +
      (this.fare ? ' · €2' : ' · Pass')
    );
  }
  info() {
    const s = this.service;
    if (!s) return null;
    const here = platforms[s.at],
      next = platforms[s.next];
    if (!this.aboard) {
      const stop = platforms[this.waiting];
      return {
        title: `${routeName(stop.line)} · ${stop.name}`,
        message: s.at === this.waiting ? 'Boarding…' : `Waiting · 10× speed. Service heading to ${next.name}.`,
      };
    }
    return {
      title: routeName(this.aboard) + '  ·  ' + (this.aboard === '03' ? 'Old Town' : 'Harbour loop'),
      message: here
        ? `${here.name}  ·  Next: ${next.name}`
        : `${this.requested ? 'Stopping at' : 'Next stop'} ${next.name}`,
    };
  }
  interact() {
    if (this.aboard) {
      const s = this.service!;
      if (s.at >= 0 && s.doors >= 0.65) this.alight(s.at);
      else {
        this.requested = !this.requested;
        this.chime();
      }
      return true;
    }
    if (this.waiting >= 0) {
      this.reset();
      return true;
    }
    const i = this.pickup();
    if (i < 0) return false;
    if (this.story.money < this.fare) {
      this.tell('Porto Lume Transit', 'A single ticket costs €2.');
      return true;
    }
    this.waiting = i;
    this.step();
    return true;
  }
  private landing(i: number): Pose | undefined {
    const p = platformPoint(i),
      side = p.z > 0 ? 1 : -1;
    for (const dz of [0, 0.42, 0.9])
      for (const dx of [0, -0.55, 0.55, -1.1, 1.1, -1.65, 1.65]) {
        const x = p.x + dx,
          z = p.z + side * dz,
          y = this.w.height(x, z);
        if (y > 0.02 && !this.w.blocked(x, z, 0.35, y)) return { x, y, z, yaw: side > 0 ? 0 : Math.PI };
      }
  }
  private alight(i: number) {
    const point = this.landing(i);
    if (!point) {
      this.requested = true;
      this.tell('Platform blocked', 'Staying aboard until the next clear stop.');
      return;
    }
    this.player.reset(point);
    this.reset();
    this.chime();
    this.save();
    this.tell(platforms[i].name, 'You’re back on foot.');
  }
  step() {
    if (!this.active) return;
    const s = this.service!;
    if (this.waiting >= 0) {
      if (this.pickup() !== this.waiting) {
        this.reset();
        return;
      }
      if (s.at !== this.waiting || s.doors < 0.65) return;
      const landing = this.landing(this.waiting);
      if (!landing) return;
      if (!this.story.pay(this.fare, 'Transit ticket')) {
        this.reset();
        return;
      }
      this.announced = this.waiting;
      this.aboard = platforms[this.waiting].line;
      this.waiting = -1;
      this.direction = s.next === 5 || s.at === 7 ? -Math.PI / 2 : Math.PI / 2;
      this.player.reset(landing);
      this.story.manual = null;
      this.chime();
      this.save();
      return;
    }
    if (s.at < 0) {
      this.announced = -1;
      this.departed = true;
      if (this.aboard === '03' && Math.abs(s.vehicle.speed) > 0.02)
        this.direction = (Math.sign(s.vehicle.speed) * Math.PI) / 2;
    }
    if (s.at < 0 || s.doors < 0.65 || this.announced === s.at) return;
    this.announced = s.at;
    this.chime();
    const landing = this.landing(s.at);
    if (this.requested && this.departed) {
      this.alight(s.at);
      return;
    }
    if (landing) {
      Object.assign(this.player.hero, landing);
      this.save();
    }
  }
}
