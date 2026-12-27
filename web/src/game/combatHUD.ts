import { Vector3, type PerspectiveCamera } from 'three';
import { $ } from './controls';
import { calls, equipment } from './record';
import { arrestTime, type Law } from './law';
import { dist } from './spatial';
import type { Journey } from './journey';
import type { Target } from './layout';

// Local line art on the same 48 × 28 grid, also legible at phone scale.
const marks = [
  'M11 13V8a3 3 0 0 1 6 0V5a3 3 0 0 1 6 0v2a3 3 0 0 1 6 0v2a3 3 0 0 1 6 0v9l-5 7H17l-7-7a3 3 0 0 1 4-5l4 3h6m-7-9v5m6-6v6m6-4v5',
  'M5 22 37 3l4 6L9 26zM15 16l4 6M19 14l4 6m-12 1 1 2',
  'M7 7h25v9H20l-3 9H9l3-10H7zM28 7V4h4v3m4 2h6m-6 5h6M22 5l-5 7h6l-4 6',
  'M5 7h36v6H23l-3 5h-5l-2 7H5l4-12H5zM9 7V4m6 14 1-5h7m11-6V4h4v3',
  'M2 17 17 9h27v4H24l-4 3h-6L4 23zM23 13v4h13v-4m-18 3v4h3l2-4',
  'M1 10h9l4-3h16v3h10l2 2h5m-6 2H29l-2 2H15l-3-2H8l-7 6Zm16 2-3 7h5l2-7m2 0 2 8 5-1-3-7M14 7V4h9v3',
];
const icon = (i: number) => `<svg viewBox="0 0 48 28" aria-hidden="true"><path d="${marks[i]}"/></svg>`;
const point = new Vector3();
function label(id: string, value: string) {
  const el = $(id);
  if (el.textContent !== value) el.textContent = value;
}
export function wheel(law: Law, select: (slot: number) => void) {
  const r = law.r,
    items = $('wheelItems');
  items.innerHTML =
    equipment
      .map((g, i) => {
        const a = (i * Math.PI) / 3,
          rounds = g.size ? `${r.ammo[i]} / ${r.spare[i]}` : 'Melee';
        return `<button style="left:${50 + 39 * Math.sin(a)}%;top:${50 - 36 * Math.cos(a)}%" aria-pressed="${i === r.slot && law.combat.drawn}"><small>${i + 1}</small>${icon(i)}${g.name}<span>${rounds}</span></button>`;
      })
      .join('') + '<button class="stow"><small>0</small>Holster</button>';
  items.querySelectorAll('button').forEach((b, i) => (b.onclick = () => select(i === 6 ? -1 : i)));
  items.querySelectorAll('button')[r.slot].focus({ preventScroll: true });
}
export function combatHUD(law: Law, story: Journey, p: Target, cam: PerspectiveCamera, onFoot: boolean) {
  const r = law.r,
    c = law.combat,
    i = r.slot,
    g = equipment[i],
    gear = onFoot && law.allowed,
    armed = gear && c.drawn;
  const state = document.body.classList;
  state.toggle('armed', armed);
  state.toggle('wanted', !!story.wanted);
  $('loadout').hidden = !gear;
  $('fight').hidden = $('reticle').hidden = $('equipment').hidden = !armed;
  $('injury').hidden = c.hurt <= 0.07;
  const items: string[] = [];
  if (law.allowed && story.wanted) {
    const phase = r.capture
      ? `Arrest · ${Math.ceil(arrestTime - r.capture)}s`
      : law.visible
        ? 'In sight'
        : `Search · ${Math.max(1, Math.ceil(law.nextStar - r.search))}s`;
    items.push(phase);
  }
  if (p.car && p.car.damage) items.push(p.car.burning ? 'Engine fire' : `Condition ${100 - p.car.damage}%`);
  for (const [j, kind] of calls.entries())
    if (r.calls[j]) items.push(`${['Medic', 'Fire', 'Tow'][j]} · ${law.support.rescue.status(kind)}`);
  $('dispatchInfo').hidden = !items.length;
  label('dispatchInfo', items.join('   /   '));
  $('capture').hidden = !r.capture;
  $('captureBar').style.width = `${(100 * r.capture) / arrestTime}%`;
  if (!armed) return;
  label('tool', g.name);
  label('plate', 'Armour ' + r.armour);
  label(
    'rounds',
    c.reload >= 0 ? 'Reloading' : g.size ? `${r.ammo[i]} / ${r.spare[i]}` : c.block ? 'Guarding' : 'Melee',
  );
  label(
    'stance',
    [c.lock ? 'Lock' : '', c.cover ? 'Cover' : '', c.block ? 'Guard' : ''].filter(Boolean).join(' · '),
  );
  label('strike', i >= 2 ? 'Fire' : 'Strike');
  $('lock').setAttribute('aria-pressed', String(c.lock));
  $('cover').setAttribute('aria-pressed', String(c.cover));
  $<HTMLButtonElement>('reload').disabled = !g.size || r.ammo[i] === g.size || !r.spare[i];
  const aim = $('reticle'),
    target = c.focus;
  let x = 50,
    y = 50,
    tracked = false;
  if (target) {
    point.set(target.x, target.y + 1.32, target.z).project(cam);
    if (point.z > -1 && point.z < 1 && Math.abs(point.x) < 0.97 && Math.abs(point.y) < 0.88) {
      x = (1 + point.x) * 50;
      y = (1 - point.y) * 50;
      tracked = true;
    }
  }
  aim.style.left = `${x}%`;
  aim.style.top = `${y}%`;
  aim.classList.toggle('hit', c.hit > 0);
  aim.classList.toggle('ready', !!target && tracked && dist(target, p) <= g.range);
  $('opponent').hidden = !tracked;
  if (tracked && target) {
    label('opponentName', `${target.role} · ${Math.ceil(dist(target, p))} m`);
    $('opponentHp').style.width = target.hp + '%';
  }
}
