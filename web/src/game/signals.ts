import * as T from 'three';
import { X, Z } from './layout';

export type Signal = 'green' | 'amber' | 'red';
export const signalised = (i: number, j: number) => j === 0 || j === 2 || i === 2 || i === 3;
const half = 13,
  cycle = half * 2;
// Short green waves on the long boulevards. Both directions are red for
// 1.2 s after each amber, giving the last vehicle time to clear the junction.
function phase(i: number, j: number, horizontal: boolean, t: number) {
  const u = t - i * 5.25 + j * 3.25 + (horizontal ? 0 : half);
  return u - Math.floor(u / cycle) * cycle;
}
export function signalAt(i: number, j: number, horizontal: boolean, t: number): Signal {
  const u = phase(i, j, horizontal, t);
  return u < 10 ? 'green' : u < 11.8 ? 'amber' : 'red';
}
export function signalTimeLeft(i: number, j: number, horizontal: boolean, t: number) {
  const u = phase(i, j, horizontal, t);
  return (u < 10 ? 10 : u < 11.8 ? 11.8 : cycle) - u;
}

export function signalLenses(scene: T.Scene) {
  const faces: { i: number; j: number; horizontal: boolean; side: number }[] = [];
  for (const j of Z.keys())
    for (const i of X.keys())
      if (signalised(i, j)) {
        for (const side of [-1, 1])
          for (const horizontal of [true, false]) faces.push({ i, j, horizontal, side });
      }
  const lenses = new T.InstancedMesh(
    new T.CylinderGeometry(0.132, 0.132, 0.058, 12),
    new T.MeshBasicMaterial({ toneMapped: false }),
    faces.length * 3,
  );
  lenses.name = 'Semafori • civic signals';
  const lamp = new T.Object3D();
  const tint = new T.Color(),
    lit = [0x4bffbc, 0xffbc33, 0xff3c38],
    off = [0x18433e, 0x413322, 0x461e29];
  for (const [k, face] of faces.entries()) {
    const { i, j, horizontal, side: s } = face;
    for (let n = 0; n < 3; n++) {
      lamp.position.set(
        X[i] + s * (horizontal ? 5.83 : 6.08),
        2.32 + n * 0.38,
        Z[j] + s * (horizontal ? 6.08 : 5.83),
      );
      lamp.rotation.set(horizontal ? 0 : Math.PI / 2, 0, horizontal ? Math.PI / 2 : 0);
      lamp.updateMatrix();
      lenses.setMatrixAt(3 * k + n, lamp.matrix);
    }
  }
  scene.add(lenses);
  const previous: Signal[] = [];
  const update = (t: number) => {
    let dirty = false;
    for (let k = 0; k < faces.length; k++) {
      const { i, j, horizontal } = faces[k],
        state = signalAt(i, j, horizontal, t);
      if (previous[k] === state) continue;
      previous[k] = state;
      dirty = true;
      const active = state === 'green' ? 0 : state === 'amber' ? 1 : 2;
      for (let n = 0; n < 3; n++) lenses.setColorAt(k * 3 + n, tint.setHex(n === active ? lit[n] : off[n]));
    }
    if (dirty) lenses.instanceColor!.needsUpdate = true;
  };
  update(0);
  return update;
}
