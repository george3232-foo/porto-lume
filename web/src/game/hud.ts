import './countryMap.css';
import { berthAt, gateRoute, fleetTime } from './operators';
import { dutyInstruction } from './fleetPanel';
import { sails, tugBerth } from './seaTraffic';
import { faro } from './nightIsland';
import { berths } from './fleetTypes';
import { roadGrade } from './driver';
import { countryStops, inCountry } from './country';
import { countryBase, countryLabels, type Badge } from './countryMap';
import * as T from 'three';
import { platformPoint, platforms, platformIndex, routeName } from './services';
import { $ } from './controls';
import { clamp, dist, turnBy, StreetsWorld } from './spatial';
import { blocks, highway } from './region';
import { approaches, inside, locations, serviceAt } from './venues';
import { destinations, placeName, roads, route, snap, stops } from './navigation';
import { cash, Journey, type Card, type Goal } from './journey';
import { PLACES, type Spot, type Target } from './layout';
import type { Law } from './law';
import type { UnitKind } from './responseTypes';
import { calls } from './record';
import { assignments, clinic, desk } from './incidents';

const gold = '#ffca5a',
  mint = '#66e4d6',
  paper = '#fff0cf',
  ink = '#0b2636';
const blue = '#71c8ff',
  danger = '#ff7966';
