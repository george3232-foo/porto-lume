import { inRegion } from './region';
import type { Journey } from './journey';
import { PARK, type Pose } from './layout';
export interface Save {
  version: 1;
  saved: number;
  hero: Pose;
  seat: number;
  first: boolean;
  cars: (Pose & { id: number; lights: boolean; distance: number })[];
  story: ReturnType<Journey['snapshot']>;
}
const key = 'portolume.firstStreets.v1';
const poseFields = ['x', 'y', 'z', 'yaw'];
const carFields = [...poseFields, 'id', 'lights', 'distance'];
const lastPart = [1, 0, 2, 10, 1, 0];

// Both vehicle reload and Journey.restore use Object.assign. Only admit complete
// v1 records, including at nested boundaries (no extra methods or __proto__).
function fields(o: unknown, names: string[]): o is Record<string, unknown> {
  return (
    typeof o === 'object' &&
    o !== null &&
    Object.getPrototypeOf(o) === Object.prototype &&
    Reflect.ownKeys(o).length === names.length &&
    names.every((k) => Object.prototype.propertyIsEnumerable.call(o, k))
  );
}
function between(n: unknown, min: number, max = Number.MAX_SAFE_INTEGER): n is number {
  return typeof n === 'number' && n >= min && n <= max;
}
function spot(p: Record<string, unknown>) {
  return between(p.x, -336, 336) && between(p.z, -710, 35.5) && inRegion(p.x, p.z);
}
function pose(p: Record<string, unknown>) {
  return spot(p) && between(p.y, -1, 16) && Number.isFinite(p.yaw);
}
function validStory(s: unknown) {
  if (
    !fields(s, [
      'chapter',
      'part',
      'money',
      'health',
      'seconds',
      'clock',
      'wanted',
      'best',
      'free',
      'night',
      'manual',
    ])
  )
    return false;
  const { chapter, part, money, health, seconds, clock, wanted, best, free, night, manual } = s;
  if (
    !between(chapter, 0, lastPart.length - 1) ||
    !Number.isInteger(chapter) ||
    !between(part, 0, lastPart[chapter]) ||
    !Number.isInteger(part) ||
    !between(money, 0) ||
    !Number.isInteger(money) ||
    !between(health, 1, 100) ||
    !Number.isInteger(health) ||
    !between(clock, 0) ||
    !between(best, 0, 165) ||
    chapter >= 4 !== best > 0
  )
    return false;
  if (typeof free !== 'boolean' || (free && chapter === 5) || night !== (chapter === 3 && !free)) return false;
  if (wanted !== 0 && !(wanted === 2 && (free || chapter === 5 || (chapter === 4 && part === 1)))) return false;
  const timed = part > 0 && (chapter === 2 || chapter === 3);
  if (timed) {
    if (free || !between(seconds, 0, chapter === 2 ? 100 : 165) || seconds === 0) return false;
  } else if (seconds !== 0) return false;
  return manual === null || (!timed && !wanted && fields(manual, ['x', 'z']) && spot(manual));
}
export function validGame(v: unknown): v is Save {
  if (
    !fields(v, ['version', 'saved', 'hero', 'seat', 'first', 'cars', 'story']) ||
    v.version !== 1 ||
    !between(v.saved, 1, 8.64e15) ||
    !Number.isInteger(v.saved) ||
    typeof v.first !== 'boolean' ||
    !fields(v.hero, poseFields) ||
    !pose(v.hero) ||
    !validStory(v.story) ||
    !Array.isArray(v.cars) ||
    v.cars.length !== PARK.length
  )
    return false;
  const remaining = new Set<number>(PARK.map((p) => p.id));
  if (typeof v.seat !== 'number' || (v.seat !== -1 && !remaining.has(v.seat))) return false;
  for (const c of v.cars) {
    // The wheels turn backwards in reverse, so distance is signed.
    if (
      !fields(c, carFields) ||
      !pose(c) ||
      typeof c.id !== 'number' ||
      !remaining.delete(c.id) ||
      typeof c.lights !== 'boolean' ||
      !Number.isFinite(c.distance)
    )
      return false;
  }
  return true;
}

// Mirror synchronously for last-frame tab closes. IDB can survive a localStorage quota failure.
export class Saves {
  private db?: IDBDatabase;
  slot?: Save;
  private consider(value: unknown) {
    if (validGame(value) && (!this.slot || value.saved > this.slot.saved)) this.slot = value;
  }
  async open() {
    try {
      this.consider(JSON.parse(localStorage.getItem(key) || 'null'));
    } catch {}
    if (this.db) return;
    try {
      const db = await new Promise<IDBDatabase>((resolve, reject) => {
        const request = indexedDB.open('porto-lume', 1);
        let blocked = false;
        request.onupgradeneeded = () => request.result.createObjectStore('games');
        request.onblocked = () => {
          blocked = true;
          reject();
        };
        request.onerror = () => reject();
        request.onsuccess = () => {
          if (blocked) request.result.close();
          else resolve(request.result);
        };
      });
      this.db = db;
      db.onversionchange = db.onclose = () => {
        db.close();
        if (this.db === db) this.db = undefined;
      };
      const slot = await new Promise<unknown>((resolve, reject) => {
        const tx = db.transaction('games');
        const get = tx.objectStore('games').get('current');
        get.onsuccess = () => resolve(get.result);
        get.onerror = tx.onabort = () => reject();
      });
      this.consider(slot);
    } catch {
      /* Private browsers may only allow the synchronous slot. */
    }
  }
  write(game: Save) {
    if (!validGame(game)) return false;
    // Keep an independent checkpoint even if both stores are disabled.
    const json = JSON.stringify(game);
    this.slot = JSON.parse(json);
    let accepted = false;
    try {
      localStorage.setItem(key, json);
      accepted = true;
    } catch {}
    // The synchronous API can report a queued IDB write, not its eventual commit.
    if (this.db)
      try {
        this.db.transaction('games', 'readwrite').objectStore('games').put(this.slot, 'current');
        accepted = true;
      } catch {}
    return accepted;
  }
}
