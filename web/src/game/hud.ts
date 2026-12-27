import * as T from 'three';
import { platformPoint, platforms, platformIndex, routeName } from './services';
import { $ } from './controls';
import { clamp, dist, turnBy, StreetsWorld } from './spatial';
import { placeName, roads, route, snap, stops } from './navigation';
import { cash, Journey, type Card, type Goal } from './journey';
import { type Spot, type Target } from './layout';

const gold = '#ffca5a',
  mint = '#66e4d6',
  paper = '#fff0cf',
  ink = '#0b2636';
const at = (t: Spot, u: Spot, angle = 0) => {
  const dx = t.x - u.x,
    dz = t.z - u.z;
  return { x: dx * Math.cos(angle) + dz * Math.sin(angle), z: -dx * Math.sin(angle) + dz * Math.cos(angle) };
};
function label(el: HTMLElement, s: string) {
  if (el.textContent !== s) el.textContent = s;
}
function stroke(ctx: CanvasRenderingContext2D, pts: Spot[], tint: string, thick: number) {
  ctx.beginPath();
  for (const a of pts) ctx.lineTo(a.x, a.z);
  ctx.strokeStyle = tint;
  ctx.lineWidth = thick;
  ctx.stroke();
}
function baseMap(w: StreetsWorld) {
  const b = document.createElement('canvas');
  b.width = 1280;
  b.height = 1040;
  const c = b.getContext('2d')!;
  c.scale(4, 4);
  c.translate(160, 217);
  c.fillStyle = '#144d5d';
  c.fillRect(-160, -217, 320, 260);
  c.fillStyle = '#284457';
  c.fillRect(-150, -214, 300, 231);
  c.fillStyle = '#145263';
  c.fillRect(-10, 10.7, 21, 8);
  c.fillStyle = '#39586a';
  for (const a of w.solids)
    if (a.hi > 1.9 && a.lo < 1 && (a.right - a.left) * (a.far - a.near) > 6 && a.far - a.near < 100)
      c.fillRect(a.left, a.near, a.right - a.left, a.far - a.near);
  for (const s of roads) stroke(c, s, '#648895', s[0].x === 4.93 && s[1].x === 4.93 ? 5 : 8);
  c.setLineDash([1.5, 1]);
  stroke(
    c,
    [
      { x: -151, z: -14.98 },
      { x: 151, z: -14.98 },
    ],
    '#a3a5a5',
    0.63,
  );
  return b;
}
export class HUD {
  private base: HTMLCanvasElement;
  private tick = 0;
  private hideAt = 0;
  private oldDrive = false;
  private transit = false;
  private chartZ = -87;
  private stopLabels: { x: number; z: number; w: number; h: number }[] = [];
  private pin = new T.Vector3();
  private path: Spot[] = [];
  private visible = true;
  private gate: T.Group;
  private ring: T.Mesh;
  private chart = $<HTMLCanvasElement>('chart');
  private radar = $<HTMLCanvasElement>('radar');
  constructor(
    private w: StreetsWorld,
    private story: Journey,
  ) {
    this.base = baseMap(w);
    this.hints(false);
    const m = new T.MeshBasicMaterial({
      color: 0xffc454,
      transparent: true,
      opacity: 0.82,
      side: T.DoubleSide,
      depthWrite: false,
    });
    this.gate = new T.Group();
    this.gate.name = 'Midnight Run • approach';
    this.ring = new T.Mesh(new T.RingGeometry(0.85, 1, 48), m);
    this.ring.rotation.x = -Math.PI / 2;
    for (const side of [-1, 1]) {
      const post = new T.Mesh(new T.CylinderGeometry(0.085, 0.105, 3.6, 8), m);
      post.position.set(side * 4, 1.8, 0);
      this.gate.add(post);
      for (let i = 0; i < 3; i++) {
        const board = new T.Mesh(new T.BoxGeometry(0.57, 0.2, 0.2), m);
        board.position.set(side * 3.95, 0.66 + 1.11 * i, 0);
        board.rotation.z = side * 0.54;
        this.gate.add(board);
      }
    }
    w.scene.add(this.gate, this.ring);
    this.gate.visible = this.ring.visible = false;
    this.chart.addEventListener('pointerdown', (e) => {
      if (!story.allowToggle) {
        label($('maptip'), 'Complete the current run before changing routes.');
        return;
      }
      const b = this.chart.getBoundingClientRect(),
        s = b.width / 320;
      const pos = {
        x: (e.clientX - b.left - b.width * 0.5) / s,
        z: (e.clientY - b.top - b.height * 0.5) / s + this.chartZ,
      };
      if (this.transit) {
        // The two Centrale platforms are only eleven metres apart. Their
        // labels are additional, deliberately separated touch targets.
        const x = ((e.clientX - b.left) * this.chart.width) / b.width;
        const z = ((e.clientY - b.top) * this.chart.height) / b.height;
        const hit = this.stopLabels.findIndex(
          (box) => Math.abs(x - box.x) < box.w && Math.abs(z - box.z) < box.h,
        );
        if (hit >= 0) story.manual = platformPoint(hit);
        else {
          const nearest = platforms
            .map((_, i) => platformPoint(i))
            .sort((a, b) => dist(pos, a) - dist(pos, b))[0];
          if (dist(pos, nearest) > Math.max(12, 18 / s)) return;
          story.manual = nearest;
        }
      } else story.manual = snap(pos).q;
      this.onChange();
    });
    $('transit').onclick = () => {
      this.transit = !this.transit;
      $('transit').setAttribute('aria-pressed', String(this.transit));
      label($('transit'), this.transit ? 'Streets' : 'Transit');
      label($('mapname'), this.transit ? 'Transit' : 'Street map');
      $('legend').hidden = this.transit;
      $('linekey').hidden = !this.transit;
      this.onChange();
    };
    $('clear').onclick = () => {
      story.manual = null;
      this.onChange();
    };
  }
  onChange = () => {};
  hints(car: boolean) {
    const controls = car
      ? ['WASD|Drive', 'Space|Brake', 'L|Lights', 'M|Map']
      : ['WASD|Move', 'Shift|Run', 'Space|Jump', 'M|Map'];
    $('hints').innerHTML = controls
      .map((s) => {
        const [k, v] = s.split('|');
        return `<span><kbd>${k}</kbd>${v}</span>`;
      })
      .join('');
    label($('jump'), car ? 'Skid' : 'Jump');
    document.body.classList.toggle('driving', car);
    this.oldDrive = car;
  }
  toast({ title, body }: Card) {
    const t = $('toast');
    t.querySelector('strong')!.textContent = title;
    t.querySelector('span')!.textContent = body;
    t.hidden = false;
    this.hideAt = performance.now() + 3550;
  }
  private map(c: HTMLCanvasElement, p: Target, angle: number, goal: Goal, wide: boolean) {
    const ctx = c.getContext('2d')!,
      m = c.width / 2,
      n = c.height / 2;
    const s = c.width / (wide ? 320 : p.car ? 141 : 86),
      a = wide ? 0 : angle,
      origin = wide ? { x: 0, z: this.chartZ } : p;
    const point = (q: Spot) => {
      const r = at(q, origin, a);
      return { x: r.x * s + m, z: r.z * s + n };
    };
    ctx.fillStyle = ink;
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.save();
    ctx.translate(m, n);
    ctx.rotate(-a);
    ctx.scale(s, s);
    ctx.translate(-origin.x, -origin.z);
    ctx.drawImage(this.base, -160, -217, 320, 260);
    ctx.restore();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    const mark = (q: Spot, r: number, color: string, symbol = '', fg = ink) => {
      const a = point(q);
      if (a.x < 0 || a.z < 0 || a.x > c.width || a.z > c.height) return;
      ctx.beginPath();
      ctx.arc(a.x, a.z, r, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = ink;
      ctx.stroke();
      if (symbol) {
        ctx.font = `700 ${r * 1.33}px Outfit`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = fg;
        ctx.fillText(symbol, a.x, a.z + 1);
      }
    };
    if (goal.point) {
      const line = (
        goal.point.x === 52 && goal.point.z === -25.05 && Math.abs(p.x - 52) < 6
          ? [p, goal.point]
          : route(p, goal.point)
      ).map(point);
      stroke(ctx, line, '#402b2b', 12);
      stroke(ctx, line, gold, 7);
    }
    if (wide && !this.transit) {
      ctx.font = '600 23px Outfit';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#d2e0df';
      for (const [x, z, name] of [
        [-56, -119, 'SAN MARCO'],
        [56, -119, 'MONTE ALTO'],
        [0, -70, 'CENTRO'],
        [-104, -22, 'PONENTE'],
        [106, -22, 'COSTA BELLA'],
        [0, 30, 'P O R T O   L U M E'],
      ] as const) {
        const a = point({ x, z });
        ctx.fillText(name, a.x, a.z);
      }
    }
    const teal = '#70f2d1',
      coral = '#ff987e';
    if (this.transit && wide) {
      const points = (pairs: number[][]) => pairs.map(([x, z]) => point({ x, z }));
      stroke(
        ctx,
        points([
          [-129, 2.03],
          [129, 2.03],
          [136, -4],
          [136, -92],
          [129, -98.25],
          [-129, -98.25],
          [-136, -92],
          [-136, -4],
          [-129, 2.03],
        ]),
        teal,
        6,
      );
      stroke(
        ctx,
        points([
          [-128, -1.02],
          [128, -1.02],
        ]),
        coral,
        6,
      );
      const pixels = clamp((13 * c.width) / c.clientWidth, 26, 42);
      ctx.font = `600 ${pixels}px Outfit`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      this.stopLabels.length = 0;
      for (const [i, stop] of platforms.entries()) {
        const q = platformPoint(i),
          pos = point(q),
          tram = stop.line === '03';
        const side = q.z < 0 ? -1 : 1;
        const selected = i === platformIndex(this.story.manual);
        const color = selected ? gold : tram ? coral : teal;
        const half = ctx.measureText(stop.name).width / 2 + pixels * 0.44;
        const height = pixels * 0.8;
        const x = clamp(pos.x, half + 15, c.width - half - 15),
          z = pos.z + side * (height + 29);
        this.stopLabels.push({ x, z, w: half + 8, h: height + 8 });
        stroke(ctx, [pos, { x, z }], color, 5);
        ctx.beginPath();
        ctx.roundRect(x - half, z - height, 2 * half, 2 * height, 14);
        ctx.fillStyle = selected ? color : ink;
        ctx.fill();
        ctx.lineWidth = 3;
        ctx.strokeStyle = color;
        ctx.stroke();
        ctx.fillStyle = selected ? ink : color;
        ctx.fillText(stop.name, x, z);
        mark(q, 14, color);
      }
    } else {
      for (const t of stops) mark(t.p, wide ? 17 : 15, paper, t.id);
      for (const c of this.w.parked)
        if (c !== p.car) mark(c, wide ? 14 : 11, mint, c.id === 0 ? 'R' : c.id === 8 ? 'S' : 'T');
      if (!wide)
        for (const [i, s] of platforms.entries())
          mark(platformPoint(i), 13, s.line === '03' ? coral : teal, s.line === '03' ? 'T' : 'B');
    }
    for (const q of this.w.traffic) {
      if (q.police) mark(q, 17, '#fc654e', '!', paper);
      else if (q.length > 6 && (this.transit || !wide)) mark(q, wide ? 15 : 8, teal, wide ? 'B' : '');
      else if (!wide) mark(q, 3, '#ffeed0');
    }
    if (this.transit || !wide) mark(this.w.tram, wide ? 15 : 8, coral, wide ? 'T' : '');
    if (goal.point) mark(goal.point, wide ? 15 : 13, gold, '•');
    const arrow = point(p);
    ctx.save();
    ctx.translate(arrow.x, arrow.z);
    ctx.rotate(p.yaw - a);
    ctx.beginPath();
    ctx.moveTo(0, -19);
    ctx.lineTo(14, 14);
    ctx.lineTo(0, 9);
    ctx.lineTo(-14, 14);
    ctx.closePath();
    ctx.fillStyle = '#fcffff';
    ctx.fill();
    ctx.strokeStyle = ink;
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.restore();
    ctx.fillStyle = paper;
    ctx.textAlign = 'center';
    ctx.font = '700 26px Outfit';
    ctx.fillText('N', wide ? c.width - 31 : m - 164 * Math.sin(a), wide ? 31 : n - 164 * Math.cos(a));
  }
  chartDraw(p: Target) {
    // Frame the lines with enough space for badges at the termini. Keep the
    // wider district visible for a player navigating from the north.
    const coast = this.transit && p.z >= -127;
    this.chartZ = coast ? -48 : -87;
    $('atlas').classList.toggle('coast', coast);
    const height = coast ? 620 : 885;
    if (this.chart.height !== height) this.chart.height = height;
    this.map(this.chart, p, 0, this.story.goal(p), true);
    const stop = platforms[platformIndex(this.story.manual)];
    label(
      $('maptip'),
      stop
        ? `${routeName(stop.line)} · ${stop.name}`
        : this.story.manual
          ? 'Waypoint set. Tap to move it.'
          : this.transit
            ? 'Select a stop for directions.'
            : 'Tap a street to set a waypoint.',
    );
  }
  marker(goal: Goal) {
    const q = goal.point,
      show = !!q && this.visible;
    this.gate.visible = show && this.story.sprint;
    this.ring.visible = show && !this.story.sprint;
    if (q && show) {
      const y = this.w.height(q.x, q.z, 5) + 0.048;
      this.ring.position.set(q.x, y, q.z);
      this.ring.scale.setScalar(clamp(goal.radius * 0.52, 0.85, 3.3));
      this.gate.position.set(q.x, y, q.z);
      const prev =
        this.path
          .slice()
          .reverse()
          .find((p) => dist(p, q) > 1.5) ?? q;
      this.gate.rotation.y = Math.atan2(q.x - prev.x, q.z - prev.z);
    }
  }
  show(on: boolean) {
    this.visible = on;
    $('hud').hidden = !on;
    if (!on) this.gate.visible = this.ring.visible = false;
  }
  draw(
    p: Target,
    angle: number,
    cam: T.Camera,
    goal: Goal,
    prompt: string,
    serviceTitle: string,
    aboard: boolean,
  ) {
    const t = performance.now();
    if (t > this.hideAt) $('toast').hidden = true;
    const s = this.story,
      car = p.car;
    if (!!car !== this.oldDrive) this.hints(!!car);
    document.body.classList.toggle('riding', aboard);
    label($('chapter'), serviceTitle || (s.wanted ? 'Police pursuit' : s.name));
    label($('timer'), s.timer);
    label($('direction'), goal.task);
    label($('money'), cash(s.money));
    label($('stars'), '★'.repeat(s.wanted));
    $('hp').style.width = s.health + '%';
    label($('area'), placeName(p.x, p.z));
    $('tach').hidden = !car;
    if (car) {
      label($('carname'), car.name + (car.lights ? ' · ☼' : ''));
      label($('kmh'), (car.speed < -0.25 ? 'R ' : '') + Math.round(3.6 * Math.abs(car.speed)));
    }
    $('use').hidden = !prompt;
    if (prompt) label($('use'), (document.body.classList.contains('touch') ? '' : 'F  ·  ') + prompt);
    const q = goal.point;
    const marker = $('pin');
    marker.hidden = !q;
    if (q) {
      this.pin.set(q.x, this.w.height(q.x, q.z, 5) + 2.38, q.z).project(cam);
      const behind = this.pin.z > 1 || this.pin.z < -1,
        delta = turnBy(Math.atan2(q.x - p.x, p.z - q.z) - angle);
      const onSide = behind || Math.abs(this.pin.x) > 0.92;
      const x = onSide ? (delta > 0 ? 92 : 8) : clamp((1 + this.pin.x) * 50, 8, 92);
      marker.style.left = x + '%';
      marker.style.top = (onSide ? 52 : clamp((1 - this.pin.y) * 50, 29, 69)) + '%';
      marker.querySelector('span')!.textContent =
        (onSide && delta < 0 ? '‹ ' : '') + Math.ceil(dist(p, q)) + ' m' + (onSide && delta >= 0 ? ' ›' : '');
    }
    if (t > this.tick) {
      this.tick = t + 100;
      this.path = q ? (q.x === 52 && q.z === -25.05 && Math.abs(p.x - 52) < 6 ? [p, q] : route(p, q)) : [];
      const len = this.path.reduce((a, v, i) => (i ? a + dist(v, this.path[i - 1]) : 0), 0);
      label($('range'), q ? `${Math.ceil(len)} m  •  GPS` : '');
      this.map(this.radar, p, angle, goal, false);
    }
  }
}
