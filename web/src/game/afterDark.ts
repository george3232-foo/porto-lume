import {
  type AfterRecord,
  type Weather,
  bar,
  club,
  decks,
  freshAfter,
  initialClimate,
  openAt,
  localLight,
  profiles,
  ramp,
  setFee,
  stationNames,
  timeOfDay,
  weatherAt,
  weatherLabels,
  weathers,
} from './skyState';
import { dist, ease, type StreetsWorld } from './spatial';
import type { Journey } from './journey';
import type { Car, Target } from './layout';
import { post } from './daily';

export const songs = [
  ['Radio off'],
  ['Via Rosa', 'Postcard summer', 'Tangerine'],
  ['Festa al porto', 'Limone fresco', 'Lanterns at sea'],
  ['Afterglow', 'Westbound', 'Blue hour'],
  ['Last carriage', 'Steel wheels', 'Run to Centrale'],
  ['Salt on the glass', 'Apricot sky', 'Window seat'],
  ['City desk', 'Harbour report', 'Quarter past'],
];
const info = [
  'Bus 08 calls at Centrale. A single fare costs €2.',
  'Tonight at Club Miraggio: open decks from 18:00 in the west wing.',
  'Pronto Soccorso is open on the eastern boulevard. The entrance faces north.',
  'Villa Ginestra has orchard views. Ask at the front desk in San Marco.',
  'Weather and city updates every hour. This is Porto News.',
];
export const beatsPerSet = 16;
export type Mix = {
  start: number;
  last: number;
  hits: number;
  score: number;
  streak: number;
  grade: string;
  penalty: number;
  lastTap: number;
};
export const groove = (t: number, m: Mix) => (t - m.start) * 2;
const tick24 = (h: number) => ((h % 24) + 24) % 24;

export const inClub = (p: Target) => p.x >= -269 && p.x <= -237 && p.z >= -187.65 && p.z <= -180.5 && p.y < 2;

