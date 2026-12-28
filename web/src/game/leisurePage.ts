import { awards, nearby, sports, venues, type Sport } from './recreation';
import type { Journey } from './journey';
import type { Target } from './layout';

export class Settings {
  mirrored = false;
  vibration = true;
  constructor() {
    try {
      this.mirrored = localStorage.getItem('porto-stick') === 'right';
      this.vibration = localStorage.getItem('porto-rumble') !== 'off';
    } catch {}
    this.apply();
  }
  toggle(key: 'mirrored' | 'vibration') {
    this[key] = !this[key];
    this.apply();
    try {
      localStorage.setItem('porto-stick', this.mirrored ? 'right' : 'left');
      localStorage.setItem('porto-rumble', this.vibration ? 'on' : 'off');
    } catch {}
  }
  private apply() {
    document.body.classList.toggle('southpaw', this.mirrored);
  }
}
const tile = (id: Sport) =>
  id === 'fish'
    ? `<svg viewBox="0 0 80 80"><circle fill="#f6cf75" cx="53" cy="24" r="15"/><path fill="#139e9e" d="M0 38Q10 32 20 38T40 38T60 38T80 38V80H0Z"/><path fill="#ffefc5" d="M12 43l12 7q20-18 41 0-18 19-41 5l-12 8 4-10z"/><path d="M24 52l5-7q13-9 30 0" fill="#ffc064"/><circle cx="55" cy="50" r="2.5" fill="#123243"/><path d="M5 69h29m13-2h18M9 25h13" stroke="#a6ece4" stroke-width="2" stroke-linecap="round"/></svg>`
    : `<svg viewBox="0 0 80 80"><g transform="translate(38 42)">${[31, 25, 19, 13, 7].map((v, i) => `<circle r="${v}" fill="${i % 2 ? '#fff0c5' : '#ef714e'}"/>`).join('')}</g><path d="M38 42 66 13" stroke="#102f40" stroke-width="4"/><path d="m54 26 2-12 12-9-2 11 10-1-11 11z" fill="#ffe67c"/></svg>`;
const medal = `<svg viewBox="0 0 44 46" aria-hidden="true"><path d="M7 0h11l6 16-11 2zm30 0H26l-6 16 11 2z" fill="#d86c55"/><circle cx="22" cy="27" r="16" fill="#edac49"/><circle cx="22" cy="26" r="13" fill="#ffdc83"/><path fill="#a45335" d="m22 16 3 7 7 1-5 5 1 7-6-4-6 4 1-7-5-5 7-1z"/></svg>`;
export function leisurePage(s: Journey, p: Target, riding: boolean) {
  const c = s.recreation!,
    r = c.r,
    all = awards(s),
    n = all.filter((m) => m.earned).length;
  return (
    `<div class="awardBand">${medal}<div><small>PORTO LUME</small><b>Achievements</b></div><strong>${n} / ${all.length}</strong></div>
  <div class="playTabs"><button data-do="awards">View awards</button><button data-do="padHelp">Controls</button></div>` +
    sports
      .map((id) => {
        const v = venues[id],
          here = nearby(p) === id,
          free = c.available && !riding;
        return `<section class="sportCard"><div class="sportArt">${tile(id)}</div><div><small>${v.place}</small><b>${v.name}</b><span>${id === 'fish' ? `${r.fish} landed · Best ${(r.grams / 1000).toFixed(2)} kg` : `${r.rounds} rounds · Best ${r.high}/300`}</span></div><p>${id === 'fish' ? 'Cast and watch the float. Hook on the bite. Reel in short bursts before the line snaps.' : 'Stop both guides to throw. Aim for treble 20 or the inner bull. Five darts per round.'}</p><button class="gold" data-do="sport:${id}" ${free ? '' : 'disabled'}>${here ? 'Play here' : 'Set GPS · ' + v.place}</button></section>`;
      })
      .join('') +
    (!c.available || riding
      ? '<p>Finish your current activity, leave your ride or switch to free roam first.</p>'
      : '')
  );
}
export function trophies(s: Journey) {
  const all = awards(s);
  return (
    `<div class="trophyTop">${all.filter((m) => m.earned).length} / ${all.length} earned</div>` +
    all
      .map(
        (m) =>
          `<div class="medalRow ${m.earned ? 'earned' : ''}">${medal}<div><b>${m.name}</b><span>${m.task}</span></div><small>${m.earned ? 'Earned' : m.n + ' / ' + m.total}</small></div>`,
      )
      .join('')
  );
}
export function padPage(settings: Settings, connected: boolean) {
  return `<section class="padIntro"><small>TOUCH &amp; GAMEPAD</small><b>${connected ? 'Controller connected' : 'Press a button to connect'}</b><p>Use a standard Xbox or PlayStation layout on localhost or HTTPS. Release all controls after a menu change.</p></section>
  <button data-do="handed">Touch stick · ${settings.mirrored ? 'Right' : 'Left'} ↔</button>
  <button data-do="buzz">Vibration · ${settings.vibration ? 'On' : 'Off'} (if supported)</button>
  <div class="caseList"><small>CONTROLLER · XBOX / PLAYSTATION</small>${[
    ['Left / right stick', 'Move / look'],
    ['RT / LT · R2 / L2', 'Drive / reverse'],
    ['A / Cross', 'Select · interact'],
    ['B / Circle', 'Sprint · brake · back'],
    ['X / Square', 'Jump · tool · handbrake'],
    ['Y / Triangle', 'Change view'],
    ['LB / RB · L1 / R1', 'Lower / lift · dodge on foot'],
    ['Bumpers in car', 'Horn / lights'],
    ['Up / down', 'Phone / gear or radio'],
    ['Left / right', 'Story / Fleet'],
    ['L3 / R3', 'Centre / look back'],
    ['Menu / Options', 'Pause'],
    ['View / Create', 'Map'],
    ['D-pad in menus', 'Navigate · adjust volume'],
    ['RT / LT armed', 'Attack / aim'],
    ['Left / right armed', 'Reload / guard'],
    ['A or X in activities', 'Cast · reel · throw'],
    ['B or Menu in activities', 'Leave game'],
  ]
    .map(([a, b]) => `<div><span>${a}</span><b>${b}</b></div>`)
    .join(
      '',
    )}</div><p>Keyboard: P phone, Z Story, I Fleet, M map, V view, F/E interact, Esc back. Use Space for fishing and darts. Touch: swipe to look and use the labelled controls.</p>`;
}
