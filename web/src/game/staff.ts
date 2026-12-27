import type { StreetsWorld } from './spatial';
import type { Spot } from './layout';
import type { Masonry } from './cityMesh';
import * as T from 'three';

const navy = 0x21334c,
  pearl = 0xfff0d2,
  brass = 0xffb13d;
// Front is local +Z, facing the customer. The head uses a separate pivot
// so the eyes can follow a visitor as they move along the counter.
export function attendant(m: Masonry, mat: T.Material, index: number, cloth: number) {
  const skin = [0xca7c47, 0x9a5439, 0xeb9e66, 0xb36241, 0xf0a775][index];
  const hair = [0x482c29, 0x291f27, 0x713a28, 0x2a1920, 0x948375][index];
  const apron = index === 0 || index === 2,
    collar = apron ? pearl : cloth;
  for (const s of [-1, 1]) {
    m.box(0.105 * s, 0.16, 0.035, 0.153, 0.09, 0.27, navy);
    m.ring(0.105 * s, 0.25, 0, 0.071, 0.72, 0.112, 0x36425c);
  }
  m.ring(0, 0.94, 0, 0.207, 0.44, 0.236, collar, 9);
  m.ring(0, 1.38, 0, 0.236, 0.1, 0.117, collar, 9);
  m.ring(0, 1.44, 0, 0.082, 0.16, 0.075, skin);
  if (apron) {
    m.box(0, 0.85, 0.194, 0.325, 0.53, 0.08, cloth);
    m.box(0, 0.96, 0.24, 0.25, 0.13, 0.025, cloth);
    for (const s of [-1, 1]) m.box(s * 0.135, 1.365, 0.12, 0.042, 0.084, 0.107, cloth);
  } else {
    m.box(0, 1.07, 0.224, 0.071, 0.32, 0.029, pearl);
    for (let k = 0; k < 3; k++) m.box(0, 1.14 + 0.08 * k, 0.242, 0.017, 0.017, 0.016, brass);
  }
  for (const s of [-1, 1]) {
    m.ring(s * 0.242, 1.15, 0, 0.066, 0.26, 0.091, collar);
    m.ring(s * 0.242, 1.118, 0, 0.067, 0.055, 0.068, pearl);
    m.ring(s * 0.241, 0.936, 0, 0.051, 0.19, 0.06, skin);
    m.ring(s * 0.24, 0.865, 0.009, 0.038, 0.096, 0.055, skin);
    m.box(s * 0.068, 1.35, 0.185, 0.11, 0.077, 0.052, pearl);
  }
  m.box(0.121, 1.243, 0.216, 0.089, 0.05, 0.049, brass);
  m.panel(0.121, 1.264, 0.242, 0.065, 0.01, navy);
  const body = m.mesh(mat);
  body.name = 'Uniform';
  m.ring(0, -0.122, 0.01, 0.076, 0.095, 0.137, skin, 10);
  m.ring(0, -0.027, 0.01, 0.137, 0.15, 0.139, skin, 10);
  m.ring(0, 0.123, 0.01, 0.139, 0.061, 0.078, hair, 10);
  m.ring(0, 0.086, -0.013, 0.152, 0.067, 0.145, hair, 10);
  m.box(0, 0.005, -0.06, 0.274, 0.123, 0.161, hair);
  for (const s of [-1, 1]) {
    m.box(s * 0.139, 0.014, -0.025, 0.021, 0.08, 0.131, hair);
    m.box(s * 0.138, -0.021, 0.017, 0.032, 0.065, 0.043, skin);
    m.box(s * 0.055, 0.021, 0.135, 0.018, 0.027, 0.013, navy);
    m.box(s * 0.055, 0.063, 0.127, 0.058, 0.01, 0.014, hair);
    if (index === 4 || index === 1) {
      for (const y of [0.012, 0.061]) m.box(0.054 * s, y, 0.151, 0.082, 0.008, 0.009, navy);
      for (const x of [0.014, 0.094]) m.box(x * s, 0.012, 0.151, 0.007, 0.053, 0.009, navy);
    }
  }
  if (index === 4 || index === 1) m.box(0, 0.044, 0.151, 0.028, 0.008, 0.01, navy);
  m.box(0, -0.014, 0.148, 0.03, 0.042, 0.024, skin);
  m.box(0, -0.058, 0.127, 0.061, 0.012, 0.016, 0x8c4134);
  if (index === 0 || index === 3) {
    m.ring(0, 0.067, -0.147, 0.061, 0.114, 0.089, hair, 7);
    m.ring(0, 0.181, -0.147, 0.089, 0.06, 0.021, hair, 7);
    for (const s of [-1, 1]) m.ring(0.138 * s, -0.036, 0.043, 0.017, 0.021, 0.016, brass);
  } else if (index === 2) {
    m.ring(0, 0.122, 0, 0.154, 0.049, 0.154, pearl);
    m.ring(0, 0.171, 0, 0.15, 0.011, 0.151, cloth);
    m.ring(0, 0.182, 0, 0.151, 0.063, 0.189, pearl);
    m.ring(0, 0.245, 0, 0.189, 0.041, 0.134, pearl);
  } else if (index === 1) {
    for (const s of [-1, 1]) m.ring(0.14 * s, 0.052, -0.065, 0.065, 0.095, 0.044, hair, 7);
  } else m.box(0, 0.101, 0.062, 0.259, 0.04, 0.157, hair);
  const head = m.mesh(mat);
  head.name = 'Shopkeeper';
  head.position.y = 1.656;
  const pivot = new T.Group();
  pivot.add(body, head);
  pivot.position.z = -7.36;
  return {
    pivot,
    watch(x: number, z: number, t: number) {
      head.rotation.y = Math.max(-0.85, Math.min(0.85, Math.atan2(x, Math.max(0.5, z + 7.36))));
      head.rotation.x = 0.03 * Math.sin(t * 2 + index) + 0.04;
      head.rotation.z = 0.032 * Math.sin(t * 1.37 + index * 2);
    },
  };
}

