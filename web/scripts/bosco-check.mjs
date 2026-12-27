import assert from 'node:assert/strict';
import * as T from 'three';
import { countryY, countryRoad } from '../src/game/country';

export function checkBosco(w) {
  const park = w.scene.getObjectByName('Bosco');
  assert(park?.isGroup);
  park.updateWorldMatrix(true, true);
  const p = new T.Vector3(),
    m = new T.Matrix4();
  let trees = 0,
    clearance = Infinity;
  // Use actual transformed vertices, including every tree instance. Include the
  // simplified far silhouettes, but count each rooted trunk just once.
  for (const o of park.children) {
    const tree = ['Pino', 'Leccio', 'Cipresso'].includes(o.name);
    const positions = o.geometry.attributes.position;
    for (let i = 0; i < (o.isInstancedMesh ? o.count : 1); i++) {
      if (o.isInstancedMesh) {
        o.getMatrixAt(i, m);
        m.premultiply(o.matrixWorld);
      } else m.copy(o.matrixWorld);
      let foot = Infinity;
      for (let j = 0; j < positions.count; j++) {
        p.fromBufferAttribute(positions, j).applyMatrix4(m);
        foot = Math.min(foot, p.y);
        assert(
          p.x >= -680 && p.x <= -432 && p.z >= -592 && p.z <= -196 && Number.isFinite(p.y),
          `${o.name} outside park`,
        );
        if (p.y > 5.1)
          clearance = Math.min(
            clearance,
            Math.abs(p.z + 518),
            Math.abs(p.z + 300),
            p.z >= -518 && p.z <= -300 ? Math.abs(p.x + 556) : Infinity,
          );
        else if (o.name === 'Sentiero dei pini') assert(!countryRoad(p.x, p.z), 'Trail overlaps through route');
      }
      if (tree) {
        trees++;
        p.setFromMatrixPosition(m);
        assert.equal(foot, countryY(p.x, p.z));
        assert(w.staticBlocked(p.x, p.z, 0.025, 5.12, 6.6), 'Missing trunk');
      }
    }
  }
  assert(trees > 900);
  assert(clearance >= 8, `Canopy or prop within ${clearance} m of road centre`);
  const clear = (x, z, r = 0.46) => assert(!w.staticBlocked(x, z, r, 5.12, 8.6), `Blocked at ${x}, ${z}`);
  for (let i = 0; i <= 80; i++) clear(-556 - i * 0.125, -400, 1.3);
  clear(-566, -400, 2);
  for (let j = 0; j <= 160; j++) clear(-556 + j * 0.25, -400);
  for (let j = 0; j <= 400; j++) {
    const z = -509 + j * 0.5;
    clear(-519 + 8 * Math.sin((z + 401) * 0.051) + 3 * Math.sin(z * 0.14), z);
  }
  for (const z of [-300, -518]) for (let x = -679; x <= -433; x++) clear(x, z, 4.9);
  for (let z = -518; z <= -300; z++) clear(-556, z, 2.2);
  for (let x = -600; x <= -574; x++)
    for (let z = -409; z <= -391; z++)
      if (Math.hypot((x + 587) / 15, (z + 400) / 10) < 0.95)
        assert(w.staticBlocked(x, z, 0.02, 5.12, 6.6), 'Pool is accessible');
  for (const [x, z] of [
    [-613, -400],
    [-532, -411],
    [-530, -405],
    [-531, -394],
    [-565, -404],
    [-570, -397],
  ])
    assert(w.staticBlocked(x, z, 0.05, 5.12, 6.6), 'Missing solid');
  const ray = new T.Raycaster();
  function hit(name, x, z, y = 40) {
    ray.set(new T.Vector3(x, y, z), new T.Vector3(0, -1, 0));
    return ray.intersectObject(park.getObjectByName(name), false)[0]?.point.y;
  }
  assert(Math.abs(hit('Cascata Azzurra', -585, -401) - 5.11) < 0.001);
  assert(Math.abs(hit('Calcare', -609, -389) - 26.3) < 0.001);
  assert(Math.abs(hit('Campo dei pini', -531, -394) - 5.926) < 0.001);
  assert(Math.abs(hit('Campo dei pini', -532, -411) - 7.18) < 0.001);
  // Shoot upward through the feet of the picnic table, benches and sign posts.
  for (const [x, z] of [
    [-531, -394],
    [-523, -391],
    [-614, -254],
  ])
    for (const d of [-1, 1])
      for (const j of [-0.85, -0.28, 0.28, 0.85]) {
        ray.set(new T.Vector3(x + d * 0.96, 4.8, z + j), new T.Vector3(0, 1, 0));
        assert(
          Math.abs(ray.intersectObject(park.getObjectByName('Campo dei pini'), false)[0]?.point.y - 5) < 0.001,
          'Unsupported picnic furniture',
        );
      }
  for (const z of [-405.14, -402.86]) {
    ray.set(new T.Vector3(-565, 4.8, z), new T.Vector3(0, 1, 0));
    assert(
      Math.abs(ray.intersectObject(park.getObjectByName('Campo dei pini'), false)[0]?.point.y - 5) < 0.001,
      'Unsupported trail sign',
    );
  }
  // Probe the sightline from eye height to both lips, excluding transparent spray.
  for (const [x, y] of [
    [-604.6, 20.12],
    [-597.55, 11.68],
  ]) {
    const eye = new T.Vector3(-566, 6.66, -400),
      dir = new T.Vector3(x, y, -400).sub(eye);
    ray.far = dir.length() - 0.1;
    ray.set(eye, dir.normalize());
    for (const name of ['Calcare', 'Edera', 'Sponde', 'Campo dei pini'])
      assert(!ray.intersectObject(park.getObjectByName(name), false).length, `${name} obscures falls`);
  }
  return { trees, clearance };
}
