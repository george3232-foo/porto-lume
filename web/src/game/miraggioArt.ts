import * as T from 'three';
import { Masonry } from './cityMesh';

// One sheet for enamel signs, sunset over the gulf, and arched window glass.
export function miraggioSigns() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 1024;
  const c = canvas.getContext('2d')!,
    m = new Masonry();
  const blue = '#181435',
    pink = '#ff558b',
    gold = '#ffcd77',
    mint = '#72ffed';
  c.fillStyle = blue;
  c.fillRect(0, 0, 1024, 1024);
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  function lettering(text: string, x: number, y: number, size: number, width: number, col: string) {
    c.font = `900 ${size}px sans-serif`;
    c.shadowColor = col;
    c.shadowBlur = 14;
    c.fillStyle = col;
    c.fillText(text, x, y, width);
    c.shadowBlur = 0;
  }
  lettering('M I R A G G I O', 512, 81, 122, 935, '#ffebbe');
  lettering('C L U B    •    1 8 — 0 4', 512, 187, 56, 910, pink);
  lettering('DJ   /   MIDNIGHT 88', 256, 287, 48, 466, mint);
  lettering('B A R   •   AGRUMI', 768, 287, 48, 466, gold);
  lettering('BAR   ◀', 256, 390, 65, 435, gold);
  lettering('▶   DJ', 768, 390, 65, 435, mint);
  function palm(x: number, y: number, r: number, lean: number) {
    c.save();
    c.translate(x, y);
    c.rotate(lean);
    c.fillStyle = '#1b163d';
    c.beginPath();
    c.moveTo(-6, 0);
    c.lineTo(6, 0);
    c.lineTo(18, 480);
    c.lineTo(-20, 480);
    c.fill();
    for (let j = -3; j <= 3; j++) {
      c.save();
      c.rotate(j * 0.71);
      c.beginPath();
      c.moveTo(0, 0);
      c.quadraticCurveTo(-r * 0.23, -r * 0.72, 0, -r);
      c.quadraticCurveTo(r * 0.31, -r * 0.4, 0, 0);
      c.fill();
      c.restore();
    }
    c.restore();
  }
  c.save();
  c.beginPath();
  c.rect(0, 448, 680, 576);
  c.clip();
  const sky = c.createLinearGradient(0, 448, 0, 1024);
  for (const [i, col] of ['#37236e', '#cb419d', '#fb5868', '#313477', '#172347'].entries())
    sky.addColorStop(i / 4, col);
  c.fillStyle = sky;
  c.fillRect(0, 448, 680, 576);
  c.fillStyle = gold;
  c.beginPath();
  c.arc(341, 716, 177, 0, 2 * Math.PI);
  c.fill();
  for (let i = 0; i < 19; i++) {
    c.fillStyle = i < 6 ? '#e34c7a' : i % 2 ? pink : mint;
    const half = i < 6 ? 185 : 145 - (i - 6) * 9;
    c.fillRect(341 - half + Math.sin(i * 3) * 13, 679 + i * 17, half * 2, i < 6 ? 3 + i * 2 : 5);
  }
  for (let i = 0; i < 72; i++) {
    c.fillStyle = i % 3 ? mint : gold;
    c.fillRect((i * 193) % 655, 785 + ((i * 37) % 235), 9 + (i % 4) * 6, 2);
  }
  palm(83, 654, 149, 0.23);
  palm(598, 702, 137, -0.25);
  palm(153, 762, 89, 0.38);
  c.restore();
  const glass = c.createLinearGradient(0, 477, 0, 982);
  glass.addColorStop(0, '#402157');
  glass.addColorStop(0.52, '#8a3167');
  glass.addColorStop(1, '#147787');
  for (let i = 0; i < 4; i++) {
    const r = 147 - 30 * i;
    c.beginPath();
    c.arc(852, 645, r, Math.PI, 2 * Math.PI);
    c.lineTo(852 + r, 991);
    c.lineTo(852 - r, 991);
    c.closePath();
    if (!i) {
      c.fillStyle = glass;
      c.fill();
    }
    c.strokeStyle = i % 2 ? mint : pink;
    c.lineWidth = 5;
    c.shadowColor = c.strokeStyle;
    c.shadowBlur = 10;
    c.stroke();
  }
  c.shadowBlur = 0;
  c.fillStyle = gold;
  c.beginPath();
  c.arc(852, 759, 32, 0, Math.PI * 2);
  c.fill();
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  function sign(tile: number, x: number, y: number, z: number, width: number, h: number, side = 2) {
    const [l, v, r, b] = [
      [6, 5, 1018, 230],
      [4, 239, 507, 333],
      [517, 239, 1019, 333],
      [5, 342, 507, 441],
      [517, 342, 1018, 441],
      [6, 454, 674, 1018],
      [685, 452, 1019, 1018],
    ][tile];
    m.frame(x, z, side);
    m.panel(0, y, 0, width, h, 0xffffff, [l, v, r, b]);
  }
  return { sign, mesh: () => m.mesh(new T.MeshBasicMaterial({ map })) };
}

