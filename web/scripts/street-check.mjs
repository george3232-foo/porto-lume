import assert from 'node:assert/strict';
import * as T from 'three';
import { streetPoint, offset } from '../src/game/streetLayout';
import { regionalSides } from '../src/game/regionalLife';
import { blocks } from '../src/game/region';
import { dist } from '../src/game/spatial';
import { initialClimate } from '../src/game/skyState';
import { Journey } from '../src/game/journey';
import { validDaily } from '../src/game/daily';
import { carStyle } from '../src/game/roadCars';

const count = (arr, key) =>
  Object.fromEntries(
    [...new Set(arr.map((p) => p[key]))].map((k) => [k, arr.filter((p) => p[key] === k).length]),
  );

function mounts(w, street) {
  w.scene.updateMatrixWorld(true);
  const groups = w.scene.children.filter((g) => g.children.some((c) => c.name === 'Street 0'));
  assert.equal(groups.length, 75);
  const batches = groups.flatMap((g) => g.children.filter((c) => c.name.startsWith('Street ')));
  assert.equal(new Set(batches.map((b) => b.material)).size, 1);
  let vertices = 0,
    triangles = 0,
    peak = 0,
    rays = 0,
    maxError = 0;
  for (const { geometry: g } of batches) {
    const n = g.attributes.position.count;
    vertices += n;
    triangles += g.index.count / 3;
    peak = Math.max(peak, n);
    assert(n <= 60000 && g.index.count <= 90000);
    for (const i of g.index.array) assert(i < n);
    for (const a of g.attributes.position.array) assert(Number.isFinite(a));
  }
  const ray = new T.Raycaster(undefined, undefined, 0, 0.031);
  for (const p of street.sites) {
    const block = groups.find((g) => g.position.x === p.b.x && g.position.z === p.b.z);
    if (['shop', 'box', 'arcade', 'vine'].includes(p.kind)) {
      const d = offset({ x: 0, z: 0 }, p.s, 0, -1);
      for (const side of [-1, 0, 1]) {
        const g = offset(
          p,
          p.s,
          side * (p.kind === 'shop' ? p.span * 0.41 : p.kind === 'box' ? 0.45 : 0.16),
          0.016,
        );
        ray.ray.origin.set(g.x, p.kind === 'box' ? 4.46 : 1.81, g.z);
        ray.ray.direction.set(d.x, 0, d.z);
        const hits = ray.intersectObject(block.children[0], false);
        assert(hits.length, `Missing support at ${p.kind} ${p.x},${p.z}`);
        maxError = Math.max(maxError, Math.min(...hits.map((h) => Math.abs(h.distance - 0.016))));
        rays++;
      }
    } else if (p.kind !== 'chat') {
      const q = offset(p, p.s, 0, p.kind === 'news' || p.kind === 'fruit' ? 0.48 : 0);
      assert(w.staticBlocked(q.x, q.z, 0.05, 0.12), `Missing collider: ${p.kind} ${p.x},${p.z}`);
    }
  }
  assert(maxError < 0.002);
  return { batches: batches.length, vertices, triangles, peak, rays, maxError };
}
function routes(w, street) {
  let paths = 0,
    samples = 0;
  for (const b of blocks) {
    for (let s = 0; s < 4; s++) {
      const n = streetPoint(b, s, 0, 7.65);
      if (!regionalSides(b).includes(s)) {
        assert(street.roster.some((p) => p.route && dist(n, p.route) < 0.0001));
        paths++;
      }
      const edge = (s % 2 ? b.d : b.w) / 2 - 10.2;
      for (let i = -edge; i <= edge; i += 0.25) {
        const p = offset(n, s, i, 0);
        assert(!w.staticBlocked(p.x, p.z, 0.34, 0.12), `Blocked pavement ${p.x},${p.z}`);
        samples++;
      }
    }
  }
  assert.equal(paths, 108);
  let actors = 0,
    minimum = Infinity,
    seatRays = 0;
  const ray = new T.Raycaster(undefined, new T.Vector3(0, -1, 0), 0, 0.22);
  const seats = w.scene.children.flatMap((g) => g.children.filter((c) => c.name.startsWith('Street ')));
  for (let k = 0; k <= 240; k++) {
    street.update(k * 0.5);
    const seen = new Map();
    for (const p of street.people) {
      if (p.activity === 'seated') {
        if (k === 0) {
          ray.ray.origin.set(p.x, 0.74, p.z);
          const hits = ray.intersectObjects(seats, false);
          assert(
            hits.some((r) => Math.abs(r.point.y - 0.63) < 0.002),
            `Missing chair ${p.id}`,
          );
          seatRays++;
        }
      } else assert(!w.staticBlocked(p.x, p.z, 0.34, p.y), `Blocked ${p.job} ${p.id}`);
      if (p.dog) {
        const x = p.x + Math.sin(p.yaw) * 1.24 + 0.216 * Math.cos(p.yaw),
          z = p.z - Math.cos(p.yaw) * 1.24 + 0.216 * Math.sin(p.yaw);
        assert(!w.staticBlocked(x, z, 0.26, 0.12, 0.78), `Dog at ${x},${z}`);
      }
      const key = Math.floor(p.x) * 10000 + Math.floor(p.z);
      for (let s = -1; s <= 1; s++)
        for (let i = -1; i <= 1; i++) {
          const list = seen.get(key + s * 10000 + i);
          if (list) for (const q of list) minimum = Math.min(minimum, dist(q, p));
        }
      if (!seen.has(key)) seen.set(key, []);
      seen.get(key).push(p);
      actors++;
    }
  }
  assert(minimum > 0.7 && seatRays > 0);
  const activity = [];
  for (const [hour, rain] of [
    [12, 0],
    [12, 1],
    [21, 0],
    [2, 0],
  ]) {
    Object.assign(w.climate, { hour, rain });
    street.update(15);
    activity.push(street.people.length);
    if (rain) assert(street.people.every((p) => !p.dry));
  }
  assert.deepEqual(activity, [1510, 726, 773, 19]);
  return { paths, samples, actors, seatRays, minimum, activity };
}
function transactions(street, cars) {
  const story = new Journey(
    cars,
    () => {},
    () => {},
  );
  const place = (q) => ({ ...q, y: 0.12, car: null, speed: 0, yaw: 0 });
  for (const q of street.stops) assert.equal(street.closest(place(q)), q);
  const q = street.stops.find((q) => q.site.kind === 'fruit'),
    p = place(q);
  assert(street.prompt(p).includes(`€${q.price}`));
  assert(!street.prompt({ ...p, car: cars[0] }) && !street.prompt({ ...p, y: 4 }));
  let message,
    saved,
    calls = 0;
  const act = (point) =>
    street.interact(
      point,
      story,
      () => {
        saved = structuredClone({ story: story.snapshot(), daily: story.daily });
        calls++;
        return true;
      },
      (title, text) => {
        message = text;
      },
    );
  assert(act(p));
  assert.match(message, /full health/);
  assert.equal(story.money, 120);
  story.health = 57;
  story.money = 0;
  assert(act(p));
  assert.match(message, /need €/);
  assert.equal(story.daily.ledger.length, 0);
  assert.equal(calls, 0);
  story.money = 120;
  assert(act(p));
  assert.equal(calls, 1);
  assert(validDaily(saved.daily));
  assert.equal(saved.story.health, 57 + q.health);
  assert.equal(saved.story.money, 120 - q.price);
  assert.deepEqual(saved.daily.ledger, [{ label: q.name, amount: -q.price }]);
  assert(act(place(street.stops.find((q) => !q.price))));
  assert.match(message, / m .* of here/);
  assert.equal(calls, 1);
  return count(street.stops, 'item');
}
function vehicles(w, life) {
  const parked = life.street.parked;
  const models = w.scene.children.filter((c) => c.userData.streetArt);
  const types = new Set(life.traffic.filter((c) => c.id !== 0).map((c) => carStyle(c.id)));
  assert.equal(types.size, 13);
  assert.equal(models.length, 13);
  const silhouettes = new Set();
  for (const b of models) {
    b.geometry.computeBoundingBox();
    const size = b.geometry.boundingBox.getSize(new T.Vector3());
    assert(size.x * 0.95 <= 1.79001 && size.z <= 4.16001);
    silhouettes.add(size.y.toFixed(3));
  }
  assert.equal(silhouettes.size, 5);
  for (const p of parked) {
    const lateral = Math.abs(Math.sin(p.yaw)) > 0.5;
    const dx = (lateral ? p.length : p.width) / 2,
      dz = (lateral ? p.width : p.length) / 2;
    const contact = w.solids.filter(
      (b) =>
        b.lo < 1.47 &&
        b.hi > p.y &&
        p.x + dx > b.left &&
        p.x - dx < b.right &&
        p.z + dz > b.near &&
        p.z - dz < b.far,
    );
    assert.equal(contact.length, 1, `Parked car ${p.id} has a missing or overlapping collider`);
  }
  const m = new T.Matrix4(),
    pt = new T.Vector3();
  const wheels = w.scene.getObjectByName('Street life • wheels');
  let tyreTests = 0,
    maxError = 0,
    peakWheels = 0,
    peakBodies = 0,
    peakShades = 0;
  // Undo wheel spin to recover the tread centre in world space. Read the
  // actual driveway triangles; the painted stone is above pedestrian height.
  const ray = new T.Raycaster(undefined, new T.Vector3(0, -1, 0), 0, 0.1);
  const slabs = w.scene.children.filter((g) => g.name.startsWith('San Marco · ')).map((g) => g.children[0]);
  const seen = new Set();
  for (const eye of [...blocks, ...life.traffic, ...parked]) {
    life.draw(3, false, eye);
    peakWheels = Math.max(peakWheels, wheels.count);
    peakBodies = Math.max(peakBodies, w.scene.getObjectByName('Street life • bodies').count);
    peakShades = Math.max(peakShades, w.scene.getObjectByName('Street life • umbrellas').count);
    let n = 0;
    for (const c of [...life.traffic, ...parked]) {
      if (c.id === 0 || c.police || dist(c, eye) >= 112) continue;
      const stride = dist(c, eye) < 40 ? 3 : 2;
      if (seen.has(c)) {
        n += stride * 4;
        continue;
      }
      seen.add(c);
      for (let i = 0; i < 4; i++) {
        wheels.getMatrixAt(n, m);
        n += stride;
        const spin = c.roll / 0.33;
        pt.set(0, -0.5 * Math.cos(spin), 0.5 * Math.sin(spin)).applyMatrix4(m);
        let surface = w.height(pt.x, pt.z, pt.y);
        if (c.y === 0.14) {
          ray.ray.origin.set(pt.x, 0.19, pt.z);
          surface = ray.intersectObjects(slabs, false)[0].point.y;
        }
        maxError = Math.max(maxError, Math.abs(pt.y - surface));
        tyreTests++;
      }
    }
  }
  assert(peakShades > 0 && peakShades < 128 && peakWheels < 1600 && peakBodies < 12288);
  assert.equal(tyreTests, 4 * (life.traffic.length - 1 + parked.length));
  assert(maxError < 0.002, `Wheel support ${maxError}`);
  return {
    parked: parked.length,
    types: types.size,
    silhouettes: silhouettes.size,
    tyreTests,
    maxError,
    peakWheels,
    peakBodies,
    peakShades,
  };
}
export function checkStreetLife(w, life, cars) {
  const { street } = life,
    original = w.climate;
  w.climate = initialClimate();
  w.climate.hour = 12;
  try {
    const fixtures = count(street.sites, 'kind'),
      roles = count(street.roster, 'job');
    const art = mounts(w, street),
      crowd = routes(w, street);
    assert(!street.prompt({ ...street.stops[0], y: 0.12, car: null }));
    w.climate.hour = 12;
    const stops = transactions(street, cars);
    w.climate.rain = 1;
    w.climate.night = 1;
    const carsReport = vehicles(w, life);
    console.log('Street Life:', JSON.stringify({ fixtures, roles, art, crowd, stops, cars: carsReport }));
  } finally {
    w.climate = original;
    life.reset();
  }
}
