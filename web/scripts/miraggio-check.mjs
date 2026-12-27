import assert from 'node:assert/strict';
import * as T from 'three';

// Check the actual district geometry, including instanced street furniture. Keep the
// pavement for downward rays, but reject scenery triangles above the finished slab.
function paving(scene, club) {
  const lot = new T.Box3(new T.Vector3(-269, 0.132, -188.22), new T.Vector3(-237, 5.89, -180.6));
  const street = lot.clone();
  street.min.y = -0.1;
  street.min.z = -192.1;
  const tri = new T.Triangle(),
    corners = [tri.a, tri.b, tri.c],
    matrix = new T.Matrix4(),
    bounds = new T.Box3(),
    points = [];
  const own = new Set();
  club.traverse((o) => own.add(o));
  scene.traverse((o) => {
    if (!o.isMesh || own.has(o)) return;
    const g = o.geometry,
      p = g.attributes.position;
    if (!g.boundingBox) g.computeBoundingBox();
    for (let k = 0; k < (o.isInstancedMesh ? o.count : 1); k++) {
      if (o.isInstancedMesh) {
        o.getMatrixAt(k, matrix);
        matrix.premultiply(o.matrixWorld);
      } else matrix.copy(o.matrixWorld);
      if (!bounds.copy(g.boundingBox).applyMatrix4(matrix).intersectsBox(street)) continue;
      for (let i = 0; i < (g.index?.count ?? p.count); i += 3) {
        for (let j = 0; j < 3; j++)
          corners[j].fromBufferAttribute(p, g.index ? g.index.getX(i + j) : i + j).applyMatrix4(matrix);
        if (!street.intersectsTriangle(tri)) continue;
        assert(!lot.intersectsTriangle(tri), `Scenery ${o.name} inside Miraggio near ${tri.a.toArray()}`);
        for (const v of corners) points.push(v.x, v.y, v.z);
      }
    }
  });
  return new T.Mesh(
    new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(points, 3)),
    new T.MeshBasicMaterial(),
  );
}
export function checkMiraggio(w) {
  w.scene.updateMatrixWorld(true);
  const club = w.scene.getObjectByName('Miraggio');
  assert(club?.isGroup);
  const get = (name) => club.getObjectByName('Miraggio • ' + name);
  const shell = get('Pavilion'),
    counters = get('Counters'),
    lounge = get('Lounge'),
    tiles = get('Pulse'),
    guests = get('Residents');
  assert(get('Lettering')?.material.map && get('Tubes') && tiles?.geometry.attributes.position.count === 400);
  const ground = paving(w.scene, club),
    ray = new T.Raycaster();
  const solids = [shell, counters, lounge, get('Mirror ball'), get('Tubes')];
  let gap = 0,
    contacts = 0,
    walks = 0,
    edges = 0,
    clearance = Infinity;
  function near(a, b, name, tol = 0.002) {
    assert(Math.abs(a - b) < tol, `${name}: ${a} vs ${b}`);
  }
  function cast(x, y, z, dx, dy, dz, meshes = solids) {
    ray.ray.origin.set(x, y, z);
    ray.ray.direction.set(dx, dy, dz);
    const hit = ray.intersectObjects(meshes, false)[0];
    assert(hit, `Missing surface at ${[x, y, z]} toward ${[dx, dy, dz]}`);
    return hit.point;
  }
  function surface(x, z) {
    const h = w.height(x, z),
      inside = z >= -187.8;
    const y = cast(x, 0.187, z, 0, -1, 0, inside ? [shell, counters, tiles] : [ground]).y;
    // Existing road stripes stand 9 mm above the asphalt.
    if (inside) near(h, 0.16, 'slab height');
    near(y, h, `floor ${x},${z}`, inside ? 0.002 : 0.01);
    return y;
  }
  function support(base, top) {
    near(base, top, 'support');
    gap = Math.max(gap, Math.abs(base - top));
    contacts++;
  }
  function foot(x, z, a, d) {
    for (const [s, r] of [
      [0, 0],
      [1, -1],
      [1, 1],
      [-1, -1],
      [-1, 1],
    ]) {
      const u = x + s * 0.46 * a,
        v = z + r * 0.46 * d;
      support(cast(u, 0.136, v, 0, 1, 0).y, surface(u, v));
    }
  }
  function edge(x, y, z, dir, expected) {
    const front = cast(x, y, z, 0, 0, dir).z;
    near(front, expected, 'front');
    for (const s of [-1, 1])
      assert.equal(
        w.staticBlocked(x, front + s * dir * 0.007, 0.001, y - 0.055, y + 0.005),
        s > 0,
        `collision edge at ${x},${y},${front}`,
      );
    edges++;
  }
  for (const x of [-244, -262]) {
    foot(x, -183.28, x === -244 ? 7.16 : 3.7, 0.84);
    foot(x, -181.06, x === -244 ? 7.6 : 8, 0.44);
    edge(x, 1.18, -185, 1, -183.77);
  }
  for (const x of [-264.62, -259.38]) {
    foot(x, -183.18, 1.02, 0.94);
    edge(x, 1.28, -185, 1, -183.65);
  }
  for (const x of [-266.28, -248.77, -239.68]) {
    foot(x, -186.94, 4.15, 0.828);
    edge(x, 0.61, -185, -1, -186.526);
    for (const s of [-1, 1]) {
      const u = x + s * 0.999;
      foot(u, -185.915, 0.46, 0.46);
      edge(u, 0.71, -185, -1, -185.602);
    }
  }
  for (const x of [-263.09, -262, -260.91]) {
    support(cast(x, 1.19, -183.32, 0, 1, 0, [lounge]).y, cast(x, 1.25, -183.32, 0, -1, 0, [counters]).y);
  }
  // The ring primitive has an open bottom. Check all eight rim vertices per bottle.
  const p = counters.geometry.attributes.position;
  for (let j = 0; j < 26; j++)
    for (let row = 0; row < 3; row++) {
      const x = -247.45 + j * 0.273,
        y = 1.033 + row * 0.65,
        rim = new Map();
      for (let i = 0; i < p.count; i++) {
        const a = p.getX(i),
          b = p.getZ(i),
          h = p.getY(i);
        if (Math.abs(h - y) < 0.01 && Math.abs(Math.hypot(a - x, b + 181.19) - 0.081) < 0.0001)
          rim.set(`${a}/${b}`, [a, b, h]);
      }
      assert.equal(rim.size, 8);
      for (const [a, b, h] of rim.values()) support(h, cast(a, h + 0.017, b, 0, -1, 0, [counters]).y);
    }
  const ankles = new T.Matrix4(),
    point = new T.Vector3();
  let shoes = 0;
  for (const mesh of guests.children) {
    const attr = mesh.geometry.attributes.position;
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, ankles);
      let min = Infinity,
        u,
        v;
      for (let j = 0; j < attr.count; j++) {
        point.fromBufferAttribute(attr, j).applyMatrix4(ankles);
        if (point.y < min) {
          min = point.y;
          u = point.x;
          v = point.z;
        }
      }
      if (min < 0.19) {
        support(min, surface(u, v));
        shoes++;
      }
    }
  }
  assert.equal(shoes, 22);
  function walk(x, z) {
    const h = surface(x, z);
    assert(!w.blocked(x, z, 0.34, w.height(x, z)), `Blocked route ${x},${z}`);
    walks++;
    if (z < -188.15) return;
    const head = cast(x, 0.21, z, 0, 1, 0).y - h;
    assert(head > 2.65, `Obstruction ${x},${z} at ${head}`);
    clearance = Math.min(clearance, head);
    return head;
  }
  for (let j = 0; j <= 71; j++) walk(-254, -192 + (7 * j) / 71);
  for (let j = 0; j <= 180; j++) walk(-262 + j * 0.1, -185);
  for (let j = 1; j <= 4; j++) walk(-244, -185 + 0.1 * j);
  const width = cast(-254, 1.5, -187.68, 1, 0, 0).x - cast(-254, 1.5, -187.68, -1, 0, 0).x;
  const header = walk(-254, -187.68);
  near(width, 3.6, 'door');
  near(header, 3.259, 'lintel');
  assert(w.move(-254, -189, 0, 3, 0.8, 0.12, 'vehicle').hit);
  for (const [x, z] of [
    [-262, -185],
    [-244, -184.6],
  ]) {
    assert(cast(x, 1.72, z, 0, 0, 1).z > -182.5);
    assert(cast(x, 1.72, z, 0, 0, 1, guests.children).z < -182.5);
  }
  ground.geometry.dispose();
  ground.material.dispose();
  console.log(
    `Miraggio: ${contacts} contacts, max gap ${(gap * 1000).toFixed(2)} mm; ${edges} edges, ${walks} clear points, min overhead ${clearance.toFixed(3)} m; door ${width.toFixed(2)} × ${header.toFixed(3)} m, ${shoes} shoes, 0 scenery clashes`,
  );
}
