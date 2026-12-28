import { rallyBall } from '../src/game/visitors';
import { View } from '../src/game/view';
import assert from 'node:assert/strict';
import * as T from 'three';
import { X } from '../src/game/layout';
import { NX, NZ, blocks, avenues, highway, a1, A1_LENGTH, inRegion } from '../src/game/region';
import { roads, route, snap } from '../src/game/navigation';
import { dist } from '../src/game/spatial';

export function checkExpansion(w, update) {
  const shells = w.scene.children.filter((o) => o.children[0]?.name === 'Facade');
  assert.equal(shells.length, 54);
  assert.equal(avenues.length, 118);
  assert.equal(blocks.length, 54);
  const vertices = [0, 0, 0],
    peaks = [0, 0, 0];
  let totalBytes = 0;
  for (const [k, o] of shells.entries()) {
    const b = blocks[k];
    assert.equal(o.position.x, b.x);
    assert.equal(o.position.z, b.z);
    for (const [i, obj] of o.children.entries()) {
      const geo = obj.geometry,
        positions = geo.getAttribute('position');
      assert(positions.count > 0 && positions.count <= 60000 && geo.index.count <= 90000);
      for (const index of geo.index.array) assert(index < positions.count);
      vertices[Math.min(i, 2)] += positions.count;
      totalBytes += geo.index.array.byteLength;
      for (const attribute of Object.values(geo.attributes)) totalBytes += attribute.array.byteLength;
      geo.computeBoundingBox();
      const { min, max } = geo.boundingBox;
      assert(
        min.x > -b.w / 2 + 6 && max.x < b.w / 2 - 6 && min.z > -b.d / 2 + 6 && max.z < b.d / 2 - 6,
        `Footprint of ${o.name}`,
      );
      assert(min.y > -0.25 && max.y < 90);
      peaks[b.j >> 1] = Math.max(peaks[b.j >> 1], max.y);
    }
    update(b.x, b.z);
    assert(o.visible && o.children[1].visible);
  }
  assert(peaks[1] > 65 && peaks[0] > 18 && peaks[2] > 6);
  const count = w.solids.length;
  update(0, 0);
  assert(shells.every((b) => !b.children[1].visible));
  assert(shells.some((b) => !b.visible));
  update(0, -690);
  assert(!shells[0].visible && shells.at(-1).visible);
  assert.equal(w.solids.length, count);
  console.log(
    '54 blocks: highest points',
    peaks.map((h) => h.toFixed(2)),
    'm, mean shell/detail/street vertices',
    vertices.map((v) => Math.round(v / 54)),
    (totalBytes / 1048576).toFixed(1),
    'MiB packed.',
  );
  // Sample both full-width traffic lanes and each former dead end at truck height.
  let samples = 0;
  for (const [a, b] of avenues) {
    const len = dist(a, b),
      u = (b.z - a.z) / len,
      v = (a.x - b.x) / len;
    for (const side of [-2.25, 2.25])
      for (let i = 0; i <= len; i += 0.5) {
        const x = a.x - v * i + u * side,
          z = a.z + u * i + v * side;
        assert.equal(w.height(x, z), 0, `pavement inside lane at ${x},${z}`);
        assert(!w.staticBlocked(x, z, 1.16, 0, 3.17), `Truck lane at ${x},${z}`);
        assert(inRegion(x, z));
        samples++;
      }
  }
  for (const x of X) {
    const p = w.move(x + 2.25, -188, 0, -48, 1.08, 0, 'vehicle', 0, 6.12);
    assert(!p.hit && Math.abs(p.z + 236) < 0.001);
  }
  // Approach the landmark from the public footway at street level. Test in
  // both directions using exactly the sliding and stair code used by the game.
  const walks = [
    [0, -248, -266],
    [57, -370, -392],
    [-56, -440, -465],
  ];
  for (const [x, street, end] of walks) {
    let z = street - 5.65,
      y = w.height(x, z);
    for (const goal of [end, z]) {
      for (let i = 0; i < 400 && Math.abs(z - goal) > 0.01; i++) {
        const dz = Math.sign(goal - z) * Math.min(0.1, Math.abs(goal - z));
        const p = w.move(x, z, 0, dz, 0.31, y, 'player');
        assert(!p.hit, `pedestrian approach at ${x},${z}`);
        z = p.z;
        const next = w.height(x, z, y);
        assert(Math.abs(next - y) < 0.31);
        y = next;
        assert(!w.staticBlocked(x, z, 0.31, y, y + 1.95));
      }
      assert(Math.abs(z - goal) < 0.01);
    }
  }
  // A lightweight independent ray test checks the rendered triangles beneath
  // the wheels, including the transitions between grade and the level span.
  const bridge = w.scene.getObjectByName('A1 • Ponte del Sole');
  const surface = bridge.children.filter((o) => o.name.startsWith('A1 • deck'));
  const ray = new T.Raycaster(undefined, new T.Vector3(0, -1, 0), 0, 1.25);
  let grade = 0,
    support = 0,
    deckSamples = 0,
    rays = 0;
  for (const lane of [-6.35, -2.65, 2.65, 6.35]) {
    let last = a1(0, lane);
    for (let i = 1; i <= Math.floor(A1_LENGTH * 4); i++) {
      const p = a1(i / 4, lane),
        y = w.height(p.x, p.z);
      assert(inRegion(p.x, p.z));
      assert(Math.abs(y - p.y) < 1e-5);
      assert(!w.staticBlocked(p.x, p.z, 1.15, y, y + 3.3), `A1 lane ${lane} at ${i / 4}`);
      grade = Math.max(grade, Math.abs(y - last.y) / dist(p, last));
      if (i % 47 === 0 && i / 4 < A1_LENGTH - 6) {
        ray.ray.origin.set(p.x, y + 0.1, p.z);
        const hit = ray.intersectObjects(surface, false).find((r) => Math.abs(r.point.y - y) < 0.008);
        assert(hit, `Missing A1 support under ${lane} at ${i / 4}`);
        support = Math.max(support, Math.abs(hit.point.y - y));
        rays++;
      }
      if (i > 170 && i / 4 < A1_LENGTH - 43 && i % 9 === 0) {
        const dir = Math.sign(lane);
        for (const side of [dir * 9.55, 0]) {
          const edge = a1(i / 4, side);
          assert(w.staticBlocked(edge.x, edge.z, 0.18, edge.y), `Broken A1 rail ${side} at ${i / 4}`);
        }
      }
      last = p;
      deckSamples++;
    }
  }
  assert(support < 0.002 && grade < 0.061);
  for (const side of [-1, 1]) {
    for (const z of NZ) assert.equal(w.staticBlocked(335.77 * side, z, 0.27, 0), z !== -518 && z !== -300);
    for (const z of [-518, -300]) {
      for (let i = 320; i <= 340; i++) assert(!w.staticBlocked(i * side, z, 1.18, 0, 3.5));
      for (const dz of [-6, 6]) assert(w.staticBlocked(335.77 * side, z + dz, 0.28, 0));
    }
    for (const z of [-50, -112, -163]) assert(w.staticBlocked(149.77 * side, z, 0.27, 0));
    for (let x = 151; x < 336; x++) assert(w.staticBlocked(side * x, -180, 0.27, 0));
  }
  for (const x of NX.slice(1, -1)) assert(w.staticBlocked(x, -610, 0.3, 0));
  console.log(
    `${samples} avenue samples, six former street ends, three landmark walks. A1: ${deckSamples} lane samples, ${(grade * 100).toFixed(2)}% peak grade, ${rays} deck rays, max support error ${(support * 1000).toFixed(2)} mm.`,
  );
}

