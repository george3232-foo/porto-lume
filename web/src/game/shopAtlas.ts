import * as T from 'three';
import type { Tile } from './cityPaint';
import { hash } from './streetArt';

// Each shopfront has a painted rear wall, product shelves, a sign and a
// matching hanging badge. Coordinates in Masonry units (2 texels per unit).
export const names = [
  'LIMONI',
  'FIORI',
  'BAR CIPRESSO',
  'IL FORNO',
  'LIBRI',
  'PESCHERIA',
  'LA SETA',
  'CERAMICA',
  'FOTO 35',
  'EDICOLA',
  'APERITIVO',
  'PASTA FRESCA',
  'FRUTTA',
  'CAFFÈ',
  'GELATI',
  'LUME OGGI',
];
export const shopLight = { value: 0 };
export const neutral: Tile = [948, 1003, 948, 1003];
export const lamp: Tile = [968, 998, 978, 1008];
export const livery = [
  0x27795f, 0x9f365d, 0x08646a, 0xab442a, 0x2f527c, 0x187a95, 0x813153, 0x0e6777, 0xa44735, 0x223e64, 0xb0423e,
  0xa74b29, 0x166955, 0x812d34, 0x107c80, 0x1c476c,
];
export function tile(i: number, kind: 'store' | 'sign' | 'round' | 'poster' | 'menu'): Tile {
  const x = (i % 4) * 256,
    y = (i >> 2) * 250;
  const [l, t, w, h] = {
    store: [0, 0, 155, 181],
    sign: [0, 184, 254, 49],
    round: [158, 0, 92, 92],
    poster: [158, 96, 53, 85],
    menu: [213, 96, 39, 73],
  }[kind];
  return [x + l + 1, y + t + 1, x + l + w - 1, y + t + h - 1];
}
let shared: { material: T.MeshLambertMaterial; night: typeof shopLight } | undefined;
export function marketPaint() {
  if (shared) return shared;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 2048;
  const c = canvas.getContext('2d')!;
  c.scale(2, 2);
  const cream = '#ffefca',
    ink = '#162d3b',
    gold = '#ffc551';
  const colors = ['#e65b40', '#ffbe38', '#48aa94', '#ffecd1', '#ec8651', '#9f485f', '#3682ae', '#9cbd63'];
  function rect(x: number, y: number, w: number, h: number, color: string) {
    c.fillStyle = color;
    c.fillRect(x, y, w, h);
  }
  function dot(x: number, y: number, r: number, b: number, color: string) {
    c.fillStyle = color;
    c.beginPath();
    c.ellipse(x, y, r, b, 0, 0, Math.PI * 2);
    c.fill();
  }
  function text(x: number, y: number, s: number, label: string, color = cream, width = 235) {
    c.fillStyle = color;
    c.font = `bold ${s}px Outfit, sans-serif`;
    c.textAlign = 'center';
    c.fillText(label, x, y, width);
  }
  function poly(col: string, ...pts: number[]) {
    c.fillStyle = col;
    c.beginPath();
    for (let i = 0; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]);
    c.closePath();
    c.fill();
  }
  rect(0, 0, 1024, 1024, '#ffffff');
  names.forEach((name, i) => {
    c.save();
    c.translate((i % 4) * 256, (i >> 2) * 250);
    const base = '#' + livery[i].toString(16).padStart(6, '0');
    const motif = colors[(i + 1) % 8];
    const shade = c.createLinearGradient(0, 0, 0, 182);
    shade.addColorStop(0, '#122736');
    shade.addColorStop(0.48, i % 2 ? '#805337' : '#426063');
    shade.addColorStop(1, '#1b2e38');
    c.fillStyle = shade;
    c.fillRect(0, 0, 155, 181);
    poly('#152431', 0, 0, 23, 21, 23, 161, 0, 181);
    poly('#22363b', 155, 0, 132, 21, 132, 161, 155, 181);
    for (const x of [38, 114]) {
      rect(x - 1, 0, 2, 24, ink);
      poly(base, x - 7, 19, x + 7, 19, x + 15, 30, x - 15, 30);
      dot(x, 30, 13, 2.3, gold);
      dot(x, 32, 4, 3, cream);
      poly('#ffda8738', x - 11, 32, x + 11, 32, x + 41, 95, x - 41, 95);
    }
    for (let j = 0; j < 3; j++) {
      const y = 78 + 34 * j;
      rect(16, y, 123, 6, ink);
      rect(16, y, 123, 2.7, '#dda568');
      for (let k = 0; k < 9; k++) {
        const seed = hash(710 * i + j * 145 + k * 13),
          x = 26 + k * 12.8,
          col = colors[(seed >> 4) & 7],
          h = 10 + (seed % 15);
        if ([4, 9, 15].includes(i)) {
          rect(x - 6, y - h, 10, h, col);
          rect(x - 5, y - h + 3, 8, 3, cream);
          rect(x - 6, y - 4, 10, 1, ink);
        } else if (i === 8) {
          if (k % 2 === 0) {
            rect(x - 10, y - 14, 21, 14, col);
            rect(x - 6, y - 18, 10, 5, ink);
            rect(x - 8, y - 12, 3, 2, cream);
            dot(x + 1, y - 7, 6, 6, ink);
            dot(x + 1, y - 7, 3.5, 3.5, '#6eafb8');
            dot(x, y - 8, 1.5, 1.5, cream);
          }
        } else if (i === 14) {
          poly('#eda14c', x - 5, y - 12, x + 5, y - 12, x, y);
          dot(x, y - 13, 5.1, 5.5, col);
          dot(x - 1, y - 17, 4.1, 4.3, cream);
        } else if (i === 11) {
          rect(x - 5, y - 19, 10, 19, motif);
          rect(x - 4, y - 14, 8, 9, gold);
          text(x, y - 8, 4, 'PL', base, 8);
        } else if ([2, 10, 13].includes(i)) {
          rect(x - 4, y - h, 8, h, k % 2 ? base : '#ac5536');
          rect(x - 2, y - h - 6, 4, 7, gold);
          rect(x - 3, y - h + 3, 6, h * 0.48, cream);
          rect(x - 2, y - h + 3, 1, h * 0.45, base);
        } else if ([0, 1, 12].includes(i)) {
          rect(x - 5, y - 11, 10, 11, '#af6943');
          for (let p = 0; p < 6; p++)
            dot(
              x + ((p % 3) - 1) * 3,
              y - 10 - Math.floor(p / 3) * 5 - (p === 4 ? 3 : 0),
              3.5,
              4,
              i === 1 ? (p === 1 ? col : '#93bc65') : p % 2 ? gold : '#e86735',
            );
        } else if (i === 5) {
          if (k % 2 === 0) {
            dot(x, y - 10, 8, 5, '#88bcbf');
            dot(x - 5, y - 11, 1, 1, ink);
            poly('#5986a4', x + 6, y - 10, x + 12, y - 15, x + 12, y - 5);
          }
        } else if (i === 6 || i === 7) {
          rect(x - 5, y - h, 10, h, col);
          rect(x - 3, y - h - 4, 6, 4, col);
          rect(x - 5, y - 7, 10, 3, cream);
          dot(x, y - h / 2, 2, 2, gold);
        } else {
          dot(x, y - 6, 6.2, 5.5, '#d07a35');
          dot(x + 1, y - 8, 4.7, 2.7, gold);
          rect(x - 3, y - 10, 1, 4, cream);
          rect(x, y - 10, 1, 4, cream);
        }
      }
    }
    rect(0, 149, 155, 32, base);
    rect(0, 150, 155, 2, gold);
    text(77, 171, 12, name, cream, 130);
    poly('#c0e3de29', 47, 0, 71, 0, 14, 149, 0, 149, 0, 112);
    poly('#fffcfa23', 78, 0, 90, 0, 29, 149, 19, 149);
    rect(0, 184, 254, 49, base);
    rect(4, 187, 246, 43, gold);
    rect(5, 188, 244, 41, base);
    text(127, 219, 29, name, cream, 209);
    dot(14, 209, 2.4, 2.4, gold);
    dot(240, 209, 2.4, 2.4, gold);
    rect(158, 0, 92, 92, base);
    dot(204, 46, 42, 42, gold);
    dot(204, 46, 40, 40, base);
    if (i === 2 || i === 13 || i === 10) {
      dot(222, 48, 13, 12, cream);
      dot(222, 48, 9, 8, base);
      dot(202, 48, 18, 17, cream);
      rect(184, 40, 36, 11, cream);
      rect(179, 67, 47, 3, gold);
      for (let k = 0; k < 3; k++) rect(191 + 9 * k, 22 - (k % 2) * 6, 3, 11, cream);
    } else if (i === 1 || i === 12 || i === 0) {
      dot(203, 51, 21, 19, gold);
      dot(194, 48, 4, 7, cream);
      dot(211, 27, 12, 5, '#8dd385');
    } else {
      text(204, 59, 40, i === 15 ? 'PL' : name.slice(0, 1));
      rect(191, 67, 26, 2, gold);
    }
    rect(158, 96, 53, 85, cream);
    rect(160, 98, 49, 62, base);
    dot(190, 115, 11, 11, gold);
    poly(motif, 160, 152, 160, 137, 178, 111, 190, 135, 209, 123, 209, 156);
    poly(ink, 160, 152, 179, 142, 198, 150, 209, 138, 209, 160, 160, 160);
    text(184.5, 170, 9, ['LUME', 'CINEMA', 'ESTATE', 'TEATRO'][i % 4], ink, 44);
    text(184.5, 177, 4.8, 'PORTO LUME', base, 42);
    rect(213, 96, 39, 73, '#1f3b38');
    text(232.5, 110, 7, i === 15 ? 'OGGI' : 'MENU', cream, 31);
    for (let j = 0; j < 5; j++) {
      rect(218, 117 + 8 * j, 12 + (j % 3) * 4, 1.3, cream);
      rect(242, 117 + 8 * j, 5, 1.4, gold);
    }
    c.restore();
  });
  // Neutral texel used for every solid-colour prop.
  rect(941, 997, 13, 13, '#ffffff');
  // Warm lamp texel; glows with the same night uniform behind shop windows.
  rect(967, 997, 12, 12, '#ffe6a8');
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = 4;
  const material = new T.MeshLambertMaterial({ vertexColors: true, map: texture });
  const night = shopLight;
  material.onBeforeCompile = (s) => {
    s.uniforms.shopLights = night;
    s.fragmentShader =
      'uniform float shopLights;\n' +
      s.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
   if(distance(vMapUv,vec2(948.,21.)/1024.)>.002){
     outgoingLight+=diffuseColor.rgb*vec3(1.,.76,.52)*(.12+shopLights*.98);
   }
   #include <opaque_fragment>`,
      );
  };
  shared = { material, night };
  return shared;
}
