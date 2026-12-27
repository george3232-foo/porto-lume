import * as T from 'three';
import { Parts } from './driverArt';
import type { Car } from './layout';

type Surface = (u: number, v: number) => [number, number, number];
const ink = 0x152030,
  silver = 0xc0c9c4,
  ice = 0xd1f5fb;

function scrape(parts: Parts, at: Surface, size: number) {
  for (let i = 0; i < 3; i++) {
    const u = (i === 1 ? -0.42 : -0.27) * size,
      v = (i - 1) * 0.083 * size;
    const a = at(u, v),
      b = at(size * 0.05, v + size * 0.066),
      c = at((0.4 - i * 0.06) * size, v + size * 0.09);
    parts.rod(ink, a, b, 0.007 * size, 0.032 * size, 5);
    parts.rod(ink, b, c, 0.032 * size, 0.004 * size, 5);
    parts.rod(
      silver,
      at(u + 0.06 * size, v + 0.038 * size),
      at(0.13 * size, v + 0.108 * size),
      0.012 * size,
      0.004 * size,
      5,
    );
  }
}
function fracture(parts: Parts, at: Surface, size: number) {
  const centre = at(0, 0);
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4 + 0.14,
      r = (i % 3 === 0 ? 0.26 : i % 2 ? 0.145 : 0.19) * size;
    const tip = (angle: number, d: number) => at(Math.cos(angle) * d, Math.sin(angle) * d);
    const fork = tip(a, r * 0.47),
      knee = tip(a + 0.18, r * 0.69);
    parts.rod(ice, centre, fork, 0.007 * size, 0.003 * size, 4);
    parts.rod(ice, fork, knee, 0.003 * size, 0.002 * size, 4);
    parts.rod(ice, knee, tip(a + 0.09, r), 0.002 * size, 0.0006 * size, 4);
    if (i % 2) parts.rod(0x94c9d7, fork, tip(a - 0.37, r * 0.74), 0.002 * size, 0.001 * size, 4);
    parts.rod(ice, tip(a, 0.038 * size), tip(a + Math.PI / 4, 0.038 * size), 0.002 * size, 0.002 * size, 4);
  }
}

const puffGeometry = new T.DodecahedronGeometry(1);
const puffMaterial = new T.MeshBasicMaterial({ toneMapped: false });
const colours = [0x81888b, 0x56606b, 0x364051, 0x282531, 0xff5722, 0xffa027, 0xffe06a].map(
  (c) => new T.Color(c),
);

