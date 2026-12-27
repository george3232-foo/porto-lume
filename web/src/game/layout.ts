import type { Climate } from './skyState';
import type * as T from 'three';

// World coordinates in metres. North is -Z, heading measured clockwise from north.
export const X = [-134, -80, -32, 32, 82, 134];
export const Z = [1.7, -46, -96, -146, -196];
export const HALF = 5.4;
export type Spot = { x: number; z: number };
export type Pose = Spot & { y: number; yaw: number };
export const PLACES = {
  apartment: { x: 52, z: -10.3 }, // South-facing entrance, courtyard before the door; add stairs if desired.
  home: { x: 52, z: -7.7 }, // walkable entry approach
  garage: { x: -54, z: -10.1 }, // open, drive in from Via Marina
  fuel: { x: -106, z: -60 }, // forecourt, drive in from z=-46
  police: { x: 108, z: -59 },
  depot: { x: -59, z: -7.4 }, // van delivery departure
  market: { x: 20, z: 3.6 },
  pier: { x: 94, z: 9.7 },
};
export const PARK = [
  { id: 0, name: 'R:TN', x: 14, z: 5.07, yaw: Math.PI / 2 },
  { id: 8, name: 'Riva 95', x: -9.08, z: 6.49, yaw: -Math.PI / 2 },
  { id: 2, name: 'Relay PX24', x: -66, z: 4.96, yaw: -Math.PI / 2 },
] as const;
export type Car = Pose & {
  damage?: number;
  burning?: boolean;
  id: number;
  name: string;
  root: T.Group;
  speed: number;
  steer: number;
  distance: number;
  lights: boolean;
  width: number;
  length: number;
};
export type Target = Pose & { speed: number; car: Car | null };
export type Traffic = Pose & { speed: number; width: number; length: number; police: boolean };
export type Encounter = { copDistance: number; seen: boolean; impact: number; nearMiss: boolean };
export type HeroPose = Pose & {
  speed: number;
  stride: number;
  grounded: boolean;
  vy: number;
  first: boolean;
  entry: number;
  time: number;
};
export type Move = Spot & { hit: boolean; impact: number };
export type Mover = 'player' | 'vehicle' | 'traffic';
export interface World {
  climate?: Climate;
  scene: T.Scene;
  parked: Car[];
  // solid axis-aligned collider centred at x,z; width along x, depth along z; optional bottom,top Y, absolute (defaults 0..4).
  box(x: number, z: number, width: number, depth: number, bottom?: number, top?: number): void;
  // Register walkable surface/ramp/steps. highest support <= current y+.3 is used; base height is always determined by terrain.
  floor(
    x: number,
    z: number,
    width: number,
    depth: number,
    height: number | ((x: number, z: number) => number),
  ): void;
  height(x: number, z: number, y?: number): number;
  // Move one fixed-step displacement, respecting colliders and sliding. impact: fraction of displacement blocked (0..1).
  // Car collision checks use multiple circles when yaw/length are provided. Radius is half width. Ignore self car.
  move(
    x: number,
    z: number,
    dx: number,
    dz: number,
    radius: number,
    y: number,
    actor: Mover,
    yaw?: number,
    length?: number,
    ignore?: Car,
  ): Move;
  blocked(x: number, z: number, radius: number, y: number, ignore?: Car): boolean;
}
