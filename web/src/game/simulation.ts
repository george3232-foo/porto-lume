import type { Passage } from './passage';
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
  passage?: Passage,
) {
  const ops = story.operators;
  story.after?.step(dt, ops?.active?.pose ?? passage?.target ?? player.target);
  story.outing?.step(dt);
  if (ops?.active && story.after) {
    // Keep the on-foot checkpoint at the gate. A low approach must not
    // report a road collision or make traffic brake for a passing aircraft.
    story.clock += dt;
    synchronizeTram(w, tram, story.clock);
    ops.step(dt, story.after.c);
    const target = ops.active.pose;
    const encounter = life.step(dt, story.clock, { ...target, y: Math.max(5, target.y) }, 0);
    story.law?.step(dt, target, encounter, 0, true);
    return { target, encounter, respawn: '', hit: false };
  }
  if (passage?.aboard) {
    // Keep the courier at the last safe kerb for saves. Simulate traffic
    // around the moving camera without making the rider a road obstacle.
    story.clock += dt;
    synchronizeTram(w, tram, story.clock);
    const encounter = life.step(dt, story.clock, { ...passage.target, y: 5 }, 0);
    story.law?.step(dt, passage.target, encounter, 0, true);
    passage.step();
    return { target: passage.target, encounter, respawn: '', hit: false };
  }
  const t = story.clock;
  synchronizeTram(w, tram, t);
  w.approach?.(player.target, dt);
  const impact = player.step(dt, t),
    target = player.target;
  const law = story.law;
  const level = law?.allowed && story.wanted < 2 ? 0 : story.wanted;
  const encounter = life.step(dt, t, target, level, law?.r.known ?? undefined);
  const hit = impact > 3.6 && story.collisionDelay <= 0;
  const respawn = story.step(dt, target, encounter, impact);
  if (!respawn) law?.step(dt, target, encounter, impact, !!passage?.active);
  passage?.step();
  return { target, encounter, respawn, hit };
}
