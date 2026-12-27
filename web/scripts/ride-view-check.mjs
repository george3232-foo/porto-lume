import assert from 'node:assert/strict';
import { Scene } from 'three';
import { View } from '../src/game/view';
import { passengerSaloon } from '../src/game/saloon';
import { synchronizeTram } from '../src/game/simulation';

export function checkRideView(w, life, dock) {
  const { innerWidth, innerHeight } = globalThis;
  Object.assign(globalThis, { innerWidth: 1440, innerHeight: 900 });
  const make = () => new View(w, { aimed: -Infinity, down: () => false });
  const views = [make(), make(), make(), make()],
    eye = make();
  views[2].cam.aspect = views[3].cam.aspect = 390 / 844;
  eye.first = true;
  const scene = new Scene(),
    cabin = passengerSaloon(scene),
    stops = new Set();
  const idle = { ...dock.start, speed: 0, car: null },
    dt = 1 / 60;
  let direction = -1,
    turns = 0,
    bends = 0,
    bridge = 0,
    longest = 0;
  life.reset();
  w.traffic = life.traffic;
  try {
    for (let f = 0; f < 14400; f++) {
      const t = f * dt;
      synchronizeTram(w, dock.tramPosition, t);
      life.step(dt, t, idle, 0);
      const next = Math.abs(w.tram.speed) > 0.02 ? Math.sign(w.tram.speed) : direction;
      if (next !== direction) turns++;
      direction = next;
      for (const [j, view] of views.entries()) {
        const s = life.service(j % 2 ? '03' : '08', t),
          p = { ...s.vehicle, car: null };
        if (j % 2) p.yaw = (direction * Math.PI) / 2;
        if (s.at >= 0) stops.add(s.at);
        if (Math.abs(Math.sin(2 * p.yaw)) > 0.1) bends++;
        if (Math.abs(p.z + 14.98) < 2.4) bridge++;
        if (j === 1) {
          cabin('03', p);
          eye.ride(p, dt);
          assert.equal(eye.cam.rotation.y, Math.PI / 2);
          assert.equal(scene.children.find((o) => o.visible).rotation.y, -Math.PI / 2);
        }
        if (j >= 2)
          Object.assign(view.input, { aimed: Infinity, yaw: t * 1.62, pitch: -0.4 - 0.56 * Math.sin(t) });
        const c = view.cam.position,
          previous = c.clone();
        view.ride(p, dt);
        if (f && j < 2) longest = Math.max(longest, previous.distanceTo(c));
        const d = c.distanceTo(view.focus),
          context = `view ${j}, frame ${f}`;
        assert(d >= 4.24 && w.boomLength(view.focus, c) >= d - 0.002, context);
        assert(!w.staticBlocked(c.x, c.z, 0.12, c.y - 0.13, c.y + 0.12), context);
        for (const v of [w.tram, ...w.traffic, ...w.parked]) {
          if (c.y > v.y + (v === w.tram ? 4.1 : v.length > 6 ? 3.3 : 1.9)) continue;
          const x = c.x - v.x,
            z = c.z - v.z,
            a = Math.cos(v.yaw),
            b = Math.sin(v.yaw);
          assert(
            Math.abs(x * a + z * b) > v.width / 2 + 0.16 || Math.abs(x * b - z * a) > v.length / 2 + 0.16,
            context,
          );
        }
      }
    }
    assert(stops.size === 8 && turns >= 4 && bends && bridge);
    eye.first = false;
    eye.reset(w.tram.yaw);
    eye.ride(w.tram, dt);
    assert(eye.cam.position.distanceTo(eye.focus) >= 4.24);
    eye.first = true;
    eye.reset(w.tram.yaw);
    eye.ride(w.tram, dt);
    assert(eye.cam.position.equals(eye.focus));
    assert(longest < 1.5, `Follow jumped ${longest} m`);
    console.log(
      `Ride views: 57,600 samples, 8 stops, ${turns} reversals, max automatic follow step ${longest.toFixed(2)} m.`,
    );
  } finally {
    life.reset();
    synchronizeTram(w, dock.tramPosition, 0);
    for (const [key, value] of Object.entries({ innerWidth, innerHeight })) {
      if (value === undefined) delete globalThis[key];
      else globalThis[key] = value;
    }
  }
}
