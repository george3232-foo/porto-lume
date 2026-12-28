import { createFleetSound } from '../src/game/fleetSound';
import { duties, type Rig } from '../src/game/fleetTypes';
import { createRadio } from '../src/game/radio';
import { createAmbience } from '../src/game/ambience';
import { stationNames } from '../src/game/skyState';

const rate = 48000,
  step = 3840; // 80 ms, exactly 30 Web Audio quanta
const listener = { x: 20, y: 0, z: 4, yaw: 0, speed: 0, car: null };
function check(ok: boolean, message: string) {
  if (!ok) throw Error(message);
}

type Settings = {
  duty?: Rig['id'];
  reserved?: Rig['id'];
  working?: boolean;
  street?: number;
  station?: number;
  club?: number;
  volume?: number;
  weather?: 'clear' | 'storm';
  muted?: boolean;
  point?: typeof listener;
  indoors?: boolean;
};
async function render(name: string, settings: (tick: number) => Settings, ticks = 50, stop = false) {
  let seed = 17;
  // The probe owns this disposable page. Give every weather run the same noise and cue choices.
  Math.random = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 2 ** 32;
  const context = new OfflineAudioContext(2, (ticks + 6) * step, rate);
  const master = context.createGain();
  master.gain.value = 0.44;
  master.connect(context.destination);
  let live = 0,
    maxLive = 0,
    total = 0;
  function track<T extends AudioScheduledSourceNode>(source: T) {
    total++;
    maxLive = Math.max(maxLive, ++live);
    source.addEventListener('ended', () => live--, { once: true });
    return source;
  }
  const buffer = context.createBufferSource.bind(context),
    osc = context.createOscillator.bind(context);
  context.createBufferSource = () => track(buffer());
  context.createOscillator = () => track(osc());
  // Both factories use the shared BaseAudioContext API at runtime.
  const ctx = context as unknown as AudioContext;
  const radio = createRadio(ctx, master);
  const noise = context.createBuffer(1, 2 * rate, rate),
    data = noise.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  const ambience = createAmbience(ctx, master, noise);
  const fleet = createFleetSound(ctx, master, noise);
  const rigs = duties.map(
    (id) =>
      ({
        id,
        pose: { ...listener },
        power: 0,
        done: false,
        exit: false,
        start() {},
        stop() {},
        step() {},
        act() {},
        status: () => ({ task: '', gauge: '', action: '', point: null }),
        frame: () => ({ eye: listener, lift: 1, reach: 1 }),
      }) satisfies Rig & { power: number },
  );
  function update(i: number) {
    const {
      duty,
      reserved = duty,
      working,
      street = 0,
      station = 0,
      club = 0,
      volume = 1,
      weather,
      muted = false,
      point = listener,
      indoors = false,
    } = settings(i);
    const t = context.currentTime,
      before = total;
    if (i >= ticks && stop) {
      radio.stop();
      ambience.stop();
      fleet.stop();
      return;
    }
    const silent = muted || i >= ticks;
    const rig = rigs.find((r) => r.id === duty);
    if (rig) {
      rig.power = working ? 1 : 0;
      rig.pose.speed = working ? { tug: 8, rail: 11, fork: -3, digger: 0, plane: 0, heli: 0 }[rig.id] : 0;
      if (working) rig.pose.yaw += step / rate;
    }
    if (silent) fleet.stop();
    else fleet.update(rig, t);
    radio.update(station, volume, t, club, silent);
    if (weather) {
      const storm = Number(weather === 'storm');
      ambience.update(
        {
          hour: 23.1,
          night: 1,
          open: true,
          weather,
          cloud: storm,
          rain: storm,
          wind: storm,
          wet: storm,
          windX: 1,
          windZ: 0,
          mist: 0,
          flash: i === 0 ? storm : 0,
          sunset: 0,
        },
        point,
        t,
        indoors,
        silent,
        reserved,
        street,
      );
    }
    if (silent) check(total === before, `${name}: created voices while muted`);
  }
  update(0);
  let pause = context.suspend(step / rate);
  const rendered = context.startRendering();
  for (let i = 1; i <= ticks + 4; i++) {
    await pause;
    update(i);
    if (i < ticks + 4) pause = context.suspend(((i + 1) * step) / rate);
    await context.resume();
  }
  const audio = await rendered;
  check(live === 0, `${name}: ${live} sources survived cleanup`);
  check(maxLive <= 128, `${name}: ${maxLive} simultaneous or scheduled voices`);
  let peak = 0,
    energy = 0,
    tail = 0;
  const envelope = new Float64Array(ticks);
  for (let c = 0; c < 2; c++) {
    const samples = audio.getChannelData(c);
    for (let i = 0; i < samples.length; i++) {
      const x = samples[i];
      peak = Math.max(peak, Math.abs(x));
      if (i < ticks * step) {
        energy += x * x;
        envelope[Math.floor(i / step)] += x * x;
      }
      if (i >= (ticks + 3) * step) tail = Math.max(tail, Math.abs(x));
    }
  }
  const rms = Math.sqrt(energy / (2 * ticks * step));
  check(peak < 1 && rms > 0.0001 && rms < 0.25, `${name}: peak ${peak}, RMS ${rms}`);
  check(tail < 1e-6, `${name}: audible tail ${tail}`);
  return {
    audio,
    envelope: envelope.map((e) => Math.sqrt(e / energy)),
    stats: { name, rms: +rms.toFixed(6), peak: +peak.toFixed(6), maxLive, total, live, tail },
  };
}

