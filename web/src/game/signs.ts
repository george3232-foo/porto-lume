import * as T from 'three';
import type { World } from './layout';
import { Masonry } from './cityMesh';
import type { Tile } from './cityPaint';

// All directions share an enamel atlas. Reserve a gutter around every plate to
// keep mip levels from bleeding the next panel into the gold border.
const plates = [
  ['01', 'Porto Lume', 'Marina  /  Centrale', '#145975'],
  ['02', 'Centro Storico', 'Piazza dell’Orologio', '#9e4736'],
  ['03', 'Finanziario', 'Torre Aurora', '#1c5272'],
  ['07', 'San Marco', 'Parco degli Aranci', '#28665d'],
  ['A1', 'Ponte del Sole', 'Tangenziale nord', '#127153'],
  ['A1', 'Levante', 'Uscita  /  Est', '#127153'],
  ['A1', 'Ponente', 'Uscita  /  Ovest', '#127153'],
  ['01', 'Porto Lume', 'Centro  /  250 m', '#145975'],
  ['A1', 'Varco Est', 'Tangenziale  /  300 m', '#127153'],
  ['A1', 'Varco Ovest', 'Tangenziale  /  300 m', '#127153'],
];
function tile(id: number): Tile {
  const left = (id % 2) * 448,
    top = Math.floor(id / 2) * 192;
  return [left + 4, top + 4, left + 445, top + 188];
}
function paint() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 1024;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, 1024, 1024);
  plates.forEach(([code, name, hint, bg], i) => {
    const [l, t] = tile(i);
    ctx.save();
    ctx.translate(l, t);
    ctx.scale(0.875, 1);
    ctx.fillStyle = bg;
    ctx.fillRect(-4, -4, 512, 192);
    ctx.strokeStyle = '#fff6db';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(8, 8, 488, 168, 13);
    ctx.stroke();
    ctx.fillStyle = '#fff4d3';
    ctx.font = 'bold 52px Outfit, sans-serif';
    ctx.fillText(name, 130, 86, 340);
    ctx.fillStyle = '#e2f2df';
    ctx.font = '600 30px Outfit, sans-serif';
    ctx.fillText(hint, 132, 132, 336);
    ctx.fillStyle = '#15354a';
    ctx.fillRect(29, 104, 80, 51);
    ctx.fillStyle = '#ffcc5b';
    ctx.font = 'bold 38px Outfit, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(code, 69, 142);
    ctx.fillStyle = '#fff6dc';
    ctx.beginPath();
    ctx.moveTo(69, 25);
    for (const [x, y] of [
      [100, 60],
      [80, 60],
      [80, 91],
      [58, 91],
      [58, 60],
      [38, 60],
    ])
      ctx.lineTo(x, y);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  });
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return new T.MeshLambertMaterial({ map, vertexColors: true });
}
export class GuideSigns {
  private m = new Masonry();
  private material = paint();
  constructor(private w: World) {}
  // 4.68 m under the frame. A sign at an entrance also carries the return
  // direction, with each panel over the driver's right lane.
  gantry(x: number, z: number, front: number, back: number, half = 6.22, y = 0.12, across = false) {
    const m = this.m,
      height = y + 4.68;
    m.frame(x, z, across ? 1 : 0);
    const [dx, dz] = across ? [0, 1] : [1, 0];
    for (const d of [-half, half]) {
      const xx = x + d * dx,
        zz = z + d * dz;
      m.box(d, y, 0, 0.4, 0.57, 0.43, 0x9e927e);
      m.box(d, y + 0.57, 0, 0.21, 5.2, 0.24, 0x214455);
      m.box(d, y + 1, 0, 0.22, 0.12, 0.25, 0xf5ab41);
      m.box(d, y + 5.77, 0, 0.26, 0.16, 0.3, 0x14666a);
      this.w.box(xx, zz, 0.41, 0.43, y, y + 5.93);
    }
    for (const h of [0, 0.84]) m.box(0, height + h, 0, 2 * half + 0.22, 0.16, 0.25, 0x204359);
    for (let i = -Math.floor(half); i <= half; i++) m.box(i, height + 0.16, 0, 0.08, 0.68, 0.11, 0x54707a);
    this.w.box(x, z, dx * half * 2 + 0.32, dz * half * 2 + 0.32, height, height + 1.89);
    for (const side of [0, 2]) {
      m.frame(x, z, (across ? 1 : 0) + side);
      const u = half * 0.44;
      m.box(u, height + 0.05, 0.18, 5.13, 1.86, 0.125, 0x183c4c);
      m.box(u, height + 1.91, 0.19, 5.18, 0.08, 0.25, 0xf5a73a);
      m.panel(u, height + 0.075, 0.25, 5.07, 1.825, 0xffffff, tile(side ? back : front));
      this.w.box(
        x + (side ? -1 : 1) * dx * u,
        z - (side ? -1 : 1) * dz * u,
        5.18 * dx + 0.6 * dz,
        5.18 * dz + 0.6 * dx,
        height,
        height + 1.99,
      );
    }
  }
  finish() {
    const mesh = this.m.mesh(this.material);
    mesh.name = 'Indicazioni • traveller information';
    mesh.castShadow = true;
    this.w.scene.add(mesh);
  }
}