// Let the driver identify a collection point before reaching the gold line.
// Keep the street attendant in the furnishing strip, clear of the walking lane.
export function loadingClerk(w: StreetsWorld, m: Masonry, mat: T.Material) {
  const clerk = attendant(m, mat, 1, 0x177786);
  const { pivot } = clerk;
  pivot.name = 'Dispatch';
  pivot.visible = false;
  w.scene.add(pivot);
  m.box(0, 0.893, 0.358, 0.39, 0.251, 0.25, 0xd38139);
  m.box(0, 1.118, 0.358, 0.401, 0.042, 0.257, 0xffda93);
  m.box(0, 0.893, 0.358, 0.053, 0.27, 0.265, 0xffbc41);
  m.box(0.096, 0.951, 0.486, 0.095, 0.073, 0.01, 0xffefd5);
  for (const s of [-1, 1]) {
    m.box(s * 0.236, 0.926, 0.145, 0.097, 0.105, 0.325, 0x9a5439);
    m.box(s * 0.223, 0.908, 0.326, 0.086, 0.1, 0.119, 0x9a5439);
  }
  const carton = m.mesh(mat);
  carton.name = 'Parcel';
  pivot.add(carton);
  let last: Spot | undefined;
  return (point: Spot | undefined, p: Spot, t: number) => {
    if (!point || Math.abs(point.x - p.x) > 90 || Math.abs(point.z - p.z) > 90) {
      pivot.visible = false;
      return;
    }
    if (point !== last) {
      const z = point.z - 1.99;
      const x = [-2.25, 2.25, -1, 1, 0, -3.5, 3.5]
        .map((d) => point.x + d)
        .find((u) => w.height(u, z) > 0.1 && !w.staticBlocked(u, z, 0.48, 0.12, 2.2));
      if (x === undefined) {
        pivot.visible = false;
        return;
      }
      last = point;
      pivot.position.set(x, w.height(x, z) - 0.16, z);
    }
    pivot.visible = true;
    clerk.watch(p.x - pivot.position.x, p.z - pivot.position.z - 7.36, t);
  };
}
