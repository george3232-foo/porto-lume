import type { Rig } from './fleetTypes';
const unit = (x: number) => Math.min(1, Math.max(0, x));

export function createFleetSound(ctx: AudioContext, master: AudioNode, noise: AudioBuffer) {
  let active: ReturnType<typeof board> | undefined;
  function stop() {
    active?.release();
    active = undefined;
  }
  function update(rig: Rig | null | undefined, t: number) {
    if (active && (active.rig !== rig || t < active.last)) stop();
    if (!rig) return;
    active ??= board(ctx, master, noise, rig, t);
    active.mix(t);
    active.last = t;
  }
  return { update, stop };
}

// One patch per boarding. Audio-rate modulation keeps exhaust beats and blade
// passes independent of the display rate.
function board(ctx: AudioContext, master: AudioNode, noise: AudioBuffer, rig: Rig, start: number) {
  const output = ctx.createGain();
  output.gain.value = 0;
  output.connect(master);
  output.gain.setTargetAtTime(1, ctx.currentTime, 0.035);
  function channel(pan: number) {
    const gain = ctx.createGain(),
      stereo = ctx.createStereoPanner();
    stereo.pan.value = pan;
    gain.gain.value = 0;
    gain.connect(stereo).connect(output);
    return gain;
  }
  const motor = ctx.createOscillator(),
    detail = ctx.createOscillator(),
    wash = ctx.createBufferSource(),
    pulse = ctx.createOscillator();
  motor.type = rig.id === 'fork' ? 'sine' : 'triangle';
  wash.buffer = noise;
  wash.loop = true;
  wash.playbackRate.value = 0.83;
  const filter = ctx.createBiquadFilter(),
    chop = ctx.createGain(),
    depth = ctx.createGain();
  filter.type = 'bandpass';
  filter.Q.value = 0.87;
  depth.gain.value = 0;
  pulse.connect(depth).connect(chop.gain);
  const body = channel(-0.17),
    edge = channel(0.28),
    air = channel(0.12);
  motor.connect(body);
  wash.connect(filter);
  // Pulse the reverse warning alone on the forklift; elsewhere pulse the noise.
  if (rig.id === 'fork') {
    detail.connect(chop).connect(edge);
    filter.connect(air);
  } else {
    detail.connect(edge);
    filter.connect(chop).connect(air);
  }
  const sources = [motor, detail, wash, pulse];
  for (const src of sources) src.start();
  function release() {
    const now = ctx.currentTime;
    output.gain.setTargetAtTime(0, now, 0.009);
    motor.onended = () => output.disconnect();
    for (const src of sources) src.stop(now + 0.09);
  }
  function set(param: AudioParam, value: number) {
    param.setTargetAtTime(value, ctx.currentTime, 0.043);
  }
  function drive(hz: number, level: number, overtone: number, gain: number) {
    set(motor.frequency, hz);
    set(body.gain, level);
    set(detail.frequency, overtone);
    set(edge.gain, gain);
  }
  function rush(hz: number, level: number, rate: number, amount: number) {
    set(filter.frequency, hz);
    set(air.gain, level);
    set(pulse.frequency, rate);
    set(depth.gain, amount);
  }
  let lastYaw = rig.pose.yaw,
    lastTime = start;
  function mix(t: number) {
    const speed = Math.abs(rig.pose.speed);
    switch (rig.id) {
      case 'tug': {
        const wake = unit(speed / 8),
          diesel = 39 + 35 * wake + Math.sin(t * 12);
        drive(diesel, 0.115, 2.03 * diesel, 0.042);
        rush(320 + 1090 * wake, 0.055 + 0.16 * wake, diesel / 4, 0.46);
        break;
      }
      case 'rail': {
        const roll = unit(speed / 11);
        drive(54 + 31 * roll, 0.089 * roll, 266 + 109 * roll, 0.014 * roll);
        rush(1420 - 870 * roll, 0.045 + 0.22 * roll, 0.35 + 0.88 * speed, 0.94 * unit(speed));
        break;
      }
      case 'fork': {
        const travel = unit(speed / 4),
          reversing = rig.pose.speed < -0.08;
        drive(
          118 + 224 * travel,
          0.021 + 0.038 * travel,
          reversing ? 884 : 471 + 340 * travel,
          reversing ? 0.038 : 0.012 * travel,
        );
        rush(610 + 640 * travel, 0.023 + 0.046 * travel, 1.68, reversing ? 1 : 0);
        break;
      }
      case 'digger': {
        const yaw = rig.frame().yaw ?? rig.pose.yaw;
        const slew = t > lastTime ? unit(Math.abs(Math.sin(yaw - lastYaw)) / (t - lastTime)) : 0;
        lastYaw = yaw;
        lastTime = t;
        const load = Math.max(slew, unit(speed));
        drive(47 + 19 * load + Math.sin(27 * t), 0.105, 214 + 231 * load, 0.013 + 0.033 * load);
        rush(320 + 1370 * load, 0.095 + 0.115 * load, 6 + load * 3, 0.55);
        break;
      }
      case 'plane':
      case 'heli': {
        const power = 'power' in rig && typeof rig.power === 'number' ? unit(rig.power) : unit(speed / 36);
        if (rig.id === 'plane') {
          const prop = 42 + 69 * power;
          drive(prop, 0.076 + 0.05 * power, 2.01 * prop, 0.037);
          rush(370 + 890 * unit(speed / 45), 0.09 + 0.095 * power, prop / 2, 0.57);
        } else {
          drive(64 + 15 * power, 0.093, 492 + 185 * power, 0.012 + 0.01 * power);
          rush(285 + 205 * power, 0.24 + 0.09 * power, 12 + 4 * power, 0.98);
        }
      }
    }
  }
  return { rig, last: start, mix, release };
}
