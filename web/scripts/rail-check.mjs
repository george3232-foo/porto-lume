import assert from 'node:assert/strict';
import { PerspectiveCamera, Raycaster, Vector3, Box3 } from 'three';
import { STOP, coaches } from '../src/routes';
import { berths } from '../src/game/fleetTypes';
import { initialClimate } from '../src/game/skyState';
import { createRail, railArt, lookout, track } from '../src/game/railDuty';

export function checkRail(w, dock) {
  const gate = berths.rail,
    rig = createRail(dock),
    engine = dock.fleet[6],
    original = new Set([...engine.children, ...w.scene.children]),
    art = railArt(w, dock.fleet, rig),
    desk = engine.children.find((o) => !original.has(o) && o.name === 'Harbour Line • driving desk'),
    climate = initialClimate(),
    cam = new PerspectiveCamera();
  const leaves = [];
  engine.traverse((o) => {
    if (o.name.startsWith('Sliding leaf')) leaves.push(o);
  });
  assert.equal(leaves.length, 4);
  const axle = engine.getObjectByName('Coach axle'),
    rod = engine.getObjectByName('v6_rod_left');
  const p = rig.pose,
    step = 1 / 60;
  let tick = 16 * 60,
    metres = 0;
  const now = () => tick / 60;
  function run(frames, forward = 0, brake = false) {
    for (let i = 0; i < frames; i++) {
      const x = p.x;
      tick++;
      rig.step({ forward, brake, right: 0, up: 0 }, step, now(), climate);
      assert(Math.abs(p.x - x) <= 16 * step + 1e-6);
      if (!rig.waiting) {
        const train = dock.rail.route(now());
        assert(Math.abs(train.x - p.x) < 1e-5);
        if (train.doors > 0) assert(p.speed === 0 && (p.x === STOP || p.x === lookout));
        if (rig.exit) assert(Math.abs(p.x - STOP) <= 1.2 && p.speed === 0);
        metres += Math.abs(p.x - x);
      }
    }
  }
  function draw(first) {
    dock.update(now());
    art.draw({ active: true, first, cam, clock: now(), climate, reduced: true });
    engine.updateWorldMatrix(true, true);
  }
  function cab(east) {
    draw(true);
    const { eye, yaw, pitch } = rig.frame();
    assert.equal(Math.sin(yaw), east ? 1 : -1);
    const ray = new Raycaster(
      new Vector3(eye.x, eye.y, eye.z),
      new Vector3(Math.sin(yaw), Math.tan(pitch), 0).normalize(),
      0,
      12,
    );
    for (const { object } of ray.intersectObject(engine, true)) {
      let shown = true;
      object.traverseAncestors((o) => {
        shown &&= o.visible;
      });
      assert(!shown || !object.visible, `Obstructed cab: ${object.name}`);
    }
    assert(desk.visible);
    draw(false);
    for (const name of ['v6_body', 'Heritage saloon 1', 'Heritage saloon 2'])
      assert(engine.getObjectByName(name).visible);
    assert.equal(desk.visible, false);
  }
  const path = [
    [2.48, -3.15],
    [2.48, -11.34],
    [gate.x, -11.34],
    [gate.x, gate.z],
  ];
  let height = 0;
  for (let j = 1; j < path.length; j++) {
    for (let i = 0; i <= 150; i++) {
      const [x, z] = path[j].map((end, k) => path[j - 1][k] + ((end - path[j - 1][k]) * i) / 150);
      height = w.height(x, z, height);
      assert(!w.staticBlocked(x, z, 0.29, height), 'Rail gate approach blocked');
    }
  }
  assert.equal(height, gate.y);
  assert.equal(w.height(gate.x, gate.z, gate.y), gate.y);
  const platform = new Box3().setFromObject(w.scene.getObjectByName('Belvedere • panoramic halt'));
  for (const dx of coaches) assert(lookout + dx > platform.min.x + 1.5 && lookout + dx < platform.max.x - 1.5);
  rig.start(now());
  rig.act();
  run(120, 1);
  draw(true);
  assert(rig.waiting && !rig.done && !rig.exit && Math.abs(engine.position.x - STOP) > 10);
  run(39 * 60 + 10);
  assert(!rig.waiting && rig.exit && !rig.done);
  cab(false);
  const errors = [];
  for (const sign of [1, -1]) {
    const target = sign > 0 ? lookout : STOP;
    if (sign < 0) {
      climate.wet = 1;
      climate.night = 1;
    }
    const before = rod.position.clone(),
      rotation = axle.rotation.z;
    run(120, sign);
    const v = Math.abs(p.speed);
    run(15);
    assert(Math.abs(p.speed) < v && Math.abs(p.speed) > 0);
    rig.act();
    draw(false);
    assert(!rig.exit && !rig.done && leaves.every((o) => Math.abs(o.position.x) === 0.26));
    assert(rod.position.distanceTo(before) > 0.001 && axle.rotation.z !== rotation);
    cab(sign < 0);
    for (let i = 0; i < 900 && !rig.status().task.includes('Brake now'); i++) run(1, sign);
    run(360, 0, true);
    errors.push(Math.abs(p.x - target));
    assert.equal(rig.status().action, 'Doors');
    rig.act();
    run(219, sign);
    draw(false);
    assert(!rig.exit && !rig.done && p.x === target && leaves.every((o) => Math.abs(o.position.x) > 0.78));
    const riders = [5, 6, 9, 10].map((i) => dock.rail.rider(i, now()));
    for (const dx of coaches)
      assert(riders.some((o) => Math.abs(o.x - target - dx) < 0.95 && o.z > track + 0.35));
    rig.act();
    run(293, sign);
    assert(!rig.done && !rig.exit && p.x === target);
    run(155);
    draw(false);
    assert(leaves.every((o) => Math.abs(o.position.x) === 0.26));
  }
  assert(rig.exit && rig.done);
  rig.stop();
  assert(!rig.done);
  draw(false);
  assert(Math.abs(engine.position.x - STOP) < 1e-6);
  assert(dock.rail.route(now() + 6).x < STOP - 1);
  const trip = metres;
  rig.start(now());
  run(21 * 60, 1);
  assert.equal(p.x, -144);
  assert(!rig.done && !rig.exit);
  run(23 * 60, -1);
  assert.equal(p.x, 40);
  assert(!rig.exit && !rig.done);
  rig.stop();
  assert.equal(dock.rail.route(now()).x, 40);
  assert(Math.abs(dock.rail.route(now() + 8).x - STOP) < 1e-5);
  dock.update(0);
  for (const child of [...engine.children, ...w.scene.children])
    if (!original.has(child)) child.removeFromParent();
  console.log(
    'Rail: metres, dry/wet braking error (m)',
    trip.toFixed(2),
    errors.map((n) => n.toFixed(3)),
  );
}
