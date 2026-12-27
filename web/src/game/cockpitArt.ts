import * as T from 'three';
import { Masonry } from './cityMesh';
import type { RigDraw } from './fleetTypes';

// Paint once. Mechanical pointers run over the glass independently.
function gauges(heli: boolean) {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 256;
  const g = c.getContext('2d')!;
  g.fillStyle = '#14232e';
  g.fillRect(0, 0, 1024, 256);
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  const white = '#f7edd0',
    gold = '#ffb951',
    mint = '#78e3d1';
  for (const [i, label] of ['M/S', heli ? 'ROTOR' : 'PWR', 'ALT'].entries()) {
    g.save();
    g.translate(256 + 256 * i, 128);
    for (const [r, color] of [
      [120, '#465667'],
      [114, '#091723'],
      [104, '#1b3040'],
    ] as const) {
      g.beginPath();
      g.arc(0, 0, r, 0, Math.PI * 2);
      g.fillStyle = color;
      g.fill();
    }
    for (let j = 0; j <= 24; j++) {
      const a = (j / 24 - 0.5) * 4.6;
      g.save();
      g.rotate(a);
      g.fillStyle = j > 20 ? '#ff6f42' : j > 14 ? mint : white;
      g.fillRect(-2, -96, 4, j % 4 ? 8 : 16);
      g.restore();
      if (j % 8 === 0) {
        g.fillStyle = white;
        g.font = 'bold 21px sans-serif';
        g.fillText(
          String(Math.round(([heli ? 36 : 60, 100, 150][i] * j) / 24)),
          Math.sin(a) * 62,
          -Math.cos(a) * 62,
        );
      }
    }
    g.fillStyle = i === 1 ? gold : mint;
    g.font = 'bold 22px sans-serif';
    g.fillText(label, 0, 74);
    g.restore();
  }
  for (const s of [-1, 1]) {
    const x = 512 + 443 * s;
    g.fillStyle = gold;
    g.font = 'bold 23px sans-serif';
    g.fillText(s === 1 ? 'PLM' : heli ? 'SAR' : 'NX-41', x, 47);
    for (let i = 0; i < 4; i++) {
      g.fillStyle = i === 0 ? gold : mint;
      g.fillRect(x - 22, 85 + i * 34, 44, 10);
    }
  }
  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function cockpit(scene: T.Scene, m: Masonry, heli: boolean) {
  const root = new T.Group();
  root.name = heli ? 'Gabbiano • cockpit' : 'Waypost • cockpit';
  root.visible = false;
  scene.add(root);
  const enamel = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }),
    ink = 0x102031,
    seal = 0x263845,
    trim = heli ? 0xff6535 : 0xc89358;
  // Film coordinates at unit distance, before lens and aspect correction.
  m.panel(0, -1.31, -1.03, 2.3, 0.6, seal);
  m.panel(0, -0.77, -1.02, 2.2, 0.04, ink);
  for (const s of [-1, 1]) {
    const p = (x: number, y: number): [number, number, number] => [s * x, y, -1];
    m.face(ink, p(0.9, -0.77), p(1.01, -0.77), p(0.82, 0.94), p(0.73, 0.94));
    m.face(0x506271, p(0.896, -0.77), p(0.916, -0.77), p(0.75, 0.94), p(0.73, 0.94));
    m.face(seal, p(0.58, 0.94), p(0.9, 0.72), p(1, 1.05), p(0.58, 1.05));
    m.face(ink, p(0.23, -0.79), p(0.82, -0.79), p(0.55, -0.56), p(0.23, -0.56));
    m.panel(s * 0.5, -0.737, -0.99, 0.15, 0.018, trim);
  }
  m.panel(0, 0.91, -1, 2, 0.17, ink);
  m.panel(0, 0.896, -1, 1.5, 0.016, seal);
  root.add(m.mesh(enamel));
  const dash = new T.Group();
  root.add(dash);
  m.panel(0, -0.54, -0.99, 1.11, 0.045, seal);
  m.panel(0, -0.555, -0.988, 1.11, 0.008, trim);
  m.panel(0, -1.15, -1.005, 1.09, 0.64, ink);
  for (const s of [-1, 1]) {
    m.panel(0.53 * s, -0.94, -0.985, 0.045, 0.398, seal);
    for (let i = 0; i < 4; i++) {
      m.panel((0.29 + i * 0.062) * s, -0.862, -0.971, 0.044, 0.047, seal);
      m.panel((0.29 + i * 0.062) * s, -0.838, -0.968, 0.033, 0.019, i === 3 ? trim : 0xe3dfce);
    }
  }
  dash.add(m.mesh(enamel));
  const glass = new T.MeshBasicMaterial({ map: gauges(heli) });
  m.panel(0, -0.8, -1, 1, 0.25, 0xffffff, [0, 0, 1023, 1023]);
  dash.add(m.mesh(glass));
  m.face(0xff8a32, [-0.009, -0.023, 0], [0.009, -0.023, 0], [0.003, 0.09, 0], [-0.003, 0.09, 0]);
  m.panel(0, -0.01, 0.001, 0.02, 0.02, 0xffeac6);
  const hand = m.mesh(enamel),
    hands = [hand, hand.clone(), hand.clone()];
  hands.forEach((o, i) => {
    o.position.set((i - 1) * 0.25, -0.675, -0.998);
    dash.add(o);
  });
  m.panel(0, -0.07, 0, 0.055, 0.19, seal);
  if (heli) {
    m.panel(0, 0.05, 0.001, 0.09, 0.117, ink);
    m.panel(0.022, 0.135, 0.002, 0.028, 0.025, trim);
  } else {
    m.panel(0, 0.083, 0.001, 0.38, 0.042, ink);
    for (const s of [-1, 1]) {
      m.panel(s * 0.18, 0.075, 0.002, 0.044, 0.103, seal);
      m.panel(s * 0.18, 0.16, 0.003, 0.043, 0.016, trim);
    }
  }
  m.panel(0, 0.078, 0.004, 0.038, 0.038, trim);
  const control = m.mesh(enamel);
  control.position.set(0, -0.97, -0.959);
  dash.add(control);
  return ({ first, cam, climate }: RigDraw, speed: number, power: number, height: number, bank: number) => {
    root.visible = first;
    if (!first) return;
    const y = Math.tan((cam.getEffectiveFOV() * Math.PI) / 360),
      x = y * cam.aspect,
      width = Math.min(1, cam.aspect);
    cam.updateWorldMatrix(true, false);
    root.position.setFromMatrixPosition(cam.matrixWorld);
    root.quaternion.setFromRotationMatrix(cam.matrixWorld);
    root.scale.set(0.46 * x, 0.46 * y, 0.46);
    dash.scale.set(width / cam.aspect, width, 1);
    dash.position.y = -0.56 * (1 - width);
    enamel.color.setScalar(1 - 0.39 * climate.night);
    glass.color.setScalar(1 - 0.17 * climate.night);
    hands[0].rotation.z = 2.3 - 4.6 * Math.min(1, Math.abs(speed) / (heli ? 36 : 60));
    hands[1].rotation.z = 2.3 - 4.6 * power;
    hands[2].rotation.z = 2.3 - 4.6 * T.MathUtils.clamp(height / 150, 0, 1);
    control.rotation.z = -bank * 0.76;
    root.updateMatrixWorld(true);
  };
}
