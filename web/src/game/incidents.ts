import type { Spot, Target } from './layout';
import { dist } from './spatial';
import type { Goal } from './journey';
import type { Record5 } from './record';

export const clinic = { x: 278, z: -184.9 },
  desk = { x: 108, z: -63.5 },
  garage = { x: -54, z: -18 };
export const wharf = { x: 44, z: 10.2 },
  patient = { x: -45, z: 10.1 };
export const freight = [
  { x: 35.2, z: 10.1 },
  { x: 108, z: -46 },
  { x: 32, z: -146 },
  { x: -80, z: -96 },
  { x: -96, z: 10 },
];
export const assignments = {
  ledger: {
    name: 'The harbour ledger',
    pay: 220,
    description:
      'Get the ledger from the pair on the promenade. Talk them down or stop them, then return it to the police desk.',
  },
  seal: {
    name: 'Red seal',
    pay: 580,
    description:
      'Collect a marked case on foot. Cross three checkpoints in any vehicle, lose the search and deliver it in Ponente.',
  },
  aid: {
    name: 'Signal 112',
    pay: 140,
    description:
      'Reach a fallen worker near the garage, radio the ambulance and stay close until help arrives.',
  },
};
export function incidentGoal(r: Record5, p: Target, heat: number): Goal | null {
  const go = (point: Spot, task: string, radius = 2.1) => ({ point, task, radius });
  switch (r.active) {
    case 'ledger':
      return r.stage === 2
        ? go(desk, 'Return the ledger at the police desk on foot.')
        : go(
            wharf,
            r.stage
              ? 'Stop both rivals or make peace up close.'
              : 'On foot, talk to the rivals or confront them.',
            2.8,
          );
    case 'aid':
      return go(
        patient,
        r.stage === 0
          ? 'Go to the fallen worker and radio 112.'
          : r.stage === 1
            ? 'Stay with the worker until the ambulance arrives.'
            : 'Check on the worker to finish the call.',
      );
    case 'seal':
      if (!r.stage) return go(freight[0], 'Pick up the marked case by the seawall.');
      if (r.stage < 4)
        return go(
          freight[r.stage],
          p.car
            ? `Cross checkpoint ${r.stage} / 3 · Response will escalate.`
            : 'Get in a vehicle to cross the checkpoints.',
          7.8,
        );
      return go(
        freight[4],
        heat ? 'Lose the search, then deliver in Ponente.' : 'Hand over the case in Ponente on foot.',
      );
    default:
      return null;
  }
}
export function interaction(r: Record5, p: Target, wanted: number) {
  if (p.car || p.y > 0.6) return '';
  const here = (spot: Spot, radius = 2.1) => dist(p, spot) < radius;
  if (!wanted && here(desk) && r.held.length) return 'Release vehicles';
  if (!wanted && here(clinic, 1.9)) return 'Clinic · Treat injuries';
  if (r.active === 'ledger') {
    if (r.stage === 2) return !wanted && here(desk) ? 'Return ledger' : '';
    if (here(wharf, 3.4)) return 'Talk it out';
  }
  if (r.active === 'aid' && here(patient))
    return r.stage === 0 ? 'Call ambulance' : r.stage === 2 ? 'Help worker up' : '';
  if (r.active === 'seal') {
    if (!r.stage && here(freight[0])) return 'Take marked case';
    if (r.stage === 4 && here(freight[4]) && !wanted) return 'Deliver case';
  }
  return '';
}
