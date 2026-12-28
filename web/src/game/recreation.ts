import { post } from './daily';
import { duties } from './fleetTypes';
import type { Journey } from './journey';
import type { Spot, Target } from './layout';
import { clamp, dist } from './spatial';

export const venues = {
  fish: {
    x: 66,
    z: 15.6,
    name: 'Breakwater fishing',
    place: 'East quay',
    hint: 'Walk to the rail on the east quay.',
  },
  darts: {
    x: -254,
    z: -183,
    name: 'Five darts',
    place: 'Club Miraggio',
    hint: 'Walk through Miraggio’s north door.',
  },
};
export type Sport = keyof typeof venues;
export const sports: Sport[] = ['fish', 'darts'];
export const newEdition = () => ({ fish: 0, grams: 0, rounds: 0, high: 0, bulls: 0 });
export type EditionRecord = ReturnType<typeof newEdition>;
const fields = Object.keys(newEdition());
export function validEdition(v: unknown): v is EditionRecord {
  if (
    !v ||
    typeof v !== 'object' ||
    Object.getPrototypeOf(v) !== Object.prototype ||
    Reflect.ownKeys(v).length !== fields.length
  )
    return false;
  if (!fields.every((k) => Object.prototype.propertyIsEnumerable.call(v, k))) return false;
  const a = v as EditionRecord;
  if (!Object.values(a).every((n) => Number.isSafeInteger(n) && n >= 0)) return false;
  return (
    (a.fish === 0 ? a.grams === 0 : a.grams >= 450 && a.grams <= 3500) &&
    a.high <= (a.rounds ? 300 : 0) &&
    a.bulls <= a.rounds * 5 &&
    (!a.bulls ||
      (a.high >= 50 * Math.ceil(a.bulls / a.rounds) &&
        a.high <= 300 - 10 * Math.max(0, a.bulls - 5 * (a.rounds - 1))))
  );
}
export function activityAt(p: Spot, radius = 0.05) {
  return sports.find((id) => dist(p, venues[id]) < radius);
}
export function nearby(p: Target) {
  return !p.car && Math.abs(p.y - 0.14) < 0.44 ? activityAt(p, 1.27) : undefined;
}
export const sectors = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5];
export function scoreDart(x: number, y: number) {
  const r = Math.hypot(x, y);
  if (r > 1) return 0;
  if (r < 0.065) return 50;
  if (r < 0.145) return 25;
  const wedge = (Math.round((Math.atan2(x, -y) * 10) / Math.PI) + 20) % 20;
  return sectors[wedge] * (r > 0.925 ? 2 : r >= 0.55 && r <= 0.63 ? 3 : 1);
}
export type Throw = { x: number; y: number; points: number };
export class Round {
  time = 0;
  phase: 'ready' | 'waiting' | 'bite' | 'reel' | 'across' | 'down' | 'result' = 'ready';
  result = '';
  tension = 0.3;
  landed = 0;
  grams = 0;
  wait = 0;
  throws: Throw[] = [];
  x = 0;
  y = 0;
  constructor(
    readonly id: Sport,
    private index: number,
  ) {}
  get total() {
    return this.throws.reduce((score, d) => score + d.points, 0);
  }
  get bulls() {
    return this.throws.filter((d) => d.points === 50).length;
  }
  get payout() {
    return this.id === 'fish'
      ? this.landed >= 1
        ? 18 + Math.round(this.grams / 100)
        : 0
      : Math.floor(this.total / 3);
  }
  get label() {
    switch (this.phase) {
      case 'ready':
        return this.id === 'fish' ? 'Cast line' : 'Start round';
      case 'waiting':
        return 'Wait for the bite…';
      case 'bite':
        return 'Hook now!';
      case 'reel':
        return this.tension > 0.76 ? 'Release!' : 'Hold to reel';
      case 'across':
        return 'Lock horizontal';
      case 'down':
        return 'Throw dart';
      case 'result':
        return 'Play again';
    }
  }
  private end(note: string) {
    this.phase = 'result';
    this.result = note;
  }
  action() {
    switch (this.phase) {
      case 'ready':
        this.time = 0;
        if (this.id === 'fish') {
          this.phase = 'waiting';
          this.wait = 1.45 + 0.23 * (this.index % 8);
        } else {
          this.phase = 'across';
          this.x = -1.16;
        }
        break;
      case 'waiting':
        this.end('Too soon · The shoal scattered.');
        break;
      case 'bite': {
        const precision = clamp(1 - this.time / 1.05);
        this.grams = 450 + Math.round(1850 * precision + (1200 * ((this.index * 17) % 29)) / 28);
        this.time = 0;
        this.phase = 'reel';
        break;
      }
      case 'across':
        this.phase = 'down';
        this.y = -1.16;
        this.time = 0;
        break;
      case 'down': {
        const { x, y } = this;
        this.throws.push({ x, y, points: scoreDart(x, y) });
        if (this.throws.length === 5) this.end(`${this.total} points · ${this.bulls} bullseyes`);
        else {
          this.phase = 'across';
          this.time = 0;
          this.x = -1.16;
          this.y = 0;
        }
        break;
      }
    }
  }
  step(dt: number, held: boolean) {
    this.time += dt;
    if (this.phase === 'across') this.x = -1.16 * Math.cos(this.time * (2.6 + this.throws.length * 0.19));
    if (this.phase === 'down') this.y = -1.16 * Math.cos(this.time * (2.8 + this.throws.length * 0.17));
    if (this.phase === 'waiting' && this.time >= this.wait) {
      this.phase = 'bite';
      this.time = 0;
    } else if (this.phase === 'bite' && this.time > 1.05) this.end('Missed bite · Watch the float.');
    else if (this.phase === 'reel') {
      this.tension = clamp(this.tension + dt * ((held ? 0.53 : -0.69) + 0.23 * Math.sin(this.time * 4.1)));
      this.landed = clamp(this.landed + dt * (held ? 0.39 : -0.1));
      if (this.tension >= 1) {
        this.landed = 0;
        this.end('Line snapped · Release sooner.');
      } else if (this.landed >= 1)
        this.end(
          `${(this.grams / 1000).toFixed(2)} kg · ${this.grams >= 2400 ? 'Sea bass' : this.grams >= 1400 ? 'Bream' : 'Mackerel'}`,
        );
      else if (this.time > 12) this.end('Got away · Reel in short bursts.');
    }
  }
}
export class Recreation {
  r = newEdition();
  round?: Round;
  private attempt = 0;
  constructor(
    private s: Journey,
    private save: () => void,
  ) {
    s.recreation = this;
  }
  get available() {
    return !this.round && !this.s.active && this.s.allowToggle && !this.s.after?.mix && this.s.health > 0;
  }
  reset(data?: EditionRecord) {
    this.round = undefined;
    this.r = data ? { ...data } : newEdition();
    this.attempt = 0;
  }
  gps(id: Sport) {
    if (!this.available || !sports.includes(id)) return false;
    const { x, z } = venues[id];
    this.s.manual = { x, z };
    this.save();
    return true;
  }
  begin(p: Target) {
    const id = nearby(p);
    if (!id || !this.available) return false;
    this.round = new Round(id, this.attempt++);
    this.s.manual = null;
    this.s.law?.combat.holster();
    this.save();
    return true;
  }
  leave() {
    this.round = undefined;
  }
  action() {
    const game = this.round;
    if (!game) return;
    if (game.phase === 'result') {
      this.round = new Round(game.id, this.attempt++);
      return;
    }
    game.action();
    this.settle(game);
  }
  step(dt: number, held: boolean) {
    const game = this.round;
    if (!game || game.phase === 'result') return;
    game.step(dt, held);
    this.settle(game);
  }
  private settle(game: Round) {
    if (game.phase !== 'result' || (game.id === 'fish' && game.landed < 1)) return;
    const next = { ...this.r };
    if (game.id === 'fish') {
      next.fish++;
      next.grams = Math.max(next.grams, game.grams);
    } else {
      next.rounds++;
      next.bulls += game.bulls;
      next.high = Math.max(next.high, game.total);
    }
    if (!validEdition(next) || !post(this.s, game.payout, venues[game.id].name)) {
      game.result = 'Record or wallet full · No payout';
      return;
    }
    this.r = next;
    game.result += ` · +€${game.payout}`;
    this.save();
  }
}

