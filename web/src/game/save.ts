import { validEdition, type EditionRecord } from './recreation';
import { validCampaign } from './campaign';
import type { CampaignRecord } from './plot';
import { validFleet, type FleetRecord } from './operators';
import { countryY, inCountry } from './country';
import { validOuting, type OutingRecord } from './outing';
import { validAfter, type AfterRecord } from './skyState';
import { validRecord, type Record5 } from './record';
import { validDaily, type Daily } from './daily';
import { inRegion } from './region';
import type { Journey } from './journey';
import { PARK, type Pose } from './layout';
export interface Save {
  version: 1;
  daily?: Daily;
  order?: Record5;
  after?: AfterRecord;
  outing?: OutingRecord;
  fleet?: FleetRecord;
  campaign?: CampaignRecord;
  edition?: EditionRecord;
  saved: number;
  hero: Pose;
  seat: number;
  first: boolean;
  cars: (Pose & { id: number; lights: boolean; distance: number })[];
  story: ReturnType<Journey['snapshot']>;
}
const key = 'portolume.firstStreets.v1';
const required = ['version', 'saved', 'hero', 'seat', 'first', 'cars', 'story'];
const extended = [...required, 'daily'];
const lawFields = [...extended, 'order'];
const nightFields = [...lawFields, 'after'];
const countryFields = [...nightFields, 'outing'];
const fleetFields = [...countryFields, 'fleet'];
const storyFields = [...fleetFields, 'campaign'];
const latest = [...storyFields, 'edition'];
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
  return between(p.x, -1220, 1220) && between(p.z, -710, 35.5) && inRegion(p.x, p.z);
}
function pose(p: Record<string, unknown>) {
  if (!spot(p) || !Number.isFinite(p.yaw)) return false;
  const x = p.x as number,
    z = p.z as number;
  if (inCountry(x, z)) {
    const y = countryY(x, z);
    return between(p.y, y - 0.5, y + 8);
  }
  return between(p.y, -1, 16);
}
function validStory(s: unknown): s is Save['story'] {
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
  if (!between(wanted, 0, 5) || !Number.isInteger(wanted)) return false;
  if (wanted && !free && chapter !== 5 && !(chapter === 4 && part === 1 && wanted === 2)) return false;
  const timed = part > 0 && (chapter === 2 || chapter === 3);
  if (timed) {
    if (free || !between(seconds, 0, chapter === 2 ? 100 : 165) || seconds === 0) return false;
  } else if (seconds !== 0) return false;
  return manual === null || (!timed && !wanted && fields(manual, ['x', 'z']) && spot(manual));
}
export function validGame(v: unknown): v is Save {
  if (
    (!fields(v, required) &&
      !fields(v, extended) &&
      !fields(v, lawFields) &&
      !fields(v, nightFields) &&
      !fields(v, countryFields) &&
      !fields(v, fleetFields) &&
      !fields(v, storyFields) &&
      !fields(v, latest)) ||
    v.version !== 1 ||
    !between(v.saved, 1, 8.64e15) ||
    !Number.isInteger(v.saved) ||
    typeof v.first !== 'boolean' ||
    !fields(v.hero, poseFields) ||
    !pose(v.hero) ||
    !validStory(v.story) ||
    !Array.isArray(v.cars) ||
    v.cars.length !== PARK.length ||
    Reflect.ownKeys(v.cars).length !== PARK.length + 1
  )
    return false;
  if ('edition' in v && !validEdition(v.edition)) return false;
  if ('after' in v && !validAfter(v.after)) return false;
  if ('fleet' in v && !validFleet(v.fleet)) return false;
  if ('campaign' in v) {
    if (!validCampaign(v.campaign)) return false;
    if (
      v.campaign.active &&
      ((!v.story.free && v.story.chapter !== 5) ||
        v.story.manual !== null ||
        !validDaily(v.daily) ||
        v.daily.shift ||
        !validRecord(v.order) ||
        v.order.active ||
        !validOuting(v.outing) ||
        v.outing.active)
    )
      return false;
  }
  if ('outing' in v) {
    if (!validOuting(v.outing)) return false;
    if (
      v.outing.active &&
      ((!v.story.free && v.story.chapter !== 5) ||
        v.story.manual !== null ||
        !validDaily(v.daily) ||
        v.daily.shift ||
        !validRecord(v.order) ||
        v.order.active)
    )
      return false;
  }
  if ('daily' in v) {
    if (!validDaily(v.daily)) return false;
    if (v.daily.shift !== null && ((!v.story.free && v.story.chapter !== 5) || v.story.manual !== null))
      return false;
  }
  if ('order' in v) {
    if (!validRecord(v.order)) return false;
    const { active, held } = v.order;
    if (held.includes(v.seat as number)) return false;
    const hunt = v.story.wanted > 0 && (v.story.free || v.story.chapter === 5);
    const { known, capture, pursuit, search, vehicle, calls, stage } = v.order;
    if (!!known !== hunt || (!hunt && (capture || pursuit || search || vehicle !== -1))) return false;
    if (hunt && (capture > 4.5 || search > 4 + v.story.wanted)) return false;
    if (active === 'aid' && stage === 1 && !calls[0]) return false;
    if (
      active &&
      ((!v.story.free && v.story.chapter !== 5) || v.story.manual || !validDaily(v.daily) || v.daily.shift)
    )
      return false;
  } else if (v.story.wanted !== 0 && v.story.wanted !== 2) return false;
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

const records = ['current', 'manual0', 'manual1', 'manual2'];
const localKey = (record: string) => (record === 'current' ? key : `${key}.${record}`);
export const MAX_BACKUP_BYTES = 64 * 1024;

export class Saves {
  private db?: IDBDatabase;
  slot?: Save;
  readonly manual: (Save | undefined)[] = [undefined, undefined, undefined];

  parseBackup(text: string): Save | undefined {
    if (
      typeof text !== 'string' ||
      !text ||
      text.length > MAX_BACKUP_BYTES ||
      new TextEncoder().encode(text).length > MAX_BACKUP_BYTES
    )
      return;
    try {
      const value: unknown = JSON.parse(text);
      if (validGame(value)) return value;
    } catch {
      /* Malformed or truncated file. */
    }
  }

  backup(game: Save): string {
    if (!validGame(game)) return '';
    const json = JSON.stringify(game);
    return this.parseBackup(json) ? json : '';
  }

  private consider(index: number, value: unknown) {
    const current = index === 0 ? this.slot : this.manual[index - 1];
    if (!validGame(value) || (current && current.saved >= value.saved)) return;
    if (index === 0) this.slot = value;
    else this.manual[index - 1] = value;
  }

  async open() {
    records.forEach((record, index) => {
      try {
        const text = localStorage.getItem(localKey(record));
        if (text) this.consider(index, this.parseBackup(text));
      } catch {
        /* Try IndexedDB independently. */
      }
    });
    try {
      const db =
        this.db ??
        (await new Promise<IDBDatabase>((resolve, reject) => {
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
        }));
      this.db = db;
      db.onversionchange = db.onclose = () => {
        db.close();
        if (this.db === db) this.db = undefined;
      };
      // Isolate failed reads so one damaged slot cannot hide its siblings.
      await Promise.allSettled(
        records.map(
          (record, index) =>
            new Promise<void>((resolve, reject) => {
              const tx = db.transaction('games');
              const get = tx.objectStore('games').get(record);
              get.onsuccess = () => {
                this.consider(index, get.result);
                resolve();
              };
              get.onerror = tx.onabort = () => reject();
            }),
        ),
      );
    } catch {
      /* Private browsers may only allow localStorage. */
    }
  }

  write(game: Save) {
    return this.persist(0, game);
  }

  writeManual(index: number, game: Save): boolean {
    if (!Number.isInteger(index) || index < 0 || index >= records.length - 1) return false;
    return this.persist(index + 1, game);
  }

  private persist(index: number, game: Save) {
    const json = this.backup(game);
    if (!json) return false;
    const snapshot: Save = JSON.parse(json);
    const record = records[index];
    let accepted = false;
    // Mirror synchronously for last-frame tab closes.
    try {
      localStorage.setItem(localKey(record), json);
      accepted = true;
    } catch {
      /* IndexedDB may still have quota. */
    }
    // The synchronous API reports a queued IDB write, not its eventual commit.
    if (this.db) {
      try {
        const tx = this.db.transaction('games', 'readwrite');
        tx.objectStore('games').put(snapshot, record);
        if (!accepted && index !== 0) {
          const prior = this.manual[index - 1];
          tx.onabort = () => {
            if (this.manual[index - 1] === snapshot) this.manual[index - 1] = prior;
          };
        }
        accepted = true;
      } catch {
        /* Neither store is guaranteed to be available. */
      }
    }
    // Keep a session checkpoint for auto even in private mode. Failed manual
    // writes leave the user's existing selection intact.
    if (index === 0) this.slot = snapshot;
    else if (accepted) this.manual[index - 1] = snapshot;
    return accepted;
  }
}
