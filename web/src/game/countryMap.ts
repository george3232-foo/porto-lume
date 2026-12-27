import { countryStops } from './country';
import type { Spot } from './layout';

// Coordinates in metres. Paint the wings once so the radar can cross the
// through streets without changing scale or compositing separate tiles.
export function countryBase(c: CanvasRenderingContext2D) {
  const rect = (color: string, x: number, z: number, w: number, h: number) => {
    c.fillStyle = color;
    c.fillRect(x, z, w, h);
  };
  c.save();
  for (const left of [-1280, 336]) {
    const shore = c.createLinearGradient(0, -180, 0, 150);
    shore.addColorStop(0, '#217186');
    shore.addColorStop(1, '#124259');
    c.fillStyle = shore;
    c.fillRect(left, -180, 944, 352);
    for (let i = 0; i < 210; i++)
      rect('#8ddacc29', left + ((i * 337) % 924), -173 + ((i * 79) % 341), 7 + (i % 13), 1.7);
    rect('#e7c98d', Math.max(-1220, left), -182, 884, 5);
  }
  // Hypsometric tints and irregular contour lines across the pass.
  c.beginPath();
  c.rect(-1220, -610, 884, 430);
  c.clip();
  rect('#285c50', -1220, -610, 884, 430);
  for (let j = 0; j < 14; j++) {
    c.beginPath();
    c.moveTo(-1220, -610);
    for (let z = -610; z <= -178; z += 4) {
      const x =
        -678 -
        j * 36 +
        Math.sin(z * 0.038 + j * 0.35) * 17 +
        Math.cos(z * 0.067 - j * 0.17) * 8 +
        Math.sin(z * 0.013) * 21;
      c.lineTo(x, z);
    }
    c.lineTo(-1220, -178);
    c.closePath();
    c.fillStyle = `hsl(${144 - j * 8}, ${21 + j}%, ${30 + j * 0.98}%)`;
    c.fill();
    c.strokeStyle = '#ffe6a039';
    c.lineWidth = 1.7;
    c.stroke();
  }
  for (let i = 0; i < 470; i++) {
    const x = -690 + ((i * 181) % 345),
      z = -609 + ((i * 59) % 430),
      r = 4 + (i % 6);
    c.fillStyle = ['#347861', '#39725a', '#164f47', '#418669'][i % 4];
    c.beginPath();
    c.arc(x, z, r, 0, Math.PI * 2);
    c.fill();
  }
  c.restore();
  // Orchard parcels and planting rows. Leave the airfield distinctly paved.
  rect('#536948', 336, -610, 436, 430);
  for (let i = 0; i < 5; i++)
    for (let j = 0; j < 5; j++) {
      const x = 341 + i * 86,
        z = -605 + j * 86;
      rect(['#618455', '#988648', '#7d924e', '#48735d', '#718646'][(i * 2 + j * 3) % 5], x, z, 81, 81);
      for (let k = 4; k < 81; k += 8)
        if ((i + j) % 2) rect('#102d3c36', x + k, z, 2, 81);
        else rect('#102d3c36', x, z + k, 81, 2);
    }
  rect('#3d6465', 772, -610, 448, 430);
  rect('#446075', 784, -597, 420, 273);
  rect('#1c384b', 804, -564, 380, 28);
  for (let x = 818; x < 1176; x += 26) rect('#bcd3cf', x, -551, 12, 2);
  rect('#7791a1', 865, -456, 212, 89);
  rect('#a5c5ce', 893, -364, 98, 54);
}

export type Badge = { x: number; z: number; w: number; h: number; index: number };
export function countryLabels(c: CanvasRenderingContext2D, point: (p: Spot) => Spot, pixels: number): Badge[] {
  const boxes: Badge[] = [];
  c.save();
  const font = Math.min(70, Math.max(24, 11.5 * pixels));
  c.font = `600 ${font}px Outfit`;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  for (const [index, d] of countryStops.entries()) {
    const { x, z } = point({ x: [-538, -1008, 533, 991][index], z: -718 });
    const name = d.district;
    const w = Math.min(181, c.measureText(name).width / 2 + font * 0.6),
      h = font * 0.83;
    c.fillStyle = '#102d3c';
    c.strokeStyle = d.color;
    c.lineWidth = 3;
    c.beginPath();
    c.roundRect(x - w, z - h, w * 2, h * 2, h);
    c.fill();
    c.stroke();
    c.fillStyle = d.color;
    c.fillText(name, x, z, 2 * w - font * 0.65);
    boxes.push({ x, z, w, h, index });
  }
  c.restore();
  return boxes;
}
