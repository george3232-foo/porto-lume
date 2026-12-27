import { damageArt } from './damage';
import { countryRoad, countryY, dirtTrack, inCountry } from './country';
import { deckY } from './region';
import * as T from 'three';
import { PARK, type Car, type World } from './layout';
import { cab, courier, door, lamps } from './driverArt';

const { sin, cos, abs, PI, min, max, tan } = Math;
const damp = (a: number, b: number, rate: number, dt: number) => a + (b - a) * (1 - Math.exp(-dt * rate));
const slow = (speed: number, delta: number) => Math.sign(speed) * max(0, abs(speed) - delta);

// Both graded regions rise along world X. A centred chord smooths the four-metre
// terrain joints without introducing lag when a car changes direction.
export function roadGrade(x: number, z: number, span = 2) {
  if (z < -640) return Math.atan((deckY(x + span) - deckY(x - span)) / (2 * span));
  if (!inCountry(x, z)) return 0;
  return Math.atan((countryY(x + span, z) - countryY(x - span, z)) / (2 * span));
}

function looseGround(x: number, z: number) {
  if (!inCountry(x, z)) return 0;
  return dirtTrack(x, z) ? 0.55 : countryRoad(x, z) ? 0 : 1;
}

// Two private index buffers reference the same immutable atlas vertices. Keep
// the source mesh alive: animatePort also has a reference to its transform.
function split(mesh: T.Mesh, test: (x: number, y: number, z: number) => boolean) {
  const g = mesh.geometry,
    p = g.getAttribute('position'),
    ix = g.index!;
  const left: number[] = [],
    right: number[] = [];
  for (let i = 0; i < ix.count; i += 3) {
    const a = ix.getX(i),
      b = ix.getX(i + 1),
      c = ix.getX(i + 2);
    const hit = test(
      (p.getX(a) + p.getX(b) + p.getX(c)) / 3,
      (p.getY(a) + p.getY(b) + p.getY(c)) / 3,
      (p.getZ(a) + p.getZ(b) + p.getZ(c)) / 3,
    );
    (hit ? left : right).push(a, b, c);
  }
  function subset(indices: number[]) {
    const part = new T.BufferGeometry();
    for (const key of Object.keys(g.attributes)) part.setAttribute(key, g.getAttribute(key));
    part.setIndex(indices);
    return part;
  }
  const other = mesh.clone(false);
  other.geometry = subset(left);
  mesh.geometry = subset(right);
  other.name += ' articulated';
  return other;
}

function rig(car: Car) {
  const { id, root } = car,
    bike = id === 8,
    truck = id === 2;
  const body = root.getObjectByName(`v${id}_body`) as T.Mesh;
  const sprung = new T.Group(),
    headset = new T.Group(),
    eye = new T.Group();
  root.add(sprung);
  sprung.add(body, headset, eye);
  eye.position.set(
    bike ? 0.142 : truck ? -1.805 : 0.105,
    bike ? 1.555 : truck ? 2.046 : 1.417,
    bike ? 0 : truck ? 0.46 : 0.4,
  );
  eye.rotation.y = PI / 2;
  if (bike) {
    const bars = split(body, (_x, y) => y > 1.065);
    headset.position.x = -0.5;
    bars.position.x = 0.5;
    headset.add(bars);
  }
  const wheels: { pivot: T.Group; part: T.Mesh; x: number; z: number; r: number }[] = [];
  function axle(part: T.Mesh, z: number) {
    const pivot = new T.Group(),
      { x, y: r } = part.position;
    pivot.position.set(x, r, z);
    root.add(pivot);
    pivot.add(part);
    part.position.sub(pivot.position);
    wheels.push({ pivot, part, x, z, r });
  }
  for (const o of [...root.children]) {
    if (!(o instanceof T.Mesh) || !o.name.startsWith(`v${id}_wheel`)) continue;
    if (truck && o.position.x < 0) {
      axle(
        split(o, (_x, _y, z) => z > 0),
        0.85,
      );
      axle(o, -0.85);
    } else axle(o, o.position.z);
  }
  const rider = bike ? courier(sprung, headset) : null,
    hinge = bike ? null : door(sprung, truck);
  const gauges = bike ? null : cab(eye, truck),
    lights = lamps(sprung, headset, id);
  return {
    bike,
    truck,
    sprung,
    headset,
    eye,
    body,
    wheels,
    rider,
    hinge,
    swing: -1.08,
    openAt: 0.3,
    gauges,
    lights,
    damage: damageArt(car, sprung, headset, eye, body),
    base: bike ? 1.41 : truck ? 3.38 : 2.34,
    limit: bike ? 19 : truck ? 18 : 28,
    power: bike ? 7.8 : truck ? 4.8 : 8.7,
    pitch: 0,
    roll: 0,
    heave: 0,
    spring: 0,
    brake: false,
    gas: 0,
    slip: 0,
    accel: 0,
  };
}

