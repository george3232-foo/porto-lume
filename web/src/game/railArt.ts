import * as T from 'three';
import { STOP } from '../routes';
import { Masonry } from './cityMesh';
import { berths, type RigArt } from './fleetTypes';
import type { StreetsWorld } from './spatial';
import { lookout, track, type createRail } from './railDuty';

const ink = 0x173343,
  cream = 0xfff4da,
  gold = 0xffb338,
  teal = 0x14666a,
  claret = 0x842737,
  mint = 0x85d7cc;
function plate(text: string, width: number, height: number) {
  const page = document.createElement('canvas');
  page.width = 768;
  page.height = 144;
  const c = page.getContext('2d')!;
  c.fillStyle = '#103440';
  c.fillRect(0, 0, 768, 144);
  c.strokeStyle = '#f8b837';
  c.lineWidth = 6;
  c.strokeRect(7, 7, 754, 130);
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.font = 'bold 83px sans-serif';
  c.fillStyle = '#fff4da';
  c.fillText(text, 384, 76, 720);
  const map = new T.CanvasTexture(page);
  map.colorSpace = T.SRGBColorSpace;
  return new T.Mesh(new T.PlaneGeometry(width, height), new T.MeshBasicMaterial({ map }));
}
function stations(w: StreetsWorld, m: Masonry, material: T.Material) {
  const center = lookout + 8.5;
  // Cantilever deck tied to the existing viaduct. The longitudinal edge
  // fence finishes at 5.175, just under the new wearing course.
  m.box(center, 4.58, -12.41, 16, 0.52, 2.68, 0xbd9674);
  m.box(center, 5.1, -12.41, 16.1, 0.118, 2.68, cream);
  m.deck(center, 5.223, -13.58, 16, 0.17, gold);
  for (let i = 0; i < 32; i++) m.deck(center - 7.75 + i * 0.5, 5.224, -13.36, 0.37, 0.08, ink);
  for (let i = -4; i <= 4; i++) {
    const x = center + 1.94 * i;
    m.box(x, 4.28, -11.95, 0.21, 0.3, 1.71, teal);
    m.box(x, 5.218, -11.18, 0.084, 1.07, 0.084, teal);
    for (let k = 0; k < 4 && i < 4; k++) m.box(x + 0.24 + k * 0.485, 5.218, -11.18, 0.033, 0.87, 0.033, ink);
    if (i % 2 === 0) {
      m.box(x, 5.218, -11.46, 0.13, 2.64, 0.13, teal);
      m.box(x, 5.218, -11.46, 0.24, 0.37, 0.24, ink);
      m.box(x, 7.68, -12.22, 0.16, 0.15, 2.26, ink);
      m.box(x, 7.61, -12.74, 0.32, 0.07, 0.78, gold);
    }
  }
  for (const h of [5.68, 6.04, 6.26]) m.box(center, h, -11.18, 15.64, 0.056, 0.075, h > 6.1 ? gold : teal);
  for (const s of [-1, 1]) {
    const x = center + s * 7.76;
    for (const h of [5.68, 6.04, 6.26]) m.box(x, h, -12.23, 0.058, 0.056, 2.06, h > 6.1 ? gold : teal);
    m.box(x, 5.218, -13.23, 0.075, 1.07, 0.075, teal);
    for (let i = 0; i < 4; i++) m.box(x, 5.218, -11.45 - i * 0.45, 0.038, 0.87, 0.038, ink);
    // Slatted benches beneath the outer two bays.
    for (let i = 0; i < 5; i++)
      m.box(center + 5.65 * s, 5.65, -11.57 - i * 0.092, 2.05, 0.058, 0.079, 0xa65535);
    for (const leg of [-0.78, 0.78]) m.box(center + 5.65 * s + leg, 5.218, -11.76, 0.09, 0.44, 0.36, ink);
  }
  m.box(center, 7.83, -12.21, 16.18, 0.14, 2.56, teal);
  for (let i = 0; i < 33; i++) m.box(center - 7.92 + i * 0.495, 7.97, -12.21, 0.052, 0.035, 2.56, mint);
  m.box(center, 7.84, -13.505, 16.2, 0.066, 0.038, gold);
  for (const side of [-1, 1]) {
    m.box(center + side * 1.42, 7.28, -11.58, 0.038, 0.55, 0.038, ink);
  }
  const deck = m.mesh(material);
  deck.name = 'Belvedere • panoramic halt';
  deck.castShadow = true;
  w.scene.add(deck);
  const sign = plate('BELVEDERE   •   2', 3.48, 0.59);
  sign.position.set(center, 7.01, -11.59);
  sign.rotation.y = Math.PI;
  w.scene.add(sign);
  // Luminous soffit lights and a paired stopping mark on the offside.
  for (let i = -2; i <= 2; i++) m.box(center + 3.88 * i, 7.585, -12.74, 0.264, 0.03, 0.71, cream);
  for (const x of [lookout, STOP + 12.91]) {
    m.box(x, 5.32, track - 1.72, 0.085, 1.52, 0.085, ink);
    for (let i = 0; i < 5; i++) m.box(x, 6.21 + i * 0.128, track - 1.72, 0.12, 0.128, 0.62, i % 2 ? ink : gold);
    m.box(x, 4.57, track - 1.72, 0.09, 0.76, 0.09, ink);
  }
  const gate = berths.rail;
  for (const s of [-1, 1]) {
    m.deck(gate.x + s * 0.56, 5.228, gate.z, 0.065, 0.89, gold);
    m.deck(gate.x, 5.228, gate.z + s * 0.45, 1.18, 0.065, gold);
  }
  for (const side of [-1, 1]) m.box(gate.x + side * 0.51, 7.34, -12.13, 0.028, 0.39, 0.028, ink);
  const lights = m.mesh(new T.MeshBasicMaterial({ vertexColors: true }));
  lights.name = 'Harbour Line • platform lights & stop boards';
  w.scene.add(lights);
  const board = plate('06   •   DRIVER', 1.48, 0.32);
  board.position.set(gate.x, 7.19, -12.13);
  board.rotation.y = Math.PI;
  w.scene.add(board);
  const back = board.clone();
  back.position.z += 0.012;
  back.rotation.y = 0;
  w.scene.add(back);
  const floor = plate('06   •   RAIL', 0.96, 0.28);
  floor.position.set(gate.x, 5.231, gate.z);
  floor.rotation.x = -Math.PI / 2;
  w.scene.add(floor);
}

