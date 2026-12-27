import { inRegion } from './region';
import type { Spot } from './layout';
import type { Gear } from './responseTypes';

export const equipment: {
  id: Gear;
  name: string;
  size: number;
  range: number;
  power: number;
  interval: number;
  reserve: number;
}[] = [
  { id: 'hands', name: 'Fists', size: 0, range: 2.1, power: 27, interval: 0.46, reserve: 0 },
  { id: 'baton', name: 'Baton', size: 0, range: 2.75, power: 44, interval: 0.61, reserve: 0 },
  { id: 'pulse', name: 'Stun pulse', size: 4, range: 15, power: 55, interval: 0.6, reserve: 16 },
  { id: 'sidearm', name: 'Sidearm', size: 9, range: 33, power: 39, interval: 0.32, reserve: 36 },
  { id: 'scatter', name: 'Scatter', size: 4, range: 14, power: 82, interval: 0.82, reserve: 16 },
  { id: 'carbine', name: 'Carbine', size: 18, range: 46, power: 28, interval: 0.155, reserve: 54 },
];
export const calls = ['ambulance', 'fire', 'tow'] as const;
export type Assignment = 'ledger' | 'seal' | 'aid';
export type Request = Spot & { car: number };
export type Record5 = {
  armour: number;
  slot: number;
  ammo: number[];
  spare: number[];
  arrests: number;
  escapes: number;
  fines: number;
  wins: number;
  damage: number[];
  burning: boolean[];
  held: number[];
  active: Assignment | null;
  stage: number;
  known: Spot | null;
  search: number;
  pursuit: number;
  capture: number;
  vehicle: number;
  calls: (Request | null)[];
};
export const freshRecord = (): Record5 => ({
  armour: 25,
  slot: 0,
  ammo: equipment.map((g) => g.size),
  spare: equipment.map((g) => g.reserve),
  arrests: 0,
  escapes: 0,
  fines: 0,
  wins: 0,
  damage: [0, 0, 0],
  burning: [false, false, false],
  held: [],
  active: null,
  stage: 0,
  known: null,
  search: 0,
  pursuit: 0,
  capture: 0,
  vehicle: -1,
  calls: [null, null, null],
});
const whole = (n: unknown, max = Number.MAX_SAFE_INTEGER): n is number =>
  typeof n === 'number' && Number.isSafeInteger(n) && n >= 0 && n <= max;
const meters = (n: unknown): n is number => typeof n === 'number' && Number.isFinite(n) && n >= 0;
function fields(v: unknown, names: string[]): v is Record<string, unknown> {
  return (
    typeof v === 'object' &&
    v !== null &&
    Object.getPrototypeOf(v) === Object.prototype &&
    Reflect.ownKeys(v).length === names.length &&
    names.every((k) => Object.prototype.propertyIsEnumerable.call(v, k))
  );
}
const point = (v: Record<string, unknown>) =>
  typeof v.x === 'number' && typeof v.z === 'number' && inRegion(v.x, v.z);
const collection = (v: unknown, len: number, check: (v: unknown, i: number) => boolean) =>
  Array.isArray(v) && v.length === len && Reflect.ownKeys(v).length === len + 1 && Array.from(v).every(check);
const keys = Object.keys(freshRecord());
export function validRecord(v: unknown): v is Record5 {
  if (!fields(v, keys)) return false;
  const {
    armour,
    slot,
    ammo,
    spare,
    arrests,
    escapes,
    fines,
    wins,
    damage,
    burning,
    held,
    active,
    stage,
    known,
    search,
    pursuit,
    capture,
    calls,
  } = v;
  if (
    !whole(armour, 100) ||
    !whole(slot, 5) ||
    ![arrests, escapes, fines, wins].every((n) => whole(n)) ||
    !collection(ammo, 6, (n, i) => whole(n, equipment[i].size)) ||
    !collection(spare, 6, (n, i) => whole(n, equipment[i].reserve)) ||
    !Array.isArray(damage) ||
    !collection(damage, 3, (n) => whole(n, 100)) ||
    !collection(burning, 3, (n, i) => typeof n === 'boolean' && (!n || damage[i] === 100)) ||
    !Array.isArray(held) ||
    held.length > 3 ||
    new Set(held).size !== held.length ||
    !collection(held, held.length, (n) => typeof n === 'number' && [0, 8, 2].includes(n))
  )
    return false;
  if (
    !(active === null || active === 'ledger' || active === 'seal' || active === 'aid') ||
    !whole(stage, active === 'seal' ? 4 : active ? 2 : 0)
  )
    return false;
  if (typeof v.vehicle !== 'number' || ![-1, 0, 8, 2].includes(v.vehicle) || held.includes(v.vehicle))
    return false;
  if (known !== null && !(fields(known, ['x', 'z']) && point(known))) return false;
  if (!meters(search) || search > 30 || !meters(pursuit) || !meters(capture) || capture > 6.1) return false;
  return collection(
    calls,
    3,
    (r, i) =>
      r === null ||
      (fields(r, ['x', 'z', 'car']) &&
        point(r) &&
        (i === 0 ? r.car === -1 : r.car === 0 || r.car === 8 || r.car === 2)),
  );
}
