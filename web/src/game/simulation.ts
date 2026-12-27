import type { Player } from './player';
import type { Journey } from './journey';
import type { createLife } from './life';
import type { StreetsWorld } from './spatial';

// Position and velocity are sampled at simulation time, including on frames
// with multiple physics steps. The renderer never supplies collision poses.
export function synchronizeTram(w: StreetsWorld, position: (t: number) => number, t: number) {
  const car = w.tram;
  car.x = position(t);
  car.speed = (position(t + 1 / 60) - car.x) * 60;
}
export function stepCity(
  w: StreetsWorld,
  tram: (t: number) => number,
  player: Player,
  life: ReturnType<typeof createLife>,
  story: Journey,
  dt: number,
) {
  const t = story.clock;
  synchronizeTram(w, tram, t);
  const impact = player.step(dt, t),
    target = player.target;
  const encounter = life.step(dt, t, target, story.wanted);
  const hit = impact > 3.6 && story.collisionDelay <= 0;
  const respawn = story.step(dt, target, encounter, impact);
  return { target, encounter, respawn, hit };
}