// These counters never decrease within a save, including campaign replays.
// Computing awards from them also credits earlier releases on the first load.
export function awards(s: Journey) {
  const a = s.recreation?.r ?? newEdition(),
    r = s.campaign?.r;
  const done = (i: number) => (r?.endings || (r?.step ?? 0) > i ? 1 : 0);
  const medal = (name: string, task: string, n = 0, total = 1) => ({
    name,
    task,
    n: Math.min(n, total),
    total,
    earned: n >= total,
  });
  return [
    medal('Room twelve', 'Finish the arrival job', s.chapter),
    medal('Old friends', 'Complete the five opening jobs', s.chapter, 5),
    medal('Time and a half', 'Finish three paid shifts', s.daily.completed, 3),
    medal('All lines', 'Buy a Porto Pass', +s.daily.pass),
    medal('House on the hill', 'Own Villa Ginestra', +s.daily.villa),
    medal('In rotation', 'Play a set at Club Miraggio', s.after?.r.sets),
    medal('Four corners', 'Finish a Postcards outing', s.outing?.r.completed),
    medal('Out of sight', 'Lose a police search in free roam', s.law?.r.escapes),
    medal('On call', 'Finish a city incident', s.law?.r.wins),
    medal(
      'The long way round',
      'Finish all six Fleet duties',
      duties.filter((k) => s.operators?.book[k].runs).length,
      6,
    ),
    medal('Rotor wash', 'Complete an air rescue', s.operators?.book.heli.runs),
    medal('All aboard', 'Run the Harbour Line', s.operators?.book.rail.runs),
    medal('Night driver', 'Beat the Costa gates', done(10)),
    medal('A seat at the table', 'Choose a crew', done(16)),
    medal('The original', 'Finish The Big Score', done(21)),
    medal('Under the Sun', 'Sign the final deed', r?.endings),
    medal('Changing tides', 'Discover four different endings', resolutionsCount(r?.endings ?? 0), 4),
    medal('Fresh catch', 'Land your first fish', a.fish),
    medal('The big one', 'Land a fish of at least 2 kg', a.grams, 2000),
    medal('Throwing arm', 'Finish a round of darts', a.rounds),
    medal('Dead centre', 'Hit the inner bullseye', a.bulls),
    medal('Three figures', 'Score 100 in five throws', a.high, 100),
  ];
}
function resolutionsCount(mask: number) {
  return [1, 2, 4, 8].filter((n) => mask & n).length;
}
