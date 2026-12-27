import type { Voice } from './radioScore';

// Generate one mono sample per instrument, only when the station first uses it.
// Time-varying partials give the plucks a brighter attack and the horns a slow bloom.
const rate = 22050;
const tau = 2 * Math.PI;
const { sin, exp } = Math;
const patches: Record<Voice, [number, number, (x: number, t: number, n: number) => number]> = {
  kick: [
    60,
    0.36,
    (_, t, n) => exp(-11 * t) * (sin(tau * (49 * t + 2.9 * (1 - exp(-45 * t)))) + 0.32 * n * exp(-270 * t)),
  ],
  snare: [
    60,
    0.31,
    (_, t, n) => 0.87 * n * exp(-13 * t) + 0.64 * sin(tau * 184 * t + 1.5 * (1 - exp(-120 * t))) * exp(-29 * t),
  ],
  clap: [60, 0.3, (_, t, n) => n * (t < 0.036 ? exp(-115 * (t % 0.012)) : 0.83 * exp(-17 * (t - 0.036)))],
  hat: [60, 0.139, (_, t, n) => exp(-36 * t) * (0.81 * n + 0.17 * sin(38105 * t) * sin(14520 * t))],
  ride: [
    60,
    0.58,
    (_, t, n) => exp(-7 * t) * (0.43 * n + 0.26 * sin(19321 * t + 2 * sin(6405 * t)) + 0.23 * sin(28919 * t)),
  ],
  rim: [60, 0.12, (_, t, n) => exp(-55 * t) * (0.51 * n + 0.67 * sin(11611 * t) + 0.33 * sin(3120 * t))],
  bass: [
    43,
    1.25,
    (x, t) => exp(-1.7 * t) * (0.91 * sin(x) + 0.32 * sin(2 * x) + 0.24 * exp(-13 * t) * sin(4 * x)),
  ],
  pulse: [
    48,
    0.51,
    (x, t) =>
      exp(-2.72 * t) *
      (0.83 * sin(x) + 0.35 * sin(2 * x) + 0.31 * exp(-7 * t) * (sin(3 * x) + 0.53 * sin(5 * x))),
  ],
  keys: [65, 1.45, (x, t) => exp(-2 * t) * sin(x + 0.68 * exp(-7 * t) * sin(3.01 * x) + 0.21 * sin(2 * x))],
  glass: [
    76,
    1.42,
    (x, t) => exp(-2 * t) * (0.73 * sin(x) + 0.29 * sin(x * 1.004) + 0.33 * exp(-8 * t) * sin(3.98 * x)),
  ],
  pad: [
    67,
    2.3,
    (x) =>
      0.37 * sin(x) + 0.28 * sin(1.006 * x) + 0.26 * sin(0.993 * x) + 0.19 * sin(2 * x) + 0.109 * sin(3.01 * x),
  ],
  nylon: [
    60,
    1.14,
    (x, t, n) =>
      exp(-3 * t) *
      (0.83 * sin(x) + 0.4 * sin(2 * x) + 0.29 * exp(-8 * t) * sin(3.002 * x) + 0.16 * n * exp(-132 * t)),
  ],
  mandolin: [
    76,
    0.99,
    (x, t, n) =>
      exp(-4.1 * t) *
      (0.5 * sin(x) +
        0.44 * sin(1.007 * x) +
        0.44 * sin(2 * x) +
        exp(-9 * t) * (0.36 * sin(4.01 * x) + 0.25 * n * exp(-90 * t))),
  ],
  brass: [
    74,
    1.81,
    (x, t) =>
      0.57 * sin(x) +
      0.23 * sin(1.005 * x) +
      (0.27 * sin(2 * x) + 0.21 * sin(3 * x) + 0.12 * sin(4 * x) + 0.08 * sin(5 * x)) * (1 - exp(-36 * t)),
  ],
  drive: [
    55,
    1.07,
    (x, t) => 0.81 * exp(-0.8 * t) * Math.tanh(2.3 * (sin(x) + 0.72 * sin(1.5 * x) + 0.41 * sin(2.003 * x))),
  ],
  solo: [
    74,
    1.3,
    (x, t) => {
      const y = x + 1.75 * exp(-51 * t) + 0.41 * sin(33 * t) * (1 - exp(-9 * t));
      return 0.78 * exp(-0.79 * t) * Math.tanh(2 * sin(y) + 0.77 * sin(2 * y) + 0.44 * sin(3 * y));
    },
  ],
  reed: [
    72,
    1.68,
    (x, t, n) => {
      const y = x + 0.26 * sin(31 * t) * (1 - exp(-8 * t));
      return (
        0.79 * sin(y) + 0.21 * sin(2 * y) + 0.29 * sin(3 * y) + 0.11 * sin(5 * y) + 0.097 * n * exp(-22 * t)
      );
    },
  ],
};

export function samples(ctx: AudioContext) {
  const bank = new Map<Voice, AudioBuffer>();
  return (voice: Voice, pitch: number) => {
    const [base, duration, wave] = patches[voice];
    let buffer = bank.get(voice);
    if (!buffer) {
      buffer = ctx.createBuffer(1, Math.ceil(duration * rate), rate);
      const channel = buffer.getChannelData(0),
        step = (tau * 440 * 2 ** ((base - 69) / 12)) / rate;
      const attack =
        voice === 'pad'
          ? 0.12
          : voice === 'brass' || voice === 'reed'
            ? 0.033
            : voice === 'kick' || voice === 'hat'
              ? 0.001
              : 0.004;
      let seed = 193,
        previous = 0;
      for (let i = 0; i < channel.length; i++) {
        const t = i / rate;
        seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
        const white = seed / 2147483648 - 1;
        const noise = white - previous * (voice === 'hat' || voice === 'ride' ? 0.96 : 0.39);
        previous = white;
        channel[i] = wave(step * i, t, noise) * Math.min(1, t / attack, (duration - t) / 0.04);
      }
      bank.set(voice, buffer);
    }
    return { buffer, speed: 2 ** ((pitch - base) / 12) };
  };
}
