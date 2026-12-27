import { airmail } from './airmail';
import type { createPlane } from './planeDuty';
import * as T from 'three';
import { Masonry } from './cityMesh';
import { cockpit } from './cockpitArt';
import { berths, type Rig, type RigArt, type RigDraw } from './fleetTypes';
import { gabbiano, winch } from './heliArt';
import type { StreetsWorld } from './spatial';

type Aircraft = Rig & { pitch: number; roll: number; power: number };
const cream = 0xfff4da,
  ink = 0x173a51,
  gold = 0xffb338,
  teal = 0x14666a,
  coral = 0xdd4833;
const tau = 2 * Math.PI;

function stand(scene: T.Scene, m: Masonry, heli: boolean, paint: T.Material, lamps: T.Material) {
  const gate = berths[heli ? 'heli' : 'plane'],
    accent = heli ? coral : teal;
  const root = new T.Group();
  root.name = gate.name + ' • gate';
  root.position.set(gate.x, 0, gate.z);
  scene.add(root);
  // Follow the row of viewing windows from the centre aisle to each gate.
  const dir = heli ? -1 : 1;
  for (let j = 0; j < 14; j++) m.deck(dir * (j + 1.8), 0.036, 0, 0.72, 0.105, accent);
  for (const s of [-1, 1]) {
    m.deck(1.2 * s, 0.04, 0, 0.092, 1.68, accent);
    m.deck(0.9 * s, 0.042, 0, 0.047, 1.68, gold);
    m.box(2.02 * s, 3.94, -1.55, 0.041, 3.23, 0.044, ink);
  }
  m.box(0, 3.02, -1.55, 4.56, 1, 0.157, ink);
  m.box(0, 2.982, -1.55, 4.55, 0.042, 0.17, gold);
  const fixtures = m.mesh(paint);
  root.add(fixtures);
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 224;
  const g = canvas.getContext('2d')!;
  g.fillStyle = '#132f44';
  g.fillRect(0, 0, 1024, 224);
  g.fillStyle = heli ? '#c83e2a' : '#076568';
  g.fillRect(0, 0, 224, 224);
  g.fillStyle = '#fff4da';
  g.font = 'bold 163px sans-serif';
  g.fillText(heli ? '2' : '1', 56, 170);
  g.font = 'bold 86px sans-serif';
  g.fillText(gate.name.toUpperCase(), 264, 103);
  g.font = 'bold 46px sans-serif';
  g.fillStyle = '#ffbf57';
  g.fillText(heli ? 'SAR    /    AIR RESCUE' : 'NX-41    /    AIRMAIL', 270, 181);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  m.panel(0, 3.04, -1.46, 4.49, 0.962, cream, [0, 0, 1023, 1023]);
  root.add(m.mesh(new T.MeshBasicMaterial({ map })));
  // Flush painted rings and inset perimeter lights, clear of the spinning disc.
  const r = heli ? 5.4 : 4.6;
  const mark = (i: number, radius: number, y: number): [number, number, number] => [
    radius * Math.sin((tau * i) / 48),
    y,
    -12 + radius * Math.cos((tau * i) / 48),
  ];
  for (let i = 0; i < 48; i++) {
    m.face(
      i % 12 < 2 ? gold : cream,
      mark(i, r, 0.068),
      mark(i + 1, r, 0.068),
      mark(i + 1, r - 0.23, 0.068),
      mark(i, r - 0.23, 0.068),
    );
    if (heli) m.face(teal, mark(i, r - 0.24, 0.06), mark(i + 1, r - 0.24, 0.06), [0, 0.06, -12]);
  }
  if (heli) {
    for (const s of [-1, 1]) m.deck(s * 1.24, 0.077, -12, 0.59, 4.2, cream);
    m.deck(0, 0.077, -12, 1.9, 0.59, cream);
  } else {
    // Join the existing gold centreline at (945, -485). The dogleg clears
    // the apron light mast before threading between the parked wings.
    m.deck(0, 0.073, -17.25, 0.18, 10.5, gold);
    function quarter(x: number, z: number, r: number, start: number) {
      const point = (i: number, radius: number): [number, number, number] => {
        const angle = start + (i * Math.PI) / 32;
        return [x + radius * Math.cos(angle), 0.073, z + radius * Math.sin(angle)];
      };
      for (let i = 0; i < 16; i++)
        m.face(gold, point(i, r - 0.09), point(i, r + 0.09), point(i + 1, r + 0.09), point(i + 1, r - 0.09));
    }
    quarter(3.5, -22.5, 3.5, Math.PI);
    quarter(3.5, -29.5, 3.5, 0);
    m.deck(7, 0.073, -74.25, 0.18, 89.5, gold);
    quarter(21, -119, 14, Math.PI);
    m.deck(0, 0.077, -12, 5, 0.22, cream);
    for (const s of [-1, 1]) m.deck(2.49 * s, 0.079, -12, 0.23, 1.6, cream);
  }
  root.add(m.mesh(paint));
  for (let i = 0; i < 48; i += 4) {
    const [x, y, z] = mark(i, r + 0.22, 0.078);
    m.deck(x, y, z, 0.21, 0.21, heli ? 0x69ffc4 : gold);
  }
  root.add(m.mesh(lamps));
  return (cam: T.Camera) => {
    root.visible = Math.hypot(cam.position.x - gate.x, cam.position.z - gate.z) < 245;
  };
}

