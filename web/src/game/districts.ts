import * as T from 'three';
import { Masonry } from './cityMesh';
import { buildOldTown } from './oldTown';
import { buildDowntown } from './downtown';
import { buildSuburbs } from './suburbs';
import { blocks } from './region';
import type { World } from './layout';

// Road furniture is binned by row. Each block's shell and close detail share
// its local origin, packed buffers and one atlas. Neither visibility threshold
// affects the collision bins, route graph, or the simulation clock.
export function buildDistricts(w: World, paint: T.Material, m: Masonry, fine: Masonry) {
  const districts = [buildOldTown, buildDowntown, buildSuburbs];
  const names = ['Centro Storico', 'Distretto Finanziario', 'San Marco'];
  const cells = blocks.map((b) => {
    const index = b.j >> 1;
    m.frame();
    fine.frame();
    districts[index](w, b, m, fine);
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
    block.updateMatrixWorld(true);
    block.traverse((o) => {
      o.matrixAutoUpdate = false;
    });
    w.scene.add(block);
    return { block, detail, b };
  });
  const bridge = w.scene.getObjectByName('A1 • Ponte del Sole');
  return (x: number, z: number) => {
    for (const { block, detail, b } of cells) {
      const u = Math.max(Math.abs(b.x - x) - b.w / 2, 0),
        v = Math.max(Math.abs(b.z - z) - b.d / 2, 0);
      const d2 = u * u + v * v;
      block.visible = d2 < (block.visible ? 380 : 368) ** 2;
      detail.visible = d2 < (detail.visible ? 82 : 72) ** 2;
    }
    if (bridge) bridge.visible = z < -216;
  };
}
