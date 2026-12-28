import type { Rig } from './fleetTypes';
import { flightAt } from './airportFlight';
import { tugAt } from '../harbor';
import type { Target } from './layout';
import type { Climate } from './skyState';

const unit = (x: number) => Math.min(1, Math.max(0, x));
const random = (a: number, b: number) => a + Math.random() * (b - a);

export function createAmbience(ctx: AudioContext, master: AudioNode, noise: AudioBuffer) {
  let active: ReturnType<typeof listen> | undefined,
    last = -Infinity,
    reserved: 'air' | 'rail' | undefined;
  function stop() {
    active?.fade();
    active = undefined;
  }
  function update(
    c: Climate,
    p: Target,
    t: number,
    shelter: boolean,
    muted: boolean,
    duty?: Rig['id'],
    street = 0,
  ) {
    const next = duty === 'plane' || duty === 'heli' ? 'air' : duty === 'rail' ? 'rail' : undefined;
    // Release already-scheduled aircraft or timetable cues on takeover.
    if (muted || t < last || next !== reserved) stop();
    reserved = next;
    last = t;
    if (muted) return;
    active ??= listen(ctx, master, noise, t);
    active.mix(c, p, t, shelter, reserved, street);
  }
  return { update, stop };
}

// A fresh bus after pause prevents a quick resume from reviving scheduled notes.
function listen(ctx: AudioContext, master: AudioNode, noise: AudioBuffer, start: number) {
  const output = ctx.createGain(),
    room = ctx.createBiquadFilter();
  room.connect(output).connect(master);
  room.Q.value = -3;
  const sources = new Set<AudioScheduledSourceNode>();
  let closing = false;
  function play(src: AudioScheduledSourceNode, at: number, len?: number) {
    sources.add(src);
    src.onended = () => {
      src.disconnect();
      sources.delete(src);
      if (closing && !sources.size) output.disconnect();
    };
    src.start(at);
    if (len !== undefined) src.stop(at + len + 0.01);
  }
  function fade() {
    closing = true;
    const now = ctx.currentTime;
    output.gain.setTargetAtTime(0, now, 0.009);
    for (const src of sources) src.stop(now + 0.09);
  }
  function hiss(rate: number) {
    const src = ctx.createBufferSource();
    src.buffer = noise;
    src.loop = true;
    src.playbackRate.value = rate;
    return src;
  }
  function layer(rate: number, type: BiquadFilterType, q: number) {
    const src = hiss(rate),
      f = ctx.createBiquadFilter(),
      amp = ctx.createGain();
    f.type = type;
    f.Q.value = q;
    amp.gain.value = 0;
    src.connect(f).connect(amp).connect(room);
    play(src, ctx.currentTime);
    return (hz: number, gain: number) => {
      f.frequency.setTargetAtTime(hz, ctx.currentTime, 0.26);
      amp.gain.setTargetAtTime(gain, ctx.currentTime, 0.18);
    };
  }
  const air = layer(0.69, 'bandpass', 1.1),
    rain = layer(1, 'lowpass', -4),
    road = layer(0.47, 'lowpass', -2);

  // Noise sweeps move a band of frequencies. A resonant low pass shapes the
  // vowels of the distant voices; all levels are before the shared master.
  function sound(
    kind: 'noise' | 'sine' | 'voice',
    pan: number,
    delay: number,
    len: number,
    level: number,
    from: number,
    to = from,
    attack = 0.014,
  ) {
    if (level < 0.0004 || sources.size >= 32) return;
    const at = ctx.currentTime + delay,
      end = at + len;
    const amp = ctx.createGain(),
      stereo = ctx.createStereoPanner();
    stereo.pan.value = pan;
    amp.connect(stereo).connect(room);
    amp.gain.setValueAtTime(0, at);
    amp.gain.linearRampToValueAtTime(level, at + attack);
    amp.gain.exponentialRampToValueAtTime(level * 0.001, end);
    amp.gain.linearRampToValueAtTime(0, end + 0.008);
    if (kind === 'noise') {
      const src = hiss(random(0.61, 1)),
        f = ctx.createBiquadFilter();
      f.type = 'bandpass';
      f.Q.value = 0.84;
      f.frequency.setValueAtTime(from, at);
      f.frequency.exponentialRampToValueAtTime(to, end);
      src.connect(f).connect(amp);
      play(src, at, len);
    } else {
      const src = ctx.createOscillator();
      src.frequency.setValueAtTime(from, at);
      src.frequency.exponentialRampToValueAtTime(to, end);
      if (kind === 'voice') {
        src.type = 'sawtooth';
        const f = ctx.createBiquadFilter();
        f.Q.value = 8;
        f.frequency.setValueAtTime(random(340, 790), at);
        f.frequency.linearRampToValueAtTime(320, end);
        src.connect(f).connect(amp);
      } else src.connect(amp);
      play(src, at, len);
    }
  }

  let nextMix = start,
    bird = start + 0.8,
    swell = start + 0.8,
    motors = start,
    rail = start,
    insect = start + 0.55,
    talk = start + 1.3,
    pass = start + 3,
    drop = start;
  let thunder = Infinity,
    flash = false,
    quietUntil = start,
    quarter = -1,
    previous = start - 0.1;
  function mix(c: Climate, p: Target, t: number, shelter: boolean, reserved?: 'air' | 'rail', street = 0) {
    // Keep the strike audible on localLight's beat when reduced motion hides it.
    const strike = c.flash > 0.02 || (c.rain > 0.02 && Math.abs(((t + 8.4) % 13.6) - 10.6) < 0.1);
    if (c.weather === 'storm') {
      if (!flash && strike && t >= quietUntil) {
        thunder = t + random(1.15, 3.2);
        quietUntil = t + 6;
      }
    } else thunder = Infinity;
    flash = strike;
    if (t < nextMix) return;
    nextMix = t + 0.05;
    const near = (x: number, z: number, r: number) => unit(1 - Math.hypot(p.x - x, p.z - z) / r);
    const side = (x: number, z: number) => {
      const dx = x - p.x,
        dz = z - p.z;
      return (0.72 * (dx * Math.cos(p.yaw) + dz * Math.sin(p.yaw))) / Math.hypot(8, dx, dz);
    };
    const coast = unit((p.z + 57) / 72),
      station = reserved === 'rail' ? 0 : near(-3, -15, 54),
      plaza = near(0, -270, 82);
    const falls = near(-585, -400, 81),
      woods = near(-556, -400, 213);
    const park = Math.max(near(-56, -440, 105), woods, 0.45 * near(549, -398, 200)),
      club = c.open ? near(-254, -188, 48) : 0;
    const busy = 1 - 0.62 * c.night,
      traffic = busy * (Math.abs(p.x) > 336 ? 0.24 : p.z < -605 ? 1.35 : p.z < -440 ? 0.47 : 0.9);
    const gust = 0.75 + 0.17 * Math.sin(0.73 * t) + 0.08 * Math.sin(1.81 * t),
      dry = 1 - 0.94 * c.rain;
    room.frequency.setTargetAtTime(shelter ? 970 : p.car ? 2350 : 10500, ctx.currentTime, 0.1);
    output.gain.setTargetAtTime(shelter ? 0.29 : p.car ? 0.56 : 1, ctx.currentTime, 0.1);
    air(210 + gust * c.wind * 495, (0.026 + 0.034 * coast + 0.106 * c.wind) * gust);
    road(265 + c.wet * 210, 0.058 * traffic);
    rain(3150 + gust * 1450 - falls * 2100, c.rain * (0.046 + 0.018 * gust) + falls * 0.1);
    if (t >= drop && c.rain > 0.08) {
      drop = t + random(0.08, 0.32) / (c.rain + 0.25);
      sound('noise', random(-0.85, 0.85), 0, 0.105, 0.055 * c.rain, random(1250, 3900), 650, 0.004);
    }
    if (t >= thunder) {
      thunder = Infinity;
      const pan = random(-0.45, 0.45);
      sound('noise', pan, 0, 1.45, 0.25, 550, 95, 0.04);
      sound('noise', pan, 0.07, 4.8, 0.51, 160, 42, 0.3);
      sound('noise', -pan, 0.68, 4.1, 0.35, 105, 60, 0.48);
    }
    // Old-town lot 13, ten metres north of its centre. Inharmonic bronze
    // partials on the quarter hour, stronger on the hour. Respect held time.
    const q = Math.floor(c.hour * 4);
    if (q !== quarter && c.hour >= 7 && c.hour < 23 && c.hour * 4 - q < 0.08) {
      const level = near(0, -284, 204) * (q % 4 === 0 ? 0.043 : 0.026),
        pan = side(0, -284);
      sound('sine', pan, 0, 4.7, level * 0.56, 196);
      sound('sine', pan, 0, 3.8, level, 392);
      sound('sine', pan, 0, 2.8, level * 0.36, 469);
      sound('sine', pan, 0, 1.35, level * 0.38, 791);
      sound('sine', pan, 0, 0.54, level * 0.18, 1054);
    }
    quarter = q;
    // Match the 48 s service in portGame: brake, doors, departure warning.
    const phase = t % 48,
      elapsed = t - previous,
      crossed = (s: number) => phase >= s && phase - s < elapsed && phase - s < 0.35;
    previous = t;
    const pan = side(-3, -15);
    if (crossed(46.3)) sound('noise', pan, 0, 2.2, 0.104 * station, 440, 1500, 0.85);
    if (crossed(0.33) || crossed(7.82)) sound('noise', pan, 0, 0.92, 0.092 * station, 1800, 390, 0.14);
    if (crossed(7.1)) {
      sound('sine', pan, 0, 0.46, 0.023 * station, 740);
      sound('sine', pan, 0.24, 0.55, 0.021 * station, 554);
    }
    // Surf and the harbour fleet follow their actual positions on the bay.
    // Every transient goes through the same distance, shelter and pause bus.
    if (t >= swell) {
      swell = t + random(2.8, 5.4);
      const tide = unit((p.z + 18) / 33) * (1 + 0.58 * c.wind);
      sound('noise', side(p.x, 19), 0, 3.4, tide * 0.082, 1650, 360, 1.05);
      sound('noise', side(p.x - 9, 18), 0.26, 3.55, tide * 0.11, 460, 105, 0.82);
    }
    if (t >= motors) {
      motors = t + 0.48;
      if (falls > 0.01) sound('noise', side(-585, -400), 0, 1.54, 0.16 * falls, 706, 321, 0.33);
      if (reserved !== 'air' && p.x > 415) {
        const plane = flightAt(t);
        const level = unit(1 - Math.hypot(plane.x - p.x, plane.z - p.z, plane.alt - p.y) / 372);
        const pan = side(plane.x, plane.z);
        const rpm = 82 + 20 * unit(plane.time / 5);
        sound('noise', pan, 0, 1.48, 0.16 * level, 265, 120, 0.27);
        sound('sine', pan, 0, 1.22, 0.027 * level, rpm, rpm - 2, 0.21);
      }
      const boat = tugAt(t),
        launch = near(boat.x, boat.z, 37),
        prop = near(-19.44, -10.8, 24);
      const a = side(boat.x, boat.z),
        b = side(-19.44, -10.8);
      sound('noise', a, 0, 1.15, 0.22 * launch, 167, 110, 0.25);
      sound('sine', a, 0, 0.9, 0.042 * launch, 66 + 3 * boat.speed, 63 + 3 * boat.speed, 0.16);
      sound('noise', b, 0, 0.96, 0.15 * prop, 278, 194, 0.18);
      sound('sine', b, 0, 1.2, 0.023 * prop, 100 + 5 * Math.sin(t * 2.1), 99, 0.22);
    }
    if (crossed(8.25)) {
      sound('sine', pan, 0, 1.25, 0.045 * station, 377, 390, 0.08);
      sound('sine', pan, 0, 1.1, 0.027 * station, 559, 574, 0.08);
    }
    if (((phase > 8.5 && phase < 17) || (phase > 39 && phase < 46.4)) && t >= rail) {
      const u = unit(phase < 17 ? (phase - 8.5) / 5 : (46.4 - phase) / 5);
      rail = t + 0.63 - 0.39 * u;
      for (const delay of [0, 0.086]) sound('noise', pan, delay, 0.14, 0.067 * station, 650, 165, 0.01);
    }
    if (t >= bird) {
      bird = t + random(5, 13);
      const level = 0.017 * Math.max(coast, woods * 0.65) * dry * (1 - c.night),
        pan = random(-0.76, 0.76),
        pitch = random(840, 1130);
      sound('sine', pan, 0, 0.19, level, pitch, pitch * 1.36, 0.076);
      sound('sine', pan, 0.11, 0.69, level, pitch * 1.31, pitch * 0.76, 0.058);
      sound('sine', pan, 0.5, 0.42, level * 0.65, pitch * 1.18, pitch * 0.86, 0.046);
    }
    if (t >= insect) {
      insect = t + random(0.86, 2.28);
      const level = 0.005 * c.night * dry * (0.58 + park + (p.z < -440 ? 0.45 : 0));
      const pan = random(-0.85, 0.85),
        hz = random(3290, 4110);
      for (let i = 0; i < 4; i++) sound('sine', pan, i * 0.074, 0.068, level, hz, hz * 1.035, 0.019);
    }
    if (t >= talk) {
      talk = t + random(1.6, 4.2) / (1 + 0.64 * street);
      const crowd = Math.max(
        street,
        station,
        near(20, 4, 47),
        plaza,
        near(57, -370, 77),
        near(32, -46, 55),
        near(942, -336, 52),
        near(540, -386, 31),
        near(-1132, -404, 22),
      );
      const level = 0.026 * Math.max(club, (0.15 + 0.85 * crowd) * busy) * (1 - 0.57 * c.rain);
      const hz = random(115, 209),
        pan = random(-0.74, 0.74);
      if (street > 0.32) {
        sound('noise', -pan, 0.52, 0.135, 0.026 * street, 2456, 675, 0.004);
        sound('sine', -pan, 0.59, 0.17, 0.008 * street, 1885, 1876, 0.002);
      }
      for (let i = 0; i < 4; i++)
        sound(
          'voice',
          pan,
          0.16 * i,
          random(0.28, 0.44),
          level * random(0.5, 1),
          hz * random(0.92, 1.2),
          hz * (i === 3 ? 0.76 : 1.09),
          0.055,
        );
    }
    if (t >= pass) {
      pass = t + random(4, 9) / traffic;
      const pan = Math.random() < 0.5 ? -0.58 : 0.58;
      sound('noise', pan, 0, 2.6, 0.083 * traffic, 350, 910, 0.91);
      sound('noise', -pan, 0.76, 2.34, (0.069 + 0.042 * c.wet) * traffic, 850, 250, 0.51);
      sound('sine', 0, 0.16, 2.55, 0.019 * traffic, 154, 92, 0.94);
    }
  }
  return { mix, fade };
}
