import type { Goal } from './journey';
import { HALF, PARK, PLACES, type Car, type Spot, type Target } from './layout';
import { dist } from './spatial';
import { counter, locations, type Venue } from './venues';

export type Shift = { job: number; leg: number };
type Stop = { point: Spot; place: string; action: string };
type Offer = {
  name: string;
  employer: string;
  brief: string;
  pay: number;
  parcel?: 'breakfast' | 'papers';
  vehicle: (typeof PARK)[number] | null;
  stops: Stop[];
};

function shop(id: Venue, action: string): Stop {
  return { point: counter(id), place: locations[id].name, action };
}

// The south-facing businesses use the north kerb. Allow half the Relay's width plus clearance.
function kerb(id: Venue | 'levante', streetZ: number, action: string): Stop {
  const { x, name } = id === 'levante' ? { x: PLACES.fuel.x, name: 'Levante' } : locations[id];
  return { point: { x, z: streetZ - HALF + 1.25 }, place: name, action };
}

// Job and leg indices are part of the save format. Append new offers at the end.
const [red, riva, relay] = PARK;
export const offers: Offer[] = [
  {
    name: 'Workshop breakfast',
    employer: locations.bakery.name,
    brief: 'On foot · Collect Sofia’s warm rolls and take them to Elena at Sartoria.',
    pay: 110,
    parcel: 'breakfast',
    vehicle: null,
    stops: [shop('bakery', 'Collect warm rolls'), shop('tailor', 'Give Elena the rolls')],
  },
  {
    name: 'Lunch express',
    employer: locations.pizza.name,
    brief: 'Riva 95 · Pick up Rico’s pizzas and meet the bank staff by the plaza.',
    pay: 155,
    vehicle: riva,
    stops: [kerb('pizza', -196, 'Collect pizzas'), kerb('bank', -370, 'Deliver lunch')],
  },
  {
    name: 'The packing round',
    employer: 'Levante',
    brief: 'Relay PX24 · Haul flat cartons to Rico and Theo. Bring the empty pallets back to Levante.',
    pay: 400,
    vehicle: relay,
    stops: [
      kerb('levante', -46, 'Load cartons'),
      kerb('pizza', -196, 'Unload pizza boxes'),
      kerb('books', -440, 'Unload book mailers'),
      kerb('levante', -46, 'Return pallets'),
    ],
  },
  {
    name: 'The fitting',
    employer: locations.tailor.name,
    brief: 'R:TN · Take sample jackets to Banca Aurora and return with Chiara’s uniform order.',
    pay: 245,
    vehicle: red,
    stops: [
      kerb('tailor', -196, 'Collect samples'),
      kerb('bank', -370, 'Trade samples for order'),
      kerb('tailor', -196, 'Hand Elena the order'),
    ],
  },
  {
    name: 'First edition',
    employer: locations.books.name,
    brief: 'On foot · Bring the morning papers from Theo’s bookshop to the bank lobby.',
    pay: 65,
    parcel: 'papers',
    vehicle: null,
    stops: [shop('books', 'Pick up newspapers'), shop('bank', 'Leave papers with Chiara')],
  },
];

export function validShift(value: unknown): value is Shift {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const keys = Object.keys(value);
  if (keys.length !== 2 || !keys.includes('job') || !keys.includes('leg')) return false;
  const { job, leg } = value as Shift;
  return (
    Number.isInteger(job) &&
    job >= 0 &&
    job < offers.length &&
    Number.isInteger(leg) &&
    leg >= 0 &&
    leg < offers[job].stops.length
  );
}

const counterRadius = 1.6,
  // Room for a second vehicle alongside a previous drop, still restricted to
  // the north kerb and a complete stop.
  kerbRadius = 5.85,
  kerbDepth = 2.18;
export function workGoal({ job, leg }: Shift, p: Target, cars: Car[]): Goal {
  const { vehicle, stops } = offers[job];
  if (vehicle && p.car?.id !== vehicle.id) {
    const car = cars.find((c) => c.id === vehicle.id);
    return { point: car ?? null, task: `${p.car ? 'Switch to' : 'Get in'} the ${vehicle.name}`, radius: 3 };
  }
  const { point, place, action } = stops[leg];
  const how = vehicle ? 'Stop at kerb' : p.car ? 'Park and walk in' : 'At counter';
  return {
    point,
    task: `${place} · ${how} · ${action}`,
    radius: vehicle ? kerbRadius : counterRadius,
    kerbDepth: vehicle ? kerbDepth : undefined,
  };
}

export function workAction({ job, leg }: Shift, p: Target): string {
  const { vehicle, stops } = offers[job];
  const { point, action } = stops[leg];
  if (!(p.y >= 0 && p.y <= 0.5)) return '';
  const ready = vehicle
    ? p.car?.id === vehicle.id &&
      Math.abs(p.speed) < 0.25 &&
      Math.hypot((p.x - point.x) / kerbRadius, (p.z - point.z) / kerbDepth) < 1
    : !p.car && dist(p, point) < counterRadius;
  return ready ? action : '';
}

export function nextShift({ job, leg }: Shift): Shift | null {
  return leg + 1 < offers[job].stops.length ? { job, leg: leg + 1 } : null;
}
