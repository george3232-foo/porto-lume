import { $ } from './controls';
import { berths, duties, type Duty, type Rig } from './fleetTypes';
import { fleetTime, type Operators } from './operators';
import { dist, turnBy } from './spatial';
import type { Spot } from './layout';

// The same field guide drives the handset, keyboard legend and touch labels.
const guides = {
  tug: {
    color: '#64e4ce',
    path: 'M3 13h17l-3 5H6z M7 13V8h9v5M11 8V4h2v4M3 21l3-1 3 1 3-1 3 1 3-1 3 1',
    axes: 'Throttle / astern',
    steer: 'Helm',
    up: '',
    down: '',
    route: 'Walk to the west quay launch, between the station and the cargo pier.',
    tip: 'Brake within 7.5 m of the orange tender, then hook it below 1 knot. Turn on the spot. Tow it back, brake within 3 m of the berth and secure the line.',
  },
  rail: {
    color: '#ff9d86',
    path: 'M5 15V6q0-3 7-3t7 3v9q0 3-3 3H8q-3 0-3-3ZM5 11h14M12 4v7M8 14h1m6 0h1M8 18l-3 3m11-3 3 3',
    axes: 'Traction / reverse',
    steer: '',
    up: '',
    down: '',
    route: 'Climb the stairs opposite Via Marina. Turn left on platform 1.',
    tip: 'Drive west to Belvedere. Brake when prompted, stop within 1.2 m and open both doors. After boarding, reverse to Centrale and repeat.',
  },
  fork: {
    color: '#ffca61',
    path: 'M2 15V9h4l1-5h5l2 5v6H2ZM6 9h8m3-6v15h5M8 17a2 2 0 1 1-4 0 2 2 0 1 1 4 0Zm7 0a2 2 0 1 1-4 0 2 2 0 1 1 4 0Z',
    axes: 'Drive / reverse',
    steer: 'Steer',
    up: 'Lift',
    down: 'Lower',
    route: 'Follow Via Marina east to the freight pier beyond the courier drop.',
    tip: 'Drive into pallet 01 and lift fully. Reverse to the blue stop. Steer left as you drive to bed 02, lower the load and reverse home. Lower again to park.',
  },
  digger: {
    color: '#ffb97e',
    path: 'M5 16a3 3 0 0 0 0 6h9a3 3 0 1 0 0-6ZM4 16v-6h7v6m1-2 3-11h2l4 9m-4 2h5v3h-3z',
    axes: 'Reach / pull',
    steer: 'Slew',
    up: 'Raise',
    down: 'Lower',
    route: 'Head to the west end of the promenade. Look for the bulk cargo pier.',
    tip: 'Line up the bucket with the mound, lower the boom, scoop and lift. Swing over the receiving bin before tipping the bucket.',
  },
  plane: {
    color: '#91ccff',
    path: 'M10 9V5a2 2 0 1 1 4 0v4l8 5v2l-8-2v4l3 2v1l-5-1-5 1v-1l3-2v-4l-8 2v-2z',
    axes: 'Throttle',
    steer: 'Bank',
    up: 'Climb',
    down: 'Descend',
    route: 'Drive east to the airport. Enter Departures, pass left of check-in and turn left at the windows.',
    tip: 'Depart on 27. Hold Brake in flight to steer towards Bosco. Drop the mail within 100 m, then select Land for the guided approach to runway 09.',
  },
  heli: {
    color: '#c5baff',
    path: 'M3 4h16M11 4v5M2 9l3 4h3c0-6 10-5 13 2q0 2-3 2h-7l-4-4M11 17v3m6-3v3m-9 0h12l2-1M2 7v5',
    axes: 'Forward / back',
    steer: 'Yaw',
    up: 'Climb',
    down: 'Descend',
    route: 'Enter Departures at the airport, pass right of check-in and turn right at the windows.',
    tip: 'Select Guide and climb to 100 m. Hover above the boat, descend to 14 m, then release the controls for six seconds. Select Guide again, climb to 100 m and descend over the H.',
  },
};
const badge = (id: Duty) =>
  `<i class="craftBadge" style="--stripe:${guides[id].color}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${guides[id].path}"/></svg></i>`;
