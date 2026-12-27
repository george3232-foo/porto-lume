import * as T from 'three';

const shops = [
  'VELERIA',
  'OSTERIA',
  'CAFFÈ BLU',
  'GELATI',
  'LOCANDA',
  'BAGNI SOLE',
  'OTTICA',
  'PASTICCERIA',
  'LIBRERIA',
  'SARTORIA',
  'MUNICIPIO',
  'HOTEL DORIA',
  'FARMACIA',
  'GALLERIA',
  'LA PERLA',
  'FIORISTA',
  'TABACCHI',
  'ALIMENTARI',
  'LIMONAIA',
  'PENSIONE',
  'PANIFICIO',
  'TRATTORIA',
  'EMPORIO',
  'MUSICA',
  'VINO & OLIO',
  'GRAN CAFFÈ',
  'TEATRO',
  'MUSEO',
  'ARANCETO',
  'CERAMICHE',
  'PIZZERIA',
  'VIA DEL SOLE',
];
export const enamel = [0x14666a, 0x993f39, 0x173a51, 0xc95459, 0x205755, 0x274989, 0x852e42, 0xa84c32];
export type Tile = [number, number, number, number]; // pixel bounds, top left origin
export const paper: Tile = [948, 526, 948, 526],
  roof: Tile = [4, 404, 508, 652],
  stone: Tile = [519, 404, 763, 652],
  dial: Tile = [774, 404, 890, 520];
export function label(i: number): Tile {
  const x = (i % 4) * 256,
    y = 664 + (i >> 2) * 45;
  return [x + 3, y + 2, x + 253, y + 43];
}
export function windowArt(i: number): Tile {
  return [i * 128 + 3, 3, i * 128 + 125, 189];
}
export function display(i: number): Tile {
  return [i * 256 + 3, 203, i * 256 + 253, 389];
}

