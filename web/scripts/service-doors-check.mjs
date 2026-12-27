import assert from 'node:assert/strict';
import { Box3, Matrix4, Vector3 } from 'three';
import { platforms } from '../src/game/services';
import { synchronizeTram } from '../src/game/simulation';

// Tram leaves share the body's position buffer. Only referenced vertices count.
function bounds(mesh, instance) {
  assert(mesh?.visible && mesh.geometry.index);
  mesh.updateWorldMatrix(true, false);
  const matrix = mesh.matrixWorld.clone();
  if (mesh.isInstancedMesh && instance === undefined) {
    const all = new Box3();
    for (let i = 0; i < mesh.count; i++) all.union(bounds(mesh, i));
    return all;
  }
  if (instance !== undefined) {
    const local = new Matrix4();
    mesh.getMatrixAt(instance, local);
    matrix.multiply(local);
  }
  const { index, attributes } = mesh.geometry,
    box = new Box3(),
    p = new Vector3();
  for (let i = 0; i < index.count; i++)
    box.expandByPoint(p.fromBufferAttribute(attributes.position, index.getX(i)).applyMatrix4(matrix));
  return box;
}
const mid = (b) => b.getCenter(new Vector3());

export function checkServiceDoors(w, life, dock) {
  const paint = w.scene.getObjectByName('Fermate • salita');
  const marks = Array.from({ length: paint.count }, (_, i) => bounds(paint, i))
    .filter((b) => b.max.x - b.min.x > 0.5)
    .map(mid);
  const bus = w.scene.getObjectByName('Harbour 08 • waterfront circuit');
  const states = platforms.map(() => []),
    idle = { ...dock.start, car: null, speed: 0 };
  let error = 0,
    done = 0,
    busGap = Infinity,
    tramGap = Infinity;
  life.reset();
  w.traffic = life.traffic;
  for (let frame = 0; frame < 14400 && done < 8; frame++) {
    const t = frame / 60;
    synchronizeTram(w, dock.tramPosition, t);
    life.step(1 / 60, t, idle, 0);
    for (const line of ['08', '03']) {
      const { at, doors, vehicle: v } = life.service(line, t);
      if (at < 0) continue;
      const poses = states[at],
        n = poses.length;
      const half = Math.abs(doors - 0.5) < 0.05;
      if (![doors < 0.001, half, doors > 0.999, half, doors < 0.005][n]) continue;
      const rail = line === '03',
        root = rail ? dock.fleet[7] : bus,
        stop = platforms[at];
      assert.equal(stop.line, line);
      // Put the draw-distance observer at the stop only during rendering.
      const saved = { ...idle };
      Object.assign(idle, { x: stop.x, z: stop.z });
      dock.update(t);
      life.draw(t);
      Object.assign(idle, saved);
      assert(root.visible && Math.abs(v.speed) < 0.01);
      const side = Math.sign(stop.z - v.z);
      const leaves = (rail ? ['1', '2'] : ['A', 'B'])
        .map((k) => {
          const mesh = root.getObjectByName((rail ? 'Old Town 3 • vestibule ' : 'Harbour 08 • boarding ') + k);
          const box = bounds(mesh);
          assert.equal(mesh.geometry.index.count, (rail ? 240 : 144) * 3);
          assert(box.max.y - box.min.y > (rail ? 1.74 : 2.02));
          assert((mid(box).z - v.z) * side > (rail ? 0.94 : 1.09) && (stop.z - mid(box).z) * side > 1);
          return box;
        })
        .sort((a, b) => a.min.x - b.min.x);
      if (!rail)
        for (const key of ['A', 'B']) {
          const back = mid(bounds(bus.getObjectByName('v1_door' + key)));
          assert((back.z - v.z) * side < -1 && Math.abs(back.x - stop.x) < 0.22);
        }
      if (!n) {
        const corners = marks.filter((p) => Math.abs(p.x - stop.x) < 1 && Math.abs(p.z - stop.z) < 1);
        assert.equal(corners.length, 2);
        const x = rail ? mid(leaves[at === 5 ? 1 : 0]).x : (leaves[0].max.x + leaves[1].min.x) / 2;
        const mismatch = Math.max(Math.abs(x - stop.x), Math.abs(x - (corners[0].x + corners[1].x) / 2));
        assert(mismatch < 0.012, `${line} ${stop.name}: door offset ${mismatch}`);
        error = Math.max(error, mismatch);
        if (!rail) assert(Math.abs(leaves[1].min.x - leaves[0].max.x - 0.029) < 0.001);
      } else {
        for (const [i, b] of leaves.entries()) {
          const travel = (mid(b).x - mid(poses[0][i]).x) * (i ? 1 : -1) * (rail ? -1 : 1);
          const expected = rail ? 0.64 * Math.max(0, (doors - 0.25) / 0.75) : 0.385 * doors;
          assert(Math.abs(travel - expected) < 0.002, `${stop.name}: slide ${travel}`);
          if (doors > 0.4) assert((mid(b).z - mid(poses[0][i]).z) * side > (rail ? 0.18 : 0.015));
          if (n === 2 && rail) {
            assert(!b.intersectsBox(poses[0][i]), 'Tram leaf still overlaps its closed footprint');
            tramGap = Math.min(tramGap, b.max.x - b.min.x);
          }
        }
        if (n === 2 && !rail) busGap = Math.min(busGap, leaves[1].min.x - leaves[0].max.x);
      }
      poses.push(leaves);
      if (n === 4) done++;
    }
  }
  assert.equal(done, 8, `Door poses per stop: ${states.map((s) => s.length)}`);
  assert(busGap > 0.79 && tramGap > 0.62);
  console.log(
    `40 door poses, 8 platforms: bus gap ${busGap.toFixed(3)} m, tram panel cleared ${tramGap.toFixed(3)} m, max alignment error ${error.toFixed(4)} m.`,
  );
  life.reset();
  synchronizeTram(w, dock.tramPosition, 0);
  dock.update(0);
  life.draw(0);
}