function legend(id: Duty, touch: boolean, tool = 'Tool') {
  const g = guides[id];
  const labels = [
    [touch ? 'Stick ↕' : 'W S', g.axes],
    [touch ? 'Stick ↔' : 'A D', g.steer],
    [touch ? '↥ ↧' : 'Q X', g.up ? g.up + ' / ' + g.down : ''],
    [touch ? 'Brake' : 'Shift', id === 'digger' ? '' : 'Brake'],
    [touch ? 'Action' : 'Space', tool],
  ];
  return labels
    .filter(([, v]) => v)
    .map(([k, v]) => `<span><kbd>${k}</kbd>${v}</span>`)
    .join('');
}
// Match keyboard instructions to the visible controls for touch users.
export function dutyInstruction(rig: Rig) {
  const { task, action } = rig.status();
  if (!document.body.classList.contains('touch')) return task;
  const g = guides[rig.id];
  const keys: Record<string, string> = {
    'W + Q': '↑ + Climb',
    'W + A': 'Stick ↖',
    'A/D': 'Stick ↔',
    'W/S': 'Stick ↕',
    'Shift / Brake': 'Brake',
    W: 'Stick ↑',
    S: 'Stick ↓',
    A: 'Stick ←',
    D: 'Stick →',
    Q: g.up,
    X: g.down,
    Shift: 'Brake',
    Space: action || 'Action',
    F: 'Tap',
  };
  return task.replace(
    /\b(W \+ Q|W \+ A|A\/D|W\/S|Shift \/ Brake|Shift|Space|[WSADQXF])\b/g,
    (key) => keys[key],
  );
}
export function fleetPage(o: Operators, selected: Duty | null, p: Spot) {
  const active = o.active;
  if (!selected) {
    const jobs = duties.filter((id) => o.book[id].runs > 0).length;
    return `<section class="fleetBanner"><small>PORTO LUME &nbsp; / &nbsp; 08</small><b>Land, Sea and Air</b><span>Logbook &nbsp; ${jobs} of ${duties.length} trades</span></section>
    ${duties
      .map((id) => {
        const b = berths[id],
          r = o.book[id];
        return `<button data-do="craft:${id}" class="fleetCard">${badge(id)}<span><b>${b.name}</b><small>${b.job} · ${b.place}</small></span><strong>${r.runs ? '✓ ' : ''}€${b.fee}</strong></button>`;
      })
      .join('')}
    <p class="app-note">Choose a vehicle for directions and controls. Each duty starts on foot in Free roam.</p>`;
  }
  const id = selected,
    g = guides[id],
    b = berths[id],
    r = o.book[id],
    touch = document.body.classList.contains('touch');
  return `<section class="fleetBanner"><small>${b.job} &nbsp; / &nbsp; €${b.fee}</small><b>${b.name}</b><span>${b.place} · ${active ? fleetTime(Math.floor(o.elapsed * 10)) : Math.ceil(dist(p, b)) + ' m'}</span>${badge(id)}</section>
    ${active ? `<button data-do="resumeDuty" class="mint">Return to controls</button>` : o.available ? `<button data-do="dutyGPS:${id}" class="mint">Set GPS · ${b.place}</button>` : '<p class="app-note">Use Free roam and finish any jobs, pursuits or service calls to start.</p>'}
    <div class="craftManual"><strong>${active ? dutyInstruction(active) : g.route}</strong><p>${g.tip}</p>
    <div>${legend(id, touch, active ? active.status().action : { fork: '', rail: 'Doors', plane: 'Drop / land', heli: 'Guide', tug: 'Hook / secure', digger: 'Curl / tip' }[id])}</div>
    <p>${touch ? 'Tap the gold button' : 'Press F'} at the gate to board and again when safely parked to finish. Unfinished duties restart at the gate after loading.</p></div>
    <div class="app-row"><b>${r.runs} completed</b><strong>Best &nbsp; ${r.best ? fleetTime(r.best) : '—'}</strong></div>
    ${active ? '<button data-do="dutyRadio">Tune radio</button>' : ''}`;
}
const label = (id: string, text: string) => {
  const el = $(id);
  if (el.textContent !== text) el.textContent = text;
};
export function operatorDisplay() {
  let last = '',
    prev = '';
  return (o: Operators, angle: number) => {
    const r = o.active;
    if (!r) {
      if (last) {
        document.body.classList.remove('operating');
        last = prev = '';
      }
      return;
    }
    const { gauge, action, point } = r.status();
    const g = guides[r.id];
    if (last !== r.id || action !== prev) {
      document.body.classList.add('operating');
      $('panelKeys').innerHTML = legend(r.id, false, action);
      $('toolKey').hidden = !action;
      label('toolKey', action);
      $('upKey').hidden = $('downKey').hidden = !g.up;
      $('holdKey').hidden = r.id === 'digger';
      label('upKey', g.up);
      label('downKey', g.down);
      last = r.id;
      prev = action;
    }
    label('instruments', gauge);
    $('vector').hidden = !point;
    if (point) {
      const p = r.pose,
        d = dist(p, point);
      const heading = turnBy(Math.atan2(point.x - p.x, p.z - point.z) - angle);
      $('course').style.transform = `rotate(${heading}rad)`;
      label('toMark', d < 10 ? d.toFixed(1) + ' m' : Math.ceil(d) + ' m');
    }
  };
}