export function damageArt(car: Car, sprung: T.Group, headset: T.Group, eye: T.Group, body: T.Mesh) {
  const bike = car.id === 8,
    truck = car.id === 2;
  // Project onto the atlas mesh once in rig space. Front is -X.
  const local = new T.Mesh(body.geometry, body.material);
  const surface = (side: number, z: number, y: number): Surface => {
    const ray = new T.Raycaster(new T.Vector3(), new T.Vector3(-side, 0, 0));
    return (u, v) => {
      ray.ray.origin.set(side * 4, y + v, z + u);
      const hit = ray.intersectObject(local, false)[0];
      return [hit.point.x + side * 0.006, y + v, z + u];
    };
  };
  const cuts = new Parts(),
    glass = new Parts(),
    cab = new Parts(),
    socket = new Parts();
  scrape(
    cuts,
    surface(1, bike ? 0 : truck ? 0.56 : 0.57, bike ? 0.416 : truck ? 1.65 : 0.565),
    bike ? 0.19 : truck ? 0.55 : 0.28,
  );
  scrape(
    cuts,
    surface(-1, bike ? 0.13 : truck ? 0.51 : 0.31, bike ? 0.94 : truck ? 1.41 : 0.595),
    bike ? 0.18 : truck ? 0.71 : 0.35,
  );
  if (truck) scrape(cuts, surface(1, -0.56, 2.16), 0.55);
  if (!bike && !truck) scrape(cuts, surface(1, -0.42, 0.565), 0.28);
  if (!bike) {
    fracture(glass, surface(-1, 0.42, truck ? 2.04 : 1.31), truck ? 1 : 0.79);
    if (!truck) fracture(glass, surface(1, -0.39, 1.31), 0.89);
  }
  // Riva has no windscreen. Place its spiderweb on the rider's visor.
  const depth = bike ? 0.16 : 0.87;
  fracture(cab, (u, v) => [-0.336 * depth + u, 0.135 * depth + v, -depth + v * (bike ? 0 : 0.4)], depth);
  const x = bike ? -0.116 : truck ? -3.163 : -1.969,
    y = bike ? 1.17 : truck ? 0.864 : 0.636,
    z = bike ? 0 : truck ? 0.693 : 0.64,
    r = bike ? 0.078 : 0.124;
  socket.rod(ink, [x + 0.027, y, z], [x - 0.005, y, z], r * 1.08, r, 12);
  socket.rod(0x384452, [x - 0.006, y, z], [x - 0.008, y, z], r * 0.75, r * 0.75, 10);
  for (const side of [-1, 1])
    socket.rod(
      silver,
      [x - 0.01, y + side * r * 0.8, z],
      [x - 0.01, y + side * r * 0.17, z + side * r * 0.35],
      r * 0.13,
      0.002,
      4,
    );
  const scuffs = cuts.mesh(sprung, false),
    cracks = bike ? null : glass.mesh(sprung, false),
    visor = cab.mesh(eye, false),
    lamp = socket.mesh(bike ? headset : sprung, false);
  scuffs.name = 'Panel scuffs';
  visor.name = 'Cockpit fractures';
  lamp.name = 'Broken lens';
  if (cracks) cracks.name = 'Glass fractures';

  // One fixed pool per vehicle, bounds include the full plume at any speed.
  const plume = new T.InstancedMesh(puffGeometry, puffMaterial, 19),
    particle = new T.Object3D();
  plume.name = 'Engine plume';
  plume.position.set(
    bike ? -0.565 : truck ? -3.13 : -1.55,
    bike ? 0.9 : truck ? 1.23 : 0.86,
    bike ? -0.18 : truck ? -0.63 : -0.53,
  );
  plume.boundingSphere = new T.Sphere(new T.Vector3(0, 2, 0), 3.6);
  plume.instanceMatrix.setUsage(T.DynamicDrawUsage);
  sprung.add(plume);
  return (time: number, inside: boolean) => {
    const damage = car.damage ?? 0,
      fire = !!car.burning;
    scuffs.visible = damage >= 12 && (!inside || bike);
    if (cracks) cracks.visible = damage >= 30 && !inside;
    visor.visible = damage >= 30 && inside;
    lamp.visible = damage >= 45 && (!inside || bike);
    plume.visible = fire || damage >= 60;
    if (!plume.visible) return;
    const dark = fire || damage >= 85,
      scale = (bike ? 0.64 : 1) * (inside ? 0.68 : 1);
    plume.count = fire ? 19 : dark ? 10 : 7;
    for (let i = 0; i < plume.count; i++) {
      const flame = i >= 10,
        age = (time * (flame ? 1.32 : 0.48) + i * 0.618) % 1,
        a = i * 2.4;
      const radius =
        scale * (flame ? 0.21 * (1 - age) : (0.105 + age * (dark ? 0.47 : 0.31)) * Math.min(1, 5 * (1 - age)));
      const drift =
        scale * age * (flame ? 0.12 : 0.43 + Math.min(inside ? 0 : 0.94, Math.abs(car.speed) * 0.07));
      particle.position.set(
        drift + Math.cos(a) * scale * 0.13,
        scale * age * (flame ? 1.08 : truck && !inside ? (dark ? 4.65 : 3.96) : dark ? 3.52 : 2.62),
        Math.sin(a) * scale * (0.18 + age * 0.12),
      );
      particle.rotation.set(age * 2, a, time * 0.61 + a);
      particle.scale.set(radius, radius * (flame ? 2.55 : 1), radius);
      particle.updateMatrix();
      plume.setMatrixAt(i, particle.matrix);
      plume.setColorAt(i, colours[flame ? (age < 0.31 ? 6 : age < 0.65 ? 5 : 4) : (dark ? 2 : 0) + (i % 2)]);
    }
    plume.instanceMatrix.needsUpdate = true;
    plume.instanceColor!.needsUpdate = true;
  };
}
