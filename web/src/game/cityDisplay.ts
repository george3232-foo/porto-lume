import { $ } from './controls';
import { inClub, groove, beatsPerSet, type AfterDark } from './afterDark';
import { stationNames } from './skyState';
import type { Target } from './layout';
import type { Journey } from './journey';
import { clamp } from './spatial';

const symbol = {
  sun: 'M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5M17 12a5 5 0 1 1-10 0a5 5 0 0 1 10 0',
  moon: 'M20 15A9 9 0 0 1 9 3a9.5 9.5 0 1 0 11 12Z',
  cloud: 'M6 17a4 4 0 0 1 0-8a6 6 0 0 1 12 1a3.5 3.5 0 0 1 0 7Z',
  rain: 'M5 14a4 4 0 0 1 1-7a6 6 0 0 1 12 1a3.5 3.5 0 0 1 0 7M8 14l-2 5m7-5-3 7m7-5-2 5',
  storm: 'M6 15a4 4 0 0 1 0-8a6 6 0 0 1 12 1a3.5 3.5 0 0 1 0 7M13 10l-5 6h6l-3 6',
  wind: 'M3 7h11a2.5 2.5 0 1 0-2.5-2.5M2 12h17a2 2 0 1 0-2-2M4 17h10a2.5 2.5 0 1 1-2.5 2.5',
  haze: 'M3 7h9m4 0h4M5 12h15M2 17h5m4 0h9',
};
function label(id: string, text: string) {
  const e = $(id);
  if (e.textContent !== text) e.textContent = text;
}
export function cityDisplay(a: AfterDark, s: Journey, p: Target, muted: boolean) {
  const r = a.r,
    sky = a.c;
  const glyph =
    sky.weather === 'fog' || sky.weather === 'mist'
      ? 'haze'
      : sky.weather === 'cloudy'
        ? 'cloud'
        : sky.weather === 'clear'
          ? sky.night > 0.5
            ? 'moon'
            : 'sun'
          : sky.weather;
  const icon = $('weatherIcon').firstElementChild!;
  if (icon.getAttribute('d') !== symbol[glyph]) icon.setAttribute('d', symbol[glyph]);
  label('civilTime', a.time);
  label('weatherType', a.forecast);
  const playing = sky.open && inClub(p);
  $('frequency').hidden = !playing && !r.station;
  label('frequency', muted ? 'Muted' : playing ? 'Miraggio' : stationNames[r.station]);
  const m = a.mix;
  $('dj').hidden = !m;
  document.body.classList.toggle('mixing', !!m);
  if (!m) return;
  const phase = groove(s.clock, m);
  const target = Math.round(phase);
  const hit = Math.abs(phase - target) < 0.3 && target >= 0 && target < beatsPerSet;
  const score = Math.max(0, Math.round((100 * m.score) / beatsPerSet) - m.penalty);
  const left = clamp(phase + 1, 0, beatsPerSet);
  label('combo', phase < -0.3 ? `Ready · ${Math.ceil(-phase)}` : `${m.grade} · ${m.streak}×`);
  label('mixScore', score + '%');
  label('mixStatus', `${Math.floor(left)} / ${beatsPerSet}`);
  $('tapBeat').classList.toggle('sweet', hit);

  const beats = $('markers').children;
  for (let i = 0; i < beats.length; i++) {
    const chip = beats[i] as HTMLElement;
    const sep = i - phase;
    chip.hidden = Math.abs(sep) > 4.85;
    if (!chip.hidden) chip.style.left = `${50 + sep * 10}%`;
  }
}
