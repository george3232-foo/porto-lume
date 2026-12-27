import * as T from 'three';

// The bounding sphere of an entire stand of trees (or a long row of crops)
// can surround both cameras even when almost every plant is behind them.
// Keep a pristine copy of each static instance. Shadow casters come first in
// the upload, so both passes can share one buffer and keep the original art.
function vegetation(mesh: T.InstancedMesh) {
  const matrix = mesh.instanceMatrix,
    color = mesh.instanceColor;
  const transforms = matrix.array.slice(),
    colors = color?.array.slice();
  const casts = mesh.castShadow,
    count = mesh.count,
    boxes: T.Box3[] = [];
  const m = new T.Matrix4();
  mesh.updateWorldMatrix(true, false);
  mesh.geometry.computeBoundingBox();
  for (let i = 0; i < count; i++) {
    mesh.getMatrixAt(i, m);
    m.premultiply(mesh.matrixWorld);
    boxes.push(mesh.geometry.boundingBox!.clone().applyMatrix4(m).expandByScalar(0.56)); // Includes wind sway
  }
  const keep = new Int32Array(count),
    last = new Int32Array(count).fill(-1);
  let lit = 0,
    total = 0;
  mesh.frustumCulled = false; // Frustum tests below use world bounds before compaction.
  mesh.onBeforeShadow = () => {
    mesh.count = lit;
  };
  mesh.onAfterShadow = () => {
    mesh.count = total;
  };
  return (view: T.Frustum, shadow: T.Frustum | null) => {
    if (!mesh.visible || !mesh.parent?.visible) return;
    lit = 0;
    let tail = count;
    for (let i = 0; i < count; i++) {
      if (casts && shadow?.intersectsBox(boxes[i])) keep[lit++] = i;
      else if (view.intersectsBox(boxes[i])) keep[--tail] = i;
    }
    total = lit + count - tail;
    mesh.count = total;
    mesh.castShadow = lit > 0;
    let dirty = false;
    for (let j = 0; j < total; j++) {
      const i = keep[j < lit ? j : count - 1 - (j - lit)];
      if (last[j] === i) continue;
      dirty = true;
      last[j] = i;
      for (let k = 0; k < 16; k++) matrix.array[16 * j + k] = transforms[16 * i + k];
      if (colors && color) for (let k = 0; k < 3; k++) color.array[j * 3 + k] = colors[i * 3 + k];
    }
    if (dirty) {
      matrix.needsUpdate = true;
      if (color) color.needsUpdate = true;
    }
  };
}

export function ruralVisibility(scene: T.Scene, sun: T.DirectionalLight) {
  const fields: ReturnType<typeof vegetation>[] = [];
  const city: { o: T.Object3D; box: T.Box3 }[] = [];
  scene.traverse((o) => {
    if (o.userData.vegetation && o instanceof T.InstancedMesh) fields.push(vegetation(o));
    if (o.userData.cityScenery) city.push({ o, box: new T.Box3().setFromObject(o) });
  });
  const frustum = new T.Frustum(),
    matrix = new T.Matrix4();
  return (cam: T.PerspectiveCamera, shadows: boolean) => {
    cam.updateMatrixWorld();
    frustum.setFromProjectionMatrix(matrix.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    const eye = cam.position;
    const rural = Math.abs(eye.x) > 304;
    if (shadows && Math.abs(eye.x) > 72) {
      sun.updateMatrixWorld();
      sun.target.updateMatrixWorld();
      sun.shadow.updateMatrices(sun);
    }
    const shadow = shadows ? sun.shadow.getFrustum() : null;
    const range = scene.fog instanceof T.FogExp2 ? Math.max(102, 2.45 / scene.fog.density) : 445;
    for (const { o, box } of city)
      o.visible =
        !rural ||
        (box.distanceToPoint(eye) < range && (frustum.intersectsBox(box) || !!shadow?.intersectsBox(box)));
    for (const compact of fields) compact(frustum, shadow);
  };
}
