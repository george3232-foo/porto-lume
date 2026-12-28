import { blocks } from './region';
import { regionalSides } from './regionalLife';
import { hash } from './streetArt';
import { names } from './shopAtlas';
import { offset, streetPoint, type Site, type StreetMap } from './streetLayout';
import { dist, clamp, type StreetsWorld } from './spatial';
import type { Visitor } from './visitors';
import type { Journey } from './journey';
import type { Spot, Target } from './layout';

const half = Math.PI / 2;
type Shift = { from: number; until: number; dry: boolean };
type Job = 'vendor' | 'customer' | 'table' | 'friends' | 'commute' | 'jog' | 'dog' | 'errand';
type Walk = Spot & { s: number; reach: number; speed: number };
type Neighbour = Visitor & Shift & { job: Job; route?: Walk };
type Stop = Spot & Shift & { site: Site; name: string; item: string; price: number; health: number };
const menu: Record<number, [string, number, number]> = {
  0: ['Lemon granita', 3, 15],
  2: ['Espresso', 2, 10],
  3: ['Warm focaccia', 5, 28],
  5: ['Fried anchovies', 6, 30],
  10: ['Orange spritz', 4, 15],
  11: ['Fresh ravioli', 7, 36],
  12: ['Market oranges', 3, 16],
  13: ['Cappuccino', 3, 14],
  14: ['Pistachio gelato', 4, 18],
};
function hours(site: Site): Shift {
  const late = [2, 10, 13, 14].includes(site.brand);
  return {
    from: late ? 7 : 6.5 + (site.seed % 3),
    until: late ? 23.5 : site.kind === 'fruit' ? 18 : 20.5,
    dry: false,
  };
}
function directions(stop: Stop) {
  const place =
    stop.site.zone === -1
      ? (['Centrale station', 0, -15] as const)
      : stop.site.zone === 0
        ? (['Piazza dell’Orologio', 0, -262] as const)
        : stop.site.zone === 1
          ? (['Banca Aurora', 57, -382] as const)
          : (['Parco degli Aranci', -56, -450] as const);
  const x = place[1] - stop.x,
    z = place[2] - stop.z;
  const bearing = ['north', 'northeast', 'east', 'southeast', 'south', 'southwest', 'west', 'northwest'][
    (Math.round((4 * Math.atan2(x, -z)) / Math.PI) + 8) % 8
  ];
  return `${place[0]} is about ${Math.max(10, Math.round(Math.hypot(x, z) / 10) * 10)} m ${bearing} of here.`;
}
export function createStreetLife(w: StreetsWorld, map: StreetMap) {
  const roster: Neighbour[] = [],
    people: Neighbour[] = [],
    stops: Stop[] = [];
  const active = (a: Shift, h: number, rain: number) => h >= a.from && h < a.until && (!a.dry || rain < 0.33);
  const clear = (p: Spot) => !w.staticBlocked(p.x, p.z, 0.346, 0.12) && w.height(p.x, p.z) === 0.12;
  function add(p: Spot, yaw: number, job: Job, shift: Shift, route?: Walk) {
    if (!route && job !== 'table' && (!clear(p) || roster.some((a) => dist(p, a) < 0.84))) return;
    const id = 1500 + roster.length;
    const person: Neighbour = {
      ...shift,
      id,
      x: p.x,
      z: p.z,
      y: 0.12,
      yaw,
      job,
      route,
      phase: id * 0.572,
      alarm: 0,
      walk: 0,
      activity:
        job === 'table'
          ? 'seated'
          : job === 'customer' || job === 'errand'
            ? 'shopping'
            : route
              ? 'walking'
              : 'talking',
      dog: job === 'dog',
      jog: job === 'jog',
      vendor: job === 'vendor',
    };
    roster.push(person);
  }
  for (const site of map.sites) {
    const { kind, brand, seed, s, zone } = site;
    const local = (u: number, v: number) => offset(site, s, u, v),
      front = Math.PI - s * half;
    if (kind === 'bench' && seed % 3 !== 0) {
      add(local(0.32, 0.015), front, 'table', { from: 8, until: 20 + (seed % 3), dry: true });
    } else if (kind === 'chat') {
      const hours = { from: 7 + (seed % 3), until: zone === 2 ? 19 : 22.75, dry: true };
      for (const k of [-1, 1]) add(local(k * 0.62, k * 0.094), -s * half - k * half + 0.09, 'friends', hours);
    } else if (kind === 'coffee') {
      for (const k of [-1, 1])
        add(local(k * 0.988, 0), -s * half - k * half, 'table', {
          from: 7 + (seed % 4),
          until: zone === 1 && seed % 3 === 0 ? 18.5 : 22.8,
          dry: true,
        });
    } else if (kind === 'news' || kind === 'fruit' || kind === 'shop') {
      const window = kind === 'shop',
        shift = hours(site);
      if (!window) add(local(0, -0.286), front, 'vendor', shift);
      if (seed % 4 !== 0) {
        const p = local(seed % 2 ? 0.76 : -0.76, window ? 1.145 : 1.616);
        add(p, -s * half + (seed % 2 ? -0.22 : 0.22), 'customer', {
          ...shift,
          from: shift.from + 1,
          until: shift.until - 0.73,
          dry: !window,
        });
      }
      const meal = menu[brand];
      if (!meal && kind !== 'news' && ![4, 9, 15, 8].includes(brand)) continue;
      const p = local(0, window ? 1.19 : 1.696);
      if (!clear(p)) continue;
      const [item, price, health] = meal ?? ['Ask directions', 0, 0];
      stops.push({ ...p, ...shift, site, name: names[brand], item, price, health });
    }
  }
  // The original two sides retain their reactive walkers. Fill the other two
  // and add a parallel commuter lane wherever a full unobstructed walk fits.
  for (const b of blocks) {
    const existing = regionalSides(b);
    if (b.j === 5) {
      const centre = { x: b.x, z: b.z - b.d / 2 - 7.11 };
      const reach = b.w / 2 - 10.8;
      add(
        centre,
        half,
        b.i % 2 ? 'jog' : 'commute',
        { from: 6, until: 20, dry: b.i % 2 === 1 },
        { ...centre, s: 0, reach, speed: b.i % 2 ? 2.24 : 1.1 },
      );
    }
    for (let s = 0; s < 4; s++) {
      const halfLength = (s % 2 ? b.d : b.w) / 2;
      const seed = hash((9 * b.j + b.i) * 13 + 3 * s + 307);
      const missing = !existing.includes(s);
      for (const inner of [true, false]) {
        if (inner && !missing) continue;
        const inset = inner ? 7.65 : 6.932;
        let reach = halfLength - (inner ? 10.65 : 11.21);
        const centre = streetPoint(b, s, 0, inset);
        let safe = true;
        for (let u = -reach - 1; u < reach + 1; u += 0.22)
          if (!clear(offset(centre, s, u, 0))) {
            safe = false;
            break;
          }
        if (!safe) continue;
        const suburban = b.j > 3;
        let job: Job =
          inner && suburban && seed % 3 === 1
            ? 'dog'
            : !inner && suburban && seed % 3 === 0
              ? 'jog'
              : b.j >> 1 === 1 || seed % 3 === 0
                ? 'commute'
                : 'errand';
        // A dog turns at the end of its lead. Reserve both complete arcs,
        // including room for the nose at the largest character scale.
        if (job === 'dog') {
          const endClear = (u: number) => {
            const at = offset(centre, s, u, 0);
            return !w.staticBlocked(at.x, at.z, 1.77, 0.12, 0.86);
          };
          const full = reach;
          while (reach > full - 8 && (!endClear(reach) || !endClear(-reach))) reach -= 0.5;
          if (reach <= full - 8) {
            reach = full;
            job = 'errand';
          }
        }
        const speed = (job === 'jog' ? 2.22 : job === 'commute' ? 1.42 : 1.04) + (seed % 13) * 0.022;
        const shift = {
          from: inner && seed % 5 === 0 ? 0 : 5.5 + (seed % 3),
          until: inner && seed % 5 === 0 ? 24 : job === 'jog' ? 19.6 : inner ? 22.5 : 18.75 + (seed % 5),
          dry: job === 'jog',
        };
        add(centre, 0, job, shift, { ...centre, s, reach, speed });
      }
    }
  }
  let previous = -1;
  function update(t: number, eye?: Spot) {
    const hour = w.climate?.hour ?? 12,
      rain = w.climate?.rain ?? 0;
    const dt = t < previous || previous === -1 ? Infinity : t - previous;
    previous = t;
    people.length = 0;
    for (const p of roster) {
      if (!active(p, hour, rain)) continue;
      const r = p.route;
      // Position is analytic in simulation time. On returning to a block,
      // a walker has covered the same ground as during a continuous visit.
      const radius = 100 + (r?.reach ?? 0);
      if (eye && (Math.abs((r ?? p).x - eye.x) > radius || Math.abs((r ?? p).z - eye.z) > radius)) continue;
      p.alarm = Math.max(0, p.alarm - dt);
      if (r) {
        const { reach, s, speed } = r,
          leg = (reach * 2) / speed,
          pause = p.jog ? 0.6 : 1.8 + (p.id % 4) * 0.7;
        const time = (t + p.id * 8.719) % (2 * (leg + pause));
        const back = time >= leg + pause,
          step = back ? time - leg - pause : time;
        const d = Math.min(leg, step) * speed,
          along = (d - reach) * (back ? -1 : 1);
        p.x = r.x + (s === 0 ? along : s === 2 ? -along : 0);
        p.z = r.z + (s === 1 ? -along : s === 3 ? along : 0);
        p.yaw = (1 - s) * half + (back ? Math.PI : 0) + Math.PI * clamp((step - leg) / pause);
        p.walk = clamp(Math.min(step, leg - step) * 5);
        p.phase = d * (p.jog ? 4.31 : 5.12) + p.id * 0.72;
        p.phone = p.job === 'commute' ? clamp((step - leg) * 3) * clamp((leg + pause - step) * 3) : 0;
      } else {
        p.gesture = clamp(0.38 + 0.64 * Math.sin(2.48 * t + p.id) + 0.13 * Math.cos(t * 5.2));
        p.phone = p.activity === 'seated' && p.id % 4 === 0 ? clamp(Math.sin(t * 0.72 + p.id) * 1.3) : 0;
      }
      people.push(p);
    }
  }
  function closest(p: Target) {
    if (p.car || Math.abs(p.y - 0.12) > 0.35) return;
    let best: Stop | undefined,
      range = 1.425;
    for (const q of stops) {
      if (
        Math.abs(q.x - p.x) > range ||
        Math.abs(q.z - p.z) > range ||
        !active(q, w.climate?.hour ?? 12, w.climate?.rain ?? 0)
      )
        continue;
      const d = dist(q, p);
      if (d >= range) continue;
      const s = q.site.s,
        front = (p.x - q.x) * Math.sin(s * half) + (p.z - q.z) * Math.cos(s * half);
      if (front < -0.61) continue;
      best = q;
      range = d;
    }
    return best;
  }
  function prompt(p: Target) {
    const stop = closest(p);
    return stop ? stop.item + (stop.price ? ` · €${stop.price}` : '') : '';
  }
  function interact(
    p: Target,
    story: Journey,
    save: () => boolean,
    say: (title: string, body: string) => void,
  ) {
    const q = closest(p);
    if (!q) return false;
    if (!q.price) say(q.name, directions(q));
    else if (story.health >= 100) say(q.name, 'You’re already at full health.');
    else if (!story.pay(q.price, q.name)) say(q.name, `You need €${q.price} for ${q.item.toLowerCase()}.`);
    else {
      const heal = Math.min(100 - story.health, q.health);
      story.health += heal;
      const saved = save();
      say(
        `${q.name} · −€${q.price}`,
        `${q.item} · +${heal} health.` + (saved ? '' : ' Could not save to this device.'),
      );
    }
    return true;
  }
  // Mix around occupied tables and stalls, including closing time and rain.
  function hub(p: Target) {
    if (p.y > 4) return 0;
    let value = 0;
    for (const q of people) if (!q.route) value += clamp(1 - dist(p, q) / 21) * 0.38;
    return clamp(value);
  }
  function reset() {
    previous = -1;
    update(0);
  }
  reset();
  return { ...map, stops, roster, people, reset, update, interact, prompt, closest, hub };
}
