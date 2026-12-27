import * as T from 'three';

// Keep the original road-side bus doors closed. Fit a second set of the
// authored leaves on the kerb side, over a dark recessed vestibule. Only
// these leaves are reflected, so signs and destination lettering stay legible.
export function busDoors(bus: T.Group) {
  const leaves = ['A', 'B'].map((key) => {
    const leaf = bus.getObjectByName('v1_door' + key)!.clone();
    leaf.name = 'Harbour 08 • boarding ' + key;
    leaf.scale.z = -1;
    bus.add(leaf);
    return leaf;
  });
  const well = new T.Mesh(
    new T.BoxGeometry(0.875, 2.098, 0.066),
    new T.MeshLambertMaterial({ color: 0x122434 }),
  );
  well.position.set(-0.866, 1.45, -1.063);
  bus.add(well);
  const step = new T.Mesh(new T.BoxGeometry(0.93, 0.074, 0.26), new T.MeshLambertMaterial({ color: 0xffb443 }));
  step.position.set(-0.866, 0.398, -1.04);
  bus.add(step);
  return (open: number) =>
    leaves.forEach((leaf, i) => leaf.position.set((i ? 1 : -1) * 0.385 * open, 0, -0.093 - 0.04 * open));
}

// The tram is a single painted mesh. Split only the northern vestibule
// panels into movable leaves. Index arrays reference the same atlas and UVs.
export function tramDoors(tram: T.Group) {
  const body = tram.getObjectByName('v7_body') as T.Mesh;
  const src = body.geometry,
    p = src.getAttribute('position'),
    index = src.index!;
  const groups: number[][] = [[], [], []];
  for (let i = 0; i < index.count; i += 3) {
    const a = index.getX(i),
      b = index.getX(i + 1),
      c = index.getX(i + 2);
    // The handrails span the panel and its projecting grips. Testing just
    // triangle centres splits each grip and leaves the back of the door fixed.
    const centre = p.getX(a) < 0 ? -2.456 : 2.456;
    const door = [a, b, c].every(
      (j) =>
        Math.abs(p.getX(j) - centre) < 0.313 &&
        p.getY(j) > 0.778 &&
        p.getY(j) < 2.53 &&
        p.getZ(j) < -0.863 &&
        p.getZ(j) > -1.035,
    );
    groups[door ? (centre < 0 ? 1 : 2) : 0].push(a, b, c);
  }
  const leaves = groups.map((ix, i) => {
    const g = new T.BufferGeometry();
    for (const [key, attr] of Object.entries(src.attributes)) g.setAttribute(key, attr);
    g.setIndex(ix);
    const mesh = i ? body.clone(false) : body;
    mesh.geometry = g;
    if (i) {
      mesh.name = 'Old Town 3 • vestibule ' + i;
      tram.add(mesh);
    }
    return mesh;
  });
  return (open: number) => {
    // Pull clear of the waist rail before sliding under the roof trim.
    const lift = Math.min(1, open * 4),
      slide = Math.max(0, (open - 0.25) / 0.75);
    for (const i of [1, 2]) leaves[i].position.set((i === 1 ? 1 : -1) * 0.64 * slide, 0, -0.19 * lift);
  };
}
