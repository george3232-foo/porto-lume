import './phone.css';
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

interface Bridge {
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
type Screen = 'home' | 'counter' | 'confirm' | App;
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
    $('pHome').onclick = () => this.render('home');
    $('pBack').onclick = () => this.back();
    $('handset').onclick = (e) => {
      if (e.target === $('handset')) bridge.play();
    };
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
  back() {
    if (this.pending) {
      this.render(this.pending.back);
      return;
    }
    if (this.screen === 'home' || this.screen === 'counter') this.bridge.play();
    else this.render('home');
  }
  private home() {
    const s = this.bridge.story,
      d = s.daily,
      p = this.bridge.target();
    const title = d.shift ? offers[d.shift.job].name : placeName(p.x, p.z);
    return `<section class="app-wallpaper">${coast}<div><small>${d.shift ? 'ON SHIFT' : 'PORTO LUME'}</small><b>${title}</b><span>${cash(s.money)} cash</span></div></section><div class="app-grid">${(Object.keys(apps) as App[]).map((id) => `<button data-do="app:${id}">${icon(id)}<span>${apps[id][0]}</span></button>`).join('')}</div>`;
  }
  private jobs() {
    const s = this.bridge.story,
      d = s.daily;
    if (d.shift) {
      const { job, leg } = d.shift,
        o = offers[job];
      return (
        lead(o.employer, o.name, `${cash(o.pay)} on completion · Stop ${leg + 1} of ${o.stops.length}`) +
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
            `<section class="app-panel">${card(o.name, o.brief, cash(o.pay))}${free ? btn('take:' + i, 'Accept shift', 'mint') : ''}</section>`,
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
    switch (screen) {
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
            'Lume Dispatch',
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
    $('pHome').hidden = counter;
    $('appName').textContent = home
      ? 'PORTO LUME'
      : counter
        ? locations[this.shop!].name
        : next === 'confirm'
          ? 'Confirm'
          : apps[next][0];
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
      { story: s, saves } = this.bridge,
      d = s.daily;
    switch (op) {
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
        s.toggle();
        this.render('jobs');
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
      case 'route': {
        if (!s.allowToggle) {
          $('pAlert').textContent = 'Finish the current run before changing routes.';
          break;
        }
        s.manual = arg === 'flat' ? { ...PLACES.home } : counter(arg as Venue);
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