export async function run() {
  const errors: string[] = [];
  window.addEventListener('error', (event) => errors.push(event.message));
  const rows = [];
  const stations = [];
  for (let station = 1; station <= 6; station++) {
    const sample = await render(stationNames[station], () => ({ station }));
    // Compare normalized energy contours so a change of gain alone can't pass.
    for (const other of stations) {
      const distance = Math.sqrt(sample.envelope.reduce((s, x, i) => s + (x - other.envelope[i]) ** 2, 0));
      check(distance > 0.1, `${sample.stats.name} resembles ${other.stats.name}: ${distance}`);
    }
    stations.push(sample);
    rows.push(sample.stats);
  }
  const fm = stations[0].audio,
    midnight = stations[2].audio;
  const club = await render('Shared Midnight 88', () => ({ station: 3, club: 1 }));
  const blend = await render('Club + FM', () => ({ station: 1, club: 0.5 }));
  const tuned = await render('Tune to News', (i) => ({ station: i < 25 ? 1 : 6 }));
  const off = await render('Half volume to off', (i) => ({ station: i < 25 ? 1 : 0, volume: 0.5 }));
  for (let c = 0; c < 2; c++) {
    const a = fm.getChannelData(c),
      b = midnight.getChannelData(c),
      news = stations[5].audio.getChannelData(c);
    const shared = club.audio.getChannelData(c),
      mix = blend.audio.getChannelData(c),
      switched = tuned.audio.getChannelData(c);
    const quieter = off.audio.getChannelData(c);
    for (let i = 0; i < 50 * step; i++) {
      if (i < 25 * step) check(Math.abs(quieter[i] - 0.5 * a[i]) < 1e-5, 'Volume mismatch');
      if (i >= 28 * step) check(Math.abs(quieter[i]) < 1e-6, 'Off station still audible');
      check(Math.abs(shared[i] - b[i]) < 1e-5, 'Club doubled Midnight 88');
      check(Math.abs(mix[i] - (0.585 * a[i] + 0.5 * b[i])) < 1e-5, 'Club blend mismatch');
      if (i < 25 * step) check(Math.abs(switched[i] - a[i]) < 1e-5, 'Wrong initial station');
      if (i >= 28 * step)
        check(Math.abs(switched[i] - news[i - 25 * step]) < 1e-5, 'Tuning failed to isolate News');
    }
  }
  const clear = await render('Clear', () => ({ weather: 'clear' }), 75);
  const street = await render('Street tables', () => ({ weather: 'clear', street: 1 }), 75);
  check(street.stats.total > clear.stats.total && street.stats.maxLive <= 32, 'Street voices and crockery');
  rows.push(street.stats);
  const storm = await render('Storm', () => ({ weather: 'storm' }), 75);
  check(storm.stats.rms > clear.stats.rms * 1.5 && storm.stats.maxLive <= 32, 'Storm level or source budget');
  const across = (name: string, x: number, z: number, indoors = false) =>
    render(name, () => ({ weather: 'clear', point: { ...listener, x, z }, indoors }), 75);
  const glade = await across('Clearing', -501, -400);
  const falls = await across('Waterfall', -566, -400);
  const ramp = await across('Aircraft', 943, -354);
  const cabin = await across('Terminal', 943, -354, true);
  check(falls.stats.rms > glade.stats.rms * 1.45, 'No change approaching falls');
  check(ramp.stats.rms > cabin.stats.rms * 2, 'Missing terminal shelter');
  for (const sample of [glade, falls, ramp, cabin]) check(sample.stats.maxLive <= 32, 'Country source budget');
  const churn = await render(
    'Retune + pause',
    (i) => ({ station: (i % 6) + 1, club: (i % 5) / 4, weather: 'storm', muted: i % 17 === 16 }),
    96,
    true,
  );
  for (const sample of [club, blend, tuned, off, clear, storm, glade, falls, ramp, cabin, churn])
    rows.push(sample.stats);
  // Hold the flight cases stationary: power alone must spin the engine up.
  // The excavator's frame slews while the tracks stay still.
  const frequencies = { tug: 74, rail: 85, fork: 884, digger: 66, plane: 111, heli: 79 };
  for (const duty of duties) {
    const sample = await render(duty, (i) => ({
      duty,
      working: (i >= 10 && i < 30) || i >= 40,
      muted: i >= 30 && i < 36,
    }));
    const left = sample.audio.getChannelData(0),
      right = sample.audio.getChannelData(1);
    function amplitude(samples: Float32Array, from: number, to: number) {
      let re = 0,
        im = 0;
      for (let i = from * step; i < to * step; i++) {
        const phase = (2 * Math.PI * frequencies[duty] * i) / rate;
        re += samples[i] * Math.cos(phase);
        im += samples[i] * Math.sin(phase);
      }
      return (2 * Math.hypot(re, im)) / ((to - from) * step);
    }
    for (const samples of [left, right]) {
      const idle = amplitude(samples, 4, 10);
      for (const level of [amplitude(samples, 16, 30), amplitude(samples, 44, 50)])
        check(level > 0.005 && level > idle * 2, `${duty}: missing response ${idle} -> ${level}`);
      for (let i = 33 * step; i < 36 * step; i++)
        check(Math.abs(samples[i]) < 1e-6, `${duty}: audible during pause`);
    }
    check(
      left.some((x, i) => Math.abs(x - right[i]) > 0.001),
      `${duty}: mono output`,
    );
    check(sample.stats.total === 8, `${duty}: unexpected source churn`);
    rows.push(sample.stats);
  }
  const apron = { ...listener, x: 994, z: -550 };
  const apronRun = (name: string, reserve: (i: number) => Settings['reserved']) =>
    render(name, (i) => ({ weather: 'clear', point: apron, reserved: reserve(i) }), 15);
  const free = await apronRun('AL 208', () => undefined);
  const held = await apronRun('Runway held', (i) => (i < 8 ? 'plane' : 'heli'));
  const resume = await apronRun('Runway released', (i) => (i < 4 ? undefined : i < 10 ? 'heli' : undefined));
  check(
    free.stats.rms > held.stats.rms * 2 && resume.stats.rms > held.stats.rms * 2,
    'Aircraft reservation or handoff failed',
  );
  // The automatic service opens its doors at 0.33 s. A driver taking
  // control before then must not hear that scheduled air release.
  const platform = { ...listener, x: -3, z: -15 };
  const service = await render('Timetable', () => ({ weather: 'clear', point: platform }), 6);
  const cab = await render('Manual rail', () => ({ weather: 'clear', point: platform, reserved: 'rail' }), 6);
  check(
    service.stats.total === cab.stats.total + 1,
    `Platform voices: ${service.stats.total} vs ${cab.stats.total}`,
  );
  rows.push(service.stats, cab.stats);
  const cycle = await render(
    'Board + release',
    (i) => ({ duty: i % 8 < 4 ? duties[Math.floor(i / 8) % 6] : undefined, working: true }),
    96,
  );
  check(cycle.stats.total === 48 && cycle.stats.maxLive <= 8, 'Boarding leaked sources');
  const mixed = await render(
    'Fleet + storm + FM',
    (i) => ({ station: 1, weather: 'storm', duty: duties[i % 6], working: true, muted: i % 17 === 16 }),
    96,
    true,
  );
  for (const sample of [free, held, resume, cycle, mixed]) rows.push(sample.stats);
  check(!errors.length, errors.join('; '));
  return rows;
}
