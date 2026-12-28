import { $, type Input } from './controls';
import { sectors, venues, type Recreation, type Round } from './recreation';

const angle = (a: number) => (a * Math.PI) / 10 - Math.PI / 2;
const ink = '#0b2738',
  cream = '#fff1d3',
  sea = '#159785',
  coral = '#e35b40';
function board(ctx: CanvasRenderingContext2D, g: Round) {
  ctx.save();
  ctx.translate(300, 230);
  ctx.scale(177, 177);
  const slice = (radius: number, fill: string, start = 0, end = Math.PI * 2) => {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, radius, start, end);
    ctx.fill();
  };
  const line = (x: number, y: number, u: number, v: number, color: string, w = 0.012) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(u, v);
    ctx.stroke();
  };
  slice(1.244, '#315363');
  slice(1.213, '#061a2a');
  sectors.forEach((score, i) => {
    const a = angle(i),
      from = angle(i - 0.5),
      to = angle(i + 0.5),
      color = i % 2 ? cream : '#122735',
      band = i % 2 ? sea : coral;
    for (const [r, fill] of [
      [1, band],
      [0.925, color],
      [0.63, band],
      [0.55, color],
    ] as const)
      slice(r, fill, from, to);
    ctx.fillStyle = cream;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '700 0.126px Outfit, sans-serif';
    ctx.fillText(String(score), 1.103 * Math.cos(a), 1.103 * Math.sin(a));
  });
  slice(0.145, sea);
  slice(0.065, coral);
  for (const { x, y } of g.throws) {
    line(x, y, x + 0.104, y - 0.149, ink, 0.043);
    line(x, y, x + 0.104, y - 0.149, '#ffc755', 0.024);
    line(x + 0.069, y - 0.094, x + 0.14, y - 0.19, '#ffbc36', 0.055);
    ctx.beginPath();
    ctx.arc(x, y, 0.024, 0, Math.PI * 2);
    ctx.fillStyle = 'white';
    ctx.fill();
    ctx.strokeStyle = ink;
    ctx.lineWidth = 0.011;
    ctx.stroke();
  }
  if (g.phase === 'across' || g.phase === 'down') {
    const { x, y } = g;
    for (const [t, w] of [
      ['#041829', 0.032],
      ['#ffdc59', 0.016],
    ] as const) {
      line(x, -1.18, x, 1.18, t, w);
      if (g.phase === 'down') line(-1.18, y, 1.18, y, t, w);
    }
  }
  ctx.restore();
}
function fish(ctx: CanvasRenderingContext2D, g: Round, reduced: boolean) {
  const t = reduced ? 0 : g.time;
  const sky = ctx.createLinearGradient(0, 0, 0, 460);
  sky.addColorStop(0, '#ff9978');
  sky.addColorStop(0.31, '#ffe294');
  sky.addColorStop(0.32, '#238fa0');
  sky.addColorStop(1, '#083b56');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 600, 460);
  function oval(x: number, y: number, a: number, b: number, color: string) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(x, y, a, b, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  function shape(color: string, ...xy: number[]) {
    ctx.beginPath();
    ctx.fillStyle = color;
    for (let i = 0; i < xy.length; i += 2) ctx.lineTo(xy[i], xy[i + 1]);
    ctx.fill();
  }
  oval(427, 102, 50, 50, '#fff4bc');
  shape('#54727b', 0, 76, 62, 97, 151, 58, 236, 122, 290, 112, 377, 148, 0, 148);
  shape('#225163', 0, 149, 0, 83, 70, 134, 192, 113, 325, 149);
  shape(ink, 512, 149, 525, 85, 540, 85, 552, 149, 584, 134, 600, 136, 600, 149);
  ctx.fillStyle = ink;
  ctx.fillRect(519, 78, 27, 13);
  ctx.fillStyle = cream;
  ctx.fillRect(522, 81, 21, 7);
  for (let i = 0; i < 35; i++) {
    const h = 151 + i * 7;
    ctx.fillStyle = i < 10 ? '#ffca7a88' : '#82ded63b';
    ctx.fillRect(
      (i < 10 ? 405 + 14 * Math.sin(7 * i) : (i * 173) % 600) + 8 * Math.sin(i + t * 2),
      h,
      (i % 3) * 12 + 19,
      3,
    );
  }
  const x = 300 + 25 * Math.sin(t * 1.7) - g.landed * 124,
    bite = g.phase === 'bite',
    y = bite ? 245 : 207 + Math.sin(5 * t) * 5;
  ctx.lineWidth = 3;
  ctx.strokeStyle = cream;
  ctx.beginPath();
  ctx.moveTo(82, 36);
  ctx.quadraticCurveTo(223, 64, x, y);
  ctx.lineTo(x, y + 62);
  ctx.stroke();
  shape('#2b3540', 0, 165, 0, 136, 81, 30, 89, 35);
  shape('#edbb6c', 0, 145, 0, 133, 83, 31, 87, 35);
  oval(x, y + 12, bite ? 57 : 31, 7, '#a1e6db99');
  oval(x, y, 13, 24, cream);
  oval(x, y - 9, 13, 16, bite ? '#ffbe4a' : coral);
  ctx.fillStyle = ink;
  ctx.fillRect(x - 2, y - 40, 4, 20);
  const u = g.phase === 'reel' || bite ? x : 300 + 156 * Math.sin(t * 0.86 + 2),
    v = y + 76 + Math.sin(5 * t) * 6;
  shape('#85dbca', u + 28, v, u + 72, v - 25, u + 62, v, u + 72, v + 20);
  oval(u, v, 50, 19, '#8bdacb');
  shape('#41a9a9', u - 46, v - 4, u - 15, v - 20, u + 19, v - 34, u + 13, v - 17, u + 53, v);
  oval(u - 30, v - 4, 6, 6, ink);
  if (bite) {
    ctx.fillStyle = cream;
    ctx.font = '700 28px Outfit';
    ctx.textAlign = 'center';
    ctx.fillText('BITE!', x, y - 57);
  }
  if (g.phase === 'reel') {
    ctx.fillStyle = ink;
    ctx.fillRect(0, 361, 600, 99);
    for (const [name, progress, color, row] of [
      ['Tension', g.tension, g.tension > 0.76 ? '#ff806b' : '#ffc567', 0],
      ['Reeled in', g.landed, '#76e9c7', 1],
    ] as const) {
      const h = 388 + row * 40;
      ctx.fillStyle = cream;
      ctx.font = '700 24px Outfit';
      ctx.textAlign = 'left';
      ctx.fillText(name, 22, h + 9);
      ctx.fillStyle = '#2b4d60';
      ctx.fillRect(147, h - 8, 430, 17);
      ctx.fillStyle = color;
      ctx.fillRect(147, h - 8, 430 * progress, 17);
    }
  }
}
export function activityDisplay(c: Recreation, input: Input, exit: () => void) {
  const canvas = $<HTMLCanvasElement>('sportScene'),
    ctx = canvas.getContext('2d')!,
    action = $('sportAction');
  const text = (id: string, s: string) => {
    const el = $(id);
    if (el.textContent !== s) el.textContent = s;
  };
  $('sportLeave').onclick = exit;
  let pointer = -1;
  action.onpointerdown = (e) => {
    if (pointer >= 0 || e.button !== 0 || !c.round) return;
    e.preventDefault();
    pointer = e.pointerId;
    action.setPointerCapture(pointer);
    input.held.add('SportTouch');
    input.act('Space');
  };
  action.onlostpointercapture =
    action.onpointercancel =
    action.onpointerup =
      (e) => {
        if (e.pointerId === pointer) {
          pointer = -1;
          input.held.delete('SportTouch');
        }
      };
  action.onclick = (e) => {
    if (!e.detail) input.act('Space');
  };
  return (reduced: boolean) => {
    const g = c.round;
    if (!g) {
      pointer = -1;
      return;
    }
    const fishing = g.id === 'fish';
    text('sportName', venues[g.id].name);
    text('sportPlace', venues[g.id].place);
    text('sportAction', g.label);
    action.classList.toggle('bite', g.phase === 'bite');
    text(
      'sportNote',
      g.result ||
        (fishing
          ? g.phase === 'reel'
            ? 'Release to reduce tension. Keep the line intact.'
            : 'Wait for the float to dip, then strike.'
          : `Dart ${g.throws.length + 1}/5 · ${g.total} pts · ${g.throws.map((d) => d.points).join('   ')}`),
    );
    text('sportGuide', fishing ? 'Space / A / tap · Hold to reel' : 'Space / A / tap · Lock each guide');
    ctx.clearRect(0, 0, 600, 460);
    if (fishing) fish(ctx, g, reduced);
    else board(ctx, g);
  };
}
