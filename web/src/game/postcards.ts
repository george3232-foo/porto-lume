// Six two-ink travel prints in the bottom strip of the enamel sign sheet.
export function postcards(c: CanvasRenderingContext2D) {
  const paper = '#ffeab9',
    red = '#cf5938',
    green = '#257970',
    ink = '#123d52',
    gold = '#ffb738';
  const box = (color: string, x: number, y: number, w: number, h: number) => {
    c.fillStyle = color;
    c.fillRect(x, y, w, h);
  };
  function shape(color: string, ...points: number[]) {
    c.fillStyle = color;
    c.beginPath();
    c.moveTo(points[0], points[1]);
    for (let i = 2; i < points.length; i += 2) c.lineTo(points[i], points[i + 1]);
    c.closePath();
    c.fill();
  }
  function disc(color: string, x: number, y: number, r: number) {
    c.fillStyle = color;
    c.beginPath();
    c.arc(x, y, r, 0, 2 * Math.PI);
    c.fill();
  }
  const captions = ['MARINA', 'OROLOGIO', 'COSTA BELLA', 'AURORA', 'PONTE DEL SOLE', 'SAN MARCO'];
  for (const [i, title] of captions.entries()) {
    c.save();
    c.translate(170 * i, 770);
    box(paper, 0, 0, 170, 250);
    c.save();
    c.beginPath();
    c.rect(11, 11, 148, 176);
    c.clip();
    const night = i === 1 || i === 4;
    box(night ? ink : i === 3 ? green : gold, 11, 11, 148, 176);
    disc(night ? gold : paper, i % 2 ? 46 : 111, 58, 29);
    shape(night ? green : red, 8, 85, 53, 72, 103, 114, 159, 84, 167, 188, 8, 188);
    if (i === 0 || i === 4) {
      box(green, 10, 116, 150, 74);
      for (let k = 0; k < 10; k++) box(k % 2 ? gold : paper, 87 + (k % 3) * 12, 119 + k * 6, 33 - k, 2);
      if (i === 0) {
        shape(ink, 14, 145, 158, 145, 138, 164, 36, 164);
        shape(paper, 84, 26, 84, 140, 18, 140);
        shape(red, 91, 61, 91, 140, 143, 140);
        box(ink, 84, 32, 5, 114);
      } else {
        for (const x of [33, 116]) {
          for (let j = -5; j <= 5; j++) shape(paper, x, 43, x + j * 9, 114, x + j * 9 + 2, 114);
          box(red, x - 6, 36, 13, 119);
          box(gold, x - 6, 36, 3, 114);
        }
        box(ink, 7, 114, 161, 11);
        box(paper, 7, 114, 161, 2);
      }
    } else if (i === 1) {
      box(red, 67, 61, 57, 132);
      box(paper, 67, 61, 12, 132);
      box(ink, 61, 75, 69, 6);
      shape(red, 60, 61, 95, 20, 131, 61);
      disc(ink, 98, 110, 23);
      disc(paper, 98, 110, 19);
      box(ink, 97, 94, 3, 16);
      box(ink, 97, 109, 13, 3);
      for (let k = 0; k < 3; k++) box(ink, 82 + 13 * k, 149, 6, 21);
    } else if (i === 2) {
      box(green, 0, 105, 170, 89);
      box(paper, 0, 168, 170, 27);
      for (const x of [51, 132]) {
        box(ink, x - 2, 64, 4, 110);
        shape(red, x, 55, x - 56, 97, x + 56, 97);
        shape(paper, x, 55, x - 18, 97, x + 18, 97);
      }
    } else if (i === 3) {
      for (const [x, y] of [
        [24, 102],
        [124, 82],
        [64, 32],
      ]) {
        box(ink, x, y, 53, 159 - y);
        box(paper, x, y, 9, 159 - y);
        for (let k = y + 7; k < 153; k += 10) box(green, x + 16, k, 33, 4);
      }
      box(red, 10, 155, 150, 37);
      disc(gold, 87, 152, 24);
      box(ink, 47, 158, 80, 12);
    } else {
      box(green, 5, 120, 156, 73);
      box(paper, 41, 94, 91, 68);
      shape(ink, 33, 97, 86, 57, 140, 97);
      box(red, 72, 124, 24, 38);
      for (const x of [21, 135, 150]) shape(ink, x - 11, 170, x, 42 + (x % 9) * 4, x + 11, 170);
      for (const x of [44, 111]) {
        disc(green, x, 140, 24);
        for (let n = 0; n < 6; n++) disc(gold, x + 13 * Math.sin(n * 2.4), 140 + 11 * Math.cos(n * 2.4), 4);
      }
    }
    c.restore();
    c.fillStyle = ink;
    c.textAlign = 'center';
    c.font = '700 19px Outfit';
    c.fillText(title, 85, 214, 142);
    c.font = '600 10px Outfit';
    c.fillStyle = red;
    c.fillText('P O R T O   L U M E', 85, 234);
    c.restore();
  }
}
