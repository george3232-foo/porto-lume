import { bpm, score, type Hit } from './radioScore';
import { samples } from './radioSamples';

// One transport per audible station. The club and receiver share Midnight 88,
// including its phase, so walking into Miraggio can't double the kick.
export function createRadio(ctx: AudioContext, master: AudioNode) {
  const sample = samples(ctx);
  const playing = new Map<number, ReturnType<typeof tune>>();
  function tune(id: number, t: number) {
    const beat = 60 / bpm[id],
      barLength = beat * (id === 2 ? 3 : 4);
    // Start News with the headline sting. All other stations follow the city clock.
    const origin = id === 6 ? t : 0;
    let bar = Math.floor((t - origin) / barLength),
      chart = score(id, bar),
      index = 0;
    let epoch = ctx.currentTime - t + 0.012,
      target = 0,
      retired = false;
    const output = ctx.createGain(),
      mix = ctx.createGain();
    output.gain.value = 0;
    output.connect(master);
    mix.connect(output);
    // A single filtered echo with no feedback; cut the return with the same tuner fader.
    const echo = ctx.createDelay(),
      send = ctx.createGain(),
      filter = ctx.createBiquadFilter();
    echo.delayTime.value = beat * (id === 4 ? 0.25 : 0.75);
    filter.type = 'highpass';
    filter.frequency.value = 490;
    send.gain.value = id === 3 ? 0.21 : 0.122;
    mix.connect(filter).connect(echo).connect(send).connect(output);
    const pans = new Map<number, StereoPannerNode>();
    const active = new Set<AudioBufferSourceNode>();
    function disconnect() {
      for (const node of [mix, output, filter, echo, send, ...pans.values()]) node.disconnect();
    }
    function play(hit: Hit, when: number, now: number) {
      const release =
        hit.voice === 'bass' || hit.voice === 'pulse' ? 0.026 : hit.voice === 'pad' ? 0.14 : 0.072;
      const elapsed = Math.max(0, now - when);
      if (elapsed >= hit.length + release) return;
      const { buffer, speed } = sample(hit.voice, hit.pitch);
      if (elapsed * speed >= buffer.duration) return;
      const src = ctx.createBufferSource(),
        amp = ctx.createGain();
      src.buffer = buffer;
      src.playbackRate.value = speed;
      let bus: AudioNode = mix;
      if (hit.pan) {
        let pan = pans.get(hit.pan);
        if (!pan) {
          pan = ctx.createStereoPanner();
          pan.pan.value = hit.pan;
          pan.connect(mix);
          pans.set(hit.pan, pan);
        }
        bus = pan;
      }
      const start = Math.max(now, when),
        end = when + hit.length + release;
      amp.gain.value = hit.level;
      amp.gain.setValueAtTime(
        hit.level * Math.min(1, (end - start) / release),
        Math.max(start, when + hit.length),
      );
      amp.gain.linearRampToValueAtTime(0, end);
      src.connect(amp).connect(bus);
      active.add(src);
      src.onended = () => {
        src.disconnect();
        amp.disconnect();
        active.delete(src);
        if (retired && !active.size) disconnect();
      };
      src.start(start, elapsed * speed);
      src.stop(end);
    }
    function fade() {
      retired = true;
      const now = ctx.currentTime;
      output.gain.setTargetAtTime(0, now, 0.012);
      for (const src of active) src.stop(now + 0.085);
      if (!active.size) disconnect();
    }
    function update(time: number, level: number) {
      const now = ctx.currentTime;
      if (target !== level) {
        target = level;
        output.gain.setTargetAtTime(level, now, 0.027);
      }
      // Follow gradual simulation drift without quantizing drum hits to render frames.
      epoch += Math.max(-0.002, Math.min(0.002, now + 0.012 - time - epoch));
      // Skip missed bars outright after a throttled tab resumes.
      const current = Math.floor((time - origin) / barLength);
      if (current > bar) {
        bar = current;
        chart = score(id, bar);
        index = 0;
      }
      while (true) {
        const hit = chart[index],
          when = epoch + origin + bar * barLength + hit.time;
        if (when > now + 0.6) break;
        play(hit, when, now);
        if (++index === chart.length) {
          chart = score(id, ++bar);
          index = 0;
        }
      }
    }
    return { update, fade, drift: (time: number) => Math.abs(ctx.currentTime - time - epoch) };
  }
  function stop() {
    for (const channel of playing.values()) channel.fade();
    playing.clear();
  }
  function update(station: number, volume: number, t: number, club: number, muted: boolean) {
    if (muted) {
      stop();
      return;
    }
    for (let id = 1; id <= 6; id++) {
      const radio = station === id ? volume : 0;
      const level = id === 3 ? Math.max(club, radio) : radio * (1 - 0.83 * club);
      let channel = playing.get(id);
      if (channel && (level <= 0 || channel.drift(t) > 0.35)) {
        channel.fade();
        playing.delete(id);
        channel = undefined;
      }
      if (level <= 0) continue;
      if (!channel) {
        channel = tune(id, t);
        playing.set(id, channel);
      }
      // Trim the doubled guitars; leave News a little quieter under its bulletins.
      channel.update(t, level * (id === 4 ? 0.84 : id === 6 ? 1.15 : 1));
    }
  }
  return { update, stop };
}
