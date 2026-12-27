import assert from 'node:assert/strict';

export function checkDamage(w, drive) {
  const traffic = { parked: w.parked, traffic: w.traffic, responders: w.responders };
  const results = [];
  try {
    Object.assign(w, { parked: [], traffic: [], responders: [] });
    for (const car of drive.cars) {
      const saved = { ...car };
      const pose = {
        x: 0,
        z: -96,
        y: w.height(0, -96),
        yaw: Math.PI / 2,
        speed: 0,
        steer: 0,
        distance: 0,
        burning: false,
      };
      const part = (name) => car.root.getObjectByName(name);
      const draw = (damage, first = false, burning = false, time = 1) => {
        Object.assign(car, { damage, burning });
        drive.draw(car, 0, true, first, 1, time);
      };
      const run = (damage, axis = 1, speed = 0) => {
        Object.assign(car, pose, { damage, speed });
        for (let i = 0; i < 30; i++) assert.equal(drive.step(car, 1 / 60, axis, 0.5, false), 0);
        return { speed: car.speed, steer: car.steer };
      };
      try {
        const clean = run(0),
          hurt = run(75);
        assert.deepEqual(run(24.99), clean);
        assert(run(25).speed < clean.speed);
        assert(hurt.speed > 0 && hurt.speed < clean.speed * 0.6 && hurt.steer < clean.steer);
        assert.equal(run(100).speed, 0);
        assert.equal(run(100, -1).speed, 0);
        assert(run(100, 1, 4).speed < 4);
        Object.assign(car, pose, { lights: true });
        const smoke = part('Engine plume'),
          visor = part('Cockpit fractures'),
          lamp = part('Broken lens'),
          scuffs = part('Panel scuffs');
        const flat = () => car.root.children.filter((o) => o.scale.y < 1);
        draw(12);
        assert(scuffs.visible && !visor.visible && !lamp.visible && !smoke.visible);
        draw(30, true);
        assert(visor.visible && visor.parent.visible);
        draw(45);
        assert(!visor.visible && lamp.visible && !smoke.visible);
        if (car.id !== 8) assert(part('Glass fractures').visible);
        draw(60);
        assert(smoke.visible && smoke.count === 7);
        const matrix = smoke.instanceMatrix.array.slice();
        draw(60, false, false, 1.25);
        assert.notDeepEqual(smoke.instanceMatrix.array, matrix);
        draw(75);
        assert.equal(flat().length, 1);
        const tyre = flat()[0];
        const compressed = tyre.position.y;
        draw(0);
        assert(Math.abs(tyre.position.y * 0.77 - compressed) < 1e-6);
        // On the A1 ramp the wheel must compress about its own road support.
        Object.assign(car, { x: 177, z: -685.5, y: w.height(177, -685.5) });
        draw(100, false, true);
        const hub = tyre.getWorldPosition(tyre.position.clone());
        const road = w.height(hub.x, hub.z, car.y);
        assert(Math.abs(hub.y - compressed - road - 0.002) < 1e-6);
        assert.equal(smoke.parent, part('v' + car.id + '_body').parent);
        assert(Number.isFinite(drive.seat(car).y));
        assert(smoke.visible && smoke.count === 19 && smoke.instanceMatrix.array.every(Number.isFinite));
        draw(100);
        assert(smoke.visible && smoke.count === 10);
        draw(0);
        assert(!smoke.visible && !visor.visible && !scuffs.visible && !lamp.visible && !flat().length);
        assert.deepEqual(run(0), clean);
        results.push({ name: car.name, clean, hurt });
      } finally {
        delete car.damage;
        delete car.burning;
        Object.assign(car, saved);
        drive.draw(car, 0, false, false, 0, 0);
      }
    }
  } finally {
    Object.assign(w, traffic);
  }
  return results;
}
