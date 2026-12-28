import * as T from 'three';
import { Masonry } from './cityMesh';
import { buildOldTown } from './oldTown';
import { buildDowntown } from './downtown';
import { buildSuburbs } from './suburbs';
import { blocks } from './region';
import type { StreetsWorld } from './spatial';
import type { Studio } from './streetArt';
import { StreetBlock, type StreetMap } from './streetLayout';

// Road furniture is binned by row. Each block's shell and close detail share
// its local origin, packed buffers and one atlas. Neither visibility threshold
// affects the collision bins, route graph, or the simulation clock.
export function buildDistricts(
  w: StreetsWorld,
  paint: T.Material,
  m: Masonry,
  fine: Masonry,
  studio: Studio,
  map: StreetMap,
) {
  const districts = [buildOldTown, buildDowntown, buildSuburbs];
  const names = ['Centro Storico', 'Distretto Finanziario', 'San Marco'];
  const cells = blocks.map((b) => {
    const index = b.j >> 1;
    m.frame();
    fine.frame();
    const street = new StreetBlock(b);
    districts[index](w, b, m, fine, street);
    const block = new T.Group();
    block.name = `${names[index]} · ${b.i},${b.j}`;
    block.position.set(b.x, 0, b.z);
    const shell = m.mesh(paint),
      detail = fine.mesh(paint);
    shell.castShadow = detail.castShadow = true;
    shell.userData.staticFaces = detail.userData.staticFaces = true;
    shell.name = 'Facade';
    detail.name = 'Joinery';
    block.add(shell, detail);
    const meshes = street.build(w, studio, block, map);
    block.updateMatrixWorld(true);
    block.traverse((o) => {
      o.matrixAutoUpdate = false;
    });
    w.scene.add(block);
    return { block, detail, b, meshes };
  });
  const promenade = blocks
    .filter((b) => b.j === 5)
    .map((b) => {
      const strip = { ...b, z: b.z - b.d / 2 - 20, d: 40, j: b.j + 1 };
      const group = new T.Group();
      group.name = 'Belvedere Nord · ' + b.i;
      group.position.set(strip.x, 0, strip.z);
      new StreetBlock(strip, 2).build(w, studio, group, map, true);
      group.updateMatrixWorld(true);
      group.traverse((o) => {
        o.matrixAutoUpdate = false;
      });
      w.scene.add(group);
      return group;
    });
  const bridge = w.scene.getObjectByName('A1 • Ponte del Sole');
  return (x: number, z: number) => {
    for (const { block, detail, b, meshes } of cells) {
      const u = Math.max(Math.abs(b.x - x) - b.w / 2, 0),
        v = Math.max(Math.abs(b.z - z) - b.d / 2, 0);
      const d2 = u * u + v * v;
      block.visible = d2 < (block.visible ? 380 : 368) ** 2;
      detail.visible = d2 < (detail.visible ? 82 : 72) ** 2;
      for (const mesh of meshes) mesh.visible = detail.visible;
    }
    for (const group of promenade)
      group.visible = Math.hypot(group.position.x - x, group.position.z + 10 - z) < (group.visible ? 125 : 115);
    if (bridge) bridge.visible = z < -216;
  };
}
