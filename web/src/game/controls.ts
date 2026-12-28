import { clamp } from './spatial';

export const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
export class Input {
  held = new Set<string>();
  padHeld = new Set<string>();
  padX = 0;
  padY = 0;
  yaw = 0;
  pitch = -0.12;
  aimed = 0;
  stickX = 0;
  stickY = 0;
  act: (key: string) => void = () => {};
  active = false;
  touch = matchMedia('(pointer:coarse)').matches;
  constructor(private canvas: HTMLCanvasElement) {
    let look = -1,
      sx = 0,
      sy = 0,
      joy = -1;
    const buttons = new Map<number, string>();
    const joystick = $('pad'),
      nub = $('nub');
    const release = () => {
      this.held.clear();
      this.padHeld.clear();
      this.padX = this.padY = 0;
      buttons.clear();
      look = joy = -1;
      this.stickX = this.stickY = 0;
      nub.style.transform = '';
      document.querySelectorAll('.down').forEach((el) => el.classList.remove('down'));
    };
    this.reset = release;
    const touch = () => {
      this.touch = true;
      document.body.classList.add('touch');
    };
    if (this.touch) touch();
    const keys =
      'KeyZ KeyW KeyS KeyA KeyD KeyV KeyF KeyM KeyH KeyJ KeyL KeyE KeyR KeyK KeyC KeyB KeyN KeyI KeyO KeyT KeyY KeyP KeyQ KeyG KeyX KeyU Digit0 Digit1 Digit2 Digit3 Digit4 Digit5 Digit6 ArrowUp ArrowDown ArrowLeft ArrowRight Space Escape ShiftLeft ShiftRight Enter Backspace Tab'.split(
        ' ',
      );
    addEventListener('keydown', (e) => {
      if (
        !this.active &&
        (e.code === 'Tab' ||
          e.code.startsWith('Arrow') ||
          e.code === 'Space' ||
          (e.target instanceof HTMLInputElement && e.code !== 'Escape'))
      )
        return;
      if (e.ctrlKey || e.metaKey || e.altKey || !keys.includes(e.code)) return;
      if (e.code === 'Enter' && document.activeElement?.tagName === 'BUTTON' && !this.active) return;
      e.preventDefault();
      this.held.add(e.code);
      if (!e.repeat) this.act(e.code);
    });
    addEventListener('keyup', (e) => this.held.delete(e.code));
    addEventListener('blur', release);
    addEventListener('mouseup', (e) => this.held.delete('Mouse' + e.button));
    const rotate = (dx: number, dy: number) => {
      this.yaw += clamp(dx, -120, 120) * 0.004;
      this.pitch = clamp(this.pitch - dy * 0.0034, -1.41, 0.98);
      this.aimed = performance.now();
    };
    canvas.addEventListener('pointerdown', (e) => {
      if (!this.active) return;
      if (e.pointerType === 'mouse' && (e.button === 0 || e.button === 2)) {
        const id = 'Mouse' + e.button;
        this.held.add(id);
        this.act(id);
      }
      if (e.pointerType === 'touch') touch();
      if (look !== -1) return;
      look = e.pointerId;
      sx = e.clientX;
      sy = e.clientY;
      canvas.setPointerCapture(look);
      if (e.pointerType === 'mouse' && e.button === 0 && document.pointerLockElement !== canvas) this.lock();
    });
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    addEventListener('mousemove', (e) => {
      if (this.active && document.pointerLockElement === canvas) rotate(e.movementX, e.movementY);
    });
    const moveJoystick = (e: PointerEvent) => {
      const b = joystick.getBoundingClientRect(),
        radius = b.width * 0.32,
        dx = (e.clientX - b.x - b.width * 0.5) / radius,
        dy = (e.clientY - b.y - b.height * 0.5) / radius;
      const norm = Math.max(1, Math.hypot(dx, dy));
      this.stickX = dx / norm;
      this.stickY = -dy / norm;
      nub.style.transform = `translate(${this.stickX * radius}px,${-this.stickY * radius}px)`;
    };
    joystick.onpointerdown = (e) => {
      if (joy !== -1) return;
      joy = e.pointerId;
      joystick.setPointerCapture(joy);
      moveJoystick(e);
    };
    addEventListener('pointermove', (e) => {
      if (e.pointerId === joy) moveJoystick(e);
      if (!this.active || look !== e.pointerId || document.pointerLockElement === canvas) return;
      rotate(e.clientX - sx, e.clientY - sy);
      sx = e.clientX;
      sy = e.clientY;
    });
    for (const el of document.querySelectorAll<HTMLElement>('[data-hold]')) {
      el.onpointerdown = (e) => {
        if (!this.active) return;
        e.preventDefault();
        el.setPointerCapture(e.pointerId);
        const k = el.dataset.hold!;
        buttons.set(e.pointerId, k);
        this.held.add(k);
        this.act(k);
        el.classList.add('down');
      };
    }
    for (const el of document.querySelectorAll<HTMLElement>('[data-key]')) {
      // Browsers only synthesize click for the primary touch. Other fingers
      // must be able to pause, dodge and use actions while moving or aiming.
      el.onpointerdown = (e) => {
        if (this.active && e.pointerType === 'touch' && !e.isPrimary) {
          e.preventDefault();
          this.act(el.dataset.key!);
        }
      };
      el.onclick = () => {
        el.blur();
        this.act(el.dataset.key!);
      };
    }
    const up = (e: PointerEvent) => {
      if (look === e.pointerId) look = -1;
      if (joy === e.pointerId) {
        joy = -1;
        nub.style.transform = '';
        this.stickX = this.stickY = 0;
      }
      const k = buttons.get(e.pointerId);
      if (!k) return;
      this.held.delete(k);
      buttons.delete(e.pointerId);
      document.querySelectorAll(`[data-hold="${k}"]`).forEach((el) => el.classList.remove('down'));
    };
    addEventListener('pointerup', up);
    addEventListener('pointercancel', up);
  }
  reset: () => void;
  lock() {
    if (this.touch || !this.canvas.requestPointerLock) return;
    try {
      this.canvas.requestPointerLock()?.catch(() => {});
    } catch {}
  }
  unlock() {
    if (document.pointerLockElement) document.exitPointerLock();
    this.reset();
  }
  down(...keys: string[]) {
    return keys.some((k) => this.held.has(k) || this.padHeld.has(k));
  }
  get forward() {
    return clamp(
      +this.down('KeyW', 'ArrowUp') - +this.down('KeyS', 'ArrowDown') + this.stickY + this.padY,
      -1,
      1,
    );
  }
  get right() {
    return clamp(
      +this.down('KeyD', 'ArrowRight') - +this.down('KeyA', 'ArrowLeft') + this.stickX + this.padX,
      -1,
      1,
    );
  }
}
