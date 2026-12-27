import type { Journey, Goal } from './journey';
import type { Target } from './layout';
import { dist } from './spatial';
import { countryY } from './country';
import { post } from './daily';
import {
  beat,
  blankCampaign,
  chapterOf,
  chapters,
  choices,
  crewPlan,
  fees,
  finish,
  lastSteps,
  racing,
  resolutions,
  type CampaignRecord,
} from './plot';

const limit = 90;
const decisions = [
  [12, 'dock'],
  [14, 'witness'],
  [16, 'crew'],
  [22, 'verdict'],
] as const;
export function validCampaign(v: unknown): v is CampaignRecord {
  if (!v || typeof v !== 'object' || Object.getPrototypeOf(v) !== Object.prototype) return false;
  const r = v as CampaignRecord,
    keys = Object.keys(blankCampaign());
  if (
    Reflect.ownKeys(v).length !== keys.length ||
    !keys.every((k) => Object.prototype.propertyIsEnumerable.call(v, k))
  )
    return false;
  if (
    typeof r.active !== 'boolean' ||
    !Number.isInteger(r.step) ||
    r.step < 0 ||
    r.step > finish ||
    !Number.isInteger(r.endings) ||
    r.endings < 0 ||
    r.endings > 15
  )
    return false;
  if (
    !Number.isInteger(r.mandate) ||
    (r.endings === 0 ? r.mandate !== -1 : r.mandate < 0 || r.mandate > 3 || !(r.endings & (1 << r.mandate)))
  )
    return false;
  if (
    racing(r.step)
      ? !r.active || !Number.isFinite(r.remaining) || r.remaining <= 0 || r.remaining > limit
      : r.remaining !== 0
  )
    return false;
  // Reconstruct the options in the order in which the player saw them. A
  // later bonus cannot retroactively create trust for the crew decision.
  const prior = blankCampaign();
  for (const [step, key] of decisions) {
    prior.step = step;
    if (r.step <= step) {
      if (r[key] !== -1) return false;
      continue;
    }
    if (!choices(prior).some((c) => c.enabled && c.id === r[key])) return false;
    prior[key] = r[key];
  }
  return r.step !== finish || (!r.active && r.mandate === r.verdict);
}

