import type { Pose, Spot } from './layout';
export type UnitKind =
  'patrol' | 'tactical' | 'barrier' | 'helicopter' | 'coastguard' | 'ambulance' | 'fire' | 'tow';
export type Unit = Pose & {
  kind: UnitKind;
  speed: number;
  active: boolean;
  beacon: boolean;
  target?: Spot;
  working?: boolean;
};
export type Role = 'officer' | 'rival' | 'medic' | 'firefighter' | 'mechanic';
export type Fighter = Pose & {
  role: Role;
  stride: number;
  speed: number;
  hp: number;
  fall: number;
  strike: number;
  guard: boolean;
  flash: number;
  stun: number;
};
export type Gear = 'hands' | 'baton' | 'pulse' | 'sidearm' | 'scatter' | 'carbine';
export type ActionPose = {
  gear: Gear;
  aim: boolean;
  guard: boolean;
  attack: number;
  reload: number;
  dodge: number;
  cover: boolean;
  yaw: number;
  pitch: number;
};