export class AfterDark {
  readonly c = initialClimate();
  r = freshAfter();
  mix: Mix | null = null;
  private change = 0;
  private fast = false;
  private race = false;
  private lastCar = -1;
  private auto: Car | null = null;
  private headlamps = false;
  reduced = false;
  constructor(
    private w: StreetsWorld,
    private s: Journey,
    private save: () => void,
    private sound: (hz: number, len: number, volume: number, end: number) => void,
  ) {
    s.after = this;
    w.climate = this.c;
    this.reset();
  }
  get localHour() {
    return this.s.night ? 23.5 : this.r.hour;
  }
  get time() {
    return timeOfDay(this.localHour);
  }
  get forecast() {
    return weatherLabels[this.weather];
  }
  get outlook() {
    if (this.s.night) return 'Midnight Run · Race conditions';
    if (this.r.mode !== 'auto')
      return 'Fixed weather · ' + (this.r.speed ? this.r.speed + '× speed' : 'Time held');
    const next = (Math.floor(this.r.hour / 3) + 1) * 3;
    return (
      'Auto · ' +
      timeOfDay(next) +
      ' ' +
      weatherLabels[weatherAt(this.r.day + (next === 24 ? 1 : 0), next % 24)]
    );
  }
  get weather(): Weather {
    return this.s.night ? 'clear' : this.r.mode === 'auto' ? weatherAt(this.r.day, this.r.hour) : this.r.mode;
  }
  get track() {
    const a = songs[this.r.station];
    return a[Math.floor(this.s.clock / 48) % a.length];
  }
  get bulletin() {
    if (this.s.wanted)
      return `Police alert · ${this.s.wanted} stars. Officers are searching near the last sighting.`;
    if (this.c.rain > 0.35) return 'Roads are wet. Expect longer stopping distances on the A1.';
    if (this.c.mist > 0.45) return 'Visibility is down at the waterfront. Use your dipped beams.';
    return info[Math.floor(this.s.clock / 19) % info.length];
  }
  get canSetTime() {
    return !this.s.night && !this.mix;
  }
  get label() {
    return this.r.station === 6 ? this.bulletin : this.track;
  }
  reset(row?: AfterRecord) {
    this.r = row ? { ...row } : freshAfter();
    this.mix = null;
    this.fast = false;
    this.change = 0;
    this.race = this.s.night;
    this.auto = null;
    this.lastCar = -1;
    this.headlamps = false;
    this.c.hour = this.s.night ? 23.5 : this.r.hour;
    this.apply(0);
  }
  snapshot() {
    return { ...this.r };
  }
  setSpeed(speed: 0 | 1 | 4) {
    if (this.canSetTime && [0, 1, 4].includes(speed)) {
      this.r.speed = speed;
      this.save();
    }
  }
  setHour(hour: number) {
    if (!this.canSetTime || !Number.isFinite(hour) || hour < 0 || hour >= 24) return;
    this.r.hour = hour;
    this.change = 0.92;
    this.fast = true;
    this.save();
  }
  setWeather(mode: Weather | 'auto') {
    if (!this.canSetTime || !(mode === 'auto' || weathers.includes(mode))) return;
    this.r.mode = mode;
    this.fast = true;
    this.save();
  }
  tune(i: number) {
    if (!Number.isInteger(i) || i < 0 || i >= stationNames.length) return;
    this.r.station = i;
    this.save();
  }
  setVolume(v: number) {
    if (Number.isFinite(v) && v >= 0 && v <= 1) {
      this.r.volume = v;
      this.save();
    }
  }
  private apply(dt: number) {
    const s = this.s,
      r = this.r,
      c = this.c;
    if (this.race !== s.night) {
      this.race = s.night;
      this.change = 1.7;
      this.fast = true;
    }
    const target = s.night ? 23.5 : r.hour;
    if (this.change > 0) {
      const d = tick24(target - c.hour + 12) - 12;
      c.hour = tick24(c.hour + d * Math.min(1, dt / this.change));
      this.change -= dt;
    } else c.hour = target;
    const mode = this.weather;
    const [cloud, rain, mist, wind] = profiles[mode],
      rate = this.fast ? 2.25 : 0.32;
    const blend = (v: number, q: number, k = rate) => (Math.abs(v - q) < 0.0005 ? q : ease(v, q, k, dt));
    r.cloud = blend(r.cloud, cloud);
    r.rain = blend(r.rain, rain);
    r.mist = blend(r.mist, mist);
    r.wind = blend(r.wind, wind);
    r.wet = blend(r.wet, Math.min(1, r.rain * 1.34), r.wet < r.rain * 1.34 ? 1.1 : 0.044);
    if (this.fast && r.rain === rain && r.cloud === cloud && r.wind === wind && r.mist === mist)
      this.fast = false;
    c.cloud = r.cloud;
    c.rain = r.rain;
    c.wind = r.wind;
    c.mist = r.mist;
    c.wet = r.wet;
    localLight(c, c.hour, mode, s.clock, this.reduced);
    c.open = openAt(target);
  }
  step(dt: number, p: Target) {
    const r = this.r,
      s = this.s,
      c = this.c;
    if (!s.night) {
      r.hour += (r.speed * dt) / 60;
      if (r.hour >= 24 - 1e-9) {
        r.hour = Math.max(0, r.hour - 24);
        r.day = r.day >= 1e7 ? 1 : r.day + 1;
      }
    }
    this.apply(dt);
    const need = s.night || c.night > 0.43 || c.mist > 0.32 || c.rain > 0.27;
    const car = p.car && !p.car.burning ? p.car : null;
    if (this.auto && this.auto !== car) {
      this.auto.lights = false;
      this.auto = null;
    }
    if (car) {
      if (this.lastCar !== car.id) {
        this.lastCar = car.id;
        this.headlamps = false;
      }
      if (need && !this.headlamps && !car.lights) {
        car.lights = true;
        this.auto = car;
      }
      if (!need && this.auto) {
        car.lights = false;
        this.auto = null;
      }
      this.headlamps = need;
    } else this.lastCar = -1;
    const m = this.mix;
    if (!m) return;
    if (!c.open || p.car || dist(p, decks) > 2.6 || !s.allowToggle || s.active || !s.health) {
      this.cancel();
      return;
    }
    const phase = groove(s.clock, m);
    if (phase >= beatsPerSet - 0.5) {
      this.complete();
      return;
    }
    const beat = Math.floor(phase + 0.02);
    if (beat !== m.last) {
      m.last = beat;
      const high = beat % 4 === 0;
      this.sound(high ? 880 : 440, 0.087, high ? 0.137 : 0.083, high ? 550 : 330);
    }
    const late = Math.floor(phase - 0.32);
    if (late >= 0 && late > m.lastTap) {
      m.streak = 0;
      m.grade = 'Miss';
      m.lastTap = late;
    }
  }
  // Persist the driver's switch. Automatic lights are recomputed on entry.
  savedLights(id: number, lights: boolean) {
    return lights && this.auto?.id !== id;
  }
  manualLights() {
    this.auto = null;
  }
  volumeAt(p: Target) {
    if (!this.c.open) return 0;
    if (inClub(p)) return 0.94;
    return 0.44 * ramp(1 - dist(p, club) / 29) * (p.car ? 0.48 : 1);
  }
  shelter(p: Target) {
    return (
      inClub(p) ||
      (p.x >= 906 && p.x <= 978 && p.z >= -356 && p.z <= -316 && p.y < 7) ||
      p.car?.id === 0 ||
      p.car?.id === 2 ||
      this.w.staticBlocked(p.x, p.z, 0.024, p.y + 1.84, p.y + 9.5)
    );
  }
  tip(p: Target) {
    if (inClub(p)) {
      if (this.mix) return 'Hit the centre line · 120 BPM';
      if (!this.c.open) return 'Club Miraggio · Open 18:00–04:00';
      return 'Miraggio · DJ booth west, bar east';
    }
    if (this.r.station === 6) return this.bulletin;
    if (this.r.station) return 'Now playing · ' + this.track;
    return '';
  }
  prompt(p: Target) {
    if (p.car || p.y > 1 || !inClub(p)) return '';
    if (this.mix) return 'End set';
    const drink = dist(p, bar) < 1.85;
    if (!drink && dist(p, decks) > 1.9) return '';
    if (!this.c.open) return 'Miraggio · Opens at 18:00';
    if (this.s.wanted) return 'Lose the patrol';
    return drink ? 'Blood orange soda · €8' : 'DJ · Play a set';
  }
  interact(p: Target) {
    const s = this.s;
    if (!this.prompt(p)) return false;
    if (this.mix) {
      this.cancel();
      return true;
    }
    if (!this.c.open || s.wanted) {
      s.say({
        title: 'Club Miraggio',
        body: s.wanted
          ? 'Return after the search ends.'
          : 'Open from 18:00 until 04:00. Set the time in After Dark.',
      });
      return true;
    }
    if (dist(p, bar) < 1.85) {
      if (s.health === 100)
        s.say({ title: 'Miraggio bar', body: 'You’re at full health. The DJ booth is at the west end.' });
      else if (!s.pay(8, 'Miraggio soda')) s.say({ title: 'Miraggio bar', body: 'You need €8 for a soda.' });
      else {
        s.health = Math.min(100, s.health + 25);
        s.say({ title: 'Aranciata · €8', body: `Blood orange and lemon · Health ${s.health}` });
        this.save();
      }
      return true;
    }
    if (s.active || !s.allowToggle || !s.health) {
      s.say({ title: 'DJ booth', body: 'Finish your assignment and enter free roam to take the stage.' });
      return true;
    }
    if (this.localHour < 4 && this.localHour + (11 * this.r.speed) / 60 >= 4) {
      s.say({ title: 'Last call', body: 'Too late to start another set. Come back at 18:00.' });
      return true;
    }
    s.law?.combat.holster();
    s.manual = null;
    this.mix = {
      start: Math.ceil(s.clock * 2) / 2 + 2,
      last: -5,
      hits: 0,
      score: 0,
      streak: 0,
      grade: 'Count in',
      penalty: 0,
      lastTap: -1,
    };
    return true;
  }
  tap() {
    const m = this.mix;
    if (!m) return;
    const phase = groove(this.s.clock, m),
      index = Math.round(phase);
    if (index < 0 || index >= beatsPerSet) return;
    const diff = Math.abs(phase - index);
    if (index <= m.lastTap || diff > 0.32) {
      m.streak = 0;
      m.grade = diff > 0.32 ? 'Off beat' : 'One tap';
      m.penalty += 2;
      return;
    }
    const tight = diff <= 0.15;
    m.score += tight ? 1 : 0.7;
    m.streak++;
    m.lastTap = index;
    m.hits++;
    m.grade = tight ? 'Perfect' : 'Good';
    this.sound(tight ? 1174 : 784, 0.112, 0.096, tight ? 1479 : 587);
  }
  cancel() {
    if (!this.mix) return;
    this.mix = null;
    this.s.say({ title: 'Set ended', body: 'Return to the booth to try again.' });
  }
  private complete() {
    const m = this.mix!;
    this.mix = null;
    const rating = Math.max(0, Math.round((100 * m.score) / beatsPerSet) - m.penalty),
      r = this.r;
    const pay = setFee(rating);
    if (
      !Number.isSafeInteger(r.sets + 1) ||
      !Number.isSafeInteger(r.earnings + pay) ||
      (pay && !post(this.s, pay, 'Miraggio DJ set'))
    ) {
      this.s.say({ title: 'Set ended', body: 'Wallet or performance record is full.' });
      return;
    }
    r.sets++;
    r.best = Math.max(r.best, rating);
    r.earnings += pay;
    this.s.say({
      title: `Miraggio · ${rating}%${pay ? ' · +€' + pay : ''}`,
      body: `${m.hits} of ${beatsPerSet} beats · Best ${r.best}%`,
    });
    this.save();
  }
}
