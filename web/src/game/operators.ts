import type { Journey } from './journey';
import { post } from './daily';
import { berths, duties, type Duty, type Rig, type RigInput } from './fleetTypes';
import type { Spot, Target } from './layout';
import { clamp, dist } from './spatial';
import type { Climate } from './skyState';
import { route } from './navigation';

type Result = { runs: number; best: number };
export type FleetRecord = Record<Duty, Result>;
const emptyBook = (): FleetRecord =>
  Object.fromEntries(duties.map((id) => [id, { runs: 0, best: 0 }])) as FleetRecord;
function exactly(v: unknown, keys: readonly string[]): v is Record<string, unknown> {
  return (
    typeof v === 'object' &&
    v !== null &&
    Object.getPrototypeOf(v) === Object.prototype &&
    Reflect.ownKeys(v).length === keys.length &&
    keys.every((k) => Object.prototype.propertyIsEnumerable.call(v, k))
  );
}
const whole = (n: unknown): n is number => typeof n === 'number' && Number.isSafeInteger(n) && n >= 0;
export function validFleet(v: unknown): v is FleetRecord {
  return (
    exactly(v, duties) &&
    duties.every((id) => {
      const r = v[id];
      return exactly(r, ['runs', 'best']) && whole(r.runs) && whole(r.best) && !!r.runs === !!r.best;
    })
  );
}
// Store record times in tenths so a saved best has exactly the displayed precision.
export function fleetTime(tenths: number) {
  return (
    Math.floor(tenths / 600) + ':' + String(Math.floor(tenths / 10) % 60).padStart(2, '0') + '.' + (tenths % 10)
  );
}
export const berthAt = (p: Spot | null) => (p ? duties.find((id) => dist(p, berths[id]) < 0.01) : undefined);
export const boarding = (p: Target) =>
  !p.car ? duties.find((id) => Math.abs(berths[id].y - p.y) < 0.35 && dist(p, berths[id]) <= 1.68) : undefined;
export function approachText(id: Duty, p: Target) {
  const b = berths[id];
  if (id === 'rail')
    return p.y < 4.9 ? 'Black Cherry · Climb the stairs at Centrale' : 'Black Cherry · Platform 1';
  if (id === 'plane' || id === 'heli')
    return (
      b.name +
      (p.z > -316
        ? ' · Enter Departures on foot'
        : ' · ' + (id === 'plane' ? 'Left' : 'Right') + ' aisle to ' + b.place.split(' · ')[1])
    );
  return b.name + ' · ' + b.place + ' on foot';
}
// The road network stops at the kerb. Walk the public aisles to the actual
// gate; in particular the station is one storey above the passing traffic.
export function gateWalk(id: Duty): Spot[] {
  const b = berths[id],
    s = Math.sign(b.x - 942);
  if (id === 'rail') return [{ x: 2.48, z: -3.15 }, { x: 2.48, z: -11.34 }, { x: b.x, z: -11.34 }, b];
  if (id === 'plane' || id === 'heli')
    return [
      { x: 942, z: -311 },
      { x: 942, z: -334.8 },
      { x: 942 + s * 7, z: -334.8 },
      { x: 942 + s * 7, z: -341 },
      { x: 942 + s * 5.75, z: -341 },
      { x: 942 + s * 5.75, z: -352 },
      b,
    ];
  const x = id === 'tug' ? b.x : id === 'digger' ? -112.3 : 113;
  return id === 'tug' ? [{ x, z: 7.8 }, b] : [{ x, z: 7.8 }, { x, z: b.z }, b];
}
export function gateRoute(p: Spot, id: Duty) {
  const path = gateWalk(id);
  let best = 7,
    next = 0;
  for (let j = 1; j < path.length; j++) {
    const a = path[j - 1],
      b = path[j],
      dx = b.x - a.x,
      dz = b.z - a.z;
    const u = clamp(((p.x - a.x) * dx + (p.z - a.z) * dz) / (dx * dx + dz * dz || 1));
    const d = Math.hypot(p.x - a.x - u * dx, p.z - a.z - u * dz);
    if (d <= best) {
      best = d;
      next = j;
    }
  }
  if (id === 'rail' && 'y' in p && Number(p.y) < 0.6 && p.z < -4) next = 0;
  return next ? [p, ...path.slice(next)] : [...route(p, path[0]), ...path.slice(1)];
}

export class Operators {
  book = emptyBook();
  active: Rig | null = null;
  elapsed = 0;
  constructor(
    private s: Journey,
    readonly rigs: Record<Duty, Rig>,
    private input: () => RigInput,
    private save: () => void,
  ) {
    s.operators = this;
  }
  get available() {
    return (
      !this.active &&
      !this.s.active &&
      this.s.allowToggle &&
      !this.s.after?.mix &&
      !this.s.law?.r.calls.some(Boolean)
    );
  }
  gps(id: Duty) {
    if (!this.available) return false;
    const { x, z } = berths[id];
    this.s.manual = { x, z };
    this.save();
    return true;
  }
  prompt(p: Target) {
    const r = this.active;
    if (r) return r.exit ? (r.done ? 'Collect €' + berths[r.id].fee : 'End duty') : '';
    const id = boarding(p);
    return id && this.available ? 'Operate ' + berths[id].name : '';
  }
  start(p: Target) {
    const id = boarding(p);
    if (!id || !this.available) return false;
    const { name, fee } = berths[id];
    if (!Number.isSafeInteger(this.s.money + fee) || !Number.isSafeInteger(this.book[id].runs + 1)) {
      this.s.say({ title: name, body: 'No room for a new payment. Check your wallet.' });
      return false;
    }
    this.s.law?.combat.holster();
    this.s.manual = null;
    this.elapsed = 0;
    this.active = this.rigs[id];
    this.active.start(this.s.clock);
    this.save();
    return true;
  }
  step(dt: number, c: Climate) {
    if (!this.active) return;
    this.elapsed += dt;
    this.active.step(this.input(), dt, this.s.clock, c);
  }
  finish(abandon = false) {
    const r = this.active;
    if (!r || (!abandon && !r.exit)) return false;
    const b = berths[r.id],
      row = this.book[r.id];
    const pay = !abandon && r.done;
    if (pay) {
      if (!Number.isSafeInteger(row.runs + 1) || !post(this.s, b.fee, b.job + ' · ' + b.name)) return false;
      const time = Math.max(1, Math.round(this.elapsed * 10 + 1e-8));
      row.best = row.runs ? Math.min(time, row.best) : time;
      row.runs++;
    }
    this.active = null;
    r.stop();
    this.save();
    this.s.say(
      pay
        ? {
            title: b.name + ' · +€' + b.fee,
            body: `${fleetTime(Math.round(this.elapsed * 10 + 1e-8))} · Best ${fleetTime(row.best)} · ${row.runs} completed`,
          }
        : { title: b.name, body: 'Duty ended. Return to the gate to try again.' },
    );
    return true;
  }
  reset(book?: FleetRecord) {
    this.active?.stop();
    this.active = null;
    this.elapsed = 0;
    this.book = book ? structuredClone(book) : emptyBook();
  }
}
