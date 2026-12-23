// Every sound is generated live. There are no recordings.
const mtof = m => 440 * 2 ** ((m - 69) / 12);
const CHORDS = [[26, 38, 45, 50, 53], [34, 46, 53, 57, 60], [41, 48, 57, 60, 67], [36, 48, 55, 64, 71], [43, 50, 59, 62, 69], [33, 45, 55, 60, 64], [38, 50, 57, 66, 76]];
const NOTES = [[], [65, 70, 72], [65, 67, 69, 72, 77], [67, 71, 72, 76, 79], [67, 69, 71, 74, 76, 79], [57, 60, 64, 67, 69, 72], [74, 78, 81, 85, 86, 90]];
const near = (T, i, w = 1) => { const x = Math.max(0, 1 - Math.abs(T - i) / w); return x * x * (3 - 2 * x); };

export class Sound {
  constructor() { this.muted = false; this.T = 0; this.next = 0; this.step = 0; this.boat = 0; }
  start() {
    if (this.ctx) { if (this.ctx.state !== 'running') this.ctx.resume().catch(() => { }); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    const c = this.ctx = new AC(), N = c.sampleRate; c.resume().catch(() => { });
    this.out = c.createGain(); this.out.gain.value = 0; const comp = c.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 5; this.out.connect(comp).connect(c.destination);
    this.out.gain.setTargetAtTime(this.muted ? 0 : .8, c.currentTime, .6);
    // hall echo
    const ir = c.createBuffer(2, N * 3, N); for (let k = 0; k < 2; k++) { const d = ir.getChannelData(k); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / N * 1.9) * (i < 400 ? i / 400 : 1); }
    this.verb = c.createConvolver(); this.verb.buffer = ir; const vg = c.createGain(); vg.gain.value = .32; this.verb.connect(vg).connect(this.out);
    // hiss (white) and rumble (brown)
    const mk = f => { const b = c.createBuffer(1, N * 4, N), d = b.getChannelData(0); f(d); const L = N / 5 | 0; for (let i = 0; i < L; i++) { const k = i / L; d[i] = d[i] * k + d[d.length - L + i] * (1 - k); } return b; };
    this.white = mk(d => { for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; });
    this.brown = mk(d => { let l = 0; for (let i = 0; i < d.length; i++) { l = (l + .02 * (Math.random() * 2 - 1)) / 1.02; d[i] = l * 3.5; } });
    const bed = (buf, type, f, q, lfoRate, lfoDepth, fDepth = 0) => { const s = c.createBufferSource(); s.buffer = buf; s.loop = true; s.loopEnd = 3.75; const b = c.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; const a = c.createGain(); a.gain.value = 1 - lfoDepth; const g = c.createGain(); g.gain.value = 0; const l = c.createOscillator(); l.frequency.value = lfoRate; const lg = c.createGain(); lg.gain.value = lfoDepth; l.connect(lg).connect(a.gain); if (fDepth) { const lf = c.createGain(); lf.gain.value = fDepth; l.connect(lf).connect(b.frequency); } l.start(); s.connect(b).connect(a).connect(g).connect(this.out); s.start(0, Math.random() * 2); return g.gain; };
    this.beds = [
      [bed(this.brown, 'lowpass', 130, .8, .13, .3), T => near(T, 0, 1.1) * 1.5],
      [bed(this.white, 'bandpass', 900, .5, .55, .1, 500), T => near(T, 0, .8) * .018],
      [bed(this.white, 'lowpass', 620, .3, .11, .42, 260), T => near(T, 1, 1) * .20 + near(T, 2, 1) * .06],
      [bed(this.white, 'lowpass', 1500, .2, .17, .45, 500), T => near(T, 1, 1) * .05],
      [bed(this.white, 'bandpass', 520, 1.2, .09, .35, 180), T => near(T, 2, 1) * .13 + near(T, 3) * .05 + near(T, 4) * .035],
      [bed(this.brown, 'bandpass', 210, .6, .07, .2), T => near(T, 5, 1) * .55],
      [bed(this.white, 'highpass', 5200, .4, .05, .4), T => near(T, 6, .8) * .010],
    ];
    // warm chord that slides from one era to the next
    this.pad = c.createGain(); this.pad.gain.value = .0; this.lp = c.createBiquadFilter(); this.lp.type = 'lowpass'; this.lp.frequency.value = 500; this.pad.connect(this.lp); this.lp.connect(this.out); this.lp.connect(this.verb);
    this.osc = CHORDS[0].flatMap((m, i) => [-4, 5].map(d => { const o = c.createOscillator(); o.type = i < 2 ? 'triangle' : 'sawtooth'; o.detune.value = d + i; o.frequency.value = mtof(m); const g = c.createGain(); g.gain.value = i < 2 ? .16 : .045; o.connect(g).connect(this.pad); o.start(); return [o, i]; }));
    this.next = c.currentTime + .4;
  }
  mute(m) { this.muted = m; if (this.ctx) this.out.gain.setTargetAtTime(m ? 0 : .8, this.ctx.currentTime, .06); }
  tone(f, t, len, vol, type = 'sine', slide = 1, wet = .7) { const c = this.ctx, o = c.createOscillator(), g = c.createGain(), w = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (slide !== 1) o.frequency.exponentialRampToValueAtTime(Math.max(20, f * slide), t + len); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + len); w.gain.value = wet; o.connect(g); g.connect(this.out); g.connect(w).connect(this.verb); o.start(t); o.stop(t + len + .05); }
  burst(buf, t, len, vol, type, f0, f1, q = .7) { const c = this.ctx, s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); s.buffer = buf; s.loop = true; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f0, t); b.frequency.exponentialRampToValueAtTime(f1, t + len); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + Math.min(.03, len * .2)); g.gain.exponentialRampToValueAtTime(.0001, t + len); s.connect(b).connect(g); g.connect(this.out); g.connect(this.verb); s.start(t, Math.random() * 2); s.stop(t + len + .05); }
  get ok() { return this.ctx && this.ctx.state === 'running' && !this.muted; }
  update(T) {
    this.T = T; const c = this.ctx; if (!c || c.state !== 'running') return; const t = c.currentTime, i = Math.min(6, Math.round(T));
    for (const [g, f] of this.beds) g.setTargetAtTime(f(T), t, .25);
    if (this.era !== i) { this.era = i; for (const [o, k] of this.osc) o.frequency.setTargetAtTime(mtof(CHORDS[i][k]), t, .45); }
    this.pad.gain.setTargetAtTime([.5, .42, .5, .5, .45, .55, .6][i], t, .8); this.lp.frequency.setTargetAtTime([260, 480, 900, 1000, 900, 1100, 1700][i], t, .8);
    if (this.muted) { this.next = t + .1; return; }
    if (this.next < t - 1) this.next = t;
    while (this.next < t + .15) {
      const n = this.next, s = this.step++, R = Math.random, N = NOTES[i], p = a => a[(R() * a.length) | 0]; let d = .25;
      if (i === 0) { if (R() < .45) this.burst(this.white, n, .03 + R() * .06, .05 + R() * .08, 'bandpass', 900 + R() * 2600, 500, 3); if (R() < .06) this.burst(this.brown, n, 1.4, .8, 'lowpass', 160, 50); d = .12 + R() * .2; }
      else if (i === 1) { if (R() < .16) this.tone(mtof(p(N)), n, 2.6, .05, 'sine', 1, 1.4); d = .5; }
      else if (i === 2) { if (R() < .36) this.tone(mtof(p(N)), n, 2.2, .055, 'triangle', 1, 1.2); d = .45; }
      else if (i === 3) { if (R() < .5) { const f = 1900 + R() * 2100, k = 1 + (R() * 4 | 0); for (let j = 0; j < k; j++) this.tone(f * (1 + j * .04), n + j * .11, .09, .022, 'sine', R() < .5 ? 1.35 : .72, .8); } if (R() < .035) this.tone(105, n, 1.5, .16, 'sawtooth', .62, 1.2); if (R() < .16) this.tone(mtof(p(N)), n, 1.8, .045, 'triangle', 1, 1.2); d = .3; }
      else if (i === 4) { const pat = [0, 2, 4, 2, 3, 5, 4, 2, 1, 3, 5, 3, 4, 2, 1, -1]; const k = pat[s % 16]; if (k >= 0 && R() < .85) { this.tone(mtof(N[k]), n, .75, .085, 'triangle', 1, .6); this.tone(mtof(N[k] + 12), n, .28, .03, 'sine', 1, .6); } if (s % 32 === 0) for (const h of [1, 2.01, 2.98]) this.tone(392 * h, n, 2.4 / h, .045 / h, 'sine', 1, 1); d = .24; }
      else if (i === 5) { const k = [0, 3, 2, 5, 1, 4, 3, 5][s % 8]; this.tone(mtof(N[k]), n, .5, .04, 'triangle', 1, 1); if (s % 4 === 0) this.tone(58, n, .22, .22, 'sine', .7, .1); if (s % 4 === 2) this.burst(this.white, n, .05, .025, 'highpass', 6000, 8000); if (R() < .012) this.tone(420, n, .5, .02, 'square', 1, .5); d = .27; }
      else { const k = [0, 2, 4, 1, 3, 5, 4, 2][s % 8]; this.tone(mtof(N[k]), n, 1.1, .036, 'sine', 1, 1.6); if (s % 24 === 5) for (let j = 0; j < 3; j++) this.tone(1480, n + j * .12, .07, .022, 'sine', 1, .8); d = .2; }
      this.next += d;
    }
  }
  tick() { if (this.ok) { const t = this.ctx.currentTime; this.tone(880, t, .12, .06, 'sine', 1.4, .5); } }
  whoosh(len) { if (this.ok) { const t = this.ctx.currentTime; this.burst(this.white, t, len, .35, 'bandpass', 300, 2600, 1.2); this.tone(900, t, len, .05, 'sawtooth', .3, .4); } }
  boom(wet) { if (!this.ok) return; const t = this.ctx.currentTime; this.tone(120, t, 1.5, .95, 'sine', .22, .5); this.burst(this.brown, t, 2.2, 1.6, 'lowpass', 900, 60); this.burst(this.white, t, .22, .5, 'lowpass', 5000, 500); if (wet) this.burst(this.white, t + .05, 1.7, .4, 'bandpass', 2600, 420, .5); }
  born() { if (this.ok) { const t = this.ctx.currentTime;[62, 69, 74, 78, 81].forEach((m, i) => this.tone(mtof(m), t + i * .07, 1.4, .07, 'triangle', 1, 1.2)); } }
}
