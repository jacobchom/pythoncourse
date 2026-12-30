// All sound is synthesised: wind, edge hiss, ice scrape, landings, rails.
export class Audio {
  start() {
    if (this.c) { this.c.resume(); return; }
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
    const c = (this.c = new C()), len = c.sampleRate * 4, b = c.createBuffer(1, len, c.sampleRate), d = b.getChannelData(0);
    let p = 0; for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; p = p * 0.96 + w * 0.04; d[i] = w * 0.5 + p * 2; }
    this.noise = b; this.out = c.createGain(); this.out.gain.value = 0.8; this.out.connect(c.destination);
    const loop = (type, f, q) => { const s = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain(); s.buffer = b; s.loop = true; fl.type = type; fl.frequency.value = f; fl.Q.value = q; g.gain.value = 0; s.connect(fl).connect(g).connect(this.out); s.start(0, Math.random() * 3); return { f: fl.frequency, g: g.gain, q: fl.Q }; };
    this.wind = loop('bandpass', 300, 0.7); this.gust = loop('bandpass', 900, 2.5); this.slide = loop('bandpass', 1800, 0.6); this.carve = loop('highpass', 2600, 0.7); this.rail = loop('bandpass', 3200, 9);
  }
  mute(m) { if (this.out) this.out.gain.value = m ? 0 : 0.8; }
  update(r, t, pov, paused) {
    if (!this.c) return;
    const n = this.c.currentTime, set = (p, v) => p.setTargetAtTime(v, n, 0.06), s = Math.min(1, r.speed / 38), on = paused ? 0 : 1, gr = r.mode === 'ground' || r.mode === 'done' ? on : 0, ice = r.surf.ice;
    set(this.wind.g, on * (0.02 + s * s * 0.55) * (pov ? 1.25 : 0.9)); set(this.wind.f, 180 + s * 620); set(this.gust.g, on * s * 0.16 * (0.6 + 0.4 * Math.sin(t * 1.7) * Math.sin(t * 0.63))); set(this.gust.f, 600 + s * 900 + 200 * Math.sin(t * 0.9));
    set(this.slide.g, gr * s * 0.20 * (1 + ice)); set(this.slide.f, 900 + s * 1500 + ice * 1400); set(this.carve.g, gr * Math.min(1, Math.abs(r.lean) * 0.7 + r.skid + r.brake) * s * (0.30 + ice * 0.2)); set(this.carve.f, 2200 + ice * 2500);
    set(this.rail.g, r.mode === 'rail' ? 0.5 * on : 0);
  }
  hit(k, tone = 90) {
    if (!this.c) return; const c = this.c, n = c.currentTime, o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(tone, n); o.frequency.exponentialRampToValueAtTime(36, n + 0.18); g.gain.setValueAtTime(0.7 * k, n); g.gain.exponentialRampToValueAtTime(0.001, n + 0.28); o.connect(g).connect(this.out); o.start(); o.stop(n + 0.3);
    const s = c.createBufferSource(), f = c.createBiquadFilter(), h = c.createGain(); s.buffer = this.noise; f.type = 'lowpass'; f.frequency.value = 1500; h.gain.setValueAtTime(0.8 * k, n); h.gain.exponentialRampToValueAtTime(0.001, n + 0.4); s.connect(f).connect(h).connect(this.out); s.start(0, Math.random() * 3, 0.45);
  }
  chime(k) { if (!this.c) return; const c = this.c, n = c.currentTime; [0, 7].forEach((st, i) => { const o = c.createOscillator(), g = c.createGain(); o.type = 'triangle'; o.frequency.value = 392 * Math.pow(2, (st + k * 2) / 12); g.gain.setValueAtTime(0, n + i * 0.07); g.gain.linearRampToValueAtTime(0.09, n + i * 0.07 + 0.01); g.gain.exponentialRampToValueAtTime(0.001, n + i * 0.07 + 0.5); o.connect(g).connect(this.out); o.start(n + i * 0.07); o.stop(n + i * 0.07 + 0.55); }); }
}
