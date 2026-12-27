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
  function update(i: number) {
    const {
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
      return;
    }
    const silent = muted || i >= ticks;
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
  check(!errors.length, errors.join('; '));
  return rows;
}