export function checkRoutes() {
  const length = (path) => path.slice(1).reduce((n, b, i) => n + dist(path[i], b), 0);
  const destinations = [
    { x: 0, z: -248 },
    { x: 57, z: -370 },
    { x: -56, z: -440 },
  ];
  const start = { x: 14, z: 1.7 };
  for (const to of destinations) {
    const path = route(start, to);
    assert.deepEqual(path.at(-1), to);
    assert(path.length > 4);
    for (let i = 1; i < path.length; i++) {
      const a = path[i - 1],
        b = path[i];
      assert(a.x === b.x || a.z === b.z);
      assert(dist(a, b) < 100);
    }
  }
  for (const way of [-1, 1]) {
    const pt = (s) => {
      const { x, z } = a1(way > 0 ? s : A1_LENGTH - s, 4.5 * way);
      return { x, z };
    };
    const from = pt(113),
      to = pt(630),
      path = route(from, to);
    assert(dist(snap(pt(89)).q, pt(89)) < 0.12);
    assert(length(path) > 500 && length(path) < 535);
    assert(length(route(to, from)) > 700, 'routed backwards down one-way carriageway');
    for (const p of path.slice(1, -1)) assert(p.z < -678);
  }
  // Road lengths count each street once and the A1 centreline once.
  const streets = roads.length - highway.length;
  const total = roads.slice(0, streets).reduce((v, [a, b]) => v + dist(a, b), 0) + A1_LENGTH;
  console.log(
    `Navigation: ${streets} street sections and ${A1_LENGTH.toFixed(1)} m of divided highway, ${(total / 1000).toFixed(3)} km total. Both directions and landmark routes connected.`,
  );
}

