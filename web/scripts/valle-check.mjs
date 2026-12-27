import assert from 'node:assert/strict';
import { Matrix4, Vector3 } from 'three';
import { countryY } from '../src/game/country';

export function checkValle(w) {
  const root = w.scene.getObjectByName('Valle Verde');
  assert(root?.isGroup);
  root.updateWorldMatrix(true, true);
  const matrix = new Matrix4(),
    p = new Vector3(),
    pivot = new Vector3();
  let road = Infinity,
    gate = Infinity,
    feet = 0,
    trees = 0,
    sheep = 0,
    vines = 0;
  const rotor = root.getObjectByName('Vele del mulino');
  rotor.getWorldPosition(pivot);
  let radius = 0,
    east = -Infinity;
  root.traverse((o) => {
    if (!o.isMesh) return;
    const g = o.geometry,
      pos = g.attributes.position;
    assert(pos.count <= 60000 && g.index.count <= 90000, o.name);
    for (let i = 0; i < (o.isInstancedMesh ? o.count : 1); i++) {
      if (o.isInstancedMesh) {
        o.getMatrixAt(i, matrix);
        matrix.premultiply(o.matrixWorld);
      } else matrix.copy(o.matrixWorld);
      let bottom = Infinity;
      for (let j = 0; j < pos.count; j++) {
        p.fromBufferAttribute(pos, j).applyMatrix4(matrix);
        assert(
          p.x >= 412 && p.x <= 692 && p.z >= -594 && p.z <= -196 && p.y >= 2.999 && Number.isFinite(p.y),
          o.name,
        );
        bottom = Math.min(bottom, p.y);
        if (o === rotor) {
          radius = Math.max(radius, Math.hypot(p.y - pivot.y, p.z - pivot.z));
          east = Math.max(east, p.x);
        }
        if (p.y < 3.1) continue;
        road = Math.min(
          road,
          Math.abs(p.z + 300),
          Math.abs(p.z + 518),
          Math.hypot(p.x - 564, Math.max(0, -518 - p.z, p.z + 300)),
        );
        gate = Math.min(gate, Math.hypot(p.x - 548, p.z + 386));
      }
      if (o.isInstancedMesh && o.name !== 'Al pascolo') {
        p.setFromMatrixPosition(matrix);
        assert(Math.abs(bottom - countryY(p.x, p.z)) < 0.001, o.name);
        feet++;
        if (o.name === 'Girasoli') continue;
        assert(w.staticBlocked(p.x, p.z, 0.04, 3, 3.8), o.name);
        if (o.name === 'Pecore') sheep++;
        else if (o.name === 'Filari di uva nera') vines++;
        else if (o.name !== 'Fieno') trees++;
      }
      if (o.name === 'Uniform') assert(Math.abs(bottom - 3.022) < 0.001, 'Attendant shoes');
    }
  });
  assert(sheep === 24 && trees >= 400 && vines >= 400);
  // Check the entire two-metre arrival disc independently of mesh tessellation.
  assert(!w.staticBlocked(548, -386, 2, 3, 6.6));
  assert(road >= 8 && gate >= 2, `Road ${road}, arrival ${gate}`);
  // The mill axle intentionally meets the rotor. Measure the masonry separately above the door.
  const tower = root.getObjectByName('Mulino del Sole'),
    wall = tower.geometry.attributes.position;
  let west = Infinity;
  for (let j = 0; j < wall.count; j++) {
    p.fromBufferAttribute(wall, j).applyMatrix4(tower.matrixWorld);
    if (Math.abs(p.y - pivot.y) < 0.34 && Math.abs(p.z - pivot.z) < 0.34) continue;
    west = Math.min(west, p.x);
  }
  const underneath = pivot.y - radius - 3;
  assert(radius > 9 && underneath > 3.55 && west - east > 1, 'Sail sweep');
  assert(w.staticBlocked(pivot.x, pivot.z, 0.05, pivot.y - radius, pivot.y + radius));
  for (const [x, z] of [
    [473, -386],
    [506, -386],
    [544.6, -386],
    [543.46, -386],
    [636, -400],
    [602, -410],
  ])
    assert(w.staticBlocked(x, z, 0.1, 3, 3.6), `Missing support ${x} ${z}`);
  for (let x = 548; x <= 564; x += 0.25) {
    assert.equal(w.height(x, -386, 3), 3);
    assert(!w.staticBlocked(x, -386, 2, 3, 6.6), `Delivery route ${x}`);
  }
  for (let z = -508; z <= -310; z += 0.5) assert(!w.staticBlocked(564, z, 2.85, 3, 8), `Farm track ${z}`);
  for (const z of [-518, -300])
    for (let x = 412; x <= 692; x += 0.5) assert(!w.staticBlocked(x, z, 5.38, 3, 8), `Road ${x} ${z}`);
  console.log(
    `Valle Verde: ${feet} grounded instances (${trees} trees, ${vines} vines, ${sheep} sheep), ${road.toFixed(2)} m road reserve, ${gate.toFixed(2)} m nearest arrival vertex, ${underneath.toFixed(2)} m under sails, ${(west - east).toFixed(2)} m to mill.`,
  );
}
