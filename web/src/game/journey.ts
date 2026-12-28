import { activityAt, nearby, venues, type Recreation } from './recreation';
import type { Campaign } from './campaign';
import { approachText, berthAt, boarding, type Operators } from './operators';
import { berths } from './fleetTypes';
import type { Outing } from './outing';
import { countryStops, countryY } from './country';
import { club } from './skyState';
import type { AfterDark } from './afterDark';
import type { Law } from './law';
import { newDay, post } from './daily';
import { offers, nextShift, workAction, workGoal } from './work';
import { locations, serviceAt } from './venues';
import { canBoardAt, platformIndex, platforms, routeName } from './services';
import { PARK, PLACES, type Car, type Encounter, type Spot, type Target } from './layout';
import { dist, clamp } from './spatial';

export const missionNames = [
  'Welcome to Porto Lume',
  'The Red Machine',
  'Special Delivery',
  'Midnight Run',
  'Trouble on Via Marina',
];
const RACE_TIME = 165;
const rewards = [75, 160, 290, 440, 650];
const circuit: Spot[] = [
  [-80, 1.7],
  [-134, 1.7],
  [-134, -96],
  [-80, -96],
  [-80, -146],
  [32, -146],
  [32, -96],
  [82, -96],
  [82, 1.7],
  [-32, 1.7],
  [-80, 1.7],
].map(([x, z]) => ({ x, z }));
export type Card = { title: string; body: string };
export type Goal = { point: Spot | null; task: string; radius: number; kerbDepth?: number };
export const cash = (n: number) => '€' + Math.round(n).toLocaleString('en-GB');
export const duration = (t: number) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
export class Journey {
  law?: Law;
  after?: AfterDark;
  outing?: Outing;
  operators?: Operators;
  campaign?: Campaign;
  recreation?: Recreation;
  closestCar(p: Target) {
    const available = this.cars.filter((c) => !this.law?.unavailable(c));
    return available.sort((a, b) => dist(a, p) - dist(b, p))[0] ?? null;
  }
  daily = newDay();
  chapter = 0;
  part = 0;
  money = 120;
  health = 100;
  seconds = 0;
  clock = 0;
  wanted = 0;
  hidden = 0;
  escape = 0;
  best = 0;
  free = false;
  night = false;
  delivering = false;
  manual: Spot | null = null;
  collisionDelay = 0;
  private arrest = 0;
  constructor(
    private cars: Car[],
    readonly say: (msg: Card) => void,
    private save: () => void,
  ) {}
  get active() {
    return !this.free && this.chapter < missionNames.length;
  }
  get name() {
    if (this.campaign?.active) return this.campaign.title;
    if (this.operators?.active) return berths[this.operators.active.id].job;
    if (this.law?.name) return this.law.name;
    if (this.outing?.r.active) return 'Postcards from Porto Lume';
    if (this.daily.shift) return offers[this.daily.shift.job].name;
    return this.active
      ? missionNames[this.chapter]
      : this.chapter === 5
        ? 'The First Streets · Complete'
        : 'Free roam';
  }
  get timer() {
    if (this.campaign?.r.remaining) return duration(Math.ceil(this.campaign.r.remaining));
    return this.seconds > 0 ? duration(Math.ceil(this.seconds)) : '';
  }
  get sprint() {
    return this.chapter === 3 && this.part > 0 && this.active;
  }
  get allowToggle() {
    return (
      !this.recreation?.round &&
      !this.campaign?.active &&
      !this.operators?.active &&
      !this.outing?.r.active &&
      !this.law?.r.active &&
      !this.wanted &&
      !this.sprint &&
      !this.delivering &&
      !this.daily.shift
    );
  }
  get lost() {
    return Math.max(0, Math.ceil(6 - this.hidden));
  }
  goal(p: Target): Goal {
    const go = (point: Spot | null, task: string, radius = 3) => ({ point, task, radius });
    if (this.operators?.active) {
      const { point, task } = this.operators.active.status();
      return go(point, task, 0);
    }
    const assignment = this.law?.goal(p);
    if (assignment) return assignment;
    if (this.campaign?.active && !this.wanted) return this.campaign.goal(p);
    if (this.outing?.r.active && !this.wanted) return this.outing.goal();
    if (this.manual && !this.wanted) {
      const activity = activityAt(this.manual);
      if (activity) return go(this.manual, venues[activity].hint, 1.27);
      const berth = berthAt(this.manual);
      if (berth) return go(this.manual, approachText(berth, p), 1.68);
      const landmark = countryStops.find((v) => dist(v.p, this.manual!) < 0.1);
      if (landmark) return go(this.manual, landmark.name + ' · Approach on foot', 1.95);
      if (dist(this.manual, club) < 0.1)
        return go(this.manual, 'Club Miraggio · Enter from the north on foot.', 1.85);
      const place = serviceAt(this.manual);
      if (place) return go(this.manual, locations[place].name + ' · Walk in through the south door.', 1.6);
      const stop = platforms[platformIndex(this.manual)];
      if (stop) return go(this.manual, `${routeName(stop.line)} · ${stop.name} · Board on foot`, 1.85);
      return go(this.manual, 'Follow your waypoint · M to clear', 5);
    }
    if (this.wanted)
      return go(
        null,
        this.hidden > 0.18
          ? `Keep out of sight · ${this.lost}s`
          : 'Lose the patrol. Break their line of sight.',
      );
    if (this.daily.shift) return workGoal(this.daily.shift, p, this.cars);
    if (!this.active)
      return go(null, this.after?.tip(p) || 'Phone · Story for the campaign, Play for activities.');
    const car = this.cars[0],
      truck = this.cars[2];
    switch (this.chapter) {
      case 0:
        if (this.part) return go({ x: 52, z: -25.05 }, 'Climb the Casa Limone stairs and enter room 12.', 1.48);
        if (p.y > 0.5 && p.z < -3.32 && p.z > -15 && p.x < 4 && p.x > -8)
          return go(
            { x: 2.48, z: -3.35 },
            p.z < -10.56
              ? 'Turn right at the arrow and walk down the steps.'
              : 'Cross Via Marina towards the bakery.',
            1.28,
          );
        return go(
          PLACES.home,
          p.car ? 'Park near the bakery and walk to your room.' : 'Find the bakery on Via Forno.',
          4.25,
        );
      case 1:
        return p.car === car
          ? go({ x: -54, z: -17.7 }, 'Drive the R:TN to the garage and stop inside.', 4.4)
          : go(car, 'Collect your red R:TN on Via Marina.');
      case 2:
        return p.car !== truck
          ? go(truck, 'Get in the blue and yellow Relay truck.')
          : this.part < 2
            ? go(PLACES.fuel, 'Take the parcel to the service station. Stop at the pumps.', 8)
            : go({ x: 32, z: -46 }, 'Finish the express run at Piazza Nuova.', 8);
      case 3:
        return !p.car
          ? go(this.sprint ? car : this.cars[1], 'Choose a vehicle for the midnight time trial.')
          : go(
              circuit[this.part],
              this.sprint
                ? `Race through gate ${this.part} of ${circuit.length - 1}.`
                : 'Drive to the start on Via Marina.',
              this.sprint ? 9 : 6,
            );
      case 4:
        return !this.part
          ? go({ x: 108, z: -46 }, 'Take a vehicle past the police station.', 8)
          : go(PLACES.pier, 'Meet the courier on the pier, on foot.', 5);
    }
    return go(null, '');
  }
  private complete() {
    const i = this.chapter;
    post(this, rewards[i], missionNames[i]);
    this.chapter++;
    this.part = 0;
    this.seconds = 0;
    this.delivering = false;
    this.night = this.chapter === 3;
    this.manual = null;
    const note = [
      'The mechanic left a red hatchback for you.',
      'A parcel is waiting in the Relay.',
      'The night race is on. Bring any vehicle.',
      'Meet the dock crew’s contact.',
      'Alba has a case for you. Open Story on your phone or press Z.',
    ][i];
    this.say({ title: `${missionNames[i]} · +${cash(rewards[i])}`, body: note });
    this.save();
  }
  retry(reason: string) {
    this.part = 0;
    this.seconds = this.wanted = this.hidden = this.escape = this.arrest = 0;
    this.health = 100;
    this.delivering = false;
    this.manual = null;
    this.night = this.active && this.chapter === 3;
    this.say({ title: reason, body: 'Your progress and vehicles are safe. Try again when ready.' });
  }
  toggle() {
    if (!this.allowToggle || this.chapter >= 5) return;
    this.free = !this.free;
    this.manual = null;
    this.night = this.active && this.chapter === 3;
    this.say({
      title: this.name,
      body: this.free
        ? 'Explore freely. Resume the story from the pause menu.'
        : 'Your story route is back on the map.',
    });
    this.save();
  }
  chase() {
    this.wanted = 2;
    this.arrest = this.hidden = this.escape = 0;
    this.manual = null;
    this.say({ title: 'Patrol alerted', body: 'Turn off the boulevard. Stay out of sight for six seconds.' });
  }
  pay(n: number, label = 'Purchase') {
    return n >= 0 && post(this, -n, label);
  }
  enlist(job: number) {
    if (!this.allowToggle || this.active || !Number.isInteger(job) || !offers[job]) return false;
    this.daily.shift = { job, leg: 0 };
    this.manual = null;
    this.say({ title: offers[job].employer, body: offers[job].brief });
    this.save();
    return true;
  }
  leaveShift() {
    if (!this.daily.shift) return;
    this.daily.shift = null;
    this.say({ title: 'Shift cancelled', body: 'Pick another contract from Jobs when you’re ready.' });
    this.save();
  }
  workPrompt(p: Target) {
    const s = this.daily.shift;
    return s && !this.wanted ? workAction(s, p) : '';
  }
  handoff(p: Target) {
    const d = this.daily,
      shift = d.shift;
    if (!shift || !this.workPrompt(p)) return false;
    const job = offers[shift.job],
      pay = job.pay + (this.campaign?.bonus(shift.job) ?? 0),
      next = nextShift(shift);
    if (next) {
      d.shift = next;
      this.say({ title: job.employer, body: workGoal(next, p, this.cars).task });
    } else {
      if (
        !Number.isSafeInteger(d.earnings + pay) ||
        !Number.isSafeInteger(d.completed + 1) ||
        !post(this, pay, job.name)
      )
        return false;
      d.completed++;
      d.earnings += pay;
      d.shift = null;
      this.say({
        title: job.name + ' · +' + cash(pay),
        body: 'Paid in full. Your receipt is in Wallet.',
      });
    }
    this.save();
    return true;
  }
  step(dt: number, p: Target, enc: Encounter, impact: number) {
    this.clock += dt;
    this.campaign?.step(dt, p);
    this.collisionDelay -= dt;
    if (this.collisionDelay <= 0 && (impact > 5.4 || enc.impact > 5.4)) {
      this.health = clamp(this.health - Math.round(Math.max(impact, enc.impact) * 1.15), 0, 100);
      this.collisionDelay = 1.2;
      if (!this.law && !this.active && !this.wanted && enc.impact > 10) this.chase();
    }
    if (this.law && (this.health <= 0 || (this.wanted && !this.active))) return '';
    if (this.health <= 0) return 'Back from the clinic';
    if (this.wanted) {
      this.escape += dt;
      this.hidden = enc.seen || enc.copDistance < 12 || this.escape < 4 ? 0 : this.hidden + dt;
      this.arrest = enc.copDistance < 4.8 && Math.abs(p.speed) < 1 ? this.arrest + dt : 0;
      if (this.arrest > 6) return 'Detained by the patrol';
      if (this.hidden >= 6) {
        this.wanted = this.hidden = this.arrest = 0;
        this.say({
          title: 'In the clear',
          body: this.active
            ? 'The courier is waiting on the sea wall.'
            : 'The patrol has called off the search.',
        });
        this.save();
      }
      return '';
    }
    const platform = platformIndex(this.manual);
    const service = this.manual && serviceAt(this.manual);
    const miraggio = this.manual && dist(this.manual, club) < 0.1;
    const berth = berthAt(this.manual);
    const activity = this.manual && activityAt(this.manual);
    const visit = this.manual && countryStops.find((d) => dist(this.manual!, d.p) < 0.1);
    if (
      this.manual &&
      (activity
        ? nearby(p) === activity
        : berth
          ? boarding(p) === berth
          : visit
            ? !p.car && dist(p, visit.p) < 1.95 && Math.abs(p.y - countryY(p.x, p.z)) < 0.55
            : service || miraggio
              ? !p.car && p.y < 0.5 && dist(p, this.manual) < 1.6
              : platform < 0
                ? dist(p, this.manual) < 4.5
                : !p.car && canBoardAt(platform, p))
    ) {
      this.manual = null;
      if (activity) this.say({ title: venues[activity].name, body: 'Use the gold action button to play.' });
      else if (berth)
        this.say({
          title: berths[berth].name,
          body: 'Use the action button to begin. Open Fleet for controls.',
        });
      else if (visit)
        this.say({ title: visit.name, body: visit.district + ' · Collect a stamp on a Postcards outing.' });
      else if (service)
        this.say({ title: locations[service].name, body: 'Use the action button to look around.' });
      else if (!miraggio && platform < 0)
        this.say({ title: 'Waypoint reached', body: 'Choose a new destination on the map.' });
    }
    if (!this.active) return '';
    if (this.seconds > 0) {
      this.seconds -= dt;
      if (this.seconds <= 0) {
        this.retry('Time is up');
        return '';
      }
    }
    const { point, radius } = this.goal(p);
    if (this.manual) return '';
    const arrived = point && dist(p, point) < radius;
    switch (this.chapter) {
      case 0:
        if (this.part && p.z < -24.26 && p.z > -36 && p.x >= 50 && p.x <= 64 && !p.car && p.y > 3.3)
          this.complete();
        else if (!this.part && !p.car && dist(p, PLACES.home) < 4.25) {
          this.part = 1;
          this.save();
        }
        break;
      case 1:
        if (p.car?.id === 0 && arrived && Math.abs(p.speed) < 1.8) this.complete();
        break;
      case 2:
        if (p.car?.id !== 2) break;
        if (this.part === 0) {
          this.part = 1;
          this.seconds = 100;
          this.delivering = true;
          this.say({ title: 'Express cargo · 1:40', body: 'Bring the truck to a stop at the pumps.' });
          this.save();
        } else if (arrived && this.part === 1 && Math.abs(p.speed) < 2) {
          this.part = 2;
          this.say({ title: 'Parcel loaded', body: 'Finish at Piazza Nuova before the timer runs out.' });
          this.save();
        } else if (arrived && this.part === 2) this.complete();
        break;
      case 3:
        if (arrived && p.car) {
          if (!this.part) {
            this.seconds = RACE_TIME;
            this.say({
              title: 'Midnight Run · Go!',
              body: 'Pass through all ten gates. Follow the gold line.',
            });
          }
          if (++this.part === circuit.length) {
            const result = RACE_TIME - this.seconds;
            this.best = this.best ? Math.min(this.best, result) : result;
            this.complete();
          } else this.save();
        }
        break;
      case 4:
        if (!this.part && arrived && p.car) {
          this.part = 1;
          this.chase();
          this.save();
        } else if (this.part && arrived && !p.car) this.complete();
        break;
    }
    return '';
  }
  snapshot() {
    const { chapter, part, money, health, seconds, clock, wanted, best, free, night, manual } = this;
    return { chapter, part, money, health, seconds, clock, wanted, best, free, night, manual };
  }
  restore(o: ReturnType<Journey['snapshot']>) {
    Object.assign(this, o);
    this.delivering = this.chapter === 2 && this.part > 0;
    this.arrest = this.hidden = this.escape = this.collisionDelay = 0;
  }
}

export function carSpawn(car: Car) {
  return PARK.find((v) => v.id === car.id)!;
}