export function checkHighwayViews(w, drive) {
  const { innerWidth, innerHeight } = globalThis;
  Object.assign(globalThis, { innerWidth: 1440, innerHeight: 900 });
  const dt = 1 / 60;
  const input = { down: () => false, aimed: -Infinity };
  const landing = new View(w, input);
  const locations = new Set();
  for (const aspect of [390 / 844, 1440 / 900]) {
    landing.cam.aspect = aspect;
    for (let k = 0; k < 1500; k++) {
      locations.add(landing.title(k / 30));
      const lens = landing.cam.position;
      assert(
        !w.staticBlocked(lens.x, lens.z, 0.25, lens.y - 0.3, lens.y + 0.3),
        'Title camera in architecture',
      );
    }
  }
  assert.equal(locations.size, 5);
  const outer = new View(w, input),
    cockpit = new View(w, { ...input });
  cockpit.first = true;
  let samples = 0,
    minimum = 100,
    fastest = 0;
  try {
    for (const car of drive.cars) {
      const saved = { ...car };
      for (const way of [-1, 1]) {
        let previous;
        for (let k = 0; k <= A1_LENGTH * 3; k++) {
          const s = way > 0 ? k / 3 : A1_LENGTH - k / 3;
          const p = a1(s, 6.35 * way);
          Object.assign(car, p, { yaw: p.yaw + (way === 1 ? 0 : Math.PI), speed: 20 });
          if (!k) {
            outer.reset(car.yaw, true);
            cockpit.reset(car.yaw, true);
          }
          const target = { ...p, yaw: car.yaw, car, speed: car.speed };
          // A preceding exit on a high deck must not trigger the station's
          // short follow camera when the player gets back into the car.
          const pose = { x: 0, z: -685.5, y: 6.2, entry: 1, grounded: true, time: k * dt };
          drive.draw(car, dt, true, true, 1, k * dt);
          for (const view of [outer, cockpit]) {
            view.set(target, pose, true, drive.seat, dt);
            const v = view.cam.position;
            assert(
              !w.staticBlocked(v.x, v.z, 0.1, v.y - 0.14, v.y + 0.12),
              `Lens intersects at ${k} in ${car.name}`,
            );
            if (view === outer) {
              const d = v.distanceTo(view.focus);
              minimum = Math.min(minimum, d);
              if (previous) fastest = Math.max(fastest, v.distanceTo(previous));
              previous = v.clone();
            }
            samples++;
          }
        }
      }
      Object.assign(car, saved);
      drive.draw(car, dt, false, false, 0, 0);
    }
    assert(minimum > 4 && fastest < 1.5, `${minimum}, ${fastest}`);
    console.log(
      `A1 views: ${samples} samples in six runs, minimum follow distance ${minimum.toFixed(2)} m, largest step ${fastest.toFixed(2)} m.`,
    );
  } finally {
    Object.assign(globalThis, { innerWidth, innerHeight });
  }
}

export function checkVisitors(w, life, dock) {
  const visitors = life.plazas;
  const idle = { ...dock.start, car: null, speed: 0 };
  let samples = 0;
  assert.equal(visitors.people.length, 36);
  for (let i = 0; i <= 120 * 30; i++) {
    const t = i / 30;
    visitors.update(t, idle);
    for (const [j, p] of visitors.people.entries()) {
      assert(!w.staticBlocked(p.x, p.z, 0.34, p.y), `Visitor ${p.id} at ${p.x},${p.z}`);
      for (let k = 0; k < j; k++) {
        const q = visitors.people[k];
        if (Math.abs(p.z - q.z) < 1) assert(dist(p, q) > 0.75);
      }
      samples++;
    }
    const ball = rallyBall(t);
    assert(!w.staticBlocked(ball.x, ball.z, 0.07, ball.y - 0.12, ball.y + 0.07));
    if (i % 111 === 0) {
      const p = visitors.people.find((q) => q.tennis && q.x < 0);
      assert(Math.abs(p.z + 0.257 - ball.z) < 0.005 && Math.abs(p.x + 0.88 - ball.x) < 0.005);
    }
  }
  console.log(`Market, office and park: ${samples} visitor samples, tennis returns and net clearance OK.`);
}
