import assert from 'node:assert/strict';
import * as T from 'three';
import { clinic } from '../src/game/incidents';

// Street furniture is instanced, and foliage spans a whole district in one batch.
// Narrow the search to individual world-space triangles, retaining the real paving for rays.
function surroundings(scene, building, signs) {
  const box = (x, y, z, u, v, t) => new T.Box3(new T.Vector3(x, y, z), new T.Vector3(u, v, t));
  const lot = box(255.9, -0.01, -191.1, 290.2, 12.5, -180.5);
  const zones = [
    box(266, 0.132, -187.6, 290, 10.48, -180.8),
    box(265.84, 10.48, -187.76, 290.16, 10.72, -180.64),
    box(274, 10.72, -187.6, 282, 12.4, -185.6),
    box(256, 0.132, -188.1, 266, 3.83, -180.6),
    box(272.9, 0.132, -191, 283.1, 4.63, -187.6),
  ];
  const points = [],
    tri = new T.Triangle(),
    corners = [tri.a, tri.b, tri.c],
    matrix = new T.Matrix4();
  let clashes = 0,
    first;
  scene.traverse((o) => {
    if (!o.isMesh || o === building || o === signs) return;
    const g = o.geometry,
      p = g.attributes.position;
    if (!g.boundingBox) g.computeBoundingBox();
    const bounds = new T.Box3();
    for (let i = 0; i < (o.isInstancedMesh ? o.count : 1); i++) {
      if (o.isInstancedMesh) {
        o.getMatrixAt(i, matrix);
        matrix.premultiply(o.matrixWorld);
      } else matrix.copy(o.matrixWorld);
      if (!bounds.copy(g.boundingBox).applyMatrix4(matrix).intersectsBox(lot)) continue;
      for (let j = 0; j < (g.index?.count ?? p.count); j += 3) {
        for (let k = 0; k < 3; k++)
          corners[k].fromBufferAttribute(p, g.index ? g.index.getX(j + k) : j + k).applyMatrix4(matrix);
        if (!lot.intersectsTriangle(tri)) continue;
        if (zones.some((zone) => zone.intersectsTriangle(tri))) {
          clashes++;
          first ??= tri
            .getMidpoint(new T.Vector3())
            .toArray()
            .map((n) => n.toFixed(2))
            .join(', ');
        }
        for (const v of corners) points.push(v.x, v.y, v.z);
      }
    }
  });
  const geometry = new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(points, 3));
  return { ground: new T.Mesh(geometry, new T.MeshBasicMaterial()), clashes, first };
}

