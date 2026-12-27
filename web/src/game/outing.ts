import type { Journey, Goal } from './journey';
import { post } from './daily';
import { countryStops, countryY } from './country';
import type { Target } from './layout';
import { dist } from './spatial';

export const newOuting = () => ({ active: false, mask: 0, selected: -1, elapsed: 0, completed: 0, best: 0 });
export type OutingRecord = ReturnType<typeof newOuting>;
const keys = Object.keys(newOuting());
const timeOk = (v: number) => Number.isFinite(v) && v >= 0 && v <= Number.MAX_SAFE_INTEGER;
export function validOuting(raw: unknown): raw is OutingRecord {
  if (
    !raw ||
    typeof raw !== 'object' ||
    Object.getPrototypeOf(raw) !== Object.prototype ||
    Reflect.ownKeys(raw).length !== keys.length ||
    !keys.every((k) => Object.prototype.propertyIsEnumerable.call(raw, k))
  )
    return false;
  const { active, mask, selected, elapsed, completed, best } = raw as OutingRecord;
  return (
    Number.isSafeInteger(completed) &&
    completed >= 0 &&
    timeOk(best) &&
    !!completed === !!best &&
    Number.isInteger(mask) &&
    Number.isInteger(selected) &&
    timeOk(elapsed) &&
    ((active === false && mask === 0 && selected === -1 && elapsed === 0) ||
      (active === true && mask >= 0 && mask < 15 && selected >= 0 && selected < 4 && !(mask & (1 << selected))))
  );
}
const souvenirs = ['Waterfall', 'Summit', 'Harvest', 'Departures'];
export class Outing {
  r = newOuting();
  constructor(
    private s: Journey,
    private save: () => void,
  ) {
    s.outing = this;
  }
  reset(row?: OutingRecord) {
    this.r = row ? { ...row } : newOuting();
  }
  snapshot() {
    return { ...this.r };
  }
  step(dt: number) {
    if (this.r.active) this.r.elapsed = Math.min(Number.MAX_SAFE_INTEGER, this.r.elapsed + dt);
  }
  private nearest(p: { x: number; z: number }) {
    let choice = -1,
      min = Infinity;
    for (const [i, stop] of countryStops.entries()) {
      const d = dist(p, stop.p);
      if (!(this.r.mask & (1 << i)) && d < min) {
        min = d;
        choice = i;
      }
    }
    return choice;
  }
  start() {
    if (this.r.active || this.s.active || !this.s.allowToggle || this.s.after?.mix || this.s.health <= 0)
      return false;
    this.s.manual = null;
    this.r.active = true;
    this.r.selected = 0;
    this.s.say({
      title: 'Postcards from Porto Lume',
      body: 'Collect four stamps on foot. Change your next stop in Outings.',
    });
    this.save();
    return true;
  }
  choose(i: number) {
    if (!Number.isInteger(i) || !countryStops[i] || this.r.mask & (1 << i) || this.s.wanted) return false;
    if (this.r.active) this.r.selected = i;
    else if (this.s.allowToggle) this.s.manual = { ...countryStops[i].p };
    else return false;
    this.save();
    return true;
  }
  cancel() {
    if (!this.r.active) return;
    this.r = { ...newOuting(), best: this.r.best, completed: this.r.completed };
    this.s.say({ title: 'Outing ended', body: 'Start again any time from Outings.' });
    this.save();
  }
  goal(): Goal {
    const stop = countryStops[this.r.selected];
    const stamps = countryStops.filter((_, i) => this.r.mask & (1 << i)).length;
    return { point: stop.p, radius: 1.95, task: `${stamps}/4 · ${stop.name} · Collect on foot` };
  }
  private stamp(p: Target) {
    if (p.car || !this.r.active || this.s.wanted || !this.s.health) return -1;
    const i = this.nearest(p),
      spot = countryStops[i]?.p;
    return spot && dist(p, spot) < 1.95 && Math.abs(countryY(spot.x, spot.z) - p.y) < 0.55 ? i : -1;
  }
  prompt(p: Target) {
    const i = this.stamp(p);
    return i < 0 ? '' : souvenirs[i] + ' stamp';
  }
  interact(p: Target) {
    const i = this.stamp(p);
    if (i < 0) return false;
    const mask = this.r.mask | (1 << i);
    if (mask === 15) {
      const { completed, best, elapsed } = this.r;
      if (!Number.isSafeInteger(completed + 1) || !post(this.s, 400, 'Postcards from Porto Lume')) {
        this.s.say({ title: 'Outings', body: 'Free up wallet space to collect your reward.' });
        return true;
      }
      const time = Math.max(1 / 60, elapsed);
      this.r = { ...newOuting(), completed: completed + 1, best: best ? Math.min(best, time) : time };
      this.s.say({
        title: 'Four stamps · +€400',
        body: `Postcards from Porto Lume · ${Math.floor(time / 60)}m ${Math.floor(time % 60)}s`,
      });
    } else {
      this.r.mask = mask;
      this.r.selected = this.nearest(p);
      this.s.say({ title: souvenirs[i] + ' stamped', body: 'Next · ' + countryStops[this.r.selected].name });
    }
    this.save();
    return true;
  }
}
