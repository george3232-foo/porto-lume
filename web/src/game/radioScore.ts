// Original station charts. MIDI pitches, sixteenth-note time (triplets on Breeze).
export const bpm = [0, 106, 126, 120, 138, 94, 112];
export type Voice =
  | 'kick'
  | 'snare'
  | 'clap'
  | 'hat'
  | 'ride'
  | 'rim'
  | 'bass'
  | 'pulse'
  | 'keys'
  | 'glass'
  | 'pad'
  | 'nylon'
  | 'mandolin'
  | 'brass'
  | 'drive'
  | 'solo'
  | 'reed';
export type Hit = { time: number; voice: Voice; pitch: number; length: number; level: number; pan: number };

// Bass + close upper voicing. Each pair of changes supplies the verse and bridge.
const pop = [
  [41, 57, 60, 64, 67],
  [43, 55, 59, 62, 69],
  [45, 57, 60, 64, 67],
  [36, 55, 60, 64, 67],
  [38, 53, 57, 60, 64],
  [45, 55, 60, 64, 69],
  [41, 57, 60, 64, 67],
  [43, 55, 59, 62, 67],
];
const coast = [
  [38, 57, 62, 65],
  [36, 55, 60, 64],
  [34, 53, 58, 62],
  [33, 52, 57, 61],
  [43, 55, 58, 62],
  [38, 53, 57, 62],
  [34, 53, 58, 62],
  [33, 52, 57, 61],
];
const night = [
  [37, 56, 61, 64, 71],
  [33, 57, 61, 64, 68],
  [40, 56, 59, 64, 66],
  [35, 54, 59, 63, 66],
  [42, 57, 61, 64, 68],
  [33, 57, 61, 64, 71],
  [37, 56, 61, 64, 68],
  [35, 54, 59, 63, 66],
];
const jazz = [
  [38, 53, 60, 64, 69],
  [43, 53, 59, 64, 69],
  [36, 52, 59, 62, 67],
  [45, 55, 61, 65, 70],
  [41, 57, 60, 64, 67],
  [34, 56, 62, 67, 72],
  [40, 55, 59, 62, 66],
  [45, 55, 61, 64, 70],
];
const news = [
  [36, 55, 60, 62, 64],
  [44, 55, 60, 63, 67],
  [41, 57, 60, 64, 67],
  [43, 55, 59, 62, 69],
];

