import type * as T from 'three';
import type { Spot, Target } from './layout';
import type { Climate } from './skyState';

export const duties = ['tug', 'rail', 'fork', 'digger', 'plane', 'heli'] as const;
export type Duty = (typeof duties)[number];
export const berths = {
  tug: { x: -57, y: 0.12, z: 15.85, name: 'Mira', job: 'Harbour tow', place: 'West quay', fee: 220 },
  rail: {
    x: -5.5,
    y: 5.218,
    z: -12.82,
    name: 'Black Cherry',
    job: 'Harbour Line',
    place: 'Centrale · platform 1',
    fee: 260,
  },
  fork: { x: 110, y: 0.12, z: 15.85, name: 'Quay 25', job: 'Pallet freight', place: 'East pier', fee: 180 },
  digger: { x: -110, y: 0.12, z: 15.85, name: 'Quarry HX 07', job: 'Bulk cargo', place: 'West pier', fee: 200 },
  plane: { x: 924, y: 0, z: -352, name: 'Waypost', job: 'Airmail', place: 'Departures · gate 1', fee: 360 },
  heli: { x: 960, y: 0, z: -352, name: 'Gabbiano', job: 'Air rescue', place: 'Departures · gate 2', fee: 320 },
};
// Three continuous signed axes in [-1,1] and a held service brake. Space is edge triggered.
export type RigInput = { forward: number; right: number; up: number; brake: boolean };
export type RigStatus = {
  task: string; // next instruction, aim for <= 52 characters
  gauge: string; // e.g. 'ALT 63 m · 18 m/s', aim for <= 28 characters
  action: string; // short Space label, empty if unused
  point: Spot | null; // current target for HUD guidance; handled by core
};
export type RigFrame = {
  eye: { x: number; y: number; z: number }; // world coords
  lift: number;
  reach: number;
  pitch?: number;
  roll?: number;
  yaw?: number;
  tilt?: number;
};
export interface Rig {
  readonly id: Duty;
  readonly pose: Target;
  readonly done: boolean; // earned objective
  readonly exit: boolean; // safe at origin, F hands back (pay only if done)
  start(clock: number): void;
  stop(): void;
  step(input: RigInput, dt: number, clock: number, climate: Climate): void;
  act(): void;
  status(): RigStatus;
  frame(): RigFrame;
}
export type RigDraw = {
  active: boolean;
  first: boolean;
  cam: T.PerspectiveCamera;
  clock: number;
  climate: Climate;
  reduced: boolean;
};
export interface RigArt {
  draw(frame: RigDraw): void;
}
