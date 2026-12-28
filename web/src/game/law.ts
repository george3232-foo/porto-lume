import { countryY, inCountry } from './country';
import { createBackup } from './backup';
import { Encounters, clearView } from './encounters';
import { assignments, clinic, desk, freight, incidentGoal, interaction, patient, wharf } from './incidents';
import { equipment, freshRecord, type Assignment, type Record5 } from './record';
import { Support, impound, syncResponders } from './support';
import { post } from './daily';
import { dist, type StreetsWorld } from './spatial';
import type { Car, Encounter, Spot, Target } from './layout';
import type { Goal, Journey } from './journey';
import type { createLife } from './life';
import type { Player } from './player';
import type { Input } from './controls';
import type { Soundscape } from './audio';
import type { Fighter, Unit } from './responseTypes';

const mark = ({ x, z }: Spot) => ({ x, z });
const cap = (n: number) => Math.min(n, Number.MAX_SAFE_INTEGER);
const response = [
  '',
  'Officers investigating',
  'Patrol dispatched',
  'Roadblock reported',
  'Air search under way',
  'Coastguard alerted',
];
export const arrestTime = 4.5;

// Only the fixed-step simulation can advance a pursuit, award a handoff or
// complete a dispatch. Menus and the two map scales read this same state.
export class Law {
  r = freshRecord();
  readonly backup: ReturnType<typeof createBackup>;
  readonly support: Support;
  readonly combat: Encounters;
  readonly units: Unit[] = [];
  readonly people: Fighter[] = [];
  readonly cars: Car[];
  visible = false;
  private trafficDelay = 0;
  private patrol: Unit = { kind: 'patrol', active: false, beacon: true, x: 0, y: 0, z: 0, speed: 0, yaw: 0 };