// Additive falloff on nearby surfaces, with no scene-wide light uniforms.
export function halos() {
  const sheet = new Masonry(),
    data = new Uint8Array(64 * 64 * 4);
  for (let i = 0; i < 4096; i++) {
    data.fill(255, 4 * i, 4 * i + 3);
    data[4 * i + 3] = Math.round(
      255 * Math.max(0, 1 - Math.hypot((i % 64) - 31.5, Math.floor(i / 64) - 31.5) / 32) ** 2,
    );
  }
  const map = new T.DataTexture(data, 64, 64);
  map.magFilter = T.LinearFilter;
  map.minFilter = T.LinearFilter;
  map.needsUpdate = true;
  const tile: [number, number, number, number] = [0, 0, 1023, 1023];
  return {
    wall(x: number, y: number, z: number, w: number, h: number, col: number) {
      sheet.frame(x, z, 2);
      sheet.panel(0, y - h / 2, 0, w, h, col, tile);
    },
    pool(x: number, y: number, z: number, w: number, d: number, col: number) {
      sheet.frame();
      sheet.deck(x, y, z, w, d, col, tile);
    },
    mesh: () =>
      sheet.mesh(
        new T.MeshBasicMaterial({
          map,
          vertexColors: true,
          transparent: true,
          depthWrite: false,
          blending: T.AdditiveBlending,
        }),
      ),
  };
}

// A haze cone per ceiling lamp in one batch. Keep the lens ends fixed; move only
// the lower rims and fade their colour into the floor. No real-time shadow maps.
export function danceLights() {
  const geometry = new T.BufferGeometry(),
    xyz: number[] = [],
    rgb: number[] = [],
    index: number[] = [];
  const color = new T.Color();
  for (const s of [-1, 1])
    for (const z of [-186.2, -182.36]) {
      color.setHex(s < 0 ? 0xff588d : 0x5deaff);
      for (let i = 0; i <= 16; i++) {
        const a = (i * Math.PI) / 8,
          start = xyz.length / 3;
        for (const r of [0.111, 0.937]) {
          const lens = r < 0.2;
          xyz.push(-258.14 + s * 2.18 + r * Math.sin(a), lens ? 3.615 : 0.166, z + r * Math.cos(a));
          const light = lens ? 1 : 0.035;
          rgb.push(color.r * light, color.g * light, color.b * light);
        }
        if (i < 16) index.push(start, start + 1, start + 2, start + 2, start + 1, start + 3);
      }
    }
  const position = new T.Float32BufferAttribute(xyz, 3);
  geometry.setAttribute('position', position);
  geometry.setAttribute('color', new T.Float32BufferAttribute(rgb, 3));
  geometry.setIndex(index);
  const mesh = new T.Mesh(
    geometry,
    new T.MeshBasicMaterial({
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      opacity: 0.145,
      side: T.DoubleSide,
      fog: false,
    }),
  );
  mesh.material.forceSinglePass = true;
  mesh.frustumCulled = false;
  mesh.name = 'Miraggio • Haze';
  return {
    mesh,
    aim(seconds: number) {
      for (let i = 1; i < position.count; i += 2) {
        const lamp = Math.floor(i / 34),
          a = seconds * Math.PI * 0.5 + lamp * 1.95;
        position.setX(i, xyz[i * 3] + (lamp < 2 ? 1 : -1) * (1.3 + 0.93 * Math.sin(a)));
        position.setZ(i, xyz[i * 3 + 2] + (lamp % 2 ? -1 : 1) * (0.86 + 0.67 * Math.cos(a)));
      }
      position.needsUpdate = true;
    },
  };
}