export function checkClinic(w) {
  w.scene.updateMatrixWorld(true);
  const m = w.scene.getObjectByName('Clinica Lume • Emergency department'),
    signs = w.scene.getObjectByName('Clinica Lume • Wayfinding');
  assert(m?.isMesh && signs?.isMesh);
  const { ground, clashes, first } = surroundings(w.scene, m, signs);
  const ray = new T.Raycaster();
  function cast(x, y, z, dx, dy, dz, mesh = m) {
    ray.ray.origin.set(x, y, z);
    ray.ray.direction.set(dx, dy, dz);
    const hit = ray.intersectObject(mesh, false)[0];
    assert(hit, `Missing clinic surface from ${[x, y, z]} toward ${[dx, dy, dz]}`);
    return hit.point;
  }
  function near(actual, expected, label, tolerance = 0.002) {
    assert(Math.abs(actual - expected) <= tolerance, `${label}: ${actual} vs ${expected}`);
  }
  let supports = 0,
    gap = 0,
    walks = 0,
    edges = 0;
  function floor(x, z) {
    const y = w.height(x, z),
      inside = x >= 266 && x <= 290 && z >= -187.6 && z <= -180.8,
      surface = cast(x, 0.19, z, 0, -1, 0, inside ? m : ground).y;
    // Exterior street paint and the brass threshold sit above their collision planes.
    if (inside) near(y, 0.16, 'terrazzo collision height');
    near(surface, y, `floor ${x},${z}`, y <= 0.12 ? 0.0071 : Math.abs(z + 187.48) < 0.121 ? 0.0031 : 0.002);
    return surface;
  }
  // Cast up from inside the slab to the underside and down to the finish.
  function foot(x, z, width, depth) {
    for (const [a, b] of [
      [0, 0],
      [-1, -1],
      [-1, 1],
      [1, -1],
      [1, 1],
    ]) {
      const u = x + a * width * 0.46,
        v = z + b * depth * 0.46;
      const base = cast(u, 0.135, v, 0, 1, 0).y,
        top = floor(u, v);
      gap = Math.max(gap, Math.abs(base - top));
      supports++;
      near(base, top, `support ${u},${v}`);
    }
  }
  // Locate the rendered front edge, then straddle it with tiny collision probes.
  function edge(x, y, z, dir, expected, tolerance = 0.002) {
    const front = cast(x, y, z, 0, 0, dir).z;
    near(front, expected, 'furniture edge');
    for (const s of [-1, 1])
      assert.equal(
        w.staticBlocked(x, front + dir * s * (tolerance + 0.004), 0.001, y - 0.06, y + 0.01),
        s > 0,
        `collider at ${x},${y},${front}`,
      );
    edges++;
  }
  foot(278, -183.33, 4.46, 0.74);
  edge(278, 1.14, -184.9, 1, -183.75);
  for (const x of [276.46, 279.54]) {
    near(cast(x, 1.21, -183.3, 0, -1, 0).y, 1.19, 'monitor stand support');
    near(cast(x, 1.18, -183.3, 0, 1, 0).y, 1.19, 'monitor base');
    edge(x, 1.6, -184.9, 1, -183.34);
  }
  for (const x of [268, 271.5]) {
    foot(x, -186.76, 2.38, 0.74);
    foot(x + 0.78, -181.87, 0.41, 0.41);
    edge(x, 1.18, -185, -1, -186.37);
    edge(x, 0.9, -185, 1, -183.92);
    edge(x + 0.78, 1, -185, 1, -181.895);
    // Masonry rings have no underside. Measure the lowest rim vertices instead.
    for (const a of [-0.36, 0.36])
      for (const b of [-0.84, 0.84]) {
        const p = m.geometry.attributes.position,
          rim = new Map();
        for (let i = 0; i < p.count; i++) {
          const u = p.getX(i),
            v = p.getZ(i);
          if (Math.abs(Math.hypot(u - x - a, v + 182.8 - b) - 0.093) < 0.0001)
            rim.set(`${u}/${v}`, [u, v, Math.min(p.getY(i), rim.get(`${u}/${v}`)?.[2] ?? Infinity)]);
        }
        assert.equal(rim.size, 8);
        for (const [u, v, y] of rim.values()) {
          const top = floor(u, v);
          near(y, top, 'trolley wheel');
          gap = Math.max(gap, Math.abs(y - top));
          supports++;
        }
      }
  }
  edge(269.68, 1.5, -184, 1, -182.86);
  for (const dir of [-1, 1])
    for (const x of [283.65, 287.28]) {
      const z = -184.2 + dir * 2.34;
      for (const a of [-1, 1]) foot(x + a, z, 0.13, 0.6);
      for (const a of [-1.02, -0.34, 0.34, 1.02]) edge(x + a, 0.6, -184.2, dir, z - dir * 0.305, 0.016);
    }
  function walk(x, z) {
    assert(!w.blocked(x, z, 0.34, w.height(x, z)), `blocked clinic path ${x},${z}`);
    const clearance = cast(x, 0.21, z, 0, 1, 0).y - floor(x, z);
    assert(clearance > 2.8, `low obstruction ${x},${z}: ${clearance}`);
    walks++;
    return clearance;
  }
  for (let i = 0; i <= 110; i++) walk(267 + i * 0.2, clinic.z);
  for (let i = 0; i <= 30; i++) walk(clinic.x, -190.9 + i * 0.2);
  walk(clinic.x, -182.4);
  let aisle = Infinity;
  for (const x of [274.4, 281.6]) {
    const span = cast(x, 1, clinic.z, 0, 0, 1).z - cast(x, 1, clinic.z, 0, 0, -1).z;
    near(span, 2.92, 'divider opening');
    aisle = Math.min(aisle, span);
  }
  const staff = -182.4 - cast(clinic.x, 1.14, -182.4, 0, 0, -1).z;
  assert(staff > 0.49);
  assert(cast(clinic.x, 1.68, clinic.z, 0, 0, 1).z > -182.4);
  const width = cast(278, 1.5, -187.69, 1, 0, 0).x - cast(278, 1.5, -187.69, -1, 0, 0).x;
  near(width, 3, 'door');
  assert(w.move(278, -189, 0, 3, 0.8, 0.12, 'vehicle').hit);
  const lintel = walk(278, -187.48);
  near(lintel, 2.897, 'lintel');
  let canopy = Infinity,
    bays = Infinity;
  for (const x of [273, 275.25, 278, 280.75, 283])
    for (const z of [-190.9, -189.3, -188.3]) canopy = Math.min(canopy, walk(x, z));
  for (const x of [258.66, 263.34]) {
    assert(!w.move(x, -190, 0, 5.5, 1.04, 0.12, 'vehicle', Math.PI, 5.4).hit);
    for (const d of [-1.04, 0, 1.04])
      for (const z of [-187.9, -186, -184, -181.8]) {
        bays = Math.min(bays, walk(x + d, z));
        assert(!w.staticBlocked(x + d, z, 0.01, 0.12, 3.22));
      }
  }
  assert(canopy > 3.3 && bays > 3.39);
  ground.geometry.dispose();
  ground.material.dispose();
  console.log(
    `Clinic: ${supports} contacts, max gap ${(gap * 1000).toFixed(2)} mm; ${edges} edges, ${walks} clear points; aisle ${aisle.toFixed(2)}, door ${width.toFixed(2)} × ${lintel.toFixed(3)}, staff ${staff.toFixed(2)}, canopy ${canopy.toFixed(2)}, bays ${bays.toFixed(2)} m; ${clashes} scenery triangles inside`,
  );
  assert.equal(clashes, 0, `Scenery intrudes into clinic near ${first}`);
}