// The recessed shadows, reflections and mouldings stay on each window even
// when the projecting joinery drops out at a distance.
export function cityPaint() {
  return atlas(false);
}
export function regionalPaint() {
  return atlas(true);
}
function atlas(regional: boolean) {
  const sheet = document.createElement('canvas');
  sheet.width = sheet.height = 1024;
  const c = sheet.getContext('2d')!;
  function rect(color: string, x: number, y: number, w: number, h: number) {
    c.fillStyle = color;
    c.fillRect(x, y, w, h);
  }
  const cream = '#ffedc2',
    ink = '#233645',
    gold = '#ffb338';
  rect('#fff', 0, 0, 1024, 1024);
  for (let i = 0; i < (regional ? 8 : 12); i++) {
    const store = i >= 8,
      w = store ? 256 : 128;
    c.save();
    c.translate((i % 8) * w, store ? 200 : 0);
    rect('#ad8060', 0, 0, w, 192);
    rect(cream, 3, 3, w - 6, 182);
    rect(ink, 9, 9, w - 18, 171);
    const g = c.createLinearGradient(0, 15, 0, 174);
    g.addColorStop(0, store ? '#192d3d' : '#365168');
    g.addColorStop(0.45, i === 3 ? '#ffbf68' : '#7194a6');
    g.addColorStop(1, store ? '#1e343e' : '#31435a');
    c.fillStyle = g;
    c.fillRect(14, 19, w - 28, 155);
    c.fillStyle = '#d7fffa38';
    c.beginPath();
    c.moveTo(14, 123);
    c.lineTo(w - 16, 21);
    c.lineTo(w - 16, 47);
    c.lineTo(14, 158);
    c.fill();
    if (store) {
      for (let j = 0; j < 3; j++) {
        for (let k = 0; k < 12; k++) {
          const h = 10 + ((j * 7 + k * 13 + i) % 17),
            x = 21 + k * 18,
            y = 78 + j * 35;
          const paint = [gold, '#f47a58', cream, '#83d6b4', '#215755'][(k * 3 + j + i) % 5];
          rect(paint, x, y - h, 12, h);
          rect(paint, x + 3, y - h - 5, 5, 5);
          rect('#fff8', x, y - h + 3, 12, 4);
        }
        rect('#a4673c', 14, 78 + j * 35, w - 28, 6);
      }
      for (const x of [42, 128, 214]) {
        rect(ink, x, 20, 2, 18);
        rect(gold, x - 10, 38, 22, 6);
        rect(cream, x - 6, 44, 14, 3);
      }
    } else if (i >= 4) {
      rect(['#205755', '#416f66', '#407080', '#784334'][i - 4], 13, 14, 102, 162);
      for (let j = 20; j < 170; j += 7) {
        rect('#10253288', 18, j, 92, 3);
        rect('#fff3', 18, j + 3, 92, 1);
      }
    } else if (i % 2 === 0) {
      for (const x of [14, 91]) {
        rect('#ffeac7a8', x, 20, 23, 152);
        rect('#fff5', x + 4, 20, 6, 152);
      }
    }
    rect(store ? ink : cream, w / 2 - 3, 14, 6, 163);
    if (i < 4 || store) rect(store ? ink : cream, 12, 52, w - 24, 5);
    if (store) rect(ink, 10, 159, w - 20, 21);
    c.restore();
  }
  if (regional) paintShops(c);
  rect('#984631', 0, 400, 512, 256);
  for (let y = 0; y < 16; y++)
    for (let x = 0; x < 40; x++) {
      const u = x * 12.8,
        v = 400 + y * 16;
      rect(['#d76846', '#c85a3c', '#cd6142', '#db714b'][(x * 17 + y * 13 + x * y) % 4], u, v, 12, 14);
      rect('#ffad72', u + 2, v, 3, 14);
      rect('#9a4632', u + 9, v, 2, 14);
    }
  rect('#a99685', 516, 400, 250, 256);
  for (let j = 0; j < 16; j++)
    for (let k = 0; k < 11; k++)
      rect(
        ['#e5d6ba', '#d5c4ae', '#ccbaa4'][(j * 7 + k) % 3],
        518 + 24 * k - (j % 2) * 12,
        400 + j * 16,
        23,
        15,
      );
  c.save();
  c.translate(832, 462);
  for (const [r, col] of [
    [57, ink],
    [53, gold],
    [50, cream],
  ] as const) {
    c.fillStyle = col;
    c.beginPath();
    c.arc(0, 0, r, 0, Math.PI * 2);
    c.fill();
  }
  for (let i = 0; i < 12; i++) {
    rect(ink, -2, -47, 4, 9);
    c.rotate(Math.PI / 6);
  }
  c.rotate(-1.05);
  rect(ink, -3, -28, 6, 32);
  c.rotate(2.4);
  rect(ink, -2, -39, 4, 42);
  c.restore();
  shops.forEach((text, i) => {
    const [u, v] = label(i);
    c.save();
    c.translate(u - 3, v - 2);
    rect('#' + enamel[i % 8].toString(16), 0, 0, 256, 45);
    rect(gold, 7, 5, 242, 1);
    rect(gold, 7, 39, 242, 1);
    c.fillStyle = cream;
    c.font = i % 2 ? 'bold 29px serif' : '900 27px sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(text, 128, 24, 229);
    c.restore();
  });
  const map = new T.CanvasTexture(sheet);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 2;
  return new T.MeshLambertMaterial({ map, vertexColors: true });
}

