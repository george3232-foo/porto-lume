import { leisurePage, padPage, trophies, type Settings } from './leisurePage';
import { sports, nearby, type Sport } from './recreation';
import { casePage } from './casePage';
import './phone.css';
import { fleetPage } from './fleetPanel';
import { duties, type Duty } from './fleetTypes';
import { countryStops } from './country';
import type { Outing } from './outing';
import type { AfterDark } from './afterDark';
import { club, type Weather } from './skyState';
import { nightPhone, nightTitles, type NightPage } from './nightPhone';
import { Album } from './album';
import { apps, coast, icon, type App } from './apps';
import { $ } from './controls';
import { cash, type Journey } from './journey';
import { type Save, type Saves, MAX_BACKUP_BYTES } from './save';
import { offers } from './work';
import { atCounter, counter, locations, venues, type Venue } from './venues';
import {
  bagLimit,
  buyMeal,
  buyOnce,
  coats,
  dress,
  eat,
  meals,
  passPrice,
  transfer,
  villaPrice,
  type Meal,
} from './daily';
import { placeName } from './navigation';
import { PLACES, type Target } from './layout';

import type { Law } from './law';
import { calls, equipment, type Assignment } from './record';
import { assignments, clinic, desk, garage, incidentGoal } from './incidents';
import { repairCost } from './support';
import { dist } from './spatial';

const landmarks = [
  [
    'Follow the forest trail to the waterfall overlook.',
    'M7 3l-5 9h3l-3 5h10l-3-5h3zM7 17v4m7-14h4v10m-4-6v6m-2 4q2-2 5 0t5 0',
  ],
  ['Climb the switchbacks to the summit terrace.', 'M2 20L12 4l10 16zM8 11l4 2 4-2'],
  [
    'Turn off the farm track for the produce stall.',
    'M12 21V8M12 17C5 17 3 14 3 9q9 0 9 8Zm0-5q0-9 9-9 0 9-9 9Z',
  ],
  [
    'Walk through the south doors into departures.',
    'M10 9V5q2-6 4 0v4l8 5v2l-8-2v4l3 2v2l-5-1-5 1v-2l3-2v-4l-8 2v-2z',
  ],
];
const outingTime = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;
const destinations = { clinic, desk, garage, club };
const dispatchTitles = {
  dispatch: 'Dispatch',
  incidents: 'City incidents',
  services: 'Emergency services',
  fleet: 'Vehicles & GPS',
  gear: 'Gear & controls',
};
type DispatchPage = keyof typeof dispatchTitles;
interface Bridge {
  settings: Settings;
  playSport(): boolean;
  connected(): boolean;
  outing: Outing;
  after: AfterDark;
  law: Law;
  story: Journey;
  saves: Saves;
  play(): void;
  map(): void;
  target(): Target;
  checkpoint(): Save | undefined;
  save(): boolean;
  load(slot: Save): void;
  riding(): boolean;
  capture(): HTMLCanvasElement;
}
type Screen =
  | 'awards'
  | 'padHelp'
  | 'leisure'
  | 'case'
  | 'operators'
  | 'outings'
  | 'home'
  | 'counter'
  | 'confirm'
  | DispatchPage
  | NightPage
  | App;
const page = $('apps');
const card = (title: string, description = '', badge = '') =>
  `<div class="app-row"><div><b>${title}</b>${description ? `<small>${description}</small>` : ''}</div>${badge ? `<strong>${badge}</strong>` : ''}</div>`;
const btn = (action: string, label: string, style = '') =>
  `<button data-do="${action}" class="${style}">${label}</button>`;
const item = (action: string, title: string, detail: string, badge = '›') =>
  `<button data-do="${action}">${card(title, detail, badge)}</button>`;
const lead = (kicker: string, main: string, sub = '') =>
  `<section class="app-lead"><span>${kicker}</span><b>${main}</b>${sub ? `<small>${sub}</small>` : ''}</section>`;
const split = (...actions: string[]) => `<div class="app-split">${actions.join('')}</div>`;
const note = (content: string) => `<p class="app-note">${content}</p>`;
const color = (n: number) => '#' + n.toString(16).padStart(6, '0');
const summary = (s: Save) =>
  `${s.story.chapter}/5 jobs · ${cash(s.story.money)} · ${new Date(s.saved).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}`;
const openLabel: Record<Venue, string> = {
  bakery: 'Takeaway · Lemon buns',
  tailor: 'Buy and wear jackets',
  pizza: 'Takeaway · Pizza slices',
  bank: 'Banking and transfers',
  books: 'Lifetime Porto Pass',
  villa: 'House viewing and purchase',
};
const tips = [
  ['Sofia', 'Look for the striped awning at Casa Limone. The bakery is downstairs, your room is upstairs.'],
  ['Vela', 'The red R:TN is parked by Via Marina. I’ll meet you in the garage.'],
  ['Levante', 'The parcel is in the Relay. Bring it over to the pumps before heading on.'],
  ['Alba', 'I hear there’s a time trial tonight. Try the Riva if you like tight turns.'],
  ['Alba', 'If the patrol spots you, get out of sight. I’ll be on the pier.'],
  ['Alba', 'You pulled it off. I’ve sent word around the city. Check Jobs for paid work.'],
];

