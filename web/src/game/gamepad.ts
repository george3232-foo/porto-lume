import type { Input } from './controls';
import { clamp } from './spatial';

export type Mode = 'title' | 'pause' | 'map' | 'phone' | 'wheel' | 'play' | 'leisure';
type Context = { mode: Mode; driving: boolean; operating: boolean; armed: boolean };
const menus = { title: '#playmenu', pause: '#menu', map: '#atlas', phone: '#device', wheel: '#wheel' };

export function stick(x: number, y: number) {
  const radius = Math.hypot(x, y);
  if (!Number.isFinite(radius) || radius <= 0.16) return [0, 0];
  const gain = Math.min(1, (radius - 0.16) / 0.84) / radius;
  return [x * gain, y * gain];
}
const trigger = (v: number) => (Number.isFinite(v) ? clamp((v - 0.06) / 0.94) : 0);
function focusMenu(mode: keyof typeof menus, delta: number, activate: boolean) {
  const root = document.querySelector(menus[mode]);
  if (!root) return;
  const items = [...root.querySelectorAll<HTMLElement>('button:enabled,input[type=range]:enabled')].filter(
    (el) => el.getClientRects().length && el.offsetWidth > 0,
  );
  if (!items.length) return;
  const at = items.indexOf(document.activeElement as HTMLElement);
  const n = at === -1 ? 0 : (at + delta + items.length) % items.length;
  const next = items[n];
  next.focus({ preventScroll: true });
  next.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  if (activate) next.click();
}
// W3C standard layout (Xbox or PlayStation). Edge actions and held input
// remain separate from keyboard and touch presses, including on unplug.
export class Gamepads {
  private device?: Gamepad;
  private previous: boolean[] = [];
  private lastMode: Mode = 'title';
  private lock = false;
  private repeat = 0;
  private direction = 0;
  private buzzAt = -Infinity;
  private index = -1;
  private disabled = false;
  vibration = true;
  constructor(
    private input: Input,
    private context: () => Context,
    private connected: (on: boolean) => void,
  ) {}
  get available() {
    return !!this.device;
  }
  private clear() {
    this.input.padX = this.input.padY = 0;
    this.input.padHeld.clear();
  }
  cancel() {
    this.clear();
    this.lock = true;
    this.previous = [];
    this.direction = 0;
    try {
      void this.device?.vibrationActuator?.reset?.().catch(() => {});
    } catch {}
  }
  pulse(strength = 0.35) {
    const actuator = this.device?.vibrationActuator,
      now = performance.now();
    if (!this.vibration || !actuator?.playEffect || now - this.buzzAt < 220) return;
    this.buzzAt = now;
    try {
      void actuator
        .playEffect('dual-rumble', { duration: 115, strongMagnitude: strength, weakMagnitude: 0.34 })
        .catch(() => {});
    } catch {}
  }
  update(dt: number) {
    if (this.disabled) return;
    let pads;
    try {
      if (!navigator.getGamepads) return;
      pads = navigator.getGamepads();
    } catch {
      this.disabled = true;
      this.sample(undefined, dt);
      return;
    }
    const known = pads[this.index];
    const usable = (p: Gamepad | null): p is Gamepad => !!p && p.connected && p.mapping === 'standard';
    this.sample(usable(known) ? known : pads.find(usable), dt);
  }
  sample(pad: Gamepad | undefined, dt: number) {
    const input = this.input,
      ctx = this.context(),
      mode = ctx.mode;
    this.clear();
    if (!pad) {
      if (this.device) {
        this.cancel();
        this.device = undefined;
        this.index = -1;
        this.connected(false);
        if (mode === 'play' || mode === 'leisure') input.act('Escape');
      }
      return;
    }
    if (this.index !== pad.index) {
      this.cancel();
      this.index = pad.index;
      this.connected(true);
    }
    this.device = pad;
    const held = pad.buttons.map((b) => b.pressed || b.value > 0.55),
      edge = (i: number) => held[i] && !this.previous[i];
    const [x, y] = stick(pad.axes[0], pad.axes[1]);
    const [rx, ry] = stick(pad.axes[2], pad.axes[3]);
    const rt = trigger(pad.buttons[7]?.value ?? 0),
      lt = trigger(pad.buttons[6]?.value ?? 0);
    if (mode !== this.lastMode) {
      this.lock = true;
      this.lastMode = mode;
      this.direction = 0;
    }
    if (this.lock) {
      this.lock = held.some(Boolean) || Math.hypot(x, y) > 0.28 || Math.hypot(rx, ry) > 0.28 || rt + lt > 0.12;
      this.previous = held;
      return;
    }
    if (mode === 'leisure') {
      if (edge(1) || edge(9)) input.act('Escape');
      else if (held[0] || held[2]) {
        input.padHeld.add('Space');
        if (edge(0) || edge(2)) input.act('Space');
      }
    } else if (mode !== 'play') {
      const dir =
        held[12] || y < -0.55
          ? -1
          : held[13] || y > 0.55
            ? 1
            : held[14] || x < -0.55
              ? -2
              : held[15] || x > 0.55
                ? 2
                : 0;
      this.repeat -= dt;
      if (edge(1) || edge(9) || edge(8)) {
        if (mode !== 'title') input.act('Escape');
      } else if (edge(0)) focusMenu(mode, 0, true);
      else if (dir && (this.direction !== dir || this.repeat <= 0)) {
        const active = document.activeElement;
        if (Math.abs(dir) === 2 && active instanceof HTMLInputElement && active.type === 'range') {
          if (dir > 0) active.stepUp();
          else active.stepDown();
          active.dispatchEvent(new Event('input', { bubbles: true }));
        } else focusMenu(mode, Math.sign(dir), false);
        this.repeat = this.direction === dir ? 0.15 : 0.36;
      }
      this.direction = dir;
    } else {
      if (rx || ry) {
        input.yaw += rx * dt * 2.85;
        input.pitch = clamp(input.pitch - ry * dt * 1.94, -1.41, 0.98);
        input.aimed = performance.now();
      }
      input.padX = x;
      input.padY = ctx.driving || ctx.operating ? clamp(rt - lt - y, -1, 1) : -y;
      const keys = [
        'KeyF',
        'ShiftLeft',
        'Space',
        'KeyV',
        ctx.driving ? 'KeyH' : 'KeyX',
        ctx.driving ? 'KeyL' : 'KeyQ',
        ctx.armed ? 'Mouse2' : '',
        ctx.armed ? 'KeyJ' : '',
        'KeyM',
        'Escape',
        'KeyR',
        'KeyC',
        'KeyP',
        ctx.driving || ctx.operating ? 'KeyT' : 'Tab',
        ctx.armed ? 'KeyU' : 'KeyZ',
        ctx.armed ? 'KeyG' : 'KeyI',
      ];
      for (let i = 0; i < keys.length; i++) {
        const key = keys[i];
        if (!key || !held[i]) continue;
        input.padHeld.add(key);
        if (edge(i)) input.act(key);
        if (this.context().mode !== mode) {
          this.clear();
          break;
        }
      }
    }
    this.previous = held;
  }
}
