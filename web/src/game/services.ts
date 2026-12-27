import { smooth, mod } from '../routes';
import type { Spot, Traffic } from './layout';

// Double-ended Linea 3 shuttles between the outer stops, pausing at Centrale.
export function tramPosition(t: number) {
  const u = mod(t, 96),
    s = mod(u, 48),
    end = u < 48 ? -128 : 128;
  return 14.23 + (end - 14.23) * (smooth((s - 3) / 19) - smooth((s - 26) / 19));
}

export type Stop = Spot & { line: '08' | '03'; name: string };
export const platforms: readonly Stop[] = [
  { line: '08', name: 'Ponente', x: -103, z: 7.95 },
  { line: '08', name: 'Centrale', x: 5.56, z: 6.34 },
  { line: '08', name: 'Molo Tre', x: 104, z: 7.95 },
  { line: '08', name: 'Monte Alto', x: 53, z: -102.3 },
  { line: '08', name: 'Borgo Ovest', x: -106, z: -102.3 },
  { line: '03', name: 'Lido', x: -125.544, z: -4.32 },
  { line: '03', name: 'Centrale', x: 11.774, z: -3.45 },
  { line: '03', name: 'Costa Bella', x: 125.544, z: -4.32 },
];
export type Service = { vehicle: Traffic; at: number; next: number; doors: number; elapsed: number };
export function tramService(vehicle: Traffic, t: number): Service {
  const phase = mod(t, 96),
    s = mod(t, 48),
    end = phase < 48 ? 5 : 7;
  const centre = s < 3 || s >= 45,
    terminal = s >= 22 && s < 26;
  const remaining = centre ? Math.min(mod(s + 3, 48), mod(3 - s, 48)) : Math.min(s - 22, 26 - s);
  return {
    vehicle,
    elapsed: centre ? mod(s + 3, 48) : terminal ? s - 22 : 0,
    at: centre ? 6 : terminal ? end : -1,
    next: terminal ? 6 : s < 22 ? end : s >= 45 ? (end === 5 ? 7 : 5) : 6,
    doors: centre || terminal ? smooth(remaining / 0.56) : 0,
  };
}
// The route consists of two mirror-image halves. Both boarding kerbs are
// on the right; the leading door is 0.866 m in front of the bus centre.
export class BusSchedule {
  at = -1;
  next = 0;
  doors = 0;
  distance = Infinity;
  private dwell = 0;
  get elapsed() {
    return this.at < 0 ? 0 : 5.4 - this.dwell;
  }
  private stops: number[] = [];
  reset(length: number, startX: number, s: number) {
    this.stops = platforms
      .filter((p) => p.line === '08')
      .map((p) => (p.z > 0 ? p.x : length / 2 - p.x) - startX - 0.866);
    this.next = this.stops.findIndex((x) => x >= s);
    if (this.next === -1) this.next = 0;
    this.at = -1;
    this.doors = this.dwell = 0;
    this.distance = mod(this.stops[this.next] - s, length);
  }
  step(s: number, length: number, dt: number) {
    if (this.at >= 0) {
      this.dwell -= dt;
      this.doors = smooth(Math.min(this.dwell, 5.4 - this.dwell) / 0.66);
      if (this.dwell > 0) return 0;
      this.at = -1;
    }
    this.distance = mod(this.stops[this.next] - s, length);
    if (this.distance > 0.008 && length - this.distance > 0.008) return this.distance;
    this.at = this.next;
    this.next = (this.next + 1) % this.stops.length;
    this.dwell = 5.4;
    return 0;
  }
}
// The original palm at Centrale stands directly in front of the tram door.
// Stand to its west between the railings. Keep the doorway aligned to the tram.
export const platformPoint = (i: number): Spot =>
  i === 6 ? { x: 10.855, z: -3.39 } : { x: platforms[i].x, z: platforms[i].z };
// Waypoints stay plain {x,z} in v1 save slots. A transit point leads all
// the way to the kerb, even if the player drives past on the adjacent lane.
export const routeName = (line: Stop['line']) => (line === '08' ? 'Bus 08' : 'Tram 03');
export function platformIndex(point: Spot | null) {
  if (!point) return -1;
  return platforms.findIndex((_, i) => {
    const p = platformPoint(i);
    return point.x === p.x && point.z === p.z;
  });
}
export function canBoardAt(i: number, p: Spot & { y: number }) {
  const q = platformPoint(i),
    stop = platforms[i];
  return (
    p.y > 0.02 &&
    p.y < 0.5 &&
    Math.hypot(q.x - p.x, q.z - p.z) < 1.85 &&
    (stop.z > 0 ? p.z >= stop.z - 0.65 : p.z <= stop.z + 0.62)
  );
}