export function createDrive(w: World, fleet: T.Group[]) {
  const cars: Car[] = PARK.map((p) => {
    const root = fleet[p.id];
    w.scene.add(root);
    return {
      ...p,
      root,
      y: w.height(p.x, p.z),
      speed: 0,
      steer: 0,
      lights: false,
      distance: 0,
      width: p.id === 8 ? 0.79 : p.id === 2 ? 2.16 : 2.04,
      length: p.id === 8 ? 2.1 : p.id === 2 ? 6.12 : 4.09,
    };
  });
  const rigs = new Map(cars.map((c) => [c, rig(c)]));
  // One shared dipped beam. Keep the light count stable across switch changes.
  const beam = new T.SpotLight(0xffedbe, 0, 24, 0.49, 0.72, 1.45);
  w.scene.add(beam, beam.target);
  let driver: Car | null = null;
  function step(car: Car, dt: number, axis: number, turn: number, handbrake: boolean) {
    const r = rigs.get(car)!,
      v = car.speed,
      s = abs(v);
    const wet = w.climate?.wet ?? 0,
      loose = looseGround(car.x, car.z),
      traction = (1 - 0.27 * wet) * (1 - loose * (0.32 + 0.13 * wet));
    const damage = car.damage ?? 0,
      loss = damage < 25 ? 0 : Math.min(1, damage / 100),
      disabled = damage >= 100;
    r.brake = handbrake || v * axis < 0;
    r.gas = r.brake || disabled ? 0 : abs(axis);
    const cap = (axis < 0 ? (r.truck ? 4.5 : r.bike ? 3.5 : 7) : r.limit) * (1 - 0.68 * loss);
    if (r.brake)
      car.speed = slow(v, dt * traction * (handbrake ? (r.truck ? 8 : 11) : (r.truck ? 11 : 15) * abs(axis)));
    else if (axis && !disabled && (!loss || s <= cap))
      car.speed =
        Math.sign(axis) *
        min(
          cap,
          s +
            dt *
              r.power *
              (1 - 0.32 * loose) *
              (1 - 0.125 * wet) *
              (1 - 0.76 * loss) *
              abs(axis) *
              (axis < 0 ? 0.63 : 1) *
              (1 - 0.82 * (s / cap) ** 2),
        );
    else car.speed = slow(v, dt * (1.15 + 0.053 * s + 0.003 * s * s));
    // Rolling resistance builds with speed so crossing a verge never snaps to a lower speed cap.
    if (loose && !r.brake) car.speed = slow(car.speed, dt * loose * (0.46 + 0.013 * s * s));
    // Bound yaw rate as speed rises; low-speed lock remains tight enough for alleys.
    const lock = r.bike ? 0.57 : r.truck ? 0.635 : 0.594;
    const maxRate = (r.bike ? 1.98 : r.truck ? 1.21 : 1.68) * (handbrake ? 1.42 : 1);
    const target =
      turn * (1 - 0.35 * loss) * Math.atan(tan(lock) / Math.hypot(1, (s * tan(lock)) / (r.base * maxRate)));
    car.steer = damp(car.steer, target, !turn ? 14 : r.truck ? 6.6 : 10, dt);
    const curvature = tan(car.steer) / r.base;
    r.slip = damp(
      r.slip,
      handbrake && s > 3
        ? -turn * (0.43 + 0.145 * wet + 0.11 * loose)
        : -turn * (0.097 * wet + loose * (0.14 + 0.06 * wet)) * min(1, s / 16),
      handbrake ? 7 : 5 - 1.5 * wet - loose,
      dt,
    );
    const beta = Math.atan(curvature * r.base * 0.5) + r.slip;
    const yawChange = car.speed * curvature * cos(beta) * dt;
    const course = car.yaw + yawChange * 0.5 + beta,
      ds = car.speed * dt;
    car.yaw += yawChange;
    const next = w.move(
      car.x,
      car.z,
      sin(course) * ds,
      -cos(course) * ds,
      car.width * 0.5,
      car.y,
      'vehicle',
      car.yaw,
      car.length,
      car,
    );
    const oldGradeHeight = inCountry(car.x, car.z) ? countryY(car.x, car.z) : 0;
    car.x = next.x;
    car.z = next.z;
    const impact = abs(car.speed) * next.impact;
    car.distance += ds * (1 - next.impact);
    car.speed *= 1 - next.impact;
    // Glancing contact must still let a vehicle accelerate away. A hard
    // speed cutoff here also erased the first increment of throttle.
    if (next.impact > 0.85 && abs(car.speed) < 0.18) car.speed = 0;
    const y = w.height(car.x, car.z, car.y);
    // Only discrete kerbs compress the suspension; a steady road grade does not.
    if (car.z > -640)
      r.heave += car.y - oldGradeHeight - (y - (inCountry(car.x, car.z) ? countryY(car.x, car.z) : 0));
    car.y = y;
    r.accel = max(-17, min(12, (car.speed - v) / max(0.001, dt)));
    return impact;
  }
  function setDoor(car: Car, side: number, angle: number, openAt: number) {
    const r = rigs.get(car)!;
    if (!r.hinge) return;
    r.hinge.position.z = -side * abs(r.hinge.position.z);
    r.hinge.scale.z = -side;
    r.swing = side * angle;
    r.openAt = openAt;
  }
  function draw(car: Car, dt: number, occupied: boolean, first: boolean, entry: number, time: number) {
    const r = rigs.get(car)!,
      { root, steer, speed, yaw } = car;
    root.visible = true;
    root.position.set(car.x, car.y + 0.002, car.z);
    const grade = roadGrade(car.x, car.z),
      cg = cos(grade),
      sg = sin(grade);
    root.rotation.set(0, -PI / 2 - yaw, grade, 'ZYX');
    const inside = occupied && first && entry > 0.72;
    r.body.visible = r.bike || !inside;
    r.eye.visible = inside;
    if (r.hinge) {
      const amount = max(0, min(1, (entry - r.openAt) / 0.21, (1 - entry) / 0.22));
      r.hinge.visible = occupied && !inside && amount > 0.001;
      r.hinge.rotation.y = r.swing * amount * amount * (3 - 2 * amount);
    }
    r.rider?.(occupied && entry >= 0.999, inside);
    r.headset.rotation.y = -steer * 0.77;
    if (!occupied) {
      r.brake = false;
      r.gas = r.accel = r.slip = 0;
    }
    const damage = car.damage ?? 0,
      broken = damage >= 45;
    r.damage(time, inside);
    r.lights(car.lights, r.brake, speed, steer, time, broken);
    if (occupied) {
      driver = car;
      beam.intensity = car.lights ? (broken ? (r.bike ? 0 : 74) : r.bike ? 72 : 148) : 0;
      const nose = r.bike ? 0.66 : r.truck ? 3.18 : 2.04;
      beam.position
        .set(-nose, r.bike ? 1.17 : r.truck ? 0.87 : 0.65, 0)
        .applyQuaternion(root.quaternion)
        .add(root.position);
      const swivel = r.bike ? steer * 0.77 : 0;
      beam.target.position
        .set(-nose - 8 * cos(swivel), 0, -8 * sin(swivel))
        .applyQuaternion(root.quaternion)
        .add(root.position);
    } else if (driver === car) {
      beam.intensity = 0;
      driver = null;
    }
    if (inside) r.gauges?.(steer, speed, r.gas, damage >= 100);
    const dtSafe = min(0.1, dt),
      lateral = (speed * speed * tan(steer)) / r.base;
    r.roll = damp(r.roll, Math.tanh(lateral / 14) * (r.bike ? -0.32 : r.truck ? 0.071 : 0.049), 8, dtSafe);
    r.pitch = damp(r.pitch, -r.accel * (r.truck ? 0.0023 : 0.003), 9, dtSafe);
    // Damped sprung mass over curb changes; tyres stay on their individual supports.
    for (let left = dtSafe; left > 0; left -= 1 / 90) {
      const h = min(left, 1 / 90);
      r.spring -= h * (230 * r.heave + 19 * r.spring);
      r.heave += h * r.spring;
    }
    r.sprung.position.y =
      max(-0.065, min(0.075, r.heave)) + (occupied && damage < 100 ? 0.002 * sin(time * 26) : 0);
    r.sprung.rotation.set(r.roll, 0, r.pitch);
    const c = cos(yaw),
      s = sin(yaw);
    for (const { pivot, part, x, z, r: radius } of r.wheels) {
      // Keep the hubs on the local tangent, correcting only the residual at a
      // kerb or change of grade. Project that vertical correction back to the rig.
      const flat = damage >= 75 && x > 0 && (r.bike || z >= 0) && (!r.truck || x > 1.5);
      pivot.scale.y = flat ? 0.77 : 1;
      const hub = radius * pivot.scale.y,
        dx = -x * s - z * c;
      const support = w.height(car.x + dx * cg - (flat ? hub * sg : 0), car.z + x * c - z * s, car.y);
      const correction = max(-0.13, min(0.15, support - car.y - dx * sg + (flat ? hub * (1 - cg) : 0)));
      pivot.position.set(x - s * sg * correction, hub + cg * correction, z - c * sg * correction);
      pivot.rotation.y = x < 0 ? -Math.atan(tan(steer) / (1 + (z * tan(steer)) / r.base)) : 0;
      part.rotation.z = car.distance / radius;
    }
  }
  function seat(car: Car) {
    return rigs.get(car)!.eye.getWorldPosition(new T.Vector3());
  }
  for (const car of cars) draw(car, 0, false, false, 0, 0);
  return { cars, step, draw, seat, setDoor };
}