const beacons: Record<UnitKind, [string, string]> = {
  patrol: [blue, '!'],
  tactical: ['#a1aaff', 'T'],
  barrier: [blue, '×'],
  helicopter: ['#c0e8ff', 'H'],
  coastguard: ['#73eaff', 'C'],
  ambulance: [mint, '+'],
  fire: [danger, 'F'],
  tow: ['#ffad51', 'T'],
};
const landmarks = [...destinations, ...countryStops];
const facilities = [
  { p: clinic, name: 'Clinic', symbol: '+', color: mint },
  { p: desk, name: 'Police desk', symbol: 'P', color: blue },
];
function facilityAt(point: Spot | null) {
  return point && facilities.find((f) => dist(point, f.p) < 0.1);
}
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
// Cache once at 1.5 pixels/metre (3840 px wide). All maps and the rotating dial
// sample this same drawing, including the taper on each carriageway.
const bounds = { left: -1280, top: -852, width: 2560, height: 1024 };
function baseMap(w: StreetsWorld) {
  const b = document.createElement('canvas');
  b.width = bounds.width * 1.5;
  b.height = bounds.height * 1.5;
  const c = b.getContext('2d')!;
  c.scale(1.5, 1.5);
  c.translate(-bounds.left, -bounds.top);
  const patch = (color: string, x: number, z: number, width: number, height: number) => {
    c.fillStyle = color;
    c.fillRect(x, z, width, height);
  };
  patch('#154d62', bounds.left, bounds.top, bounds.width, bounds.height);
  for (let i = 0; i < 75; i++)
    patch('#226179', ((i * 127) % 800) - 406, 22 + ((i * 31) % 104), 8 + (i % 17), 1.4);
  patch('#203e40', bounds.left, bounds.top, bounds.width, 672);
  countryBase(c);
  patch('#316453', -336, -710, 672, 112);
  for (let i = 0; i < 230; i++) {
    c.beginPath();
    c.arc(((i * 157) % 654) - 327, -699 + ((i * 47) % 93), 3 + (i % 7), 0, Math.PI * 2);
    c.fillStyle = i % 3 ? '#38745e' : '#285844';
    c.fill();
  }
  patch('#2a4858', -150, -196, 300, 213);
  patch('#145263', -10, 10.7, 21, 8);
  for (const x of [-110, 110]) patch('#887b67', x - 20, 17, 40, 28);
  patch('#305857', -336, -610, 672, 170);
  patch('#224662', -336, -440, 672, 140);
  patch('#53474a', -336, -300, 672, 104);
  patch('#2b464f', -336, -196, 672, 16);
  for (const b of blocks) {
    patch(
      b.j < 2 ? '#72564f' : b.j < 4 ? '#335873' : '#396c60',
      b.x - b.w / 2 + 7,
      b.z - b.d / 2 + 7,
      b.w - 14,
      b.d - 14,
    );
  }
  for (const a of w.solids)
    if (a.hi > 1.9 && a.lo < 1 && (a.right - a.left) * (a.far - a.near) > 6 && a.far - a.near < 100)
      patch('#e7f5ed21', a.left, a.near, a.right - a.left, a.far - a.near);
  c.lineCap = 'round';
  for (const s of roads)
    if (s[0].z >= -598 && s[1].z >= -598) {
      const rural = Math.max(Math.abs(s[0].x), Math.abs(s[1].x)) > 336;
      const dirt = s[0].x === s[1].x && (s[0].x === -556 || s[0].x === 564);
      stroke(
        c,
        s,
        dirt ? '#f4ca8e' : rural ? '#d4e4d5' : '#83a2ac',
        dirt ? 6 : rural ? 10 : s[0].x === 4.93 && s[1].x === 4.93 ? 5 : 8,
      );
    }
  for (const [width, tint] of [
    [12, ink],
    [8, '#ffad79'],
    [4, '#98594c'],
  ] as const)
    for (const s of highway) stroke(c, s, tint, width);
  c.setLineDash([1.5, 1]);
  stroke(
    c,
    [
      { x: -151, z: -14.98 },
      { x: 151, z: -14.98 },
    ],
    '#a3a5a5',
    0.8,
  );
  return b;
}
function itinerary(p: Spot, q: Spot) {
  const id = berthAt(q);
  if (id) return gateRoute(p, id);
  const from = 'y' in p && typeof p.y === 'number' && p.y > 2 ? undefined : inside(p),
    to = serviceAt(q);
  if (from && from === to) return [p, q];
  if (from || to) {
    const a = from ? { x: locations[from].x, z: approaches[from] } : p;
    const b = to ? { x: locations[to].x, z: approaches[to] } : q;
    if (to && Math.abs(p.x - b.x) < 3 && p.z <= b.z + 4 && p.z >= locations[to].z) return [p, q];
    const roadPath = route(a, b);
    return [...(from ? [p, locations[from]] : []), ...roadPath, ...(to ? [locations[to], q] : [])];
  }
  return q.x === 52 && q.z === -25.05 && p.z > -36 && Math.abs(p.x - 52) < 6 ? [p, q] : route(p, q);
}
// Ignore the short lateral approach to the centreline and the small
// per-chord changes of heading on the A1. Headings increase clockwise.
function guidance(path: Spot[], yaw: number) {
  let distance = 0,
    turn = '',
    heading: number | undefined;
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1],
      b = path[i],
      length = dist(a, b);
    if (length > 0.2 && i > 1 && i < path.length - 1) {
      const angle = Math.atan2(b.x - a.x, a.z - b.z);
      const delta = turnBy(angle - (heading ?? yaw));
      if (!turn && heading === undefined && Math.abs(delta) > 2.55 && a.z >= -598 && length > 5) turn = '↶';
      if (!turn && heading !== undefined && Math.abs(delta) > 0.85)
        turn = `${delta > 0 ? '→' : '←'} ${Math.ceil(distance)} m`;
      heading = angle;
    }
    distance += length;
  }
  return `${turn || 'GPS'} · ${Math.ceil(distance)} m`;
}
export class HUD {
  private base: HTMLCanvasElement;
  private tick = 0;
  private hideAt = 0;
  private oldDrive = false;
  private transit = false;
  private local = false;
  private region = false;
  private opening = false;
  private get regional() {
    return this.region && !this.transit;
  }
  private chartZ = -340;
  private chartWidth = 780;
  private get city() {
    return !this.transit && !this.local && !this.region;
  }
  private districtLabels: Badge[] = [];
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
    private law: Law,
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
    for (const [id, places] of [
      ['destinations', destinations],
      ['countryStops', countryStops],
    ] as const)
      for (const [i, d] of places.entries()) {
        const btn = document.createElement('button');
        if (id === 'destinations') btn.dataset.destination = String(i);
        else {
          btn.dataset.country = String(i);
          btn.setAttribute('aria-keyshortcuts', String(i + 1));
        }
        btn.style.setProperty('--accent', d.color);
        btn.innerHTML = `<b>${i + 1}</b><span><small>${d.district}</small>${d.name}</span>`;
        btn.onclick = () => this.select(d.p);
        $(id).append(btn);
      }
    $('region').onclick = () => {
      this.region = !this.region;
      this.local = false;
      this.onChange();
    };
    $('region').setAttribute('aria-keyshortcuts', 'R');
    window.addEventListener('keydown', (e) => {
      if ($('atlas').hidden || e.repeat || e.ctrlKey || e.altKey || e.metaKey || this.transit) return;
      if (e.code === 'KeyR') $('region').click();
      else if (this.regional && /^[1-4]$/.test(e.key)) this.select(countryStops[Number(e.key) - 1].p);
    });
    $('waterfront').onclick = () => {
      this.local = !this.local;
      this.onChange();
    };
    this.chart.addEventListener('pointerdown', (e) => {
      if (this.routeLocked()) return;
      const b = this.chart.getBoundingClientRect(),
        s = b.width / this.chartWidth;
      const pos = {
        x: (e.clientX - b.left - b.width * 0.5) / s,
        z: (e.clientY - b.top - b.height * 0.5) / s + this.chartZ,
      };
      const x = ((e.clientX - b.left) * this.chart.width) / b.width;
      const z = ((e.clientY - b.top) * this.chart.height) / b.height;
      const inside = (box: { x: number; z: number; w: number; h: number }) =>
        Math.abs(x - box.x) < box.w && Math.abs(z - box.z) < box.h;
      if (this.regional) {
        const badge = this.districtLabels.find(inside);
        const nearest = countryStops.find((d) => dist(pos, d.p) * s < 18);
        story.manual = { ...(badge ? countryStops[badge.index].p : (nearest?.p ?? snap(pos).q)) };
      } else if (this.transit) {
        // The two Centrale platforms are only eleven metres apart. Their
        // labels are additional, deliberately separated touch targets.
        const hit = this.stopLabels.findIndex(inside);
        if (hit >= 0) story.manual = platformPoint(hit);
        else {
          const nearest = platforms
            .map((_, i) => platformPoint(i))
            .sort((a, b) => dist(pos, a) - dist(pos, b))[0];
          if (dist(pos, nearest) > Math.max(12, 18 / s)) return;
          story.manual = nearest;
        }
      } else {
        const nearest = this.city ? destinations.find((d) => dist(pos, d.p) * s < 15) : undefined;
        const badge = this.city ? this.districtLabels.find(inside) : undefined;
        const facility = facilities.find((f) => {
          const pin = !this.city && f.p === desk ? PLACES.police : f.p;
          return dist(pos, pin) * s < (this.city ? 12 : 8);
        });
        story.manual = nearest?.p ?? (badge ? destinations[badge.index].p : (facility?.p ?? snap(pos).q));
      }
      this.onChange();
    });
    $('transit').onclick = () => {
      this.transit = !this.transit;
      this.onChange();
    };
    $('clear').onclick = () => {
      if (this.routeLocked()) return;
      story.manual = null;
      this.onChange();
    };
  }
  private routeLocked() {
    if (this.story.allowToggle) return false;
    label(
      $('maptip'),
      this.story.wanted
        ? 'Lose the police before changing routes.'
        : this.story.daily.shift
          ? 'Finish or cancel your shift in Jobs.'
          : this.law.r.active
            ? 'Finish or cancel the incident first.'
            : this.story.outing?.r.active
              ? 'Choose your next stop in Outings.'
              : this.story.campaign?.active
                ? 'Suspend the route in Story to set a waypoint.'
                : 'Complete the current run before changing routes.',
    );
    return true;
  }
  private select(p: Spot) {
    if (this.routeLocked()) return;
    this.story.manual = { ...p };
    this.onChange();
  }
  onChange = () => {};
  private fighting = false;
  private free = false;
  hints(car: boolean) {
    this.fighting = this.law.combat.drawn;
    this.free = this.law.allowed;
    const controls = car
      ? ['WASD|Drive', 'Space|Brake', 'L|Lights', 'M|Map', 'P|Phone']
      : this.fighting
        ? ['J|Attack', 'K|Lock', 'G|Guard', 'Q|Dodge', 'Tab|Gear', '0|Stow']
        : ['WASD|Move', 'Shift|Run', this.free ? 'Tab|Gear' : 'Space|Jump', 'M|Map', 'P|Phone'];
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
    const duty = this.story.operators?.active?.id;
    const span =
      duty === 'plane' || duty === 'heli'
        ? 450
        : duty === 'rail' || duty === 'tug'
          ? 162
          : duty
            ? 45
            : p.car
              ? 141
              : 86;
    const s = c.width / (wide ? this.chartWidth : span),
      a = wide ? 0 : angle,
      origin = wide ? { x: 0, z: this.chartZ } : p;
    const point = (q: Spot) => {
      const r = at(q, origin, a);
      return { x: r.x * s + m, z: r.z * s + n };
    };
    ctx.fillStyle = duty ? '#154d62' : ink;
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.save();
    ctx.translate(m, n);
    ctx.rotate(-a);
    ctx.scale(s, s);
    ctx.translate(-origin.x, -origin.z);
    ctx.drawImage(this.base, bounds.left, bounds.top, bounds.width, bounds.height);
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
    const law = this.law,
      r = law.r,
      streets = !wide || !this.transit;
    const overview = wide && this.regional;
    const pixels = wide ? c.width / c.clientWidth : 1;
    const size = wide && this.city ? clamp((8 * c.width) / c.clientWidth, 17, 28) : 16;
    const ring = (q: Spot, radius: number, color: string, shade = false) => {
      const pos = point(q);
      ctx.beginPath();
      ctx.arc(pos.x, pos.z, radius, 0, 2 * Math.PI);
      if (shade) {
        ctx.fillStyle = color + '24';
        ctx.fill();
      }
      ctx.strokeStyle = ink;
      ctx.lineWidth = 7;
      ctx.stroke();
      ctx.strokeStyle = color;
      ctx.lineWidth = 4;
      ctx.stroke();
    };
    if (duty === 'tug' || duty === 'heli') {
      for (const q of sails) mark(q, wide ? 3 : 6, paper);
      mark(faro, wide ? 8 : 11, danger, 'L');
      mark(tugBerth, wide ? 9 : 11, mint, 'M');
    }
    const lastSeen = streets && this.story.wanted && !law.visible && r.known;
    if (lastSeen && law.radius > 0) ring(lastSeen, law.radius * s, blue, true);
    if (goal.point) {
      const line = (duty ? [p, goal.point] : wide ? itinerary(p, goal.point) : this.path).map(point);
      const weight = overview ? Math.max(7, pixels * 2.8) : 7;
      stroke(ctx, line, '#402b2b', weight * 1.7);
      stroke(ctx, line, gold, weight);
    }
    if (overview) {
      this.districtLabels = countryLabels(ctx, point, pixels);
    } else if (wide && this.city) {
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#c1dedc';
      // Keep type on the blocks, away from the numbered pins on the road.
      const size = clamp((10.5 * c.width) / c.clientWidth, 23, 36);
      ctx.font = `700 ${size}px Outfit`;
      ctx.strokeStyle = '#0b2636d9';
      ctx.lineWidth = 6;
      this.districtLabels.length = 0;
      for (const [x, z, name, index] of [
        [-186, -639, 'GREEN BELT', -1],
        [176, -640, 'A1', 0],
        [0, -559, 'SAN MARCO', 1],
        [0, -335, 'DISTRETTO FINANZIARIO', 2],
        [167, -224, 'CENTRO STORICO', 3],
        [0, 31, 'P O R T O   L U M E', -1],
      ] as const) {
        const a = point({ x, z });

        if (index >= 0)
          this.districtLabels.push({ ...a, w: ctx.measureText(name).width / 2 + 6, h: size * 0.65, index });
        ctx.strokeText(name, a.x, a.z);
        ctx.fillText(name, a.x, a.z);
      }
    } else if (wide && !this.transit) {
      ctx.font = '600 23px Outfit';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#d2e0df';
      for (const [x, z, name] of [
        [-56, -119, 'VIA SAN MARCO'],
        [56, -119, 'VIA MONTE ALTO'],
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
    } else if (!overview) {
      if (!wide || !this.city) for (const t of stops) mark(t.p, wide ? 17 : 15, paper, t.id);
      for (const f of facilities) {
        // Waterfront already has a P pin on the forecourt.
        if (f.p === desk && (!wide || !this.city)) continue;
        mark(f.p, size, f.color, f.symbol);
      }
      for (const c of law.cars) {
        if (c === p.car) continue;
        if (r.held.includes(c.id)) {
          if (wide && this.city) ring(c, size + 6, danger);
          else mark(c, size, danger, '×');
        } else if (!wide || !this.city)
          mark(c, wide ? 14 : 11, mint, c.id === 0 ? 'R' : c.id === 8 ? 'S' : 'T');
      }
      if (!wide)
        for (const [i, s] of platforms.entries())
          mark(platformPoint(i), 13, s.line === '03' ? coral : teal, s.line === '03' ? 'T' : 'B');
    }
    for (const q of this.w.traffic) {
      if (q.police) continue; // Primary patrol is already in law.units.
      if (q.length > 6 && (this.transit || !wide)) mark(q, wide ? 15 : 8, teal, wide ? 'B' : '');
      else if (!wide) mark(q, 3, '#ffeed0');
    }
    if (this.transit || !wide) mark(this.w.tram, wide ? 15 : 8, coral, wide ? 'T' : '');
    if (streets) {
      if (lastSeen) mark(lastSeen, size, blue, '?');
      // Hollow rings stay at the dispatch coordinates as crews travel.
      for (const [i, target] of r.calls.entries()) if (target) ring(target, size + 11, beacons[calls[i]][0]);
      for (const unit of law.units) {
        if (!unit.active) continue;
        const [color, symbol] = beacons[unit.kind];
        mark(unit, size, color, symbol);
      }
      for (const officer of law.combat.officers)
        if (officer.hp > 0 && dist(p, officer) < 75) mark(officer, 8, blue);
      for (const rival of law.combat.rivals) if (rival.hp > 0) mark(rival, 10, danger);
      if (!wide)
        for (const crew of law.support.people)
          if (law.support.team.includes(crew))
            mark(crew, 7, crew.role === 'medic' ? mint : crew.role === 'firefighter' ? danger : gold);
    }
    if (goal.point) {
      if (streets && r.active) ring(goal.point, size + 5, gold);
      else mark(goal.point, wide ? 15 : 13, gold, '•');
    }
    if (wide && this.city) {
      const radius = clamp((11 * c.width) / c.clientWidth, 20, 39);
      for (const [i, d] of destinations.entries())
        mark(d.p, radius, goal.point && dist(goal.point, d.p) < 0.1 ? gold : d.color, String(i + 1));
    }
    if (overview || !wide)
      for (const [i, d] of countryStops.entries()) {
        const selected = goal.point && dist(goal.point, d.p) < 0.1;
        if (!wide && selected) continue;
        mark(d.p, overview ? clamp(pixels * 11, 21, 66) : 15, selected ? gold : d.color, String(i + 1));
      }
    const arrow = point(p);
    ctx.save();
    ctx.translate(arrow.x, arrow.z);
    ctx.rotate(p.yaw - a);
    if (overview) {
      const k = clamp(pixels * 0.56, 1.2, 3.3);
      ctx.scale(k, k);
    } else if (wide && this.city) {
      const factor = clamp((8 * c.width) / c.clientWidth / 15, 1.15, 2);
      ctx.scale(factor, factor);
    }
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
    const north = overview ? clamp(10 * pixels, 26, 53) : 26;
    ctx.font = `700 ${north}px Outfit`;
    ctx.textBaseline = 'middle';
    ctx.fillText('N', wide ? c.width - (north + 5) : m - 164 * Math.sin(a), wide ? 31 : n - 164 * Math.cos(a));
  }
  chartDraw(p: Target) {
    const duty = this.story.operators?.active;
    const airborne = duty?.id === 'plane' || duty?.id === 'heli';
    if (this.opening) {
      this.opening = false;
      const goal = this.story.goal(p).point;
      if (airborne || inCountry(p.x, p.z) || (goal && inCountry(goal.x, goal.z))) {
        this.region = true;
        this.local = this.transit = false;
      }
    }
    const regional = this.regional;
    this.chartWidth = regional ? (airborne ? 2760 : 2560) : this.city ? 780 : 320;
    $('atlas').classList.toggle('regional', regional);
    $('countryStops').hidden = !regional;
    $('region').hidden = this.transit;
    $('region').setAttribute('aria-pressed', String(regional));
    label($('region'), regional ? 'City' : 'Region');
    $('transit').setAttribute('aria-pressed', String(this.transit));
    label($('transit'), this.transit ? 'Streets' : 'Transit');
    label($('mapname'), this.transit ? 'Transit' : regional ? 'Regional map' : 'Street map');
    $('linekey').hidden = !this.transit;
    $('linekey').querySelector('strong')!.textContent = this.story.daily.pass ? 'Porto Pass' : '€2 per ride';
    this.chartZ =
      airborne && regional
        ? -91
        : duty && this.city
          ? -186
          : regional || this.city
            ? -340
            : this.transit
              ? -48
              : -87;
    $('atlas').classList.toggle('coast', this.transit);
    $('atlas').classList.toggle('city', this.city);
    $('destinations').hidden = !this.city;
    $('legend').hidden = this.transit || this.city || regional;
    $('waterfront').hidden = this.transit || regional;
    label($('waterfront'), this.city ? 'Waterfront' : 'Whole city');
    const width = regional ? 2000 : 1100;
    if (this.chart.width !== width) this.chart.width = width;
    this.chart.setAttribute(
      'aria-label',
      regional ? 'Regional map and waypoint selector' : 'City map and waypoint selector',
    );
    const height = regional ? 800 : this.city ? 1100 : this.transit ? 620 : 885;
    if (this.chart.height !== height) this.chart.height = height;
    this.map(this.chart, p, 0, this.story.goal(p), true);
    const selected = this.story.outing?.r;
    const touring = selected?.active && !this.story.wanted;
    const manual = touring ? countryStops[selected.selected].p : this.story.manual;
    if (duty) {
      label($('maptip'), duty.status().task);
      return;
    }
    const mooring = berthAt(manual);
    if (mooring) {
      label($('maptip'), berths[mooring].name + ' · ' + berths[mooring].place);
      return;
    }
    const district = destinations.findIndex((d) => manual && dist(manual, d.p) < 0.1);
    for (const [i, b] of Array.from($('destinations').children).entries())
      b.setAttribute('aria-pressed', String(i === district));
    const country = countryStops.findIndex((d) => manual && dist(d.p, manual) < 0.1);
    for (const [i, b] of Array.from($('countryStops').children).entries())
      b.setAttribute('aria-pressed', String(i === country));
    if (country >= 0 && manual) {
      const metres = itinerary(p, manual).reduce(
        (sum, a, i, path) => (i ? sum + dist(a, path[i - 1]) : sum),
        0,
      );
      label(
        $('maptip'),
        `${countryStops[country].name} · ${Math.ceil(metres)} m${touring ? ' · Outings' : ''}`,
      );
      return;
    }
    const stop = platforms[platformIndex(manual)],
      facility = facilityAt(manual);
    label(
      $('maptip'),
      facility
        ? facility.name
        : stop
          ? `${routeName(stop.line)} · ${stop.name}`
          : district >= 0
            ? destinations[district].name
            : manual
              ? 'Waypoint set. Tap to move it.'
              : this.transit
                ? 'Select a stop for directions.'
                : this.law.r.held.length
                  ? 'Impounded · Tap P for release.'
                  : 'Tap a street or destination.',
    );
  }
  marker(goal: Goal) {
    const q = goal.point,
      show = !!q && this.visible && !this.story.operators?.active;
    const gate =
      this.story.sprint ||
      (this.story.campaign?.active && this.story.campaign.current.mode === 'gate' && goal.radius === 8);
    this.gate.visible = show && !!gate;
    this.ring.visible = show && !gate;
    if (q && show) {
      const y = this.w.height(q.x, q.z, serviceAt(q) ? 0 : 5) + 0.048;
      this.ring.position.set(q.x, y, q.z);
      this.ring.rotation.set(-Math.PI / 2, 0, roadGrade(q.x, q.z), 'ZXY');
      if (goal.kerbDepth) this.ring.scale.set(goal.radius, goal.kerbDepth, 1);
      else this.ring.scale.setScalar(clamp(goal.radius * 0.52, 0.85, 3.3));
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
    this.opening = !on;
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
    if (!!car !== this.oldDrive || this.fighting !== this.law.combat.drawn || this.free !== this.law.allowed)
      this.hints(!!car);
    document.body.classList.toggle('riding', aboard);
    const incident = this.law.r.active;
    label(
      $('chapter'),
      serviceTitle || (incident ? assignments[incident].name : s.wanted ? 'Police pursuit' : s.name),
    );
    const ops = s.operators;
    label($('timer'), ops?.active ? fleetTime(Math.floor(ops.elapsed * 10)) : s.timer);
    const landmark =
      s.manual && goal.point === s.manual ? landmarks.find((d) => dist(d.p, s.manual!) < 0.1) : undefined;
    const facility = goal.point === s.manual ? facilityAt(s.manual) : null;
    label(
      $('direction'),
      facility
        ? facility.name + ' · Approach on foot'
        : landmark
          ? `${landmark.district} · ${landmark.name}`
          : ops?.active
            ? dutyInstruction(ops.active)
            : goal.task,
    );
    label($('money'), cash(s.money));
    label($('stars'), '★'.repeat(s.wanted));
    $('hp').style.width = s.health + '%';
    const venue = p.y < 2 && inside(p);
    label($('area'), venue ? locations[venue].name : placeName(p.x, p.z));
    $('tach').hidden = !car;
    if (car) {
      label($('carname'), car.name + (car.lights ? ' · ☼' : ''));
      label($('kmh'), (car.speed < -0.25 ? 'R ' : '') + Math.round(3.6 * Math.abs(car.speed)));
    }
    $('use').hidden = !prompt;
    if (prompt) label($('use'), (document.body.classList.contains('touch') ? '' : 'F  ·  ') + prompt);
    const q = ops?.active ? null : goal.point;
    const marker = $('pin');
    marker.hidden = !q;
    if (q) {
      this.pin.set(q.x, this.w.height(q.x, q.z, serviceAt(q) ? 0 : 5) + 2.38, q.z).project(cam);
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
      this.path = q ? itinerary(p, q) : [];
      label($('range'), q ? guidance(this.path, p.yaw) : '');
      this.map(this.radar, p, angle, goal, false);
    }
  }
}
