import { berths } from './fleetTypes';

export const tugBerth = { x: berths.tug.x, z: 23.5 };

// Freeze the waterfront's original LCG stream at the first sail. Navigation
// must be deterministic even when the scenery hasn't been constructed yet.
let seed = 14153424;
function random() {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed / 4294967296;
}
export const sails = Array.from({ length: 11 }, (_, i) => ({
  x: -180 + i * 36 + random() * 12,
  z: 48 + random() * 88,
  h: 5 + random() * 9,
}));
