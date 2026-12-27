import type { AfterDark } from './afterDark';
import { openAt, stationNames, weatherLabels, weathers } from './skyState';
import { cash } from './journey';

export const nightTitles = {
  after: 'After Dark',
  clock: 'Clock & weather',
  radio: 'Radio',
  club: 'Club Miraggio',
};
export type NightPage = keyof typeof nightTitles;

const periods = [0, 6, 9, 12, 17.75, 18.75, 19.5, 22];
const genres = ['', 'Pop', 'Mediterranean', 'Synthwave', 'Rock', 'Jazz', 'News'];
const choice = (action: string, label: string, selected: boolean, disabled = false) =>
  `<button data-do="${action}" aria-pressed="${selected}" ${disabled ? 'disabled' : ''}>${label}</button>`;
const group = (label: string, buttons: string[], columns = 3) =>
  `<div class="night-options" style="--cols:${columns}" role="group" aria-label="${label}">${buttons.join('')}</div>`;
const poster = (label: string, title: string, detail: string) =>
  `<section class="app-lead night-poster"><span>${label}</span><b>${title}</b><small>${detail}</small></section>`;
const link = (page: Exclude<NightPage, 'after'>, detail: string, path: string) =>
  `<button data-do="after:${page}" class="night-link"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg><span>${nightTitles[page]}<small>${detail}</small></span><strong aria-hidden="true">›</strong></button>`;
const note = (text: string) => `<p class="app-note">${text}</p>`;

export function nightPhone(page: NightPage, a: AfterDark, metres: number) {
  const { r } = a;
  const status = openAt(a.localHour) ? 'Open now' : 'Closed';
  const sky = poster(`Porto Lume · Day ${r.day}`, `${a.time} · ${a.forecast}`, a.outlook);
  const station = stationNames[r.station];
  const locked = note(
    a.mix
      ? 'Finish the DJ set to change the clock or weather.'
      : 'The race controls the clock and weather until you finish.',
  );
  switch (page) {
    case 'after':
      return (
        sky +
        link(
          'clock',
          `${r.speed ? r.speed + '× speed' : 'Time held'} · ${r.mode === 'auto' ? 'Auto forecast' : weatherLabels[r.mode]}`,
          'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 6v6l4 2',
        ) +
        link(
          'radio',
          r.station ? `${station} · ${a.track}` : 'Off · Choose a station',
          'M3 10v4m4-8v12m5-15v18m5-14v10m4-7v4',
        ) +
        link(
          'club',
          `${status} · 18:00–04:00 · ${metres} m`,
          'M10 17V6l10-3v11M10 17a3.5 3 0 1 1-7 0 3.5 3 0 1 1 7 0M20 14a3.5 3 0 1 1-7 0 3.5 3 0 1 1 7 0',
        ) +
        note('Close the phone to resume the city and hear your station. Press N to return here.')
      );
    case 'clock':
      return (
        sky +
        (a.canSetTime ? '' : locked) +
        '<b>Set local time</b>' +
        group(
          'Set local time',
          periods.map((h) =>
            choice(
              'hour:' + h,
              `${String(Math.floor(h)).padStart(2, '0')}:${String((h % 1) * 60).padStart(2, '0')}`,
              Math.floor(a.localHour * 60) === h * 60,
              !a.canSetTime,
            ),
          ),
          4,
        ) +
        group(
          'Clock speed',
          ([0, 1, 4] as const).map((speed) =>
            choice('speed:' + speed, speed ? speed + '×' : 'Hold', r.speed === speed, !a.canSetTime),
          ),
        ) +
        '<b>Weather</b>' +
        group(
          'Weather',
          [
            choice('weather:auto', 'Auto', r.mode === 'auto', !a.canSetTime),
            ...weathers.map((w) => choice('weather:' + w, weatherLabels[w], r.mode === w, !a.canSetTime)),
          ],
          2,
        ) +
        note('At 1×, one second lasts a city minute. Close the phone to see the weather change.')
      );
    case 'radio': {
      const pct = Math.round(r.volume * 100);
      return (
        poster(
          r.station ? 'Tuned to' : 'Porto Lume',
          r.station ? station : 'Radio off',
          r.station ? a.track : 'Choose a station to listen on foot or in the car.',
        ) +
        (r.station === 6
          ? `<section class="app-panel"><b>Porto News bulletin</b>${note(a.bulletin)}</section>`
          : '') +
        `<div class="night-volume"><label for="radioVolume">Volume</label> <output for="radioVolume">${pct}%</output><input id="radioVolume" type="range" min="0" max="100" value="${pct}"/></div>` +
        group(
          'Stations',
          stationNames.map((name, i) =>
            choice('tune:' + i, name + (i ? `<small>${genres[i]}</small>` : ''), r.station === i),
          ),
          2,
        ) +
        note('Close the phone to listen with game sound on. T cycles stations. Y turns the radio off.')
      );
    }
    case 'club':
      return (
        poster(`${a.time} · ${status}`, 'Miraggio', 'Nightly 18:00–04:00 · Midnight 88 on the floor') +
        `<button data-do="gps:club" class="gold">GPS to Club Miraggio · ${metres} m</button>` +
        (a.canSetTime ? '<button data-do="hour:22" class="mint">Set time to 22:00 tonight</button>' : locked) +
        `<section class="app-panel"><b>DJ booth · West side · Free</b>${note('In free roam, walk to the decks and start a set. Press Space or tap the gold beat button in time with the 120 BPM track to earn cash.')}<b>Bar · East side · €8</b>${note('Order an alcohol-free drink to restore 25 health.')}</section>` +
        `<section class="app-panel"><b>Your performances</b>${note(`${r.sets} sets · Best ${r.best}% · ${cash(r.earnings)} earned`)}</section>`
      );
  }
}