// Pair the sign above each entrance with two neighbouring display bays.
const words = [
  'MODA',
  'PELLE',
  'DOLCI',
  'GELATO',
  'ARGILLA',
  'FIORI',
  'CAFFÈ',
  'VINI',
  'LIBRI',
  'STAMPA',
  'ARTE',
  'OTTICA',
  'RECEPTION',
  '',
  'BANCA',
  '',
];
const pairs = [
  [0, 1],
  [7, 6],
  [6, 2],
  [3, 2],
  [12, 13],
  [0, 1],
  [11, 1],
  [2, 6],
  [8, 9],
  [0, 1],
  [12, 13],
  [12, 13],
  [5, 13],
  [10, 4],
  [1, 0],
  [5, 4],
  [9, 8],
  [7, 2],
  [5, 6],
  [12, 13],
  [2, 6],
  [7, 6],
  [1, 4],
  [10, 9],
  [7, 4],
  [6, 2],
  [10, 13],
  [10, 4],
  [5, 4],
  [4, 10],
  [7, 6],
  [10, 5],
];
export function storefront(shop: number | 'aurora', bay: number): Tile {
  const i = shop === 'aurora' ? 14 + (bay & 1) : pairs[shop][bay & 1];
  const x = (i % 8) * 128,
    y = 200 + (i >> 3) * 96;
  return [x + 2, y + 2, x + 126, y + 94];
}
function paintShops(c: CanvasRenderingContext2D) {
  const ink = '#132c40',
    ivory = '#fff1ce',
    gold = '#ffc456',
    red = '#ef6752',
    mint = '#8dddbd',
    blue = '#357991';
  function box(color: string, x: number, y: number, w: number, h: number) {
    c.fillStyle = color;
    c.fillRect(x, y, w, h);
  }
  function oval(color: string, x: number, y: number, w: number, h: number, a = 0) {
    c.fillStyle = color;
    c.beginPath();
    c.ellipse(x, y, w, h, a, 0, 2 * Math.PI);
    c.fill();
  }
  function shape(color: string, ...p: number[]) {
    c.fillStyle = color;
    c.beginPath();
    c.moveTo(p[0], p[1]);
    for (let k = 2; k < p.length; k += 2) c.lineTo(p[k], p[k + 1]);
    c.fill();
  }
  words.forEach((word, i) => {
    c.save();
    c.translate((i % 8) * 128, 200 + (i >> 3) * 96);
    box(ink, 0, 0, 128, 96);
    box(i >= 12 ? gold : ivory, 3, 3, 122, 90);
    box(ink, 5, 5, 118, 86);
    const wall = c.createLinearGradient(0, 18, 0, 81);
    wall.addColorStop(0, ink);
    wall.addColorStop(0.68, [blue, '#95505a', '#a66948', '#367878'][i % 4]);
    wall.addColorStop(1, ink);
    c.fillStyle = wall;
    c.fillRect(8, 8, 112, 74);
    for (const x of [20, 108]) {
      box(gold, x - 1, 8, 2, 15);
      oval(ivory, x, 24, 5, 4);
      shape('#ffda7326', x - 4, 26, x + 4, 26, x + 12, 74, x - 12, 74);
    }
    c.fillStyle = ivory;
    c.textAlign = 'center';
    c.font = 'bold 13px serif';
    c.fillText(word, 64, 22, 72);
    if (i >= 12) {
      // Fluted brass behind a teller desk or a pair of club chairs.
      box('#9ac7c4', 8, 69, 112, 12);
      for (let x = 13; x < 120; x += 12) box('#122d414f', x, 29, 2, 40);
      if (i % 2) {
        oval(gold, 64, 42, 14, 14);
        box(ink, 47, 42, 34, 15);
        for (const x of [35, 93]) {
          box(ink, x - 15, 51, 30, 24);
          box(i === 15 ? blue : red, x - 12, 49, 24, 14);
          box(ivory, x - 13, 63, 26, 5);
        }
        box(gold, 63, 61, 2, 14);
        box(ivory, 52, 59, 24, 3);
      } else {
        box(ink, 42, 57, 66, 21);
        box(gold, 40, 55, 70, 4);
        box(blue, 46, 62, 58, 11);
        box(ink, 75, 41, 20, 13);
        box(gold, 83, 53, 4, 3);
        box(ivory, 49, 51, 16, 4);
        for (let j = -2; j <= 2; j++) oval(mint, 25 + j * 4, 50 + Math.abs(j) * 3, 4, 14, j * 0.52);
        box(ivory, 18, 63, 14, 13);
      }
    } else if (i === 0) {
      for (const x of [39, 86]) {
        box(gold, x - 2, 29, 4, 48);
        shape(
          x === 39 ? red : ivory,
          x - 6,
          32,
          x,
          37,
          x + 6,
          32,
          x + 13,
          36,
          x + 8,
          48,
          x + 17,
          71,
          x - 17,
          71,
          x - 8,
          48,
          x - 13,
          36,
        );
        box(ink, x - 8, 47, 16, 3);
        box(gold, x - 2, 47, 4, 3);
      }
    } else if (i === 6) {
      oval(ivory, 64, 72, 36, 4);
      oval(ivory, 86, 55, 12, 10);
      oval(ink, 86, 55, 7, 6);
      oval(ivory, 60, 49, 23, 22);
      box('#895444', 35, 27, 48, 21);
      oval(ivory, 60, 48, 23, 5);
      oval(ink, 60, 48, 19, 3);
      for (const x of [52, 62, 72]) oval('#fff8', x, 38, 2, 7, 0.3);
    } else if (i >= 8 && i <= 10) {
      for (let j = 0; j < 3; j++) {
        const x = 16 + j * 33;
        box(gold, x, 32, 29, 35);
        box(ivory, x + 2, 34, 25, 31);
        box(blue, x + 4, 36, 21, 21);
        oval(j === 1 ? red : gold, x + 10, 43, 5, 5);
        shape(ink, x + 4, 57, x + 25, 44, x + 25, 57);
        box(ink, x + 5, 59, 18, 3);
      }
      if (i === 8)
        for (let k = 0; k < 16; k++) {
          const h = 10 + ((k * 7) % 17);
          box([red, ivory, mint, gold][k % 4], 15 + k * 6, 77 - h, 5, h);
          box(ink, 15 + k * 6, 80 - h, 5, 2);
        }
      if (i === 9)
        for (let k = 0; k < 5; k++) {
          box(ivory, 29 + k * 4, 54 + k * 5, 57, 4);
          box(red, 31 + k * 4, 54 + k * 5, 12, 4);
        }
    } else
      for (let j = 0; j < 3; j++) {
        const x = 31 + j * 33,
          color = [mint, red, gold][j],
          y = j === 1 ? 68 : 76;
        box(ink, x - 16, y, 32, 82 - y);
        box(ivory, x - 16, y, 32, 2);
        if (i === 1) {
          oval(gold, x, y - 22, 10, 13);
          oval(ink, x, y - 22, 7, 10);
          box(color, x - 14, y - 21, 28, 21);
          box(ivory, x - 3, y - 17, 6, 4);
        } else if (i === 2) {
          for (let k = 0; k < 3; k++) {
            box(k === 1 ? red : gold, x - 13, y - 7 - k * 7, 26, 7);
            box(ivory, x - 13, y - 7 - k * 7, 26, 3);
          }
          oval(red, x, y - 25, 5, 5);
        } else if (i === 3) {
          shape(gold, x, y, x - 11, y - 24, x + 11, y - 24);
          oval(color, x, y - 26, 12, 11);
          oval(ivory, x - 4, y - 34, 7, 6);
        } else if (i === 11) {
          box(gold, x - 1, y - 24, 2, 24);
          box(color, x - 15, y - 26, 30, 3);
          for (const a of [x - 8, x + 8]) oval(ink, a, y - 22, 7, 6);
        } else {
          if (i === 5)
            for (let k = -2; k <= 2; k++) {
              oval('#569752', x + k * 4, y - 26, 4, 14, k * 0.4);
              oval(k % 2 ? color : ivory, x + k * 5, y - 38 + Math.abs(k) * 4, 5, 5);
            }
          const glaze = i === 7 ? ink : color;
          box(glaze, x - 5, y - 32, 10, 20);
          box(gold, x - 6, y - 34, 12, 4);
          oval(glaze, x, y - 12, i === 7 ? 9 : 14, 12);
          box(ivory, x - 9, y - 17, 18, 7);
          box(blue, x - 9, y - 9, 18, 2);
        }
      }
    const x = 10 + ((i * 19) % 50);
    shape('#c4ffff29', x, 81, x + 32, 9, x + 51, 9, x + 16, 81);
    shape('#e1ffff42', x + 20, 81, x + 55, 9, x + 58, 9, x + 23, 81);
    box(gold, 8, 81, 112, 2);
    c.restore();
  });
}
