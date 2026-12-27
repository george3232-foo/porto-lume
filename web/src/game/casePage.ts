import type { Journey } from './journey';
import type { Target } from './layout';
import { chapters, choices, factions, fees, lastSteps, racing, resolutions, trust } from './plot';

// The quay and bridge are drawn in the same inks as the waterfront signs.
const skyline = `<svg viewBox="0 0 360 116" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
<defs><linearGradient id="tide" x2="0" y2="1"><stop stop-color="#f58762"/><stop offset=".78" stop-color="#ffcb75"/></linearGradient></defs>
<path fill="url(#tide)" d="M0 0h360v116H0z"/><circle fill="#fff2b4" r="36" cx="270" cy="54"/>
<path fill="#c97559" d="m0 35 50-14 33 29 34-21 70 24 42-9 26 11 61-15 44 8v54H0Z"/>
<path fill="#397381" d="M0 72h42V49h13v-8h14v15h27V38h12v23h66V46h28v18h22V53h19v4h9v14h44V47h9V30l7-7 7 7v16h9v8h32v22H0Z"/>
<path fill="#297180" d="M0 72H360V116H0Z"/><path fill="#ffc268" d="M241 75h61v2h-61zm22 5h42v2h-42zm-4 5h22v2h-22zm-12 5h32v2h-32zm22 5h18v2h-18z"/>
<g fill="#0b293b"><path d="M0 28h35v16h47V30h12v9h23v31h36v16H0ZM109 23h8v51h-8zM91 23l26-10 61 23v4l-62-21-25 9zm77 52h70l-12 9h-46zm14-5h33v5h-33zm20-11h10v11h-10zM326 72h34v14h-44z"/>
<path stroke="#0b293b" stroke-width="1.6" d="M161 31v24M115 18 88 70m26-47 17 56"/><path fill="#ffd678" d="M43 52h6v8h-6zm10 0h6v8h-6zm150 9h7v4h-7z"/></g>
<path d="M0 88q19-4 39 0t38 0t38 0t38 0t38 0t38 0t38 0t38 0t38 0t38 0v30H0Z" fill="#0b293b"/>
<path d="M220 22q8 0 10 5 3-5 10-5m58-9q5 0 7 4 3-4 8-4" stroke="#0b293b" stroke-width="2" fill="none"/></svg>`;
const button = (id: string, label: string, style = '', disabled = false) =>
  `<button data-do="${id}" class="${style}" ${disabled ? 'disabled' : ''}>${label}</button>`;
export function casePage(s: Journey, p: Target, riding: boolean) {
  const c = s.campaign!,
    r = c.r,
    done = c.complete,
    b = done ? null : c.current,
    here = c.canAct(p),
    can = c.canStart && !riding;
  const part = done ? 8 : c.chapter + 1;
  let page = `<div class="casePoster">${skyline}<div><small>${done ? 'THE END' : `CHAPTER 0${part} / 08`}</small><h2>${c.title}</h2><div class="chapterTrack">${lastSteps.map((end, i) => `<i class="${end < r.step ? 'read' : part === i + 1 ? 'next' : ''}"></i>`).join('')}</div></div></div>`;
  if (b) {
    const next = c.goal(p);
    page += `<section class="caseSheet"><small>${here ? 'AT THE SCENE' : s.wanted ? 'POLICE SEARCH' : 'NEXT STOP'} · €${fees[c.chapter]} CHAPTER FEE</small><b>${s.wanted ? 'Lose the patrol before continuing.' : next.task}</b><p>${here || r.step === 0 ? b.line : r.step === 5 ? 'Ninety seconds to drive five gates. Stop at the gold start ring.' : b.mode === 'gate' ? b.line : 'Follow the gold route. Use the action button at the marker to continue.'}</p><strong>${b.speaker}</strong></section>`;
    if (!c.active) {
      page += button('beginCase', r.step ? 'Resume chapter' : 'Start campaign', 'gold', !can);
      if (!can) page += `<div>Finish your current activity or search first.</div>`;
      else if (s.active)
        page += `<div>Starting the case pauses the opening jobs. Resume them from Pause in free roam.</div>`;
    } else {
      if (here) {
        const options = choices(r);
        if (b.puzzle) {
          const dates = ['06:40', '08:15', '13:30', '19:50'];
          page += `<div class="proof"><b>Rebuild the ${r.step === 11 ? 'slip' : 'deed'} · ${c.stamps.length}/${b.puzzle.length}</b><span>Tap the stamps from earliest to latest.</span><div>${b.puzzle.map((v, i) => button('stampCase:' + v, `<strong>${c.stamps.includes(v) ? '✓ ' : ''}${dates[v - 1]}</strong><small>PL • 0${i + 1}</small>`, 'stamp', c.stamps.includes(v))).join('')}</div></div>`;
        } else if (options.length) {
          page += options
            .map((o) =>
              button(
                'pickCase:' + o.id,
                `<b>${o.enabled ? '' : 'Locked · '}${o.label}</b><span>${o.detail}</span>`,
                'caseChoice',
                !o.enabled,
              ),
            )
            .join('');
        } else
          page += button(
            'continueCase',
            r.step === 23 ? 'Sign and see ending' : r.step === 5 ? 'Start · 1:30' : 'Continue →',
            'gold',
          );
      } else page += button('street', 'Back to the street', 'gold');
      page += button(
        'suspendCase',
        racing(r.step) ? 'Suspend · restart race later' : 'Suspend campaign',
        'caseQuiet',
        !!s.wanted,
      );
    }
  } else {
    const out = resolutions[r.verdict];
    page +=
      `<section class="caseSheet"><small>UNDER THE SUN · EPILOGUE</small><p>${out.line}</p><b>+€50 per shift</b><strong>${out.benefit}</strong></section>` +
      button('street', 'Return to free roam', 'gold') +
      button('replayCase', 'Play a new route', '', !can);
  }
  const score = trust(r);
  page += `<div class="caseList"><small>FACTIONS · TRUST</small>${factions.map((name, i) => `<div><span>${i === r.crew ? '◆ ' : ''}${name}</span><b class="${score[i] < 0 ? 'minus' : ''}">${score[i] > 0 ? '+' : ''}${score[i]}</b></div>`).join('')}</div>`;
  page += `<div class="caseList"><small>CHAPTERS</small>${chapters.map((name, i) => `<div><span>0${i + 1} &nbsp; ${name}</span><b>${r.step > lastSteps[i] ? '✓' : i === c.chapter ? '●' : '–'}</b></div>`).join('')}</div>`;
  page += `<div class="caseList"><small>ENDING ARCHIVE</small>${resolutions.map((o, i) => `<div><span>${r.endings & (1 << i) ? o.title : 'Undiscovered'}</span><b>${i === r.mandate ? 'In effect' : r.endings & (1 << i) ? '✓' : '–'}</b></div>`).join('')}</div>`;
  return page;
}