export class Phone {
  private album: Album;
  private screen: Screen = 'home';
  private shop?: Venue;
  private pending?: { back: Screen; run: () => void };
  private readId = 0;
  constructor(private bridge: Bridge) {
    this.album = new Album(bridge.capture, () => {
      const p = bridge.target(),
        v = atCounter(p);
      return v ? locations[v].name : placeName(p.x, p.z);
    });
    $('pClose').onclick = () => bridge.play();
    $('pLeisure').onclick = () => this.render('leisure');
    $('pStory').onclick = () => this.openStory();
    $('pHome').onclick = () => this.render('home');
    $('pBack').onclick = () => this.back();
    $('handset').onclick = (e) => {
      if (e.target === $('handset')) bridge.play();
    };
    page.addEventListener('input', (e) => {
      const input = e.target;
      if (input instanceof HTMLInputElement && input.id === 'radioVolume') {
        bridge.after.setVolume(input.valueAsNumber / 100);
        page.querySelector('output')!.value = input.value + '%';
      }
    });
    page.addEventListener('click', (e) => {
      const el = (e.target as Element).closest<HTMLButtonElement>('[data-do]');
      if (el && page.contains(el)) this.action(el.dataset.do!);
    });
    $('handset').addEventListener('keydown', (e) => {
      if (e.code !== 'Tab') return;
      const options = Array.from(
        $('device').querySelectorAll<HTMLElement>('button:enabled,input:not([hidden])'),
      ).filter((node) => node.offsetWidth);
      const i = options.indexOf(document.activeElement as HTMLElement);
      if (i < 0 || (e.shiftKey ? i === 0 : i === options.length - 1)) {
        e.preventDefault();
        options[e.shiftKey ? options.length - 1 : 0]?.focus();
      }
    });
  }
  open(shop?: Venue) {
    this.shop = shop;
    this.render(shop ? 'counter' : 'home');
  }
  private selectedDuty: Duty | null = null;
  openStory() {
    this.shop = undefined;
    this.render('case');
  }
  openFleet() {
    this.shop = undefined;
    this.selectedDuty = this.bridge.story.operators?.active?.id ?? null;
    this.render('operators');
  }
  openOutings(): void {
    this.shop = undefined;
    this.render('outings');
  }
  openAfterDark(): void {
    this.shop = undefined;
    this.render('after');
  }
  back() {
    if (this.bridge.story.operators?.active) {
      this.bridge.play();
      return;
    }
    if (this.screen === 'operators' && this.selectedDuty) {
      this.openFleet();
      return;
    }
    if (this.pending) {
      this.render(this.pending.back);
      return;
    }
    if (this.screen === 'awards' || this.screen === 'padHelp') {
      this.render('leisure');
      return;
    }
    if (this.screen === 'home' || this.screen === 'counter') this.bridge.play();
    else if (this.screen in nightTitles && this.screen !== 'after') this.render('after');
    else if (this.screen in dispatchTitles && this.screen !== 'dispatch') this.render('dispatch');
    else this.render('home');
  }
  private home() {
    const s = this.bridge.story,
      d = s.daily,
      p = this.bridge.target();
    const title = d.shift ? offers[d.shift.job].name : placeName(p.x, p.z);
    return `<section class="app-wallpaper">${coast}<div><small>${d.shift ? 'ON SHIFT' : 'PORTO LUME'}</small><b>${title}</b><span>${cash(s.money)} cash</span><button data-do="operators" class="fleetLaunch"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 18 12 3 22 18 12 15Z M5 21h14"/></svg>Fleet</button></div><nav class="phone-links"><button data-do="after" class="night-launch"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11 3a9 9 0 1 0 10 11A8 8 0 0 1 11 3Z M18 3v6m-3-3h6"/></svg>After Dark</button><button data-do="dispatch" class="dispatch-link gold"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="10" r="2"/><path d="M8 6a6 6 0 0 0 0 8m8-8a6 6 0 0 1 0 8M5 3a10 10 0 0 0 0 14M19 3a10 10 0 0 1 0 14M12 12l-3 9h6z"/></svg>Dispatch</button><button data-do="outings" class="mint"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 20L12 4l10 16zM8 11l4 2 4-2"/></svg>Outings</button></nav></section><div class="app-grid">${(Object.keys(apps) as App[]).map((id) => `<button data-do="app:${id}">${icon(id)}<span>${apps[id][0]}</span></button>`).join('')}</div>`;
  }
  private canStartOuting() {
    const { story: s, outing } = this.bridge;
    return !outing.r.active && !s.active && s.allowToggle && !this.bridge.riding();
  }
  private outings() {
    const {
        outing: { r },
        story: s,
      } = this.bridge,
      p = this.bridge.target(),
      next = countryStops[r.selected],
      stamped = (i: number) => r.active && !!(r.mask & (1 << i)),
      count = countryStops.filter((_, i) => stamped(i)).length;
    const controls = r.active
      ? split(btn('close', 'Continue', 'mint'), btn('outcancel', 'Abandon', 'warn'))
      : this.canStartOuting()
        ? btn('outstart', r.completed ? 'Play again · €400' : 'Start outing · €400', 'mint')
        : this.bridge.riding()
          ? note('Step off transit or cancel your wait to start.')
          : !s.allowToggle
            ? note('Finish your run or lose the patrol to start.')
            : btn('roam', 'Switch to free roam', 'gold');
    const cards = countryStops
      .map(({ district, name, color, p: stop }, i) => {
        const done = stamped(i),
          current = r.active && r.selected === i;
        const [detail, path] = landmarks[i];
        return `<button class="out-stop" data-do="outgps:${i}" style="--stamp:${color}" ${done || s.wanted || (!r.active && !s.allowToggle) ? 'disabled' : ''} ${current ? 'aria-current="step"' : ''}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="${done ? 'M4 12l5 5L20 6' : path}"/></svg>
        <span><small>${district} · ${Math.round(dist(p, stop))} m</small><b>${name}</b></span>
        <strong>${done ? 'Stamped' : current ? 'Next · GPS' : 'GPS'}</strong>
        <span>${detail}</span></button>`;
      })
      .join('');
    return (
      `<section class="app-lead out-poster">
      <span>${r.active ? `${count} / 4 stamps · ${outingTime(r.elapsed)}` : 'Free roam · Four landmarks'}</span>
      <b>Postcards from Porto Lume</b>
      <small>Visit in any order. On foot at each stop, press F or tap to stamp. Earn €400 on the fourth stamp.</small>
      ${r.active && next ? `<strong>Next · ${next.name}</strong>` : ''}
      ${controls}
      <small>${r.completed} completed · Best time ${r.best > 0 ? outingTime(r.best) : '—'}</small>
    </section>` +
      note(
        s.wanted
          ? 'Lose the patrol to use GPS and collect stamps.'
          : r.active
            ? 'Tap any uncollected stop to change your route.'
            : s.allowToggle
              ? 'Explore on your own with GPS, or start an outing to collect stamps.'
              : 'GPS locked during your current run.',
      ) +
      cards
    );
  }
  private dispatch() {
    const { law, story: s } = this.bridge,
      { r } = law,
      active = r.active && assignments[r.active],
      goal = incidentGoal(r, this.bridge.target(), s.wanted);
    const units = calls
      .map((k) => {
        const status = law.support.rescue.status(k);
        return status ? `${k} · ${status}` : '';
      })
      .filter(Boolean);
    return (
      (s.wanted
        ? lead(
            `Wanted · ${s.wanted} / 5`,
            law.visible ? 'In sight' : 'Under search',
            'Break the line of sight and move away from your last known position.',
          ) +
          (s.active
            ? note('Story pursuit · Break sight for six seconds.')
            : btn('surrender', `Surrender · ${cash(law.fee)} fine`, 'warn'))
        : '') +
      (active && goal
        ? `<section class="app-panel">${card(active.name, active.description, cash(active.pay))}<div class="app-stop current">${card(`Stage ${r.stage + 1} / ${r.active === 'seal' ? 5 : 3}`, goal.task)}</div>${split(btn('close', 'Continue', 'mint'), btn('abandon', 'Abandon', 'warn'))}</section>`
        : item('dispatch:incidents', 'City incidents', `3 assignments · ${r.wins} completed`)) +
      item('dispatch:services', 'Emergency services', units.join(' / ') || 'Ambulance, fire & towing') +
      item(
        'dispatch:fleet',
        'Vehicles & GPS',
        r.held.length ? `${r.held.length} held · Visit the police desk` : 'Condition, repairs & destinations',
      ) +
      item('dispatch:gear', 'Gear & controls', `Health ${s.health} · Armour ${r.armour} · ${cash(s.money)}`) +
      note(`${r.escapes} escapes · ${r.arrests} arrests · ${cash(r.fines)} in fines`)
    );
  }
  private incidents() {
    const { story: s } = this.bridge;
    const blocked = this.bridge.riding()
      ? 'Step off transit or cancel your wait first.'
      : s.wanted
        ? 'Lose the patrol before starting an incident.'
        : !s.allowToggle
          ? 'Finish your current run first.'
          : '';
    return (
      (blocked ? note(blocked) : s.active ? btn('roam', 'Switch to free roam to start', 'gold') : '') +
      (Object.keys(assignments) as Assignment[])
        .map((id) => {
          const a = assignments[id];
          return `<section class="app-panel">${card(a.name, a.description, cash(a.pay))}${blocked || s.active ? '' : btn('incident:' + id, 'Start incident', 'mint')}</section>`;
        })
        .join('')
    );
  }
  private services() {
    const { law, story: s } = this.bridge,
      rescue = law.support.rescue,
      riding = this.bridge.riding();
    const request = (kind: 'ambulance' | 'tow', label: string) =>
      riding || rescue.busy(kind) ? '' : btn('call:' + kind, label, 'mint');
    return (
      (riding ? note('Step off transit or cancel your wait to call for help.') : '') +
      `<section class="app-panel">${card('Ambulance', `Health ${s.health} · Stay near the pickup for treatment. Up to €12.`, rescue.status('ambulance') || 'Ready')}${request('ambulance', 'Call ambulance')}</section>` +
      `<section class="app-panel">${card('Recovery', 'Leave your current or nearest damaged vehicle at the pickup. Roadside repairs cost up to 65% of the garage quote, rounded up.', rescue.status('tow') || 'Ready')}${request('tow', 'Call tow truck')}</section>` +
      card(
        'Fire brigade',
        'Automatic response. Get out and keep clear of the wreck.',
        rescue.status('fire') || 'Ready',
      ) +
      note('Close the phone to let crews travel.')
    );
  }
  private fleet() {
    const { law } = this.bridge,
      p = this.bridge.target();
    return (
      item('gps:desk', 'Police desk', 'Release held vehicles here on foot when clear.', 'GPS') +
      split(btn('gps:clinic', 'Clinic · GPS'), btn('gps:garage', 'Garage Vela · GPS')) +
      law.cars
        .map((car) => {
          const held = law.r.held.includes(car.id),
            damage = car.damage ?? 0;
          const state = held
            ? 'Held · Police desk'
            : car === p.car
              ? 'Driving'
              : `${placeName(car.x, car.z)} · ${Math.round(dist(p, car))} m`;
          const detail = car.burning
            ? 'Engine fire'
            : damage
              ? `Garage repair ${cash(repairCost(car))}`
              : 'No damage';
          return item('locate:' + car.id, car.name, `${state} · ${detail}`, `${100 - damage}% ›`);
        })
        .join('') +
      note('Tap a vehicle for directions. Held vehicles need release at the desk.')
    );
  }
  private gear() {
    const {
      law: { r },
      story: s,
    } = this.bridge;
    return (
      lead(`${cash(s.money)} cash · Health ${s.health}`, `Armour ${r.armour} / 100`) +
      (s.wanted
        ? note('Purchases are unavailable while wanted.')
        : split(
            btn('buy:armour', 'Refill armour · €35', 'mint'),
            btn('buy:ammo', 'Restock all · €24', 'gold'),
          )) +
      card('Equipment', 'Tab gear wheel · 1–6 equip · 0 holster') +
      card('Combat', 'J or left click attack · K lock · G guard · Q dodge · X cover · U reload') +
      note('Magazine / reserve') +
      equipment
        .map((g, i) =>
          card(
            `${i + 1} · ${g.name}`,
            r.slot === i ? 'Equipped' : '',
            g.size ? `${r.ammo[i]} / ${r.spare[i]}` : 'Melee',
          ),
        )
        .join('')
    );
  }
  private jobs() {
    const s = this.bridge.story,
      d = s.daily;
    if (this.bridge.law.r.active)
      return item('dispatch', 'Incident in progress', 'Finish or abandon your incident before taking a shift.');
    if (d.shift) {
      const { job, leg } = d.shift,
        o = offers[job];
      return (
        lead(
          o.employer,
          o.name,
          `${cash(o.pay + (s.campaign?.bonus(job) ?? 0))} on completion · Stop ${leg + 1} of ${o.stops.length}`,
        ) +
        o.stops
          .map(
            (stop, i) =>
              `<div class="app-stop ${i === leg ? 'current' : ''}">${card(stop.place, stop.action, i < leg ? '✓' : `${i + 1}`)}</div>`,
          )
          .join('') +
        note(s.wanted ? 'Lose the patrol before returning to work.' : s.goal(this.bridge.target()).task) +
        btn('close', 'Follow route', 'gold') +
        btn('leave', 'Cancel shift', 'warn')
      );
    }
    const free = !s.active && s.allowToggle && !this.bridge.riding();
    const guide = free
      ? 'Choose a job to start directions. Finish each stop with the action button.'
      : this.bridge.riding()
        ? 'Step off transit or cancel your wait to take a shift.'
        : s.allowToggle
          ? 'Pause your story to take shifts. You can resume it in the pause menu.'
          : 'Finish this run or lose the patrol to take a shift.';
    return (
      (s.active && s.allowToggle && !this.bridge.riding() ? btn('roam', 'Switch to free roam', 'gold') : '') +
      note(guide) +
      offers
        .map(
          (o, i) =>
            `<section class="app-panel">${card(o.name, o.brief, cash(o.pay + (s.campaign?.bonus(i) ?? 0)))}${free ? btn('take:' + i, 'Accept shift', 'mint') : ''}</section>`,
        )
        .join('')
    );
  }
  private wallet() {
    const s = this.bridge.story,
      d = s.daily;
    return (
      lead('Cash on hand', cash(s.money), `${cash(d.bank)} in the bank`) +
      card('Lifetime wages', `${d.completed} shifts completed`, cash(d.earnings)) +
      note('Recent cash transactions') +
      (d.ledger
        .map((r) =>
          card(
            r.label,
            '',
            `<span class="${r.amount < 0 ? 'debit' : 'credit'}">${r.amount < 0 ? '−' : '+'}${cash(Math.abs(r.amount))}</span>`,
          ),
        )
        .join('') || note('Your first receipt will appear here.'))
    );
  }
  private banking() {
    const s = this.bridge.story;
    return (
      lead('Banca Aurora', cash(s.daily.bank), `${cash(s.money)} cash available`) +
      `<label class="app-amount">Transfer amount (€)<input id="amount" inputmode="numeric" type="text" maxlength="16" value="10" autocomplete="off" /></label>` +
      split(btn('amount:10', '€10'), btn('amount:50', '€50'), btn('amount:100', '€100')) +
      split(btn('bank:in', 'Deposit', 'gold'), btn('bank:out', 'Withdraw', 'mint')) +
      note('Whole euros only. Shops, tickets and property purchases use your cash balance.')
    );
  }
  private wardrobe(shop = false) {
    const s = this.bridge.story,
      d = s.daily;
    return (
      (shop
        ? lead('Elena · Sartoria', 'Tailored jackets', cash(s.money) + ' on hand')
        : lead(
            'Wearing',
            coats[d.jacket].name,
            `Jackets owned · ${coats.filter((_, i) => d.wardrobe & (1 << i)).length} / ${coats.length}`,
          )) +
      coats
        .map((coat, i) => {
          const owned = d.wardrobe & (1 << i);
          if (!shop && !owned) return '';
          const name = `<i class="swatch" style="--dye:${color(coat.dyes[1])}"></i>${coat.name}`;
          return d.jacket === i
            ? card(name, '', 'Worn')
            : item(
                'wear:' + i,
                name,
                owned ? 'Change jacket' : 'Buy and wear',
                owned ? 'Wear' : cash(coat.price),
              );
        })
        .join('') +
      (shop
        ? note('Your purchases also appear in Wardrobe on your phone.')
        : btn('route:tailor', 'Find Sartoria'))
    );
  }
  private bag() {
    const s = this.bridge.story,
      d = s.daily;
    return (
      lead('Health', `${s.health} / 100`, `${d.bakery + d.pizza} of ${bagLimit} food slots used`) +
      (['bakery', 'pizza'] as const)
        .map((id) =>
          d[id]
            ? item(
                'eat:' + id,
                meals[id].name + ' × ' + d[id],
                `Restore up to ${meals[id].healing} health`,
                'Eat',
              )
            : item('route:' + id, locations[id].name, 'Find ' + meals[id].name.toLowerCase() + 's'),
        )
        .join('') +
      (d.pass
        ? card('Porto Pass', 'Unlimited bus and tram journeys', 'Active')
        : item('route:books', 'Porto Pass', 'Find it at Libreria', cash(passPrice)))
    );
  }
  private counter(id: Venue) {
    const s = this.bridge.story,
      d = s.daily,
      shop = locations[id];
    if (id === 'bank') return this.banking();
    if (id === 'tailor') return this.wardrobe(true);
    if (id === 'villa')
      return (
        lead(
          'San Marco · Home',
          shop.name,
          d.villa ? 'Your second safehouse' : `Asking price · ${cash(villaPrice)}`,
        ) +
        (d.villa
          ? note('Rest here to recover your health and save your current position.') +
            btn('rest', 'Rest & save', 'gold')
          : note('A furnished home near the orange grove. Rest and save here whenever you visit.') +
            btn('villa', 'Buy for ' + cash(villaPrice), 'gold')) +
        card('Cash on hand', '', cash(s.money))
      );
    const header = lead(shop.host + ' · ' + shop.name, cash(s.money), 'Cash on hand');
    if (id === 'books')
      return (
        header +
        card(
          'Porto Pass',
          'A pocket guide with unlimited journeys on Bus 08 and Tram 03.',
          d.pass ? 'Owned' : cash(passPrice),
        ) +
        (d.pass
          ? note('Your pass is applied automatically at every stop.')
          : btn('pass', 'Buy Porto Pass', 'gold'))
      );
    const m = meals[id];
    return (
      header +
      card(m.name, `Takeaway · Restores up to ${m.healing} health`, cash(m.price)) +
      btn('order', 'Add to bag · ' + cash(m.price), 'gold') +
      card('In your bag', `${d.bakery + d.pizza} / ${bagLimit} slots · Health ${s.health}`, String(d[id])) +
      (d[id] ? btn('eat:' + id, `Eat ${m.name.toLowerCase()}`) : '')
    );
  }
  private saves() {
    const { saves } = this.bridge;
    return (
      split(btn('export', 'Export file', 'gold'), btn('import', 'Import file')) +
      `<input id="pickSave" type="file" accept=".json,application/json" hidden />` +
      note('A backup includes your current game. Camera photos stay on this device.') +
      saves.manual
        .map(
          (s, i) =>
            `<section class="app-panel">${card('Slot ' + (i + 1), s ? summary(s) : 'Empty')}${split(btn('store:' + i, s ? 'Overwrite' : 'Save here', 'mint'), s ? btn('load:' + i, 'Load') : '')}</section>`,
        )
        .join('') +
      (saves.slot ? card('Autosave', summary(saves.slot)) : '')
    );
  }
  private contents(screen: Screen) {
    const s = this.bridge.story,
      d = s.daily;
    if (screen in nightTitles)
      return nightPhone(screen as NightPage, this.bridge.after, Math.round(dist(this.bridge.target(), club)));
    switch (screen) {
      case 'leisure':
        return leisurePage(s, this.bridge.target(), this.bridge.riding());
      case 'awards':
        return trophies(s);
      case 'padHelp':
        return padPage(this.bridge.settings, this.bridge.connected());
      case 'case':
        return casePage(s, this.bridge.target(), this.bridge.riding());
      case 'operators':
        return fleetPage(s.operators!, this.selectedDuty, this.bridge.target());
      case 'outings':
        return this.outings();
      case 'dispatch':
        return this.dispatch();
      case 'incidents':
        return this.incidents();
      case 'services':
        return this.services();
      case 'gear':
        return this.gear();
      case 'fleet':
        return this.fleet();
      case 'home':
        return this.home();
      case 'counter':
        return this.counter(this.shop!);
      case 'places':
        return (
          note(
            'Choose a destination for walking and driving directions. Look for the OPEN plaque at the south entrance.',
          ) +
          venues
            .map((id) =>
              item(
                'route:' + id,
                locations[id].name,
                locations[id].area + ' · ' + (id === 'villa' && d.villa ? 'Rest & save' : openLabel[id]),
              ),
            )
            .join('')
        );
      case 'jobs':
        return this.jobs();
      case 'wallet':
        return this.wallet();
      case 'bank':
        return this.banking();
      case 'wardrobe':
        return this.wardrobe();
      case 'bag':
        return this.bag();
      case 'homes':
        return (
          lead('Your keys', d.villa ? 'Two homes' : 'Casa Limone', 'Stop in to rest and save.') +
          item('route:flat', 'Room 12', 'Upstairs from Panificio Luna') +
          item(
            'route:villa',
            'Villa Ginestra',
            'San Marco · ' + (d.villa ? 'Owned' : 'Visit to buy for ' + cash(villaPrice)),
          )
        );
      case 'messages':
        return (
          (d.shift ? card(offers[d.shift.job].employer, s.goal(this.bridge.target()).task) : '') +
          card(...(tips[s.chapter] as [string, string])) +
          item(
            'app:jobs',
            'Lume Jobs',
            d.completed
              ? `${d.completed} shifts complete. ${cash(d.earnings)} earned. Check today’s offers.`
              : 'Looking for work? Try Workshop breakfast. Sofia needs a hand at the bakery.',
          ) +
          (d.villa
            ? card('Villa Ginestra', 'The keys are yours. Rest in San Marco whenever you like.')
            : item(
                'route:villa',
                'San Marco Homes',
                'Come take a look inside Villa Ginestra. The house is open for viewings.',
              )) +
          s.daily.ledger
            .filter((r) => r.amount > 0 && r.label !== 'Withdrawal')
            .slice(0, 4)
            .map((r) => card('Payment received', r.label, cash(r.amount)))
            .join('')
        );
      case 'saves':
        return this.saves();
      default:
        return '';
    }
  }
  private render(next: Screen, notice = '') {
    if (next === 'map') {
      this.bridge.map();
      return;
    }
    this.readId++;
    this.screen = next;
    this.pending = undefined;
    const home = next === 'home',
      counter = next === 'counter';
    $('device').classList.toggle('at-shop', counter);
    $('device').classList.toggle('home', home);
    $('pBack').hidden = home || counter;
    $('pHome').hidden = counter || !!this.bridge.story.operators?.active;
    $('appName').textContent = home
      ? 'PORTO LUME'
      : counter
        ? locations[this.shop!].name
        : next === 'confirm'
          ? 'Confirm'
          : next === 'leisure'
            ? 'Play'
            : next === 'awards'
              ? 'Achievements'
              : next === 'padHelp'
                ? 'Controls'
                : next === 'case'
                  ? 'Under the Sun'
                  : next === 'operators'
                    ? 'Fleet'
                    : next === 'outings'
                      ? 'Outings'
                      : next in nightTitles
                        ? nightTitles[next as NightPage]
                        : next in dispatchTitles
                          ? dispatchTitles[next as DispatchPage]
                          : apps[next as App][0];
    $('pClose').setAttribute('aria-label', counter ? 'Back to street' : 'Close phone');
    $('pAlert').textContent = notice;
    const host = document.createElement('div');
    host.className = 'apps-body';
    page.replaceChildren(host);
    page.scrollTop = 0;
    if (next === 'photos' || next === 'camera') this.album.show(host, next === 'camera');
    else host.innerHTML = this.contents(next);
    if (next === 'saves')
      $<HTMLInputElement>('pickSave').onchange = async (e) => {
        const file = (e.target as HTMLInputElement).files?.[0];
        if (!file) return;
        const request = this.readId;
        let data: Save | undefined;
        try {
          if (file.size <= MAX_BACKUP_BYTES) data = this.bridge.saves.parseBackup(await file.text());
        } catch {
          /* Invalid or unreadable file. */
        }
        if (request !== this.readId || $('handset').hidden) return;
        if (data) this.load(data);
        else this.render('saves', 'Could not read this save. Your progress is unchanged.');
      };
    page.focus({ preventScroll: true });
  }
  private confirm(question: string, detail: string, button: string, run: () => void) {
    const back = this.screen;
    this.render('confirm');
    this.pending = { back, run };
    page.firstElementChild!.innerHTML =
      lead('Porto Lume', question, detail) + split(btn('back', 'Cancel'), btn('yes', button, 'gold'));
  }
  private load(data: Save) {
    this.confirm(
      'Replace current game?',
      summary(data) + ' · Your manual slots will stay intact.',
      'Load game',
      () => this.bridge.load(data),
    );
  }
  private store(i: number) {
    const data = this.bridge.checkpoint();
    const ok = data && this.bridge.saves.writeManual(i, data);
    this.render(
      'saves',
      ok
        ? `Saved to slot ${i + 1}.`
        : data
          ? 'Storage unavailable. Export your game to a file.'
          : 'Finish moving before saving.',
    );
  }
  private download() {
    const data = this.bridge.checkpoint();
    const text = data && this.bridge.saves.backup(data);
    if (!text) {
      this.render('saves', 'Finish moving before saving.');
      return;
    }
    const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = 'Porto-Lume-' + data.saved + '.json';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  private paid(ok: boolean, success: string, failure = 'Not enough cash.') {
    const message = ok ? (this.bridge.save() ? success : success + ' Device save unavailable.') : failure;
    this.render(this.screen === 'confirm' ? 'counter' : this.screen, message);
  }
  private action(action: string) {
    const [op, arg] = action.split(':'),
      i = Number(arg),
      { story: s, saves, law, after, outing } = this.bridge,
      d = s.daily;
    switch (op) {
      case 'padHelp':
      case 'awards':
        this.render(op);
        break;
      case 'handed':
        this.bridge.settings.toggle('mirrored');
        this.render('padHelp');
        break;
      case 'buzz':
        this.bridge.settings.toggle('vibration');
        this.render('padHelp');
        break;
      case 'sport': {
        if (this.screen !== 'leisure' || !sports.includes(arg as Sport) || this.bridge.riding()) break;
        if (nearby(this.bridge.target()) === arg) this.bridge.playSport();
        else if (s.recreation?.gps(arg as Sport)) this.bridge.play();
        else this.render('leisure', 'Finish your current activity first.');
        break;
      }
      case 'street':
        this.bridge.play();
        break;
      case 'beginCase':
        if (this.screen === 'case' && !this.bridge.riding() && s.campaign?.start()) this.bridge.play();
        break;
      case 'suspendCase':
        if (this.screen === 'case' && s.campaign?.suspend())
          this.render('case', 'Checkpoint kept · Resume here.');
        break;
      case 'replayCase':
        if (this.screen === 'case' && s.campaign?.complete)
          this.confirm(
            'Begin a new route?',
            'Start at the bakery. Keep your earnings, ending archive and city bonus until the next vote.',
            'Replay',
            () => {
              if (!this.bridge.riding() && s.campaign?.start(true)) this.bridge.play();
              else this.render('case', 'Finish your current activity first.');
            },
          );
        break;
      case 'stampCase':
      case 'pickCase':
      case 'continueCase': {
        if (this.screen !== 'case' || !s.campaign || this.bridge.riding()) break;
        const result = s.campaign.act(
          this.bridge.target(),
          op === 'pickCase' ? i : -1,
          op === 'stampCase' ? i : undefined,
        );
        if (result === 'ok' && !s.campaign.complete) this.bridge.play();
        else
          this.render(
            'case',
            result === 'wrong'
              ? 'Sequence reset · Start with the earliest time.'
              : result === 'full'
                ? 'Wallet full. Suspend and deposit cash.'
                : result === 'blocked'
                  ? 'Return to the marker first.'
                  : '',
          );
        break;
      }
      case 'operators':
        this.openFleet();
        break;
      case 'craft':
        if (this.screen === 'operators' && duties.includes(arg as Duty)) {
          this.selectedDuty = arg as Duty;
          this.render('operators');
        }
        break;
      case 'dutyGPS':
        if (
          this.screen === 'operators' &&
          this.selectedDuty &&
          arg === this.selectedDuty &&
          !this.bridge.riding() &&
          s.operators?.gps(this.selectedDuty)
        )
          this.bridge.play();
        else $('pAlert').textContent = 'Finish your current activity first.';
        break;
      case 'dutyRadio':
        if (s.operators?.active) {
          after.tune((after.r.station + 1) % 7);
          this.render('operators', after.r.station ? after.label : 'Radio off');
        }
        break;
      case 'resumeDuty':
        this.bridge.play();
        break;
      case 'outings':
        this.openOutings();
        break;
      case 'outgps':
        if (this.screen !== 'outings' || !countryStops[i]) break;
        if ((outing.r.active ? !(outing.r.mask & (1 << i)) : s.allowToggle) && outing.choose(i))
          this.bridge.play();
        else $('pAlert').textContent = 'This stop is unavailable right now.';
        break;
      case 'outstart':
        if (this.screen === 'outings' && this.canStartOuting())
          this.confirm(
            'Start Postcards from Porto Lume?',
            'GPS will guide you to the first landmark. Collect all four stamps in any order for €400.',
            'Start outing',
            () => {
              if (this.canStartOuting() && outing.start()) this.bridge.play();
              else this.render('outings', 'This outing is unavailable right now.');
            },
          );
        break;
      case 'outcancel':
        if (this.screen === 'outings' && outing.r.active)
          this.confirm(
            'Abandon this outing?',
            'You’ll lose this run’s stamps and forfeit €400. Your best time and past completions stay saved.',
            'Abandon',
            () => {
              outing.cancel();
              this.bridge.play();
            },
          );
        break;
      case 'after':
        this.render((arg || 'after') as NightPage);
        break;
      case 'hour':
      case 'speed':
      case 'weather':
      case 'tune': {
        if ((op === 'hour' || op === 'speed') && !after.canSetTime) break;
        if (op === 'hour') after.setHour(i);
        else if (op === 'speed') after.setSpeed(i as 0 | 1 | 4);
        else if (op === 'weather') after.setWeather(arg as 'auto' | Weather);
        else after.tune(i);
        const top = page.scrollTop;
        this.render(this.screen);
        page.scrollTop = top;
        const selected = page.querySelector<HTMLButtonElement>(`[data-do="${action}"]`);
        selected?.focus({ preventScroll: true });
        selected?.scrollIntoView({ block: 'nearest' });
        break;
      }
      case 'dispatch':
        this.render((arg || 'dispatch') as DispatchPage);
        break;
      case 'incident':
        if (!this.bridge.riding() && s.allowToggle && !s.active && law.start(arg as Assignment))
          this.bridge.play();
        else $('pAlert').textContent = 'Unavailable right now. Check for an active call or job.';
        break;
      case 'abandon':
        if (law.r.active)
          this.confirm(
            'Abandon incident?',
            'You’ll forfeit the reward. Any pursuit will continue.',
            'Abandon',
            () => {
              law.cancel();
              this.bridge.play();
            },
          );
        break;
      case 'surrender':
        if (s.wanted)
          this.confirm(
            'Surrender?',
            `You’ll be taken to the police desk and fined ${cash(law.fee)}. Your vehicle may be held.`,
            'Surrender',
            () => {
              law.surrender();
              this.bridge.play();
            },
          );
        break;
      case 'buy':
        if (!s.wanted && (arg === 'armour' || arg === 'ammo')) this.render('gear', law.buy(arg));
        break;
      case 'call':
        if (!this.bridge.riding() && (arg === 'ambulance' || arg === 'tow'))
          this.render('services', law.call(arg));
        break;
      case 'close':
        this.bridge.play();
        break;
      case 'app':
        this.render(arg as App);
        break;
      case 'back':
        this.back();
        break;
      case 'yes':
        this.pending?.run();
        break;
      case 'roam':
        if (s.active && s.allowToggle && !this.bridge.riding()) s.toggle();
        this.render(this.screen);
        break;
      case 'take':
        if (!this.bridge.riding() && s.enlist(i)) this.bridge.play();
        break;
      case 'leave':
        this.confirm(
          'Leave this shift?',
          'You will give up the current delivery and its pay.',
          'Leave shift',
          () => {
            s.leaveShift();
            this.bridge.play();
          },
        );
        break;
      case 'gps':
      case 'locate':
      case 'route': {
        if (!s.allowToggle) {
          $('pAlert').textContent = 'Finish the current run before changing routes.';
          break;
        }
        const point =
          op === 'gps'
            ? destinations[arg as keyof typeof destinations]
            : op === 'locate'
              ? law.r.held.includes(i)
                ? desk
                : law.cars.find((c) => c.id === i)
              : arg === 'flat'
                ? PLACES.home
                : counter(arg as Venue);
        if (!point) break;
        s.manual = { x: point.x, z: point.z };
        this.bridge.save();
        this.bridge.play();
        break;
      }
      case 'amount':
        $<HTMLInputElement>('amount').value = arg;
        break;
      case 'bank': {
        const value = $<HTMLInputElement>('amount').value.trim();
        if (!/^\d+$/.test(value) || !Number.isSafeInteger(+value) || !+value) {
          $('pAlert').textContent = 'Enter a positive amount in whole euros.';
          break;
        }
        const incoming = arg === 'in';
        this.paid(
          transfer(s, (incoming ? 1 : -1) * Number(value)),
          (incoming ? 'Deposited ' : 'Withdrew ') + cash(+value) + '.',
          incoming ? 'Not enough cash.' : 'Not enough in the bank.',
        );
        break;
      }
      case 'order': {
        const id = this.shop as Meal;
        this.paid(
          buyMeal(s, id),
          meals[id].name + ' added.',
          d.bakery + d.pizza >= bagLimit ? 'Your bag is full.' : 'Not enough cash.',
        );
        break;
      }
      case 'eat': {
        const ok = eat(s, arg as Meal);
        this.paid(ok, `Health restored to ${s.health}.`, 'You’re at full health.');
        break;
      }
      case 'wear':
        this.paid(
          dress(s, i, this.screen === 'counter' && this.shop === 'tailor'),
          'Wearing ' + coats[i].name + '.',
        );
        break;
      case 'pass':
        this.paid(buyOnce(s, 'pass'), 'Porto Pass activated.');
        break;
      case 'villa':
        this.confirm(
          'Buy Villa Ginestra?',
          `Pay ${cash(villaPrice)} cash for this home in San Marco.`,
          'Buy home',
          () => this.paid(buyOnce(s, 'villa'), 'Welcome home.'),
        );
        break;
      case 'rest':
        if (d.villa) {
          s.health = 100;
          this.paid(true, 'Health restored.');
        }
        break;
      case 'export':
        this.download();
        break;
      case 'import':
        $<HTMLInputElement>('pickSave').click();
        break;
      case 'store': {
        const old = saves.manual[i];
        if (old) this.confirm(`Overwrite slot ${i + 1}?`, summary(old), 'Overwrite', () => this.store(i));
        else this.store(i);
        break;
      }
      case 'load':
        this.load(saves.manual[i]!);
        break;
    }
  }
}
