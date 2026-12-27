import assert from 'node:assert/strict';
import { Matrix4 } from 'three';
import { PLACES } from '../src/game/layout';

export function checkLandmarks(w) {
  // Include visible trim, lights and furniture omitted from physics.
  const parts = [],
    m = new Matrix4(),
    eps = 0.002;
  for (const mesh of w.scene.children) {
    if (
      !mesh.isInstancedMesh ||
      !['Casa Limone', 'Officina Vela', 'Levante', 'Commissariato'].includes(mesh.name)
    )
      continue;
    mesh.geometry.computeBoundingBox();
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, m);
      const { min, max } = mesh.geometry.boundingBox.clone().applyMatrix4(m);
      parts.push({ left: min.x, right: max.x, near: min.z, far: max.z, lo: min.y, hi: max.y });
    }
  }
  const obstacles = w.solids.concat(parts);
  function clearance(x, z, y, width, depth, step = 0.05) {
    let gap = Infinity;
    for (const p of obstacles)
      if (
        p.hi > y + step &&
        p.left < x + width / 2 &&
        p.right > x - width / 2 &&
        p.near < z + depth / 2 &&
        p.far > z - depth / 2
      )
        gap = Math.min(gap, p.lo - y);
    return gap;
  }
  const stairs = parts
    .filter((p) => Math.abs(p.left - 50.66) < eps && Math.abs(p.right - 53.34) < eps && p.far > -22.3 + eps)
    .sort((a, b) => b.far - a.far);
  assert.equal(stairs.length, 20);
  let edge = PLACES.apartment.z,
    y = w.height(52, edge + 0.1),
    head = Infinity,
    slope = 0;
  for (const p of stairs) {
    const run = p.far - p.near,
      z = (p.near + p.far) / 2,
      h = w.height(52, z, y);
    assert(Math.abs(edge - p.far) < eps && Math.abs(h - p.hi) < eps, `Tread mismatch at ${z}`);
    assert(run >= 0.5 && run <= 0.66 && Math.abs(h - y - 0.17) < eps, `Step size at ${z}`);
    slope = Math.max(slope, (h - y) / run);
    // Extend by the player's radius at the lip; allow the next riser.
    head = Math.min(head, clearance(52, z, h, 1.2, run + 0.64, 0.18));
    y = h;
    edge = p.near;
  }
  assert(
    slope <= 1 / 3 && head >= 2 && head < 3 && Math.abs(y - 3.52) < eps,
    `Grade ${slope}, headroom ${head}`,
  );
  for (let z = edge; z >= -26; z -= 0.1) {
    assert(Math.abs(w.height(52, z, y) - 3.52) < eps);
    assert(clearance(52, z, y, 0.96, 0.6) > 2.1, `Landing or door blocked at ${z}`);
  }
  for (const x of [50.9, 53.25]) assert(w.staticBlocked(x, -24.12, 0.1, y), 'Missing door surround');
  const lintel = clearance(52, -24, y, 1.5, 0.25);
  assert(lintel >= 2.5 && lintel < 2.7, `Door lintel ${lintel}`);

  // Centre and four corners of each rigid base, including stacked props.
  const furniture = [];
  for (const [x, z] of [
    [57, -30.86],
    [57, -28.54],
    [60.2, -33.97],
    [62, -34.05],
    [63.28, -30.24],
    [55.8, -35.17],
    [51.27, -35.08],
    [62, -34.01],
    [56.63, -28.48],
    [57.4, -28.61],
    [54, -35.17],
  ]) {
    const p = parts.find(
      (b) =>
        Math.abs((b.left + b.right) / 2 - x) < eps &&
        Math.abs((b.near + b.far) / 2 - z) < eps &&
        b.lo > y + eps &&
        b.lo < y + 1.1,
    );
    assert(
      p && p.left >= 50.24 && p.right <= 63.76 && p.near >= -35.76 && p.far <= -24.24,
      `Room bounds ${x},${z}`,
    );
    for (const q of furniture)
      assert(
        q.left >= p.right ||
          q.right <= p.left ||
          q.near >= p.far ||
          q.far <= p.near ||
          q.hi <= p.lo + eps ||
          p.hi <= q.lo + eps,
        `Overlap ${x},${z}`,
      );
    furniture.push(p);
    for (const [u, v] of [
      [x, z],
      ...[p.left + 0.01, p.right - 0.01].flatMap((a) => [
        [a, p.near + 0.01],
        [a, p.far - 0.01],
      ]),
    ]) {
      let top = -Infinity;
      for (const q of parts)
        if (q.lo < p.lo - eps && u >= q.left && u <= q.right && v >= q.near && v <= q.far)
          top = Math.max(top, q.hi);
      assert(Math.abs(top - p.lo) < eps, `Support gap ${p.lo - top} at ${u},${v}`);
    }
  }
  // Sweep the full Relay rectangle, including its square corners.
  let roof = Infinity;
  for (const [spot, road, stop] of [
    [PLACES.garage, 1.7, -29],
    [PLACES.fuel, -46, -66],
    [PLACES.police, -46, -59],
    [PLACES.depot, 1.7, -7.4],
  ]) {
    for (let z = road; ; z = Math.max(stop, z - 0.25)) {
      // The nose reaches the painted .12 m apron before the centre does.
      const gap = clearance(spot.x, z, w.height(spot.x, z), 2.16, 6.12, 0.16);
      assert(gap >= 3.1, `Truck clearance ${gap} at ${spot.x},${z}`);
      roof = Math.min(roof, gap);
      if (z === stop) break;
    }
  }
  for (const z of [-16, -24, -29]) {
    assert(clearance(-54, z, 0.12, 2.16, 6.12) >= 3.1, `Truck bay ${z}`);
    for (const side of [-1, 1]) {
      assert.equal(w.height(-54 + side * 1.08, z), 0.12);
      assert(clearance(-54 + side * 1.65, z, 0.12, 0.8, 0.8) > 1.8, `Bay exit ${z}`);
    }
  }
  console.log(
    `Landmarks: 20 steps, max grade ${(100 * slope).toFixed(1)}%, headroom ${head.toFixed(2)} m, door ${lintel.toFixed(2)} m, ${furniture.length * 5} supports, truck clearance ${roof.toFixed(2)} m`,
  );
}
