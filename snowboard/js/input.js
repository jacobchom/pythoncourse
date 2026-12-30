// Keyboard, gamepad and touch, merged into one state the simulation reads.
const KEYS = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd', Space: 'j', KeyQ: 'indy', KeyE: 'melon', KeyF: 'method', KeyZ: 'nose', KeyX: 'tail' };
const GRABS = ['indy', 'melon', 'method', 'nose', 'tail'];

export class Input {
  constructor(game) {
    this.g = game; this.k = {}; this.pad = {}; this.touch = {}; this.steer = 0;
    addEventListener('keydown', (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const run = game.state === 'run';
      if (e.code === 'Escape' || e.code === 'KeyP') { if (run || game.state === 'paused') { e.preventDefault(); game.pause(); } return; }
      if (!run) return;
      if (KEYS[e.code]) { this.k[KEYS[e.code]] = true; e.preventDefault(); }
      if (e.repeat) return;
      if (e.code === 'KeyC' || e.code === 'Tab') { e.preventDefault(); game.nextView(); }
      if (e.code === 'Space') game.skipFall();
      if (e.code === 'KeyR') { if (game.sim.hard) game.again(); else if (game.sim.mode !== 'done') { game.sim.recover(); game.sim.combo = 1; } }
      if (/^Digit[123]$/.test(e.code)) game.setView(['chase', 'pov', 'front'][e.code[5] - 1]);
    });
    addEventListener('keyup', (e) => { if (KEYS[e.code]) this.k[KEYS[e.code]] = false; });
    addEventListener('blur', () => this.clear());
    // touch: left half is an analogue stick, buttons are on the right
    const stick = document.getElementById('stick'); let id = null, x0 = 0, y0 = 0;
    stick.addEventListener('pointerdown', (e) => { id = e.pointerId; x0 = e.clientX; y0 = e.clientY; stick.setPointerCapture(id); });
    stick.addEventListener('pointermove', (e) => { if (e.pointerId !== id) return; const dx = (e.clientX - x0) / 60, dy = (e.clientY - y0) / 60; this.touch.s = Math.max(-1, Math.min(1, Math.abs(dx) < 0.12 ? 0 : dx)); this.touch.u = dy < -0.75; this.touch.d = dy > 0.75; });
    for (const t of ['pointerup', 'pointercancel']) stick.addEventListener(t, (e) => { if (e.pointerId === id) { id = null; this.touch.s = 0; this.touch.u = this.touch.d = false; } });
    document.querySelectorAll('[data-t]').forEach((b) => {
      const n = b.dataset.t;
      b.addEventListener('pointerdown', (e) => { e.preventDefault(); if (n === 'view') return game.nextView(); if (n === 'jump') game.skipFall(); this.touch[n] = true; b.setPointerCapture(e.pointerId); });
      for (const t of ['pointerup', 'pointercancel']) b.addEventListener(t, () => { this.touch[n] = false; });
    });
  }
  clear() { this.k = {}; this.touch = {}; }
  poll() {
    const p = navigator.getGamepads?.().find?.((q) => q && q.connected); if (!p) { this.pad = {}; return; }
    const b = (i) => !!p.buttons[i]?.pressed, dz = (v) => (Math.abs(v) < 0.14 ? 0 : v), edge = (i) => b(i) && !this.prev?.[i];
    this.pad = { s: dz(p.axes[0] || 0) || (b(15) ? 1 : b(14) ? -1 : 0), u: b(7) || b(12) || p.axes[1] < -0.6, d: b(6) || b(13) || p.axes[1] > 0.6, j: b(0), grab: b(2) ? 'indy' : b(1) ? 'melon' : b(3) ? 'method' : b(4) ? 'nose' : b(5) ? 'tail' : null };
    const g = this.g; if (edge(8)) g.nextView(); if (edge(9)) g.pause(); if (g.state !== 'run' && g.state !== 'paused' && edge(0)) document.activeElement?.click?.();
    this.prev = p.buttons.map((x) => x.pressed);
  }
  read() {
    const { k, pad, touch } = this;
    const s = (k.r ? 1 : 0) - (k.l ? 1 : 0) || pad.s || touch.s || 0;
    return { steer: s, up: !!(k.u || pad.u || touch.u), down: !!(k.d || pad.d || touch.d), jump: !!(k.j || pad.j || touch.jump), grab: GRABS.find((g) => k[g]) || pad.grab || (touch.grab ? 'indy' : null) };
  }
}
