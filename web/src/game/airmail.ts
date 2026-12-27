import * as T from 'three';
import { mail, type createPlane } from './planeDuty';
import type { Masonry } from './cityMesh';
import { clamp, dist } from './spatial';
import type { RigDraw } from './fleetTypes';

// A floating postal emblem identifies the release zone from either cockpit.
// Cloth panels, shrouds and parcel share two reusable geometry buffers.
export function airmail(
  scene: T.Scene,
  m: Masonry,
  rig: ReturnType<typeof createPlane>,
  paint: T.Material,
  light: T.Material,
) {
  const cream = 0xfff5e0,
    post = 0xf35932,
    gold = 0xffbd3c,
    navy = 0x15354a;
  const edge = (i: number, r: number): [number, number, number] => [
    Math.sin((i * Math.PI) / 36) * r,
    Math.cos((i * Math.PI) / 36) * r,
    0,
  ];
  for (let j = 0; j < 72; j++) {
    if (j % 6 === 0) continue;
    m.face(j % 12 < 6 ? gold : cream, edge(j, 13), edge(j + 1, 13), edge(j + 1, 13.56), edge(j, 13.56));
  }
  m.box(0, -3, 0, 9, 6, 0.3, navy);
  m.face(cream, [-4.1, -2.5, 0.17], [4.1, -2.5, 0.17], [4.1, 2.1, 0.17], [0, -0.85, 0.17]);
  m.face(cream, [-4.1, -2.5, 0.17], [0, -0.85, 0.17], [-4.1, 2.1, 0.17]);
  m.face(gold, [-3.9, 2.48, 0.17], [0, -0.27, 0.17], [3.9, 2.48, 0.17]);
  const emblem = m.mesh(light);
  emblem.name = 'Posta aerea • Bosco';
  emblem.position.set(mail.x, 104, mail.z);
  const parcel = new T.Group();
  parcel.name = 'Posta aerea • mailbag';
  m.box(0, 0, 0, 1.1, 0.69, 0.78, post);
  for (const x of [-0.31, 0.31]) m.box(x, -0.012, 0, 0.08, 0.714, 0.81, cream);
  m.box(0, 0.3, 0, 1.12, 0.076, 0.82, navy);
  parcel.add(m.mesh(paint));
  const point = (i: number, r: number, h: number): [number, number, number] => [
    Math.cos((i * Math.PI) / 8) * r,
    h,
    Math.sin((i * Math.PI) / 8) * r,
  ];
  for (let j = 0; j < 16; j++) {
    const tint = j % 4 < 2 ? post : cream;
    m.face(
      tint,
      point(j, 2.32, 2.96),
      point(j + 1, 2.32, 2.96),
      point(j + 1, 1.68, 3.96),
      point(j, 1.68, 3.96),
    );
    m.face(tint, point(j, 1.68, 3.96), point(j + 1, 1.68, 3.96), [0, 4.48, 0]);
    if (j % 2 === 0)
      m.face(
        navy,
        point(j, 0.34, 0),
        point(j, 2.32, 2.96),
        point(j + 0.05, 2.32, 2.96),
        point(j + 0.3, 0.34, 0),
      );
  }
  const silk = m.mesh(paint);
  silk.position.y = 0.65;
  parcel.add(silk);
  scene.add(emblem, parcel);
  return ({ active, cam, reduced }: RigDraw) => {
    const release = rig.release;
    emblem.visible = active && !release && dist(rig.pose, mail) < 390;
    if (emblem.visible) emblem.quaternion.copy(cam.quaternion);
    parcel.visible = !!(active && release && release.age <= 11);
    if (!parcel.visible || !release) return;
    const t = release.age,
      travel = release.speed * 0.6 * (1 - Math.exp(-t / 0.6));
    const u = clamp(t / 10),
      glide = u * u * (3 - 2 * u);
    const x = release.x + travel * Math.sin(release.yaw),
      z = release.z - travel * Math.cos(release.yaw);
    // Aim for the clearing before dropping below the treetops. Open the
    // canopy only once the bag is safely below the tailplane.
    const down = clamp((t - 0.4) / 10);
    parcel.position.set(
      x + (mail.x - x) * glide,
      release.y - 0.94 + (5.945 - release.y) * down - 4.5 * Math.min(1, t * t) * (1 - down),
      z + (mail.z - z) * glide,
    );
    parcel.rotation.y = -release.yaw;
    parcel.rotation.z = reduced ? 0 : Math.sin(t * 3) * 0.066 * (1 - u);
    silk.visible = t > 0.9;
    silk.scale.setScalar(Math.min(clamp((t - 0.9) * 2.5), clamp((10.5 - t) * 2)));
  };
}