function aircraft(w: StreetsWorld, rig: Aircraft, heli: boolean) {
  const m = new Masonry(),
    root = new T.Group(),
    scene = w.scene;
  root.name = heli ? 'Gabbiano • 02' : 'Waypost • 01';
  scene.add(root);
  const paint = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }),
    lamps = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide });
  const panel = cockpit(scene, m, heli),
    gate = stand(scene, m, heli, paint, lamps);
  let last = 0,
    angle = 0;
  function draw(frame: RigDraw) {
    const { active, first, cam, climate, reduced, clock } = frame,
      p = rig.pose;
    // Only the current owner releases the strip; draw order can change on handoff.
    const data = scene.userData;
    if (active) {
      data.flightOwner = rig.id;
      data.airborne = true;
    } else if (data.flightOwner === rig.id) {
      delete data.flightOwner;
      data.airborne = false;
    }
    root.position.set(p.x, p.y, p.z);
    root.rotation.set(rig.pitch, -p.yaw, -rig.roll, 'YXZ');
    root.visible = !first && (active || Math.hypot(cam.position.x - p.x, cam.position.z - p.z) < 245);
    gate(cam);
    panel(frame, p.speed, rig.power, p.y, rig.roll);
    lamps.color.setScalar(0.84 + 1.16 * climate.night + 0.24 * climate.mist);
    paint.emissive.setScalar(0.047 * climate.night);
    const dt = Math.max(0, Math.min(clock - last, 0.12));
    last = clock;
    if (active) angle = (angle + dt * (reduced ? 2.5 : heli ? 8 + rig.power * 25 : 11 + rig.power * 34)) % tau;
    else angle = 0;
    return angle;
  }
  return { m, root, paint, lamps, draw };
}

export function planeArt(w: StreetsWorld, fleet: T.Group[], rig: ReturnType<typeof createPlane>): RigArt {
  const { m, root, lamps, draw, paint } = aircraft(w, rig, false);
  // The game loader has already translated the original geometry into hub space.
  const body = fleet[10].clone();
  body.name = 'NX-41';
  body.position.set(0, 0, 0);
  body.rotation.set(0, -Math.PI / 2, 0);
  body.visible = true;
  root.add(body);
  const prop = body.getObjectByName('v10_prop')!;
  prop.rotation.x = 0;
  for (const s of [-1, 1]) m.box(s * 3.341, 2.132, -0.56, 0.07, 0.082, 0.083, s < 0 ? 0xff2613 : 0x36ff97);
  root.add(m.mesh(lamps));
  const post = airmail(w.scene, m, rig, paint, lamps);
  return {
    draw(frame) {
      prop.rotation.x = draw(frame);
      post(frame);
    },
  };
}

export function heliArt(w: StreetsWorld, _fleet: T.Group[], rig: Aircraft & { cable: number }): RigArt {
  const { m, root, paint, lamps, draw } = aircraft(w, rig, true);
  const spin = gabbiano(root, m, paint, lamps),
    lift = winch(w.scene, m, paint, lamps);
  return {
    draw(frame) {
      spin(draw(frame), frame.climate.night, frame.active && (frame.reduced || frame.clock % 1.16 < 0.16));
      lift(frame, root, rig.cable, rig.done);
    },
  };
}