export class Campaign {
  r = blankCampaign();
  private strips: number[] = [];
  constructor(
    private s: Journey,
    private save: () => void,
  ) {
    s.campaign = this;
  }
  reset(data?: CampaignRecord) {
    this.r = data ? { ...data } : blankCampaign();
    this.strips = [];
  }
  get active() {
    return this.r.active;
  }
  get complete() {
    return this.r.step === finish;
  }
  get chapter() {
    return chapterOf(this.r.step);
  }
  get title() {
    return this.complete ? resolutions[this.r.mandate].title : chapters[this.chapter];
  }
  get current() {
    return beat(this.r);
  }
  get stamps(): readonly number[] {
    return this.strips;
  }
  get canStart() {
    return !this.active && this.s.allowToggle && !this.s.after?.mix && this.s.health > 0;
  }
  bonus(job: number) {
    return resolutions[this.r.mandate]?.job === job ? 50 : 0;
  }
  start(replay = false) {
    if (!this.canStart || this.complete !== replay) return false;
    const s = this.s;
    if (s.active) {
      s.free = true;
      s.night = false;
    }
    if (replay) {
      const { endings, mandate } = this.r;
      this.reset({ ...blankCampaign(), endings, mandate });
    }
    s.manual = null;
    this.r.active = true;
    s.say({ title: this.title, body: this.current.task });
    this.save();
    return true;
  }
  suspend() {
    if (!this.active || this.s.wanted) return false;
    if (racing(this.r.step)) this.restartRace();
    this.strips = [];
    this.r.active = false;
    this.save();
    return true;
  }
  private restartRace() {
    this.r.step = 5;
    this.r.remaining = 0;
  }
  recover() {
    if (!this.active) return;
    this.strips = [];
    const r = this.r;
    if (racing(r.step)) this.restartRace();
    if (r.step === 12) r.step = 11;
    if (r.step >= 19 && r.step <= 21) r.step = 18;
  }
  goal(p: Target): Goal {
    const b = this.current,
      foot = b.mode === 'foot';
    if (!foot && !p.car)
      return { point: this.s.closestCar(p), task: 'Get in any road vehicle · ' + b.task, radius: 3 };
    return {
      point: b.point,
      radius: foot ? 1.65 : b.mode === 'park' ? 5.2 : 8,
      task: foot && p.car ? 'Park, then walk · ' + b.task : b.mode === 'park' ? 'Stop · ' + b.task : b.task,
    };
  }
  private arrived(p: Target) {
    if (!this.active || this.s.wanted || !this.s.health) return false;
    const b = this.current;
    if ((b.mode === 'foot') === !!p.car || Math.abs(p.y - countryY(b.point.x, b.point.z)) > 0.66) return false;
    if (b.mode === 'park' && Math.abs(p.speed) > 0.85) return false;
    return dist(p, b.point) < this.goal(p).radius;
  }
  canAct(p: Target) {
    return this.arrived(p) && this.current.mode !== 'gate';
  }
  // A failed sequence clears only the unfinished puzzle. No partial signature
  // leaves this screen, so reloading cannot bypass a chase or create a fee.
  act(p: Target, pick = -1, strip?: number): 'ok' | 'blocked' | 'more' | 'wrong' | 'full' {
    if (!this.canAct(p)) return 'blocked';
    const puzzle = this.current.puzzle;
    const options = choices(this.r);
    if (options.length ? !options.some((c) => c.enabled && c.id === pick) : pick !== -1) return 'blocked';
    if (puzzle) {
      if (strip === undefined || !puzzle.includes(strip)) return 'blocked';
      if (strip !== this.strips.length + 1) {
        this.strips = [];
        return 'wrong';
      }
      this.strips.push(strip);
      if (this.strips.length < puzzle.length) return 'more';
      this.strips = [];
    } else if (strip !== undefined) return 'blocked';
    return this.advance(p, pick) ? 'ok' : 'full';
  }
  step(dt: number, p: Target) {
    if (!this.active) return;
    if (racing(this.r.step)) {
      this.r.remaining -= dt;
      if (this.r.remaining <= 0) {
        this.restartRace();
        this.s.say({ title: 'Out of time', body: 'Return to the start for another run.' });
        this.save();
        return;
      }
    }
    if (this.current.mode === 'gate' && this.arrived(p)) this.advance(p, -1);
  }
  private advance(p: Target, pick: number) {
    const r = this.r,
      s = this.s,
      step = r.step,
      index = lastSteps.indexOf(step);
    if (index !== -1 && !post(s, fees[index], chapters[index])) {
      if (racing(step)) {
        this.restartRace();
        s.say({ title: 'Wallet full', body: 'Deposit some cash before racing again.' });
        this.save();
      }
      return false;
    }
    for (const [i, key] of decisions) if (i === step) r[key] = pick;
    r.step++;
    if (step === 4 || step === 5) s.after?.setHour(22);
    if (step === 5) r.remaining = limit;
    if (step === 10) r.remaining = 0;
    if (this.complete) {
      r.active = false;
      r.mandate = r.verdict;
      r.endings |= 1 << r.verdict;
    }
    if (step === 11 || step === 18) {
      s.law?.caseAlarm(step === 11 ? 1 : crewPlan[r.crew].heat, p);
    } else {
      s.say({
        title: index === -1 ? this.title : `${chapters[index]} · +€${fees[index]}`,
        body: this.complete ? this.title + ' · Story on your phone' : this.current.task,
      });
    }
    this.save();
    return true;
  }
}
