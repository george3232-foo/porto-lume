import * as T from 'three';

// An exact back-face test over a whole cell of possible eye positions. The
// camera may move anywhere in the cell without a new upload. Only static,
// single-sided, opaque triangle lists are eligible. No material or UV changes.
export function visibleFaces(mesh: T.Mesh, cell = 12) {
  const g = mesh.geometry,
    source = g.index,
    pos = g.getAttribute('position');
  if (
    !source ||
    !pos ||
    Array.isArray(mesh.material) ||
    mesh.material.side !== T.FrontSide ||
    mesh.material.transparent ||
    g.groups.length ||
    g.drawRange.start !== 0
  )
    return;
  mesh.updateWorldMatrix(true, false);
  const inverse = mesh.matrixWorld.clone().invert();
  const count = Math.min(g.drawRange.count, source.count);
  if (count < 2400) return;
  const index = new Uint32Array(2 * count);
  index.set(source.array.subarray(0, count));
  const attr = new T.BufferAttribute(index, 1).setUsage(T.DynamicDrawUsage);
  g.setIndex(attr);
  g.setDrawRange(0, count);
  const a = new T.Vector3(),
    b = new T.Vector3(),
    n = new T.Vector3(),
    eye = new T.Vector3();
  const planes = new Float32Array((4 * count) / 3);
  for (let i = 0, k = 0; i < count; i += 3, k += 4) {
    a.fromBufferAttribute(pos, index[i]);
    b.fromBufferAttribute(pos, index[i + 1]).sub(a);
    n.fromBufferAttribute(pos, index[i + 2])
      .sub(a)
      .cross(b)
      .normalize()
      .negate();
    planes[k] = n.x;
    planes[k + 1] = n.y;
    planes[k + 2] = n.z;
    // Maximum of the signed distance over this cell. Keep coplanar faces and
    // an additional 20 cm guard band to cover projection and atlas precision.
    planes[k + 3] = cell * 0.5 * (Math.abs(n.x) + Math.abs(n.y) + Math.abs(n.z)) + 0.2 - a.dot(n);
  }
  let lastX = Infinity,
    lastY = Infinity,
    lastZ = Infinity,
    end = 0;
  // Three uses mesh.onBeforeShadow, not onBeforeRender, for the light pass.
  // Keep the entire original index for that pass (and for ray tests).
  mesh.onBeforeRender = (_renderer, _scene, camera) => {
    // A capture or a secondary camera may not share the prepared eyepoint.
    if (!end || !(camera instanceof T.PerspectiveCamera)) return;
    eye.setFromMatrixPosition(camera.matrixWorld).applyMatrix4(inverse);
    if (Math.max(Math.abs(eye.x - lastX), Math.abs(eye.y - lastY), Math.abs(eye.z - lastZ)) <= cell * 0.5)
      g.setDrawRange(count, end - count);
  };
  mesh.onAfterRender = () => g.setDrawRange(0, count);
  return (camera: T.Vector3) => {
    eye.copy(camera).applyMatrix4(inverse).divideScalar(cell).round().multiplyScalar(cell);
    const { x, y, z } = eye;
    if (lastX === x && lastY === y && lastZ === z) return;
    lastX = x;
    lastY = y;
    lastZ = z;
    end = count;
    for (let i = 0, k = 0; i < count; i += 3, k += 4) {
      if (planes[k] * x + planes[k + 1] * y + planes[k + 2] * z + planes[k + 3] < 0) continue;
      index[end++] = index[i];
      index[end++] = index[i + 1];
      index[end++] = index[i + 2];
    }
    attr.clearUpdateRanges();
    if (end > count) attr.addUpdateRange(count, end - count);
    attr.needsUpdate = true;
  };
}
