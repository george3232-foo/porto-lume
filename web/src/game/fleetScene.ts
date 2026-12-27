import * as T from 'three';
import type { StreetsWorld } from './spatial';
import type { buildHarbor } from './portGame';
import type { RigArt, RigDraw, Duty } from './fleetTypes';
import { createTug, tugArt } from './tugDuty';
import { createRail, railArt } from './railDuty';
import { createFork, forkArt } from './forkDuty';
import { createDigger, diggerArt } from './diggerDuty';
import { createPlane } from './planeDuty';
import { createHeli } from './heliDuty';
import { planeArt, heliArt } from './aviationArt';
import { duties } from './fleetTypes';

export function fleetScene(w: StreetsWorld, port: ReturnType<typeof buildHarbor>) {
  const f = port.fleet;
  const rigs = {
    tug: createTug(),
    rail: createRail(port),
    fork: createFork(),
    digger: createDigger(),
    plane: createPlane(),
    heli: createHeli(),
  };
  const art: Record<Duty, RigArt> = {
    tug: tugArt(w, f, rigs.tug),
    rail: railArt(w, f, rigs.rail),
    fork: forkArt(w, f, rigs.fork),
    digger: diggerArt(w, f, rigs.digger),
    plane: planeArt(w, f, rigs.plane),
    heli: heliArt(w, f, rigs.heli),
  };
  // Below the open backs of the diorama add the distant sea visible from a
  // high pilot's seat. Leave all existing canal and quay surfaces in place.
  const coast = new T.Mesh(new T.PlaneGeometry(3800, 2300), new T.MeshLambertMaterial({ color: 0x217e96 }));
  coast.name = 'Golfo di Porto Lume';
  coast.rotation.x = -Math.PI / 2;
  coast.position.set(0, -2.6, -220);
  w.scene.add(coast);
  function draw(active: Duty | undefined, frame: Omit<RigDraw, 'active'>) {
    for (const id of duties)
      art[id].draw({ ...frame, active: active === id, first: frame.first && active === id });
  }
  return { rigs, draw };
}
