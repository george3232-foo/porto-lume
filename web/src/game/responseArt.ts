import * as T from 'three';
import { roadGrade } from './driver';
import type { Spot } from './layout';
import type { StreetsWorld } from './spatial';
import type { Unit } from './responseTypes';
import { modelKit, road, type Assembly } from './responseModels';

const capacity = 14,
  sides = [-1, 1],
  { sin, cos, PI } = Math;
const up = new T.Vector3(0, 1, 0);

// A translucent shaft with a softer edge near the road. The luminous footprint
// is independent of the cone orientation so it stays flat as the aircraft banks.
function shaft() {
  const g = new T.CylinderGeometry(1, 0.045, 1, 18, 1, true).translate(0, 0.5, 0),
    p = g.getAttribute('position');
  const tint = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) tint.fill(p.getY(i) > 0.5 ? 0.29 : 1, i * 3, i * 3 + 3);
  g.setAttribute('color', new T.BufferAttribute(tint, 3));
  return g;
}
export function responseArt(w: StreetsWorld) {
  const root = new T.Group();
  root.name = 'Porto Lume • Pronto intervento';
  w.scene.add(root);
  const paint = new T.MeshLambertMaterial({ vertexColors: true }),
    solid = new T.MeshLambertMaterial(),
    light = new T.MeshBasicMaterial({ toneMapped: false }),
    glow = new T.MeshBasicMaterial({
      transparent: true,
      opacity: 0.23,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
    search = new T.MeshBasicMaterial({
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
      vertexColors: true,
      side: T.DoubleSide,
      blending: T.AdditiveBlending,
    });
  search.forceSinglePass = true;
  const batches: T.InstancedMesh[] = [];
  function batch(name: string, g: T.BufferGeometry, material: T.Material, perUnit: number) {
    const mesh = new T.InstancedMesh(g, material, capacity * perUnit);
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    mesh.name = name;
    mesh.visible = false;
    // Active instances are distance culled below; transforms change every frame.
    mesh.frustumCulled = false;
    mesh.count = 0;
    mesh.castShadow = mesh.receiveShadow = material === paint || material === solid;
    root.add(mesh);
    batches.push(mesh);
    return mesh;
  }
  const cube = new T.BoxGeometry(),
    bulbs = batch('Lenses', cube, light, 14),
    tube = batch('Hydraulics', new T.CylinderGeometry(1, 1, 1, 8), solid, 8),
    halos = batch('Glare', new T.SphereGeometry(1, 8, 5), glow, 4),
    beam = batch('Search shaft', shaft(), search, 1),
    pool = batch('Search pool', new T.CircleGeometry(1, 24).rotateX(-PI / 2), glow, 1),
    stream = batch('Water', new T.CylinderGeometry(0.86, 1, 1, 5), light, 14),
    drops = batch('Foam', new T.OctahedronGeometry(), light, 40);
  const build = modelKit(paint),
    parts = new Map<Assembly, T.InstancedMesh>();
  function part(name: Assembly) {
    let mesh = parts.get(name);
    if (!mesh) {
      mesh = batch(
        name,
        build(name),
        paint,
        name === 'wheel' ? 6 : name === 'rotor' || name === 'door' ? 2 : 1,
      );
      parts.set(name, mesh);
    }
    return mesh;
  }
  const origin = new T.Object3D(),
    local = new T.Object3D(),
    matrix = new T.Matrix4(),
    color = new T.Color(),
    dir = new T.Vector3(),
    from = new T.Vector3(),
    to = new T.Vector3(),
    tip = new T.Vector3(),
    target = new T.Vector3();
  function put(mesh: T.InstancedMesh, tint?: number, gain = 1) {
    local.updateMatrix();
    mesh.setMatrixAt(mesh.count, matrix.multiplyMatrices(origin.matrix, local.matrix));
    if (tint !== undefined) mesh.setColorAt(mesh.count, color.setHex(tint).multiplyScalar(gain));
    mesh.count++;
  }
  function place(x: number, y: number, z: number, sx = 1, sy = sx, sz = sx) {
    local.position.set(x, y, z);
    local.rotation.set(0, 0, 0);
    local.scale.set(sx, sy, sz);
  }
  function link(mesh: T.InstancedMesh, a: T.Vector3, b: T.Vector3, r: number, c: number) {
    dir.subVectors(b, a);
    const length = dir.length();
    if (length < 0.0001) return;
    local.position.lerpVectors(a, b, 0.5);
    local.scale.set(r, length, r);
    local.quaternion.setFromUnitVectors(up, dir.normalize());
    put(mesh, c);
  }
  function lens(c: number, x: number, y: number, z: number, w: number, h: number, d: number) {
    place(x, y, z, w, h, d);
    put(bulbs, c);
  }
  const history = new WeakMap<Unit, { last: number; roll: number; open: number }>();
  return (units: readonly Unit[], eye: Spot, t: number, reduced: boolean) => {
    for (const mesh of batches) mesh.count = 0;
    let count = 0;
    const clock = reduced ? 0 : t;
    for (const u of units) {
      if (!u.active) continue;
      const k = u.kind,
        air = k === 'helicopter',
        boat = k === 'coastguard',
        d = Math.hypot(eye.x - u.x, eye.z - u.z);
      if (d > (air ? 234 : boat ? 168 : 112)) continue;
      if (++count > capacity) break;
      let state = history.get(u);
      if (!state) {
        state = { last: t, roll: 0, open: 0 };
        history.set(u, state);
      }
      const dt = Math.max(0, Math.min(0.1, t - state.last));
      state.last = t;
      const goal = u.working ? 1 : 0;
      state.open = reduced
        ? goal
        : state.open + Math.sign(goal - state.open) * Math.min(dt * 1.65, Math.abs(goal - state.open));
      const work = state.open;
      origin.position.set(u.x, u.y + (boat ? 0.069 * sin(clock * 2.1) : 0), u.z);
      origin.rotation.set(
        air ? -0.067 * Math.min(1, u.speed / 16) : boat ? 0.023 * cos(clock * 2.1) : 0,
        -u.yaw,
        boat ? 0.026 * sin(clock * 1.72) : 0,
        'YXZ',
      );
      if (k in road || k === 'barrier') origin.rotation.set(0, -u.yaw, roadGrade(u.x, u.z), 'ZYX');
      origin.updateMatrix();
      place(0, 0, 0);
      put(part(k));
      if (u.target) {
        target
          .set(u.target.x, w.height(u.target.x, u.target.z, air ? 10 : u.y), u.target.z)
          .applyMatrix4(matrix.copy(origin.matrix).invert());
      }
      const amber = k === 'tow' || k === 'fire' || k === 'barrier';
      function beacon(s: number, x: number, y: number, z: number, width: number) {
        const pulse = u.beacon ? (reduced ? 0.82 : 0.72 + 0.28 * s * sin(t * 10.4)) : 0;
        const c = amber ? 0xffa11b : 0x259fff;
        place(s * x, y, z, width, 0.137, 0.234);
        put(bulbs, c, 0.21 + pulse);
        if (!u.beacon) return;
        place(s * x, y + 0.013, z, width * 0.78, 0.074, 0.24);
        put(bulbs, amber ? 0xffef97 : 0xbcfcff, pulse);
        place(s * x, y, z, width * 0.61 + 0.105, 0.235, 0.243);
        put(halos, c, pulse);
      }
      if (k === 'barrier') {
        for (const s of sides) beacon(s, 1.519, 1.223, 0, 0.176);
      } else if (k === 'helicopter') {
        place(0, 2.694, 0);
        local.rotation.y = t * (reduced ? 1.8 : 20);
        put(part('rotor'));
        place(0.469, 2.201, 6.322, 0.166);
        local.rotation.set(t * (reduced ? 2.3 : 27), 0, PI / 2);
        put(part('rotor'));
        lens(0xff4b27, 0, 3.294, 6.742, 0.155, 0.12, 0.169);
        for (const s of sides) beacon(s, 1.126, 1.866, 5.741, 0.162);
        if (u.target) {
          from.set(0, -0.163, -1.838);
          dir.subVectors(target, from);
          const length = dir.length(),
            r = Math.min(4.4, length * 0.142);
          if (length > 0.1) {
            place(from.x, from.y, from.z, r, length, r);
            local.quaternion.setFromUnitVectors(up, dir.normalize());
            put(beam, 0xffedbc);
            place(0, -0.173, -1.838, 0.278);
            put(halos, 0xfff9bc, 3);
            lens(0xfffedc, 0, -0.164, -1.838, 0.229, 0.127, 0.229);
            place(target.x, target.y + 0.048, target.z, r, 1, r);
            local.quaternion.copy(origin.quaternion).invert();
            local.rotateZ(roadGrade(u.target.x, u.target.z, Math.max(2, r)));
            put(pool, 0xffef9a, 1.39);
          }
        }
      } else if (k === 'coastguard') {
        for (const s of sides) {
          beacon(s, 0.493, 3.655, 0.645, 0.311);
          lens(s > 0 ? 0x49ffc9 : 0xff422b, 0.82 * s, 2.422, -1.681, 0.123, 0.085, 0.138);
          const speed = Math.min(1, Math.abs(u.speed) / 6);
          if (speed > 0.045)
            for (let i = 0; i < 20; i++) {
              const f = (i * 0.051 + clock * 0.54) % 1,
                foam = Math.sin(f * PI) * speed;
              place(
                s * (0.547 + f * 3.433 + 0.218 * sin(i * 14)),
                0.055 + 0.146 * foam + 0.085 * cos(i * 11),
                -0.853 + f * (5.45 + speed * 6.27),
                0.49 * foam,
                0.164 * foam,
                0.997 * foam,
              );
              put(drops, i % 3 ? 0xc3f3f1 : 0x79cfd7);
            }
        }
      } else {
        const { x, z, r, roof, bar, axles } = road[k],
          belt = k === 'patrol' ? 0.93 : k === 'tactical' ? 1.32 : k === 'fire' ? 1.52 : 1.36;
        state.roll -= (dt * u.speed) / r;
        for (const s of sides) {
          for (const a of axles) {
            place(s * (x - r * 0.243), r, a, r);
            // Match the tyre contact to the mesh even across a ramp joint.
            if (origin.rotation.z) {
              from.set(local.position.x, 0, a).applyMatrix4(origin.matrix);
              local.position.y += (w.height(from.x, from.z, from.y) - from.y) / cos(origin.rotation.z);
            }
            local.rotation.set(state.roll, s > 0 ? 0 : PI, 0);
            put(part('wheel'));
          }
          beacon(s, 0.424, roof + 0.143, bar, 0.463);
          lens(0xfff8d5, s * x * 0.671, belt - 0.233, -z - 0.016, x * 0.365, 0.111, 0.038);
          lens(0xffb335, s * x * 0.897, belt - 0.229, -z - 0.014, 0.058, 0.116, 0.034);
          lens(0xff422b, s * x * 0.879, r * 1.14, z + 0.013, 0.119, 0.14, 0.031);
          if (k !== 'tow') lens(0xff3822, s * x * 0.782, belt - 0.268, z + 0.022, 0.214, 0.087, 0.025);
          if (k === 'ambulance') {
            place(-s * 0.881, 0.728, 2.709);
            local.rotation.y = (s > 0 ? 0 : PI) - s * work * 1.652;
            put(part('door'));
            if (work > 0.35) lens(0xffedb9, s * 0.646, 2.444, 2.672, 0.234, 0.064, 0.086);
          }
        }
        if (k === 'fire') {
          from.set(0, 2.919, -0.28);
          tip.set(0, 3.051, -1.101);
          if (u.target && u.working) {
            target.y += 0.896;
            target.x += 0.274 * sin(clock * 3.6);
            target.z += 0.293 * cos(clock * 2.7);
            tip.subVectors(target, from);
            tip.y += Math.max(2.723, tip.length() * 0.393);
            tip.normalize().multiplyScalar(0.894).add(from);
          }
          link(tube, from, tip, 0.097, 0xd33126);
          to.copy(tip).lerp(from, 0.206);
          link(tube, to, tip, 0.129, 0x354552);
          if (u.target && u.working) {
            from.copy(tip);
            const arc = Math.max(1.83, tip.distanceTo(target) * 0.419);
            for (let j = 1; j <= 14; j++) {
              const f = j / 14;
              to.lerpVectors(tip, target, f);
              to.y += arc * f * (1 - f);
              link(stream, from, to, 0.05 + f * 0.031, 0xaff3ff);
              from.copy(to);
            }
            for (let i = 0; i < 34; i++) {
              const f = (i * 0.183 + clock * 1.29) % 1;
              to.lerpVectors(tip, target, f);
              to.y += arc * f * (1 - f);
              const scatter = f * f * 0.389;
              place(
                to.x + scatter * cos(i * 14),
                to.y + scatter * sin(i * 17),
                to.z + scatter * sin(i * 14),
                0.049 + scatter * 0.121,
              );
              put(drops, 0xebffff);
            }
          }
        } else if (k === 'tow') {
          from.set(0, 1.685, 0.565);
          tip.set(0, 2.133, 2.58);
          const lift = Math.min(1, work * 2.7),
            turn = Math.max(0, Math.min(1, (work - 0.24) * 1.75)),
            lower = Math.max(0, (work - 0.81) / 0.19);
          if (u.target && work) {
            // Rotate over the cab with the upper section clear of the light bar.
            const reach = Math.min(4.142, Math.hypot(target.x, target.z - 0.565)),
              angle = turn * Math.atan2(target.x, target.z - 0.565);
            const extension = 2.015 + (reach - 2.015) * turn;
            tip.set(extension * sin(angle), 2.133 + 1.438 * lift, extension * cos(angle) + 0.565);
          }
          to.set(0, 1.726 + 1.152 * lift, 0.565);
          link(tube, from, to, 0.155, 0x173a51);
          from.copy(to);
          link(tube, from, tip, 0.102, 0x354552);
          to.lerpVectors(from, tip, 0.716);
          link(tube, from, to, 0.166, 0xffae27);
          to.lerpVectors(from, tip, 0.45);
          from.y -= 0.573;
          link(tube, from, to, 0.069, 0x14666a);
          to.copy(tip);
          to.y -= 0.475;
          if (u.target && lower > 0) {
            // Pay the winch out toward the vehicle after the hook clears the cab.
            const distance = Math.max(0.01, Math.hypot(target.x, target.z - 0.565));
            const fraction = lower * Math.min(1, 12 / distance);
            to.x += (target.x * 0.91 - to.x) * fraction;
            to.z += (target.z * 0.91 - to.z) * fraction;
            to.y += (target.y + 1.227 + 0.13 * sin(clock * 3.67) - to.y) * lower;
          }
          link(tube, tip, to, 0.027, 0x162333);
          place(to.x, to.y, to.z);
          put(part('hook'));
        }
      }
    }
    for (const mesh of batches) {
      mesh.visible = mesh.count > 0;
      if (!mesh.visible) continue;
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    }
  };
}
