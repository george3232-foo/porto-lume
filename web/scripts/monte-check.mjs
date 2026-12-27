import assert from 'node:assert/strict';
import * as T from 'three';
import { countryLane, countryY } from '../src/game/country';

export function checkMonte(w) {
  const root = w.scene.getObjectByName('Monte Alto');
  assert(root?.isGroup);
  root.updateWorldMatrix(true, true);
  // Exact point-to-polyline distances, including the connector and both end caps.
  const segments = [];
  function edge(x, z, u, v) {
    const dx = u - x,
      dz = v - z;
    segments.push({ x, z, dx, dz, inverse: 1 / (dx * dx + dz * dz) });
  }
  for (const north of [false, true])
    for (let i = 696; i < 1112; i += 4)
      edge(-i, countryLane(-1, north, i), -i - 4, countryLane(-1, north, i + 4));
  edge(-1112, -518, -1112, -300);
  const p = new T.Vector3(),
    matrix = new T.Matrix4();
  let gap = Infinity,
    trees = 0,
    toes = 0,
    deep = 0,
    shallow = Infinity,
    arrival = Infinity,
    shrubs = 0;
  root.traverse((o) => {
    if (!o.isMesh) return;
    const pos = o.geometry.attributes.position;
    for (let i = 0; i < (o.isInstancedMesh ? o.count : 1); i++) {
      if (o.isInstancedMesh) {
        o.getMatrixAt(i, matrix);
        matrix.premultiply(o.matrixWorld);
      } else matrix.copy(o.matrixWorld);
      let foot = Infinity;
      for (let j = 0; j < pos.count; j++) {
        p.fromBufferAttribute(pos, j).applyMatrix4(matrix);
        assert(
          p.x >= -1204 && p.x <= -696 && p.z >= -592 && p.z <= -196 && Number.isFinite(p.y),
          `${o.name} outside Monte`,
        );
        const depth = countryY(p.x, p.z) - p.y;
        foot = Math.min(foot, p.y);
        if (o.name === 'Monte • calcarenite' && depth > 0.2) {
          assert(Math.abs(depth - 0.28) < 0.001, 'Rock toe does not follow mountain grade');
          toes++;
        }
        if (depth < -0.1) arrival = Math.min(arrival, Math.hypot(p.x + 1128, p.z + 404));
        if (p.x > -1112 - gap && (p.z > -342 - gap || p.z < -481 + gap || p.x < -1112 + gap))
          for (const s of segments) {
            const x = p.x - s.x,
              z = p.z - s.z;
            if (Math.abs(x) > gap + 4 || Math.abs(z) > gap + Math.abs(s.dz)) continue;
            const t = Math.min(1, Math.max(0, (x * s.dx + z * s.dz) * s.inverse));
            gap = Math.min(gap, Math.hypot(x - t * s.dx, z - t * s.dz));
          }
      }
      if (o.name === 'Monte • macchia') shrubs++;
      if (o.name === 'Monte • pineta' || o.name === 'Monte • cipressi') {
        p.setFromMatrixPosition(matrix);
        const y = countryY(p.x, p.z);
        assert(Math.abs(p.y - y) < 0.001 && foot < y && y - foot < 0.25, 'Tree root mismatch');
        assert(w.staticBlocked(p.x, p.z, 0.04, y, y + 1), 'Tree has no trunk collider');
        deep = Math.max(deep, y - foot);
        shallow = Math.min(shallow, y - foot);
        trees++;
      }
    }
  });
  assert(
    gap >= 8 && arrival >= 2 && trees > 180 && toes > 1500 && shrubs > 900,
    `Monte: ${gap} m road, ${arrival} m arrival, ${trees} trees, ${toes} rock contacts`,
  );
  const deck = w.height(-1128, -404, 61);
  assert(Math.abs(deck - 61.06) < 0.001);
  assert(!w.staticBlocked(-1128, -404, 2, deck, deck + 3.6));
  for (let x = -1128; x <= -1112; x += 0.25)
    assert(!w.staticBlocked(x, -404, 0.6, 61, 64.6), 'Blocked lookout approach');
  assert(w.staticBlocked(-1131.2, -404, 0.08, deck, deck + 1.5));
  const host = new T.Box3().setFromObject(root.getObjectByName('Belvedere • barista'));
  assert(Math.abs(host.min.y - deck) < 0.001 && host.max.x < -1131.45);
  const bell = root.getObjectByName('Campana');
  const original = bell.rotation.x;
  let swing = Infinity;
  for (const angle of [-0.125, 0, 0.125]) {
    bell.rotation.x = angle;
    const b = new T.Box3().setFromObject(bell);
    swing = Math.min(
      swing,
      b.min.y - deck - 7.63,
      b.min.x + 1139 + 2.04,
      -1139 + 2.04 - b.max.x,
      b.min.z + 416 + 2.04,
      -416 + 2.04 - b.max.z,
    );
  }
  bell.rotation.x = original;
  bell.updateMatrixWorld();
  assert(swing > 0.3 && !w.staticBlocked(-1139, -416, 0.8, deck, deck + 3.6));
  console.log(
    `Monte Alto: roads ${gap.toFixed(2)} m, nearest elevated arrival vertex ${arrival.toFixed(2)} m, ${trees} trunks embedded ${shallow.toFixed(2)}–${deep.toFixed(2)} m, ${shrubs} wildflower clumps, ${toes} rock toe samples at 0.28 m, bell margin ${swing.toFixed(2)} m.`,
  );
}