export function railArt(w: StreetsWorld, fleet: T.Group[], rig: ReturnType<typeof createRail>): RigArt {
  const engine = fleet[6],
    body = engine.getObjectByName('v6_body') as T.Mesh,
    tail = engine.getObjectByName('Heritage saloon 2')!;
  // The authored cab glazing and backhead form a single opaque solid. Keep
  // the original boiler, dome, running gear and chimney in the driver's view.
  const g = body.geometry,
    index = g.index!,
    p = g.getAttribute('position'),
    keep: number[] = [];
  for (let i = 0; i < index.count; i += 3) {
    const a = index.getX(i),
      b = index.getX(i + 1),
      c = index.getX(i + 2);
    if (Math.max(p.getX(a), p.getX(b), p.getX(c)) < 0.708 || Math.max(p.getY(a), p.getY(b), p.getY(c)) < 1.91)
      keep.push(a, b, c);
  }
  const boiler = body.clone();
  boiler.geometry = new T.BufferGeometry();
  for (const [name, attribute] of Object.entries(g.attributes)) boiler.geometry.setAttribute(name, attribute);
  boiler.geometry.setIndex(keep);
  boiler.name = 'Nº 6 • boiler from cab';
  boiler.visible = false;
  engine.add(boiler);
  const m = new Masonry(),
    mat = new T.MeshLambertMaterial({ vertexColors: true, flatShading: true });
  stations(w, m, mat);
  const cab = new T.Group();
  cab.name = 'Harbour Line • driving desk';
  cab.visible = false;
  engine.add(cab);
  m.box(0, 0.01, 0, 1.83, 0.08, 1.54, ink);
  m.box(0, 1.79, 0, 1.83, 0.08, 1.54, claret);
  m.box(0, 1.73, -0.68, 1.81, 0.06, 0.12, gold);
  m.box(0, 0.1, -0.62, 1.81, 0.91, 0.24, claret);
  m.box(0, 0.94, -0.605, 1.82, 0.09, 0.34, ink);
  m.box(0, 1.03, -0.61, 1.82, 0.025, 0.32, gold);
  m.box(0, 0.1, 0.72, 1.8, 1.69, 0.1, ink);
  for (const s of [-1, 1]) {
    m.box(s * 0.86, 0.08, 0, 0.085, 0.83, 1.49, claret);
    for (const z of [-0.675, 0.675]) m.box(0.86 * s, 0.9, z, 0.094, 0.9, 0.105, ink);
    m.box(s * 0.86, 0.91, 0, 0.09, 0.04, 1.5, gold);
    m.ring(s * 0.41, 1.03, -0.54, 0.026, 0.138, 0.026, gold);
    m.ring(s * 0.41, 1.165, -0.54, 0.056, 0.066, 0.056, s < 0 ? teal : claret);
    for (let i = 0; i < 4; i++)
      m.box(s * (0.24 + i * 0.029), 1.053, -0.48, 0.015, 0.018, 0.034, i % 2 ? cream : teal);
  }
  const shell = m.mesh(mat);
  cab.add(shell);
  for (const [r, depth, color] of [
    [0.132, 0.048, gold],
    [0.115, 0.055, ink],
    [0.1, 0.06, cream],
  ]) {
    const disk = new T.Mesh(new T.CylinderGeometry(r, r, depth, 32), new T.MeshBasicMaterial({ color }));
    disk.rotation.x = Math.PI / 2;
    disk.position.set(0, 1.102, -0.599);
    cab.add(disk);
  }
  for (let i = -6; i <= 6; i++) {
    const a = i * 0.36;
    m.box(0.084 * Math.sin(a), 1.096 + 0.084 * Math.cos(a), -0.565, 0.008, 0.012, 0.005, i >= 5 ? claret : ink);
  }
  cab.add(m.mesh(new T.MeshBasicMaterial({ vertexColors: true })));
  const needle = new T.Mesh(
    new T.BoxGeometry(0.009, 0.089, 0.009).translate(0, 0.043, 0),
    new T.MeshBasicMaterial({ color: 0xd53a24 }),
  );
  needle.position.set(0, 1.102, -0.556);
  cab.add(needle);
  return {
    draw({ first, active }) {
      const driving = active && first && !rig.waiting;
      cab.visible = driving;
      boiler.visible = driving && !rig.reverse;
      body.visible = !boiler.visible;
      tail.visible = !(driving && rig.reverse);
      if (!driving) return;
      const { eye, yaw } = rig.frame();
      cab.position.set(eye.x - rig.pose.x, eye.y - 4.9 - 1.4, eye.z - track);
      shell.position.x = rig.reverse ? 0 : 0.47;
      cab.rotation.y = -yaw;
      needle.rotation.z = 2.16 - Math.abs(rig.pose.speed) * 0.27;
    },
  };
}
