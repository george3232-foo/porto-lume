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
  for (let i = 0; i < 12; i++) {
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