  constructor(
    private w: StreetsWorld,
    private s: Journey,
    private player: Player,
    private life: ReturnType<typeof createLife>,
    input: Input,
    private fx: Soundscape,
    private save: () => void,
  ) {
    s.law = this;
    this.cars = w.parked;
    this.backup = createBackup(w);
    this.support = new Support(w, s);
    this.combat = new Encounters(w, input, fx, player, s);
    this.reset();
  }
  get allowed() {
    return !this.s.active && (!this.s.daily.shift || this.s.wanted > 0);
  }
  get name() {
    return this.r.active ? assignments[this.r.active].name : '';
  }
  get fee() {
    return Math.min(this.s.money, 30 * this.s.wanted);
  }
  get radius() {
    return this.s.wanted ? 13 + this.s.wanted * 6 : 0;
  }
  get nextStar() {
    return 4 + this.s.wanted;
  }
  get canRecover() {
    return !this.s.wanted && !this.r.active && !this.player.car?.burning;
  }
  get siren() {
    let near = Infinity;
    for (const u of this.units)
      if (u.active && u.beacon && u.kind !== 'barrier') near = Math.min(near, dist(u, this.player.target));
    return near;
  }
  goal(p: Target): Goal | null {
    if (!this.allowed) return null;
    const s = this.s,
      r = this.r,
      incident = incidentGoal(r, p, s.wanted);
    if (!s.wanted) return incident;
    if (incident && r.active === 'seal' && r.stage < 4) return incident;
    return {
      point: null,
      radius: 0,
      task:
        r.capture > 0
          ? 'Move away or surrender in Dispatch.'
          : this.visible
            ? 'Break their line of sight. Use buildings for cover.'
            : `Stay hidden · Next star clears in ${Math.ceil(this.nextStar - r.search)}s`,
    };
  }
  snapshot() {
    this.cars.forEach((c, i) => {
      this.r.damage[i] = c.damage ?? 0;
      this.r.burning[i] = !!c.burning;
    });
    return structuredClone(this.r);
  }
  reset(record?: Record5) {
    const r = (this.r = record ? structuredClone(record) : freshRecord());
    this.visible = false;
    this.trafficDelay = 0;
    this.units.length = this.people.length = this.w.responders.length = 0;
    this.backup.reset();
    this.combat.reset();
    this.combat.crew(r.active === 'ledger' && r.stage < 2);
    if (this.allowed && this.s.wanted) {
      r.known ??= mark(this.player.target);
      r.vehicle = this.player.car?.id ?? r.vehicle;
    }
    this.w.player = this.player.target;
    this.support.reset(r);
    this.sync();
  }
  private sync() {
    this.units.length = this.people.length = 0;
    this.units.push(...this.backup.units, ...this.support.rescue.units);
    // The primary patrol is already solid in life.traffic.
    syncResponders(this.w, this.units);
    const car = this.life.traffic.find((c) => c.police);
    if (car) {
      Object.assign(this.patrol, car, { active: true });
      this.units.push(this.patrol);
    }
    this.people.push(...this.combat.people, ...this.support.people);
  }
  private say(title: string, body: string) {
    this.s.say({ title, body });
  }
  start(id: Assignment) {
    if (
      !Object.hasOwn(assignments, id) ||
      !this.allowed ||
      !this.s.allowToggle ||
      this.player.busy ||
      this.r.active
    )
      return false;
    const r = this.r;
    if (id === 'aid' && this.support.rescue.busy('ambulance')) {
      this.say('Signal 112', 'Let the current ambulance finish first.');
      return false;
    }
    this.s.manual = null;
    r.active = id;
    r.stage = 0;
    this.combat.crew(id === 'ledger');
    this.say(this.name, assignments[id].description);
    this.save();
    return true;
  }
  private end() {
    this.r.active = null;
    this.r.stage = 0;
    this.combat.crew(false);
    this.combat.holster();
  }
  cancel() {
    if (!this.r.active) return;
    this.end();
    this.say(
      'Assignment cancelled',
      this.s.wanted ? 'The police are still searching.' : 'Dispatch has more work when you’re ready.',
    );
    this.save();
  }
  private finish() {
    if (!this.r.active || this.s.wanted) return;
    const job = assignments[this.r.active];
    if (!post(this.s, job.pay, job.name)) {
      this.say('Wallet full', 'Make room for your payment.');
      return;
    }
    this.r.wins = cap(this.r.wins + 1);
    this.end();
    this.say(job.name + ' · +€' + job.pay, 'Paid in full. Find the receipt in Wallet.');
  }
  prompt(p: Target) {
    return interaction(this.r, p, this.s.wanted);
  }
  interact(p: Target) {
    if (!this.prompt(p)) return false;
    const r = this.r,
      s = this.s;
    if (dist(p, desk) < 2.1 && r.held.length) {
      const amount = Math.min(15 * r.held.length, s.money);
      s.pay(amount, 'Vehicle release');
      r.held.length = 0;
      this.say('Released · €' + amount, 'Collect your vehicle in the police forecourt.');
    } else if (dist(p, clinic) < 1.9) {
      const bill = s.health === 100 ? 0 : Math.min(s.money, 10);
      s.pay(bill, 'Clinic');
      s.health = 100;
      this.say('Pronto Soccorso', 'Health restored · €' + bill);
    } else if (r.active === 'ledger' && r.stage < 2) {
      r.stage = 2;
      this.combat.crew(false);
      this.combat.holster();
      this.say('A quiet agreement', 'They returned the ledger. Take it to the police desk.');
    } else if (r.active === 'aid' && !r.stage) {
      if (!this.support.ask(r, 'ambulance', patient)) {
        this.say('Line busy', 'Wait a moment, then call again.');
        return true;
      }
      r.stage = 1;
      this.say('Signal 112', 'The ambulance is on its way. Stay with the worker.');
    } else if (r.active === 'seal' && !r.stage) {
      r.stage = 1;
      this.alert(1, p, 'The case has a tracker. Reach the three checkpoints by vehicle.');
    } else this.finish();
    this.save();
    return true;
  }
  unavailable(c: Car) {
    if (this.r.held.includes(c.id)) return 'Impounded · Visit the police desk.';
    if (c.burning) return 'Engine fire · Step away.';
    if (c.damage === 100) return 'Disabled · Call recovery in Dispatch.';
    return '';
  }
  buy(kind: 'armour' | 'ammo') {
    const r = this.r;
    if (this.s.wanted) return 'Lose the police first.';
    if (kind === 'armour') {
      if (r.armour === 100) return 'Armour already full.';
      if (!this.s.pay(35, 'Body armour')) return 'You need €35.';
      r.armour = 100;
    } else {
      if (equipment.every((e, i) => r.spare[i] === e.reserve && r.ammo[i] === e.size))
        return 'Already fully stocked.';
      if (!this.s.pay(24, 'Equipment refill')) return 'You need €24.';
      r.ammo = equipment.map((e) => e.size);
      r.spare = equipment.map((e) => e.reserve);
    }
    this.save();
    return kind === 'armour' ? 'Armour restored · €35' : 'All equipment refilled · €24';
  }
  call(kind: 'ambulance' | 'tow') {
    const p = this.player.target,
      r = this.r;
    if (this.s.wanted) return 'Wait until the search ends.';
    if (this.support.rescue.busy(kind)) return 'Crew already dispatched.';
    if (kind === 'ambulance') {
      if (r.active === 'aid') return 'Use the action button beside the worker.';
      if (this.s.health === 100) return 'You’re already at full health.';
      if (p.car || (p.y > 1.2 + (inCountry(p.x, p.z) ? countryY(p.x, p.z) : 0) && p.z > -610))
        return 'Call on foot near a street.';
      if (!this.support.ask(r, kind, p)) return 'Move closer to a clear road and try again.';
    } else {
      const c =
        p.car ??
        this.cars.filter((q) => q.damage && !r.held.includes(q.id)).sort((a, b) => dist(a, p) - dist(b, p))[0];
      if (!c?.damage) return 'No damaged vehicle available.';
      if (c.burning) return 'Firefighters must finish first.';
      if (Math.abs(c.speed) > 1) return 'Bring the vehicle to a stop.';
      if (!this.support.ask(r, kind, c, c.id)) return 'No clear access. Try again in a moment.';
    }
    this.save();
    return kind === 'ambulance'
      ? 'Ambulance sent. Stay near the pickup.'
      : 'Recovery requested. Leave the vehicle for delivery to Garage Vela.';
  }
  caseAlarm(level: number, p: Target) {
    this.alert(level, p, 'The deed case was reported missing. Break sight before the next handoff.');
  }
  private alert(level: number, p: Target, reason: string) {
    const s = this.s,
      r = this.r;
    if (!this.allowed) return;
    const before = s.wanted;
    s.wanted = Math.max(before, Math.min(level, 5));
    s.manual = null;
    if (p.car) this.r.vehicle = p.car.id;
    r.known = mark(p);
    r.search = 0;
    if (s.wanted > before) {
      this.fx.note(725, 0.11, 0.085, 965);
      this.say(response[s.wanted], reason);
      this.save();
    }
  }
  private witnesses(p: Target) {
    let witnessed = false;
    this.life.street.update(this.s.clock, p);
    for (const crowd of [
      this.life.residents,
      this.life.locals.people,
      this.life.plazas.people,
      this.life.street.people,
    ])
      for (const a of crowd) {
        if (dist(a, p) > 22 || Math.abs(a.y - p.y) > 3 || !clearView(this.w, a, p)) continue;
        a.alarm = 1.85;
        witnessed = true;
      }
    return (
      witnessed ||
      this.visible ||
      this.combat.officers.some((a) => a.hp > 0 && dist(a, p) < 25 && clearView(this.w, a, p))
    );
  }
  private clear() {
    this.r.search = this.r.capture = this.r.pursuit = 0;
    this.r.known = null;
    this.r.vehicle = -1;
    this.visible = false;
    this.s.wanted = 0;
    this.backup.reset();
    this.life.standDown();
    this.sync();
  }
  private process(arrest: boolean) {
    const r = this.r,
      s = this.s;
    const held = this.cars.find((c) => c.id === (this.player.car?.id ?? this.r.vehicle));
    const amount = arrest ? this.fee : Math.min(s.money, 18);
    const at = arrest ? desk : clinic;
    if (this.player.car) this.player.car.speed = 0;
    this.player.reset({ ...at, y: this.w.height(at.x, at.z), yaw: arrest ? 0 : Math.PI });
    s.campaign?.recover();
    if (s.active) s.retry('Try again');
    const wasWanted = s.wanted > 0;
    this.end();
    this.clear();
    this.combat.reset();
    s.health = 100;
    s.manual = null;
    s.collisionDelay = 2;
    let impounded = false;
    if (arrest || wasWanted) {
      const fine = arrest ? amount : Math.min(s.money - amount, 30);
      r.arrests = cap(r.arrests + 1);
      r.fines = cap(r.fines + fine);
      s.pay(fine, 'Police fine');
      if (held && !held.burning && !r.calls.some((c) => c?.car === held.id) && impound(this.w, held)) {
        r.held.push(held.id);
        impounded = true;
      }
    }
    if (!arrest) s.pay(amount, 'Emergency treatment');
    this.say(
      arrest ? `Processed · €${amount} fine` : `Pronto Soccorso · €${amount}`,
      impounded
        ? 'Vehicle impounded. Collect it at the police desk.'
        : arrest
          ? 'Released at the Commissariato.'
          : 'Health restored. The clinic exit faces north.',
    );
    this.trafficDelay = 2;
    this.sync();
    this.save();
  }
  surrender() {
    if (this.s.wanted && !this.s.active) this.process(true);
  }
  private search(dt: number, p: Target, enc: Encounter, seen: boolean, nearest: number) {
    const s = this.s,
      r = this.r;
    r.pursuit += dt;
    r.known ??= mark(p);
    const observed = seen || enc.seen;
    const reported = this.backup.step(dt, p, s.wanted, observed ? p : r.known, observed);
    this.visible = observed || reported;
    if (this.visible) {
      r.known = mark(p);
      r.search = 0;
      if (p.car) this.r.vehicle = p.car.id;
    } else r.search += dt;
    const close = nearest < (p.car ? 4 : 2.3) || (enc.seen && enc.copDistance < (p.car ? 6 : 4));
    r.capture = close && Math.abs(p.speed) < 1 ? r.capture + dt : 0;
    if (r.capture >= arrestTime) {
      this.process(true);
      return;
    }
    if (r.search >= this.nextStar) {
      r.search = 0;
      if (!--s.wanted) {
        this.clear();
        r.escapes = cap(r.escapes + 1);
        this.say('In the clear', 'The search has been called off.');
      } else
        this.say(
          'Search narrowing',
          `Keep out of sight · ${s.wanted} ${s.wanted === 1 ? 'star' : 'stars'} left.`,
        );
      this.save();
    }
  }
  step(dt: number, p: Target, enc: Encounter, impact: number, riding = false) {
    const r = this.r,
      s = this.s,
      c = this.combat;
    this.w.player = p;
    this.support.step(dt, r, p, Math.max(impact, enc.impact), this.save, riding);
    if (!s.health) {
      this.process(false);
      return;
    }
    if (riding || !this.allowed) c.holster();
    this.trafficDelay -= dt;
    if (this.allowed && !riding) {
      if (!p.car && r.active === 'ledger' && !r.stage && dist(p, wharf) < 7) {
        r.stage = 1;
        for (const rival of c.rivals) rival.delay = 3.6;
        this.say('Two against one', 'Approach the marker to negotiate, or equip gear and face them.');
        this.save();
      }
      if (r.active === 'seal' && r.stage > 0 && r.stage < 4 && p.car && dist(p, freight[r.stage]) < 7.8) {
        r.stage++;
        this.alert(
          r.stage === 4 ? 5 : r.stage,
          p,
          `Checkpoint ${r.stage - 1} / 3 · ${r.stage === 4 ? 'Break contact before delivery.' : 'Keep moving.'}`,
        );
        this.save();
      }
      if (this.trafficDelay <= 0 && p.car && (enc.impact > 8 || (enc.nearMiss && Math.abs(p.speed) > 11.5))) {
        this.trafficDelay = 4;
        if (enc.impact > 8 || this.witnesses(p)) this.alert(s.wanted + 1, p, 'Dangerous driving reported.');
      }
    }
    const onFoot = c.step(dt, r, p, (a, gun) => {
      const witnessed = this.witnesses(p);
      if (a?.role === 'officer' || (gun && witnessed))
        this.alert(
          s.wanted + 1,
          p,
          a?.role === 'officer' ? 'Officer attacked.' : 'Shots reported by a witness.',
        );
    });
    if (!s.health) {
      this.process(false);
      return;
    }
    if (r.active === 'ledger' && r.stage < 2 && c.rivals.length && c.rivals.every((a) => !a.hp)) {
      r.stage = 2;
      this.say('Ledger recovered', 'Take it to the police desk.');
      this.save();
    }
    if (r.active === 'ledger' && r.stage === 2 && c.rivals.length && dist(p, wharf) > 32) c.crew(false);
    if (this.allowed && s.wanted) this.search(dt, p, enc, onFoot.seen, onFoot.nearest);
    this.sync();
  }
}