export function score(station: number, bar: number) {
  const hits: Hit[] = [];
  const beat = 60 / bpm[station],
    unit = beat / (station === 5 ? 6 : 4);
  const i = bar % 4,
    phrase = bar % 8,
    section = Math.floor(bar / 8) % 4;
  const bridge = section === 2,
    drop = bridge && phrase < 4,
    fill = phrase === 7;
  const change = i + (bridge ? 4 : 0);
  function note(voice: Voice, at: number, pitch: number, len: number, level: number, pan = 0) {
    hits.push({ time: at * unit, voice, pitch, length: len * unit, level, pan });
  }
  function kit(voice: Voice, level: number, ...steps: number[]) {
    for (const s of steps)
      note(
        voice,
        s,
        60,
        voice === 'ride' ? 6 : 3,
        level * (s % 4 ? 0.84 : 1),
        voice === 'hat' ? 0.35 : voice === 'ride' ? -0.34 : 0,
      );
  }
  function chord(voice: Voice, voicing: number[], at: number, len: number, level: number, strum = 0) {
    for (let n = 1; n < voicing.length; n++)
      note(voice, at + (n - 1) * strum, voicing[n], len, level, n % 2 ? -0.36 : 0.25);
  }
  // Triples are onset, pitch and gate. Leave room at the ends of lines for the rhythm section.
  function line(voice: Voice, level: number, notes: number[], pan = 0.1) {
    for (let k = 0; k < notes.length; k += 3)
      note(voice, notes[k], notes[k + 1], notes[k + 2], level * (k % 6 ? 0.88 : 1), pan);
  }
  if (station === 1) {
    const c = pop[change],
      r = c[0];
    if (!drop) {
      kit('kick', 0.36, 0, 6, 8, i % 2 ? 11 : 14);
      kit('clap', 0.21, 4, 12);
      kit('hat', 0.085, 2, 6, 10, 14);
    }
    if (section === 3 || fill) kit('hat', 0.056, 1, 5, 9, 11, 13, 15);
    if (fill) kit('snare', 0.12, 13, 14, 15);
    line('bass', 0.24, [0, r, 4.8, 6, r + 12, 1.4, 8, r, 2, 11, r + 7, 2, 14, r, 1.6], 0);
    for (const s of drop ? [0] : [0, 3, 7, 10, 14])
      chord('keys', c, s, drop ? 12 : s === 0 ? 2.7 : 1.5, 0.083, 0.04);
    if (section !== 0) chord('pad', c, 0, 15.9, 0.042);
    line(
      'glass',
      0.156,
      (section % 2
        ? [
            [0, 81, 3, 3, 79, 2, 6, 76, 4, 12, 72, 2, 14, 76, 2],
            [0, 74, 6, 7, 71, 2, 10, 74, 2, 12, 79, 3],
            [0, 81, 3, 3, 79, 2, 6, 76, 4, 11, 79, 2, 14, 81, 2],
            [0, 79, 5, 6, 76, 3, 10, 72, 5],
          ]
        : [
            [0, 72, 2, 3, 76, 2, 6, 79, 4, 11, 76, 2, 14, 72, 2],
            [0, 71, 3, 4, 74, 2, 7, 76, 4, 12, 74, 3],
            [0, 72, 2, 3, 76, 2, 6, 81, 4, 10, 79, 2, 12, 76, 3],
            [2, 74, 2, 4, 72, 5, 11, 67, 2, 14, 71, 2],
          ])[i],
    );
  } else if (station === 2) {
    // Two dotted-quarter pulses in 6/8, alternating upstrokes and double-course tremolo.
    const c = coast[change],
      r = c[0];
    kit('kick', 0.25, 0);
    kit('rim', 0.18, 6);
    kit('hat', 0.075, 0, 4, 6, 10);
    if (fill) kit('rim', 0.14, 8, 9, 10, 11);
    line('bass', 0.205, [0, r, 5, 6, r + 7, 4, 10, r + 12, 1.5], 0);
    note('nylon', 0, r + 12, 5, 0.16, -0.3);
    for (const s of [2, 4, 8, 10]) chord('nylon', c, s, 1.85, s % 6 === 2 ? 0.098 : 0.068, 0.105);
    const melody = (
      bridge
        ? [
            [0, 79, 4, 4, 77, 2, 6, 76, 2, 8, 74, 4],
            [0, 77, 6, 6, 74, 4, 10, 72, 2],
            [0, 70, 4, 4, 74, 2, 6, 77, 4, 10, 76, 2],
            [0, 73, 6, 6, 69, 4, 10, 73, 2],
          ]
        : [
            [0, 74, 4, 4, 76, 1, 5, 77, 1, 6, 81, 3, 9, 79, 1, 10, 77, 2],
            [0, 76, 4, 4, 74, 2, 6, 72, 4, 10, 69, 2],
            [0, 70, 3, 3, 72, 1, 4, 74, 2, 6, 77, 3, 9, 76, 1, 10, 74, 2],
            [0, 73, 4, 4, 74, 1, 5, 73, 1, 6, 69, 4, 10, 73, 2],
          ]
    )[i];
    line('mandolin', 0.184, melody);
    for (let k = 0; k < melody.length; k += 3) {
      if (section % 2) note('reed', melody[k], melody[k + 1] - 12, melody[k + 2], 0.085, -0.18);
      if (melody[k + 2] >= 3)
        for (let j = 1; j < melody[k + 2]; j++)
          note('mandolin', melody[k] + j, melody[k + 1], 1.3, j % 2 ? 0.075 : 0.108, 0.3);
    }
  } else if (station === 3) {
    const c = night[change],
      r = c[0];
    kit('kick', 0.407, 0, 4, 8, 12);
    if (!drop) {
      kit('snare', 0.218, 4, 12);
      kit('hat', 0.106, 2, 6, 10, 14);
    }
    if (fill) kit('snare', 0.15, 10, 13, 14, 15);
    for (let s = 0; s < 16; s += 4) {
      note('pulse', s + 0.75, r, 1.12, 0.18);
      note('pulse', s + 2, s === 8 ? r + 7 : r, 1.08, 0.265);
      note('pulse', s + 3, r + 12, 0.75, 0.115);
      chord('pad', c, s + 0.35, 3.6, 0.073);
    }
    if (!drop)
      for (let n = 0; n < 8; n++)
        note(
          'glass',
          n * 2,
          c[[1, 2, 3, 4, 3, 2, 4, 3][n]] + 12,
          1.5,
          section === 1 ? 0.11 : 0.067,
          n % 2 ? 0.5 : -0.5,
        );
    if (section !== 1 || phrase >= 4)
      line(
        'brass',
        0.151,
        (bridge
          ? [
              [0, 69, 6, 8, 73, 7],
              [0, 76, 8, 10, 73, 4],
              [0, 68, 10, 12, 71, 3],
              [0, 66, 14],
            ]
          : [
              [0, 68, 6, 7, 71, 2, 10, 73, 4, 14, 76, 2],
              [0, 76, 8, 10, 73, 3, 14, 71, 2],
              [0, 68, 6, 7, 71, 2, 10, 78, 4, 14, 76, 2],
              [0, 75, 7, 8, 71, 3, 12, 66, 3],
            ])[i],
      );
  } else if (station === 4) {
    const r = (bridge ? [45, 36, 43, 38] : [40, 43, 38, 45])[i];
    kit('kick', 0.37, 0, 7, 8, 10);
    kit('snare', 0.26, 4, 12);
    kit('ride', 0.13, 0, 4, 8, 12);
    kit('hat', 0.084, 2, 6, 10, 14);
    if (fill) kit('snare', 0.185, 9, 10, 11, 14, 15);
    for (const s of drop ? [0, 8] : [0, 3, 6, 8, 10, 12, 14]) {
      const root = r + (s === 10 ? 2 : s === 14 && i % 2 ? 3 : 0),
        len = drop ? 7 : s === 0 ? 2.8 : s === 3 || s === 8 ? 1.25 : 1.85;
      note('bass', s, root, len, 0.22);
      // Two takes of a distorted fifth, slightly late on the right.
      note('drive', s, root + 12, len, 0.134, -0.59);
      note('drive', s + 0.09, root + 12.09, len, 0.111, 0.59);
    }
    if (!drop)
      line(
        'solo',
        0.146,
        (section % 2
          ? [
              [0, 76, 5, 6, 74, 2, 8, 71, 5, 14, 67, 2],
              [0, 69, 2, 2, 71, 5, 8, 74, 7],
              [0, 69, 3, 3, 71, 1, 4, 74, 6, 12, 69, 3],
              [0, 72, 4, 4, 71, 2, 6, 69, 7],
            ]
          : [
              [0, 64, 4, 6, 67, 2, 8, 69, 3, 12, 71, 4],
              [0, 74, 6, 7, 71, 2, 10, 67, 5],
              [0, 66, 4, 6, 69, 2, 8, 74, 4, 12, 72, 2, 14, 71, 2],
              [0, 69, 6, 8, 67, 2, 10, 64, 4],
            ])[i],
      );
  } else if (station === 5) {
    const c = jazz[bar % 8],
      r = c[0],
      next = jazz[(bar + 1) % 8][0];
    kit('ride', 0.11, 0, 6, 10, 12, 18, 22);
    kit('rim', 0.11, 6, 18);
    kit('kick', 0.149, 0, 12);
    if (fill) kit('snare', 0.086, 16, 20, 22);
    line(
      'bass',
      0.247,
      [0, r, 5.6, 6, c[1] - 12, 5.5, 12, r + 7, 5.7, 18, next + (next > r ? -1 : 1), 5.85],
      0,
    );
    for (const s of i % 2 ? [4, 12, 22] : [0, 10, 18]) chord('keys', c, s, s === 0 ? 8 : 4, 0.093, 0.074);
    const tune = (
      phrase < 4
        ? [
            [0, 69, 4, 4, 72, 2, 6, 76, 8, 16, 74, 2, 18, 72, 4, 22, 69, 2],
            [0, 71, 9, 10, 69, 2, 12, 67, 5, 18, 65, 4],
            [0, 64, 4, 4, 67, 2, 6, 71, 8, 16, 69, 2, 18, 67, 4],
            [4, 64, 2, 6, 67, 4, 10, 70, 2, 12, 73, 7],
          ]
        : [
            [0, 72, 10, 10, 69, 2, 12, 67, 4, 16, 64, 2, 18, 65, 5],
            [0, 68, 5, 6, 70, 4, 10, 74, 2, 12, 72, 9],
            [0, 71, 4, 4, 67, 2, 6, 66, 5, 12, 64, 8],
            [4, 61, 2, 6, 64, 4, 10, 67, 2, 12, 70, 5, 18, 69, 4, 22, 67, 2],
          ]
    )[i];
    line(section % 2 ? 'glass' : 'reed', 0.151, tune, 0.24);
  } else {
    const c = news[i],
      r = c[0];
    kit('kick', 0.23, 0, 8);
    kit('rim', 0.122, 4, 12);
    line('pulse', 0.135, [0, r, 2, 3, r + 12, 1, 6, r, 1.6, 8, r, 2, 11, r + 12, 1, 14, r + 7, 1.6], 0);
    chord('pad', c, 0, 16, 0.056);
    for (let n = 0; n < 4; n++) note('glass', n * 4 + 2, c[n + 1], 1.55, 0.081, n % 2 ? -0.28 : 0.28);
    // Network fanfare, softer bulletin bed, then time signal into the next headline.
    if (phrase < 2) {
      line(
        'brass',
        0.167,
        phrase
          ? [0, 75, 3, 3, 72, 1, 4, 67, 4, 8, 72, 7]
          : [0, 60, 2, 3, 67, 1, 4, 72, 3, 7, 74, 1, 8, 76, 5, 14, 79, 2],
      );
      kit('snare', 0.153, 0, 6, 7, 8, 12);
    } else if (fill) for (const s of [0, 4, 8, 12]) note('glass', s, s === 12 ? 91 : 79, 1.4, 0.114);
  }
  return hits.sort((a, b) => a.time - b.time);
}
