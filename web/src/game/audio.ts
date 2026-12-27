import type { Stop } from './services';
import type { Target } from './layout';
import { clamp } from './spatial';

// Small synthesised harbour sound bed. The patch is created on the first user gesture.
export class Soundscape {
  enabled = true;
  private ctx?: AudioContext;
  private master?: GainNode;
  private noise?: AudioBuffer;
  private engine?: OscillatorNode;
  private engineGain?: GainNode;
  private filter?: BiquadFilterNode;
  private siren?: OscillatorNode;
  private sirenGain?: GainNode;
  private breeze?: GainNode;
  private lastStep = 0;
  private nextCall = 1;
  start() {
    if (this.ctx) {
      void this.ctx.resume();
      return;
    }
    if (!navigator.userActivation?.hasBeenActive && navigator.userActivation) return;
    if (typeof AudioContext === 'undefined') return;
    const c = (this.ctx = new AudioContext());
    this.master = c.createGain();
    this.master.gain.value = this.enabled ? 0.44 : 0;
    this.master.connect(c.destination);
    const n = (this.noise = c.createBuffer(1, c.sampleRate * 2, c.sampleRate)),
      data = n.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    this.breeze = c.createGain();
    this.breeze.gain.value = 0.033;
    const src = c.createBufferSource(),
      f = c.createBiquadFilter();
    src.buffer = n;
    src.loop = true;
    f.frequency.value = 650;
    src.connect(f).connect(this.breeze).connect(this.master);
    src.start();
    this.engine = c.createOscillator();
    this.engine.type = 'sawtooth';
    this.filter = c.createBiquadFilter();
    this.filter.frequency.value = 280;
    this.engineGain = c.createGain();
    this.engineGain.gain.value = 0;
    this.engine.connect(this.filter).connect(this.engineGain).connect(this.master);
    this.engine.start();
    this.siren = c.createOscillator();
    this.sirenGain = c.createGain();
    this.sirenGain.gain.value = 0;
    this.siren.connect(this.sirenGain).connect(this.master);
    this.siren.start();
  }
  mute(pause: boolean) {
    if (this.ctx && this.master)
      this.master.gain.setTargetAtTime(this.enabled && !pause ? 0.44 : 0, this.ctx.currentTime, 0.06);
  }
  note(hz: number, len = 0.16, level = 0.13, end = hz, delay = 0) {
    const c = this.ctx;
    if (!c || !this.master || !this.enabled) return;
    const t = c.currentTime + delay,
      o = c.createOscillator(),
      amp = c.createGain();
    o.type = 'triangle';
    o.frequency.setValueAtTime(hz, t);
    o.frequency.exponentialRampToValueAtTime(end, t + len);
    amp.gain.setValueAtTime(0, t);
    amp.gain.linearRampToValueAtTime(level, t + 0.012);
    amp.gain.exponentialRampToValueAtTime(0.0001, t + len);
    o.connect(amp).connect(this.master);
    o.start(t);
    o.stop(t + len + 0.01);
  }
  bell() {
    this.note(660, 0.22);
    this.note(988, 0.42, 0.12, 988, 0.09);
  }
  knock(weight = 0.17) {
    this.note(120, 0.15, weight, 42);
  }
  horn() {
    this.note(311, 0.43, 0.28);
    this.note(392, 0.43, 0.2);
  }
  private step(soft: boolean) {
    const c = this.ctx!;
    const t = c.currentTime,
      src = c.createBufferSource(),
      f = c.createBiquadFilter(),
      g = c.createGain();
    src.buffer = this.noise!;
    f.frequency.value = (soft ? 470 : 1230) * (1 + Math.random() * 0.28);
    g.gain.setValueAtTime(0.17, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.121);
    src.connect(f).connect(g).connect(this.master!);
    src.start(t, Math.random());
    src.stop(t + 0.135);
    this.note(106, 0.09, 0.095, 61);
  }
  update(t: number, p: Target, stride: number, ground: boolean, patrol: number, line: Stop['line'] | null) {
    if (!this.ctx || !this.enabled) return;
    const now = this.ctx.currentTime;
    const speed = Math.abs(p.speed),
      car = p.car;
    this.breeze!.gain.setTargetAtTime(
      0.027 + 0.011 * Math.sin(0.89 * t) + 0.08 * clamp((p.z + 4) / 20) + speed * 0.002,
      now,
      0.15,
    );
    if (!car && !line && ground && stride - this.lastStep > (speed > 4 ? 1.17 : 0.78)) {
      this.lastStep = stride;
      this.step(p.z > 8);
    }
    const base = car?.id === 2 ? 32 : car?.id === 8 ? 67 : 45;
    const rpm = base + Math.min(speed, 24) * 2.5 + ((speed + 1.5) % 7) * 6;
    // Low diesel idle on the 08. The traction whine on the 03 falls
    // silent during dwell. Reuse the engine voice, including pause fades.
    const tram = line === '03';
    const frequency = tram ? 105 + speed * 12 : line ? 32 + speed * 4 : rpm;
    const gain = tram
      ? Math.min(0.051, speed * 0.009)
      : line
        ? 0.075
        : car && car.damage !== 100
          ? 0.1 + Math.min(speed * 0.005, 0.1)
          : 0;
    this.engine!.frequency.setTargetAtTime(frequency + 0.75 * Math.sin(t * 34), now, 0.045);
    this.filter!.frequency.setTargetAtTime(
      line ? frequency * 1.95 : 130 + Math.min(475, speed * 22),
      now,
      0.06,
    );
    this.engineGain!.gain.setTargetAtTime(gain, now, 0.075);
    this.siren!.frequency.setTargetAtTime(670 + 193 * Math.sin(t * 6), now, 0.035);
    this.sirenGain!.gain.setTargetAtTime(0.089 * clamp(1 - patrol / 65), now, 0.16);
    if (t > this.nextCall) {
      this.nextCall = t + 8 + Math.random() * 12;
      if (p.z > -25) {
        this.note(196, 1.35, 0.052, 182);
        this.note(294, 1.23, 0.034, 279, 0.1);
      } else {
        this.note(1570, 0.18, 0.031, 2093);
        this.note(2025, 0.21, 0.032, 1644, 0.21);
      }
    }
  }
}
