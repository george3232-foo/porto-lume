import type { Spot } from './layout';
import { dist } from './spatial';

// Front door centres. All six streetside entrances face south (+Z).
export const locations = {
  bakery: {
    name: 'Panificio Luna',
    x: 58.75,
    z: -24,
    area: 'Casa Limone',
    host: 'Sofia',
    color: 0xb54d32,
    service: 'Bakery',
  },
  tailor: {
    name: 'Sartoria',
    x: -13,
    z: -206.5,
    area: 'Centro Storico',
    host: 'Elena',
    color: 0x176765,
    service: 'Tailor',
  },
  pizza: {
    name: 'Pizzeria',
    x: 13,
    z: -206.5,
    area: 'Centro Storico',
    host: 'Rico',
    color: 0xa3363d,
    service: 'Pizzeria',
  },
  bank: {
    name: 'Banca Aurora',
    x: 57,
    z: -405,
    area: 'Distretto Finanziario',
    host: 'Chiara',
    color: 0x193b57,
    service: 'Bank',
  },
  books: {
    name: 'Libreria',
    x: 57,
    z: -459,
    area: 'San Marco',
    host: 'Theo',
    color: 0x993f39,
    service: 'Bookshop',
  },
  villa: {
    name: 'Villa Ginestra',
    x: 104.7,
    z: -458.5,
    area: 'San Marco',
    host: '',
    color: 0x215c4e,
    service: 'Villa',
  },
} as const;
export type Venue = keyof typeof locations;
export const venues = Object.keys(locations) as Venue[];
export function counter(id: Venue): Spot {
  const { x, z } = locations[id];
  return { x, z: z - 4.6 };
}
export function atCounter(p: Spot & { y: number }) {
  if (p.y > 0.5) return;
  return venues.find((id) => dist(p, counter(id)) < 1.6);
}
export function serviceAt(q: Spot) {
  return venues.find((id) => dist(q, counter(id)) < 0.02);
}

// Take GPS to the public approach, whatever side of a building happens to
// be nearest to its till. Reuse the same route when leaving a shop.
export const approaches: Record<Venue, number> = {
  bakery: 1.7,
  tailor: -196,
  pizza: -196,
  bank: -370,
  books: -440,
  villa: -440,
};
export function inside(p: Spot) {
  return venues.find((id) => {
    const { x, z } = locations[id];
    return Math.abs(p.x - x) < 4.41 && p.z <= z && p.z >= z - 9.21;
  });
}
