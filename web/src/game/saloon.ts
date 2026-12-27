import * as T from 'three';
import type { Target } from './layout';
import { platforms, type Stop } from './services';

// The GLB bodies have painted glass. Replace the shell with this open-window
// saloon only in the passenger's eye view; each saloon shares one batch of coloured fittings.
export function passengerSaloon(scene: T.Scene) {
  function car(tram: boolean) {
    const rows: number[][] = [];
    const dark = 0x173646,
      brass = 0xe7ab54,
      cream = 0xffeac6,
      paint = tram ? 0x8e2947 : 0x156863;
    const fabric = tram ? 0xc67647 : 0x40ada6,
      rail = tram ? 0xbc7c39 : 0xffc946;
    const box = (x: number, y: number, z: number, w: number, h: number, d: number, c: number) =>
      rows.push([x, y, z, w, h, d, c]);
    box(0, 0.62, 0, 2.05, 0.12, 5.96, dark);
    box(0, 2.61, 0, 2.06, 0.18, 5.96, cream);
    for (const s of [-1, 1]) {
      box(s * 0.99, 1, 0, 0.11, 0.71, 5.8, paint);
      box(s * 0.98, 1.35, 0, 0.16, 0.06, 5.8, brass);
      box(s * 0.99, 2.46, 0, 0.16, 0.16, 5.8, paint);
      box(s * 0.961, 2.344, 0, 0.094, 0.08, 5.8, dark);
      box(s * 0.545, 2.36, 0, 0.042, 0.04, 5.7, rail);
      box(s * 0.33, 2.51, 0, 0.14, 0.045, 4.8, 0xfff5da);
      for (let i = -3; i <= 3; i++) {
        box(s * 0.989, 1.85, i * 0.957, 0.093, 1.11, 0.065, cream);
        box(s * 0.95, 1.85, i * 0.957, 0.055, 1.11, 0.035, dark);
      }
      for (const z of [-2.17, -1.39, 0.43, 1.26, 2.03]) {
        box(s * 0.69, 0.901, z, 0.092, 0.51, 0.123, brass);
        box(s * 0.69, 1.106, z, 0.487, 0.105, 0.456, fabric);
        box(s * 0.69, 1.31, z + 0.194, 0.481, 0.412, 0.075, paint);
        box(s * 0.69, 1.548, z + 0.194, 0.473, 0.076, 0.085, cream);
      }
      for (const z of [-1.885, -0.38, 2.39]) {
        box(s * 0.39, 1.526, z, 0.036, 1.68, 0.036, rail);
        box(s * 0.465, 2.36, z, 0.18, 0.036, 0.036, rail);
      }
      box(0, 1, s * 2.886, 1.94, 0.722, 0.152, paint);
      box(0, 2.365, s * 2.884, 1.94, 0.31, 0.19, cream);
      box(0, 2.225, s * 2.807, 1.94, 0.053, 0.082, brass);
    }
    // Keep the aisle and the standing eye point clear. The bench at the
    // leading end doubles as the driver's seat on the Harbour service.
    function rider(x: number, z: number, coat: number, skin: number, hair: number, cap: boolean) {
      box(x, 1.425, z - 0.016, 0.385, 0.533, 0.263, coat);
      box(x, 1.691, z - 0.018, 0.286, 0.046, 0.27, cream);
      box(x, 1.843, z - 0.04, 0.258, 0.297, 0.249, skin);
      box(x, 1.98, z - 0.023, 0.278, 0.102, 0.276, hair);
      box(x, 1.873, z + 0.054, 0.276, cap ? 0.15 : 0.28, 0.122, hair);
      box(x, 1.838, z - 0.171, 0.051, 0.067, 0.042, skin);
      for (const s of [-1, 1]) {
        box(x + s * 0.058, 1.893, z - 0.168, 0.024, 0.028, 0.012, 0x17202b);
        box(x + s * 0.21, 1.52, z - 0.066, 0.091, 0.283, 0.144, coat);
        box(x + s * 0.21, 1.39, z - 0.21, 0.089, 0.097, 0.279, skin);
        box(x + s * 0.1, 1.228, z - 0.163, 0.16, 0.145, 0.442, dark);
        box(x + s * 0.1, 1.011, z - 0.33, 0.141, 0.428, 0.162, dark);
        box(x + s * 0.1, 0.755, z - 0.39, 0.162, 0.109, 0.255, 0x152637);
      }
      if (cap) {
        box(x, 2.009, z - 0.039, 0.31, 0.086, 0.301, coat);
        box(x, 1.973, z - 0.185, 0.328, 0.03, 0.177, dark);
        box(x, 1.991, z - 0.033, 0.313, 0.021, 0.312, brass);
      }
    }
    if (!tram) {
      rider(-0.69, -2.17, 0x21435c, 0xaf6842, 0x352b28, true);
      box(-0.61, 1.409, -2.71, 0.7, 0.136, 0.21, dark);
      box(-0.64, 1.55, -2.63, 0.068, 0.204, 0.056, dark);
      box(-0.64, 1.642, -2.63, 0.38, 0.032, 0.094, 0x18242e);
    } else rider(-0.69, -2.17, 0x448d90, 0xc07e57, 0x372333, false);
    rider(0.69, -1.39, tram ? 0x395f8a : 0xb75840, 0xf0ac76, 0x5d3221, false);
    rider(-0.69, 1.26, 0xc97843, 0x995536, 0x30242a, true);
    rider(0.69, 2.03, 0x237e7f, 0xedb079, 0xaba195, false);
    for (const s of [-1, 1]) {
      // Suspended straps, end window frames and brass kick plates.
      for (const z of [-1.5, -0.78, 0.64, 1.52]) {
        box(0.545 * s, 2.292, z, 0.028, 0.136, 0.033, paint);
        for (const edge of [-1, 1]) {
          box(0.545 * s + edge * 0.059, 2.164, z, 0.019, 0.128, 0.023, rail);
          box(0.545 * s, 2.164 + edge * 0.055, z, 0.123, 0.019, 0.023, rail);
        }
      }
      box(0, 1.37, s * 2.806, 1.94, 0.052, 0.094, brass);
      box(s * 0.314, 0.71, 0, 0.023, 0.012, 5.73, brass);
      for (const edge of [-1, 1]) box(edge * 0.72, 1.791, s * 2.856, 0.04, 0.83, 0.056, cream);
    }
    for (let i = 0; i < 19; i++) box(0, 0.692, i * 0.3 - 2.7, 1.94, 0.02, 0.264, tram ? 0x935030 : 0x697477);
    const mesh = new T.InstancedMesh(
      new T.BoxGeometry(),
      new T.MeshLambertMaterial({ flatShading: true }),
      rows.length,
    );
    mesh.name = tram ? 'Old Town • varnished saloon' : 'Harbour • passenger deck';
    const m = new T.Matrix4(),
      color = new T.Color();
    rows.forEach(([x, y, z, w, h, d, c], i) => {
      mesh.setMatrixAt(i, m.makeScale(w, h, d).setPosition(x, y, z));
      mesh.setColorAt(i, color.setHex(c));
    });
    mesh.visible = false;
    scene.add(mesh);
    return mesh;
  }
  const bus = car(false),
    tram = car(true);
  // One sign texture for both services. Redraw only on a stop change.
  const board = document.createElement('canvas');
  board.width = 768;
  board.height = 128;
  const ctx = board.getContext('2d')!,
    ink = new T.CanvasTexture(board);
  ink.colorSpace = T.SRGBColorSpace;
  const sign = new T.Mesh(
    new T.PlaneGeometry(1.225, 0.229),
    new T.MeshBasicMaterial({ map: ink, toneMapped: false }),
  );
  for (const cabin of [bus, tram])
    for (const s of [-1, 1]) {
      const panel = sign.clone();
      panel.position.set(0, 2.368, s * 2.774);
      panel.rotation.y = s === 1 ? Math.PI : 0;
      cabin.add(panel);
    }
  let previous = '';
  function destination(line: string, next: string) {
    if (previous === line + next) return;
    previous = line + next;
    ctx.fillStyle = '#102535';
    ctx.fillRect(0, 0, 768, 128);
    ctx.fillStyle = line === '03' ? '#ff997e' : '#7bf2cf';
    ctx.fillRect(12, 12, 144, 104);
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'center';
    ctx.font = '700 82px Outfit';
    ctx.fillStyle = '#0c2936';
    ctx.fillText(line, 84, 68);
    ctx.fillStyle = '#ffd582';
    ctx.font = '600 75px Outfit';
    ctx.fillText(next, 461, 65, 558);
    ink.needsUpdate = true;
  }
  return (line: Stop['line'] | null, t: Target, next = -1) => {
    tram.visible = line === '03';
    bus.visible = line === '08';
    if (!line) return;
    destination(line, platforms[next]?.name ?? 'Porto Lume');
    const room = tram.visible ? tram : bus;
    room.position.set(t.x, t.y, t.z);
    // The tram reverses on the same track; its seats never rotate.
    room.rotation.y = tram.visible ? -Math.PI / 2 : -t.yaw;
  };
}
