import assert from 'node:assert/strict';
import { StreetsWorld } from '../src/game/spatial';
import { Player } from '../src/game/player';

export function checkDoors(drive) {
  const w = new StreetsWorld();
  w.tram.x = -128;
  const input = { forward: 0, right: 0, yaw: 0, down: () => false };
  const dt = 1 / 60,
    pose = { x: 0, z: -96, y: 0, yaw: 0 };
  const player = new Player(w, drive, input, { first: false, reset() {} }, { knock() {}, note() {} }, pose);
  let completed = 0,
    poses = 0;
  for (const car of drive.cars) {
    w.parked = [car];
    for (let k = 0; k < 8; k++)
      for (const side of [-1, 0, 1]) {
        const yaw = (k * Math.PI) / 4,
          co = Math.cos(yaw),
          si = Math.sin(yaw);
        Object.assign(car, { ...pose, yaw, speed: 0, steer: 0 });
        const across = side * (car.width * 0.5 + 0.59),
          back = side ? 0 : car.length * 0.5 + 0.61;
        player.reset({ x: car.x + co * across - si * back, z: car.z + si * across + co * back, y: 0, yaw });
        assert.equal(player.nearest(), car);
        assert.equal(player.interact(), '');
        const hinge = car.root.getObjectByName('Cab door');
        let opened = 0;
        for (let n = 0; n < 44; n++) {
          player.step(dt, n * dt);
          drive.draw(car, dt, true, false, player.hero.entry, n * dt);
          if (hinge?.visible) {
            assert(hinge.position.z * hinge.rotation.y < 0);
            if (side) assert(hinge.rotation.y * side > 0);
            opened = Math.max(opened, Math.abs(hinge.rotation.y));
            poses++;
          }
        }
        assert(player.seated);
        if (hinge) assert(opened > 1);
        assert.equal(player.interact(), '');
        for (let n = 0; n < 44; n++) player.step(dt, n * dt);
        assert(!player.car && !w.blocked(player.hero.x, player.hero.z, 0.35, player.hero.y));
        completed++;
      }
  }
  // Walls on both sides, then progressively wider turning room.
  const c = drive.cars[0];
  w.parked = [c];
  Object.assign(c, pose);
  for (const [i, gap] of [0.6, 0.9, 1.5].entries()) {
    c.x = i * 12;
    const wall = gap + c.width / 2 + 0.05;
    for (const side of [-1, 1]) w.box(c.x + side * wall, c.z, 0.1, 7);
    player.reset(c, c);
    const result = player.interact();
    if (gap < 0.7) {
      assert.match(result, /blocked/);
      assert(player.seated);
      continue;
    }
    assert.equal(result, '');
    for (let n = 0; n < 44; n++) {
      player.step(dt, n * dt);
      drive.draw(c, dt, true, false, player.hero.entry, n * dt);
      const hinge = c.root.getObjectByName('Cab door');
      if (hinge.visible) {
        const edge = Math.abs(hinge.position.z) + 1.37 * Math.abs(Math.sin(hinge.rotation.y));
        assert(edge < wall - 0.05);
        poses++;
      }
    }
    assert(!player.car);
  }
  console.log(
    `Personal vehicles: ${completed} boarding and exit sequences, ${poses} open door poses, 3 wall spacings.`,
  );
}
