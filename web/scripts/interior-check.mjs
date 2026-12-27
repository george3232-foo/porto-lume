import assert from 'node:assert/strict';
import * as T from 'three';
import { View } from '../src/game/view';
import { locations, approaches, atCounter } from '../src/game/venues';

// Check the rendered surfaces as well as the shared static and sliding colliders.
export function checkInteriors(w, interiors) {
  const old = { innerWidth: globalThis.innerWidth, innerHeight: globalThis.innerHeight };
  Object.assign(globalThis, { innerWidth: 1366, innerHeight: 768 });
  const dt = 1 / 60;
  let samples = 0,
    supports = 0,
    poses = 0,
    worst = 0,
    narrow = 10,
    walks = 0,
    lowest = Infinity,
    peak = 0;
  try {
    assert.equal(interiors.rooms.length, 6);
    for (const room of interiors.rooms) {
      const { root, id } = room,
        { x, z } = locations[id];
      root.updateMatrixWorld(true);
      const floor = root.getObjectByName('Floor and walls'),
        models = root.getObjectByName('Furnishings');
      assert(models.geometry.attributes.position.count < 48000 && models.geometry.index.count < 76000);
      peak = Math.max(peak, models.geometry.attributes.position.count);
      for (const obj of root.children) {
        if (!obj.isMesh) continue;
        assert(obj.geometry.index.count < 90000);
        for (const a of Object.values(obj.geometry.attributes)) assert(a.array.every(Number.isFinite));
      }
      // Test base vertices of tables, cabinets, queue posts, chairs and pots.
      const ray = new T.Raycaster(new T.Vector3(), new T.Vector3(0, -1, 0), 0, 0.25);
      const feet = new Set();
      for (const mesh of [models, root.getObjectByName('Uniform')].filter(Boolean)) {
        const p = mesh.geometry.getAttribute('position');
        for (let i = 0; i < p.count; i++) {
          const v = new T.Vector3().fromBufferAttribute(p, i).applyMatrix4(mesh.matrixWorld);
          if (Math.abs(v.y - 0.16) > 0.0001) continue;
          const key = `${v.x},${v.z}`;
          if (feet.has(key)) continue;
          feet.add(key);
          ray.ray.origin.set(v.x, v.y + 0.05, v.z);
          const hit = ray.intersectObject(floor, false)[0];
          assert(hit, `No floor beneath ${id} ${key}`);
          const error = Math.abs(hit.point.y - v.y);
          assert(error < 0.0021, `Unseated base ${id} ${key}: ${error}`);
          worst = Math.max(worst, error);
          supports++;
        }
      }
      assert(feet.size > 22, id);
      const doors = root.children.filter((n) => n.name === 'Door');
      assert.equal(doors.length, 2);
      for (let step = 0; step <= 90; step++) {
        room.slide(step / 90);
        root.updateMatrixWorld(true);
        const [left, right] = doors.map((o) => new T.Box3().setFromObject(o, true));
        assert(!left.intersectsBox(right));
        for (const b of [left, right]) {
          // Closest separation from the floor, track and lining at every pose.
          const clear = Math.min(b.min.y - 0.16, 2.718 - b.max.y, -0.26 - (b.max.z - z));
          assert(clear > 0.0039 && b.min.z > z - 0.55 && b.min.x > x - 1.81 && b.max.x < x + 1.81);
          lowest = Math.min(lowest, clear);
          for (const u of [b.min.x + 0.002, b.max.x - 0.002])
            assert(w.staticBlocked(u, z - 0.36, 0.001, 0.37, 0.59));
        }
        const clear = right.min.x - left.max.x;
        if (step === 0) assert(clear < 0.005 && w.staticBlocked(x, z - 0.36, 0.3, 0.16));
        else assert(!w.staticBlocked(x, z - 0.36, Math.min(0.8, clear / 2 - 0.002), 0.16));
        if (step === 90) {
          assert(clear > 1.84);
          narrow = Math.min(narrow, clear);
        }
        poses++;
      }
      assert(w.move(x, z + 2, 0, -3, 0.31, 0.12, 'vehicle', 0, 1.8).hit, `Scooter in ${id}`);
      // Test the clear last stretch from the south footway to each door.
      const kerb = approaches[id] - 6.85;
      for (let v = kerb; v > z - 4.75; v -= 0.12) {
        assert(!w.staticBlocked(x, v, 0.33, w.height(x, v), 1.99), `Obstructed aisle ${id} at ${v}`);
      }
      for (const aspect of [390 / 844, 1366 / 768])
        for (const offset of [-0.38, 0, 0.38]) {
          room.slide(0);
          const views = [false, true].map((first) => {
            const input = { yaw: 0, pitch: -0.12, down: () => false, aimed: -Infinity };
            const view = new View(w, input);
            view.cam.aspect = aspect;
            view.first = first;
            return view;
          });
          let p = {
            x: x + offset,
            z: z + 6.05,
            y: 0.12,
            car: null,
            yaw: 0,
            speed: 6.64,
            stride: 0,
            grounded: true,
            time: 0,
            entry: 0,
          };
          for (const side of [1, -1]) {
            const dest = z + (side === 1 ? -4.6 : 6.05);
            p.yaw = side === 1 ? 0 : Math.PI;
            for (const view of views) view.reset(p.yaw);
            for (let k = 0; k < 101; k++) {
              room.approach(p, dt);
              const dz = -side * Math.min(6.64 * dt, Math.abs(dest - p.z));
              const q = w.move(p.x, p.z, 0, dz, 0.302, p.y, 'player');
              assert(!q.hit, `Entry ${id}: ${p.x},${p.z}`);
              p = {
                ...p,
                z: q.z,
                y: w.height(q.x, q.z, p.y),
                stride: p.stride + Math.abs(dz),
                time: p.time + dt,
              };
              for (const view of views) {
                view.set(p, p, false, null, dt);
                const lens = view.cam.position;
                assert(Number.isFinite(lens.x + lens.y + lens.z));
                assert(
                  !w.staticBlocked(lens.x, lens.z, 0.09, lens.y - 0.13, lens.y + 0.11),
                  `Camera hit ${id}: ${lens.toArray()}`,
                );
                samples++;
              }
            }
            assert(Math.abs(p.z - dest) < 0.001);
            assert.equal(atCounter(p), side === 1 ? id : undefined);
            walks++;
          }
          room.approach(p, 1);
          assert(w.staticBlocked(x, z - 0.36, 0.23, 0.16));
        }
    }
  } finally {
    Object.assign(globalThis, old);
  }
  const report = {
    rooms: 6,
    supports,
    maxGapMm: +(worst * 1000).toFixed(3),
    poses,
    doorTravelClearanceMm: +(lowest * 1000).toFixed(2),
    openLeafGap: +narrow.toFixed(3),
    walks,
    cameras: samples,
    maxFurnitureVertices: peak,
  };
  console.log('Interiors:', JSON.stringify(report));
  return report;
}
