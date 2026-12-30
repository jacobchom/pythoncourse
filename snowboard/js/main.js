import * as THREE from '../vendor/three.module.min.js';
import { MAPS } from './maps.js';
import { Course } from './terrain.js';
import { Rider } from './physics.js';
import { autopilot } from './autopilot.js';
import { bakeTextures } from './textures.js';
import { Sky } from './sky.js';
import { World } from './world.js';
import { buildRiderGeometry, RiderView } from './rider.js';
import { Post } from './post.js';
import { Effects } from './effects.js';
import { Cameras, VIEWS, VIEW_NAMES } from './cameras.js';
import { Audio } from './audio.js';
import { Input } from './input.js';
import { damp, sat } from './noise.js';

const $ = (id) => document.getElementById(id);
const Q = {
  low: { scale: 0.7, dpr: 1, msaa: 0, shadow: 1024, shadowRange: 40, ao: 6, vol: 8, rays: 10, mb: 6, reflect: 512, trees: 55, lod: 0.6, far: 120, sky: 1024, tex: 512, parts: 900 },
  medium: { scale: 1, dpr: 1, msaa: 2, shadow: 2048, shadowRange: 48, ao: 8, vol: 14, rays: 16, mb: 8, reflect: 768, trees: 85, lod: 1, far: 170, sky: 2048, tex: 1024, parts: 1800 },
  high: { scale: 1, dpr: 1.5, msaa: 4, shadow: 4096, shadowRange: 55, ao: 12, vol: 22, rays: 24, mb: 12, reflect: 1280, trees: 125, lod: 1.3, far: 230, sky: 3072, tex: 1024, parts: 3000 },
};
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('fallline.' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('fallline.' + k, JSON.stringify(v)); } catch { /* private mode */ } } };

class Game {
  constructor() {
    const canvas = $('view');
    this.r = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance', stencil: false });
    const r = this.r; r.outputColorSpace = THREE.LinearSRGBColorSpace; r.toneMapping = THREE.NoToneMapping; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.setClearColor(0, 1); r.info.autoReset = false;
    this.opt = { quality: null, blur: 1, motion: 1, sound: true, view: 'chase', ...store.get('options', {}) };
    this.quality = Q[this.opt.quality] ? this.opt.quality : this.guess();
    this.cams = new Cameras(); this.cams.view = VIEWS.includes(this.opt.view) ? this.opt.view : 'chase';
    this.audio = new Audio(); this.input = new Input(this); this.time = 0; this.state = 'loading'; this.dyn = 1; this.slowT = 0; this.flash = 0; this.fade = 0; this.drops = 0;
    this.sel = 0; this.ui(); addEventListener('resize', () => this.resize());
    document.addEventListener('visibilitychange', () => { if (document.hidden && this.state === 'run') this.pause(); });
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.fail('The graphics driver reset. Reload the page to ride again.'); });
  }

  guess() {
    const gl = this.r.getContext(), x = gl.getExtension('WEBGL_debug_renderer_info'), n = x ? gl.getParameter(x.UNMASKED_RENDERER_WEBGL) : '';
    if (matchMedia('(pointer:coarse)').matches || /SwiftShader|llvmpipe|Mali|Adreno|PowerVR/i.test(n)) return 'low';
    if (/Intel/i.test(n) && !/Arc/i.test(n)) return 'medium';
    return 'high';
  }

  fail(msg) { this.state = 'failed'; $('loading').hidden = false; $('loadText').textContent = msg; $('bar').style.width = '0'; }

  // Runs a generator without blocking the page; its yields drive the progress bar.
  async run(gen, from, to) {
    let t = performance.now();
    for (;;) { const s = gen.next(); if (s.done) break; if (performance.now() - t > 24) { this.progress(from + (to - from) * (s.value || 0)); await new Promise((f) => setTimeout(f)); t = performance.now(); } }
    this.progress(to);
  }
  progress(p) { $('bar').style.width = (p * 100).toFixed(1) + '%'; }

  async load(id, then) {
    const map = MAPS.find((m) => m.id === id), token = (this.token = {}); this.state = 'loading'; document.body.dataset.state = 'loading';
    $('loading').hidden = false; $('loadText').textContent = 'Shaping ' + map.name; this.progress(0);
    await new Promise((f) => setTimeout(f, 30));
    const q = (this.q = Q[this.quality]);
    if (!this.tex || this.texSize !== q.tex) { this.tex = bakeTextures(this.r, q.tex); this.texSize = q.tex; }
    await this.run(buildRiderGeometry(), 0.02, 0.22); if (this.token !== token) return;
    this.world?.dispose(); this.sky?.dispose(); this.post?.free();
    const course = new Course(map), e = (map.sun.el * Math.PI) / 180, a = (map.sun.az * Math.PI) / 180;
    await this.run(course.generate({ x: Math.sin(a) * Math.cos(e), y: Math.sin(e), z: -Math.cos(a) * Math.cos(e) }), 0.22, 0.55); if (this.token !== token) return;
    $('loadText').textContent = 'Growing the forest';
    const w = (this.world = new World(this.r, course, this.tex, q)); await this.run(w.build(), 0.55, 0.78);
    $('loadText').textContent = 'Baking the sky';
    this.sky = new Sky(this.r, map, w.sunDir, q.sky); await this.run(this.sky.bake(), 0.78, 0.94);
    w.scene.add(this.sky.mesh); w.scene.environment = this.sky.env.texture; w.scene.environmentIntensity = map.sky.night ? 1.25 : 1.0;
    this.map = map; this.course = course; this.sim = new Rider(course); w.crowd = this.sim.crowd; this.view = new RiderView(w.U, this.tex); w.scene.add(this.view.root);
    const amb = map.sky.night ? new THREE.Vector3(0.05, 0.065, 0.10) : new THREE.Vector3(0.30, 0.36, 0.46);
    this.fx = new Effects(w, q.parts, amb);
    this.post = new Post(this.r, q); this.resize(); this.post.setMap(map, this.sky, w);
    $('loadText').textContent = 'Waxing the board'; this.progress(0.96); await new Promise((f) => setTimeout(f, 20));
    this.restart(true);
    const v = this.cams.view; for (const c of VIEWS) { this.cams.view = c; this.frame(1 / 60, true); } this.cams.view = v; // compile every shader now, not mid-run
    this.progress(1); $('loading').hidden = true; this.loaded = id; then();
  }

  restart(quiet) {
    this.sim.reset(); this.cams.reset(); this.view.first = true; this.world.resetTracks(new THREE.Vector3(this.sim.x, this.sim.y, this.sim.z)); this.fx.life.fill(0); this.post.cut = true; this.fade = 0; this.drops = 0.25; this.count = quiet ? 0 : quiet === false ? 1.15 : 2.2; this.toast = 0; $('trick').classList.remove('on');
  }

  // One life: every ride of a survival course is a numbered attempt.
  attempt(quick) {
    this.restart(quick ? false : undefined);
    if (this.map.hard) { const r = this.record(); r.tries++; this.saveRecord(r); $('tries').textContent = 'Attempt ' + r.tries; }
    else $('tries').textContent = '';
    this.marks();
  }
  record() { return { tries: 0, best: 0, clear: 0, ...store.get('survival', {})[this.map.id] }; }
  saveRecord(r) { const all = store.get('survival', {}); all[this.map.id] = r; store.set('survival', all); }
  marks() { const b = this.map.hard ? this.record().best : 0; $('bestMark').hidden = !(b > 0 && b < 1); $('bestMark').style.top = b * 100 + '%'; }
  again() { const s = this.sim; if (this.state === 'run' && this.map.hard && s.mode !== 'done' && this.count <= 0) { this.reach(); this.attempt(true); } }
  skipFall() { if (this.sim?.hard && this.sim.mode === 'crash' && this.sim.crashT > 0.35) { this.again(); this.input.clear(); } }
  reach() { const r = this.record(), p = Math.min(0.99, this.sim.far / this.map.length), rec = p > r.best && !r.clear; if (p > r.best) { r.best = p; this.saveRecord(r); } return { p, rec }; }

  menu() { this.bests(); this.state = 'menu'; document.body.dataset.state = 'menu'; this.restart(true); this.menuT = 0; $('play').focus({ preventScroll: true }); }
  play() {
    this.audio.start(); this.audio.mute(!this.opt.sound);
    const id = MAPS[this.sel].id, go = () => { this.attempt(); this.cams.view = this.opt.view; this.setState('run'); $('view').focus(); };
    this.loaded === id ? go() : this.load(id, go);
  }
  setState(s) { this.state = s; document.body.dataset.state = s; this.input.clear(); $('viewName').textContent = VIEW_NAMES[this.cams.view]; }
  pause() { if (this.state === 'run') { this.setState('paused'); $('resume').focus(); } else if (this.state === 'paused') this.setState('run'); }
  setView(v) { this.cams.view = v; this.opt.view = v; store.set('options', this.opt); $('viewName').textContent = VIEW_NAMES[v]; $('viewName').classList.remove('ping'); void $('viewName').offsetWidth; $('viewName').classList.add('ping'); document.querySelectorAll('[data-view]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.view === v)); }
  nextView() { if (this.state === 'run') this.setView(VIEWS[(VIEWS.indexOf(this.cams.view) + 1) % 3]); }

  resize() {
    if (!this.q) return;
    const w = innerWidth, h = innerHeight, d = Math.min(devicePixelRatio || 1, this.q.dpr) * this.q.scale * this.dyn;
    this.r.setPixelRatio(1); this.r.setSize(Math.max(320, Math.round(w * d)), Math.max(180, Math.round(h * d)), false);
    const s = this.r.getDrawingBufferSize(new THREE.Vector2()); this.cams.cam.aspect = w / h; this.post?.resize(s.x, s.y); this.hpx = s.y / 2;
  }

  ui() {
    $('maps').innerHTML = MAPS.map((m, i) => {
      const c = new Course(m), N = 60, L = m.length, top = c.base(0), bot = c.base(L), y = (s) => 6 + 58 * (top - c.base(s)) / (top - bot);
      const line = Array.from({ length: N + 1 }, (_, k) => `${(k / N * 300).toFixed(1)},${y(k / N * L).toFixed(1)}`).join(' ');
      return `<button class="run" role="radio" aria-checked="${!i}" data-i="${i}" id="run-${m.id}"><span class="nm">${m.name}</span><span class="pl">${m.place}</span><svg viewBox="0 0 300 72" preserveAspectRatio="none" aria-hidden="true"><polygon points="0,72 ${line} 300,72"/><polyline points="${line}"/>${c.kickers.map((k) => `<circle cx="${k.s / L * 300}" cy="${y(k.s)}" r="2.6"/>`).join('')}</svg><span class="st">${(L / 1000).toFixed(1)} km · ${Math.round(top - bot)} m drop<b class="best"></b></span></button>`;
    }).join('');
    const pick = (i) => { this.sel = i; document.querySelectorAll('.run').forEach((b, k) => { b.setAttribute('aria-checked', k === this.sel); b.tabIndex = k === this.sel ? 0 : -1; b.hidden = !!MAPS[k].hard !== !!MAPS[this.sel].hard; }); document.querySelectorAll('[data-set]').forEach((b) => b.setAttribute('aria-pressed', (b.dataset.set === 'hard') === !!MAPS[this.sel].hard)); store.set('last', MAPS[this.sel].id); $('blurb').textContent = MAPS[this.sel].blurb; };
    this.pick = pick;
    $('maps').addEventListener('click', (e) => { const b = e.target.closest('.run'); if (b) pick(+b.dataset.i); });
    $('maps').addEventListener('dblclick', (e) => { if (e.target.closest('.run')) this.play(); });
    $('maps').addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (d) { e.preventDefault(); const set = MAPS.map((m, i) => i).filter((i) => !!MAPS[i].hard === !!MAPS[this.sel].hard); pick(set[(set.indexOf(this.sel) + d + set.length) % set.length]); document.querySelectorAll('.run')[this.sel].focus(); } });
    document.querySelectorAll('[data-set]').forEach((b) => { b.onclick = () => pick(MAPS.findIndex((m) => !!m.hard === (b.dataset.set === 'hard'))); });
    pick(0); this.bests();
    $('play').onclick = () => this.play(); $('resume').onclick = () => this.pause(); $('pauseBtn').onclick = () => this.pause();
    for (const b of document.querySelectorAll('[data-act=retry]')) b.onclick = () => { this.attempt(); this.setState('run'); };
    for (const b of document.querySelectorAll('[data-act=menu]')) b.onclick = () => { this.menu(); };
    document.querySelectorAll('[data-view]').forEach((b) => { b.onclick = () => this.setView(b.dataset.view); b.setAttribute('aria-pressed', b.dataset.view === this.opt.view); });
    const o = this.opt, sync = () => { $('q').value = this.quality; $('blur').checked = o.blur > 0; $('motion').checked = o.motion >= 1; $('sound').checked = o.sound; this.cams.motion = o.motion; };
    sync(); this.cams.motion = o.motion;
    $('blur').onchange = (e) => { o.blur = e.target.checked ? 1 : 0; store.set('options', o); };
    $('motion').onchange = (e) => { o.motion = this.cams.motion = e.target.checked ? 1 : 0.25; store.set('options', o); };
    $('sound').onchange = (e) => { o.sound = e.target.checked; this.audio.mute(!o.sound); store.set('options', o); };
    $('q').onchange = (e) => { this.quality = o.quality = e.target.value; store.set('options', o); this.dyn = 1; const id = this.loaded; this.load(id, () => this.menu()); };
  }
  bests() { const b = store.get('best', {}), sv = store.get('survival', {}); document.querySelectorAll('.run').forEach((el, i) => { const m = MAPS[i], x = b[m.id], h = sv[m.id]; el.querySelector('.best').textContent = m.hard ? (h?.clear ? `Cleared on try ${h.clear}` : h?.best ? `Best ${Math.floor(h.best * 100)}% · ${h.tries} tries` : 'Not cleared') : x ? `Best ${x.score.toLocaleString('en-US')}` : ''; }); }

  finish() {
    const s = this.sim, all = store.get('best', {}), old = all[this.map.id]; const rec = !old || s.score > old.score;
    if (rec) { all[this.map.id] = { score: s.score, time: s.time }; store.set('best', all); this.bests(); }
    let h = null; if (this.map.hard) { h = this.record(); h.first = !h.clear; if (h.first) h.clear = h.tries; h.best = 1; this.saveRecord({ tries: h.tries, best: 1, clear: h.clear }); this.bests(); }
    $('fTitle').textContent = h ? (h.first ? `Cleared on attempt ${h.tries}` : 'Cleared again') : rec && old ? 'New best run' : this.map.name;
    $('fStats').innerHTML = [['Score', s.score.toLocaleString('en-US')], ['Time', clock(s.time)], ['Top speed', Math.round(s.top * 3.6) + ' km/h'], ['Longest air', s.bestAir.toFixed(1) + ' s'], ['Tricks', s.tricks], h ? ['Attempts', h.tries] : ['Falls', s.crashes]].map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('');
    setTimeout(() => { if (this.state === 'run' && s.mode === 'done') { this.setState('finish'); document.querySelector('#finish [data-act=retry]').focus(); } }, 1900);
  }

  events() {
    const s = this.sim, live = this.state === 'run';
    for (const e of s.events) {
      if (e.type === 'land') { const k = sat(e.impact / 12); this.fx.burst(s, k); this.cams.kick(-1.6 * k - 0.4, (Math.random() - 0.5) * 2.5 * k); if (live) this.audio.hit(0.25 + k * 0.7); this.drops = Math.min(1, this.drops + k * 0.45); }
      if (e.type === 'takeoff') { this.cams.kick(0.5); if (live && e.popped) this.audio.hit(0.25, 150); }
      if (e.type === 'crash') { this.fx.burst(s, 1); this.cams.kick(-5, 7); this.flash = 0.35; this.drops = 1; if (live) { this.audio.hit(1, 70); const h = this.map.hard && this.reach(); this.say(e.why, h ? `${Math.floor(h.p * 100)}% down${h.rec ? ' · furthest yet' : ''}` : 'Wipeout', false, true); } }
      if (e.type === 'fail') { live ? this.attempt(true) : this.restart(true); break; }
      if (e.type === 'thud') { this.fx.burst(s, 0.5); if (live) this.audio.hit(0.5); }
      if (e.type === 'grind' && live) this.audio.hit(0.5, 420);
      if (e.type === 'recover') { this.post.cut = true; this.cams.reset(); this.fade = 0; this.view.first = true; this.world.tPrev = null; }
      if (e.type === 'trick' && live) { this.say(e.name, '+' + e.pts.toLocaleString('en-US') + (e.combo > 1 ? `  ×${e.combo}` : ''), e.clean); this.audio.chime(Math.min(e.combo, 6)); }
      if (e.type === 'finish' && live) this.finish();
    }
    s.events.length = 0;
  }
  say(a, b, clean, bad) { $('trickName').textContent = a; $('trickPts').textContent = b; const t = $('trick'); t.classList.toggle('clean', !!clean); t.classList.toggle('bad', !!bad); t.classList.remove('on'); void t.offsetWidth; t.classList.add('on'); this.toast = 2.4; }

  // One frame of simulation and drawing. Also called directly by the automated checks.
  frame(dt, force) {
    const s = this.sim, st = this.state, moving = st === 'run' || st === 'menu' || st === 'finish' || force;
    this.time += moving ? dt : 0;
    if (st === 'menu') {
      this.menuT += dt; const k = Math.floor(this.menuT / 9) % 3; const v = ['front', 'chase', 'chase'][k]; if (v !== this.cams.view) this.cams.view = v;
      s.update(dt, autopilot(s, this.course, s.speed < 19)); if (s.mode === 'done' || s.time > 90) this.restart(true);
    } else if (st === 'run' || st === 'finish' || force) {
      this.count = Math.max(0, this.count - dt);
      const inp = this.auto ? this.auto(s, this.course) : this.input.read(dt);
      if (this.count > 0.6) { s.vx = 0; s.vy = 0; s.vz = -0.01; s.x = this.course.cx(0); s.z = 0; s.time = 0; s.yaw = Math.PI / 2; s.y = this.course.h(s.x, 0); } else s.update(dt, inp);
    }
    if (moving) this.events();
    const w = this.world, pov = this.cams.view === 'pov' && s.mode !== 'x';
    w.U.uWind.value = 0.25 + sat(s.speed / 30);
    if (moving) { this.view.update(s, dt, pov); this.view.setPOV(pov); if (this.cams.update(s, this.view, this.course, dt, this.time)) this.post.cut = true; }
    const cam = this.cams.cam, p = this._p || (this._p = new THREE.Vector3()); p.set(s.x, s.y, s.z);
    if (moving) {
      const on = (s.mode === 'ground' || s.mode === 'done') && !s.surf.lake, e = Math.abs(s.lean);
      w.stampTrack(p, on, 0.10 + 0.05 * (1 - e) + 0.22 * s.brake + s.skid * 0.10, 0.30 + 0.32 * e + 0.25 * s.brake + s.surf.powder * 0.4);
      this.fx.update(dt, s, cam, this.hpx);
      this.flash = damp(this.flash, 0, 4, dt); this.fade = damp(this.fade, 1, 5, dt); this.drops = damp(this.drops, 0.10 + this.map.snowfall * 0.25, 0.25, dt);
    }
    w.update(this.time, p, cam); this.sky.mesh.material.uniforms.time.value = this.time;
    const r = this.r; r.info.reset();
    w.renderReflection(cam, this.sky);
    this.sunVis = damp(this.sunVis || 0, this.sunSeen(cam) ? 1 : 0, 10, dt);
    const lite = this.dyn < 0.56;
    this.post.render(cam, dt, { time: this.time, base: this.course.base(s.s) - 1, ao: true, vol: !lite, blur: this.opt.blur * (this.cams.view === 'pov' ? 0.75 : 1), pov, drops: pov ? this.drops : 0, flash: this.flash, fade: st === 'loading' ? 1 : this.fade, speed: sat(s.speed / 38), sunVis: this.sunVis });
    if (st === 'run' || st === 'finish') this.hud(dt);
  }

  // Is the sun clear of the terrain from here? Controls lens ghosts.
  sunSeen(cam) { const d = this.world.sunDir, c = this.course; for (let t = 4; t < 240; t *= 1.35) if (c.h(cam.position.x + d.x * t, cam.position.z + d.z * t) > cam.position.y + d.y * t) return false; return true; }

  hud(dt) {
    const s = this.sim; this.hudSp = damp(this.hudSp || 0, s.speed * 3.6, 12, dt);
    $('speed').textContent = Math.round(this.hudSp); $('time').textContent = clock(s.time); $('score').textContent = s.score.toLocaleString('en-US');
    $('combo').textContent = s.combo > 1 ? `×${s.combo}` : ''; $('comboBar').style.transform = `scaleX(${sat(s.comboT / 6)})`;
    $('prog').style.transform = `translateY(${(sat(s.s / this.map.length) * 100).toFixed(2)}%)`; $('charge').style.transform = `scaleX(${s.charge.toFixed(3)})`;
    $('ready').textContent = this.count > 0.6 ? 'Ready' : this.count > 0 ? 'Drop in' : ''; if (s.time > 6 || s.mode === 'air') $('hint').classList.add('gone'); else if (this.count > 1) $('hint').classList.remove('gone');
    const air = s.mode === 'air' && s.air > 0.45; $('air').textContent = air ? s.air.toFixed(1) + ' s air' : '';
    if (this.toast > 0) { this.toast -= dt; if (this.toast <= 0) $('trick').classList.remove('on'); }
  }

  loop() {
    let last = performance.now(), avg = 16;
    const tick = (now) => {
      requestAnimationFrame(tick);
      const raw = now - last; last = now;
      this.input.poll();
      if (!this.sim || this.state === 'loading' || this.state === 'failed' || this.manual) return;
      const dt = Math.min(raw / 1000, 0.1); this.frame(dt);
      this.audio.update(this.sim, this.time, this.cams.view === 'pov', this.state !== 'run');
      // Hold the frame rate by lowering internal resolution when the GPU falls behind.
      if (raw < 1500) avg += (Math.min(raw, 300) - avg) * 0.05;
      if (this.state === 'run' || this.state === 'menu') { this.slowT = avg > 21 ? this.slowT + raw : 0; if (this.slowT > 1300 && this.dyn > 0.5) { this.dyn *= 0.86; this.slowT = 0; avg = 16; this.resize(); } }
    };
    requestAnimationFrame(tick);
  }
}
const clock = (t) => `${Math.floor(t / 60)}:${(t % 60).toFixed(1).padStart(4, '0')}`;

let game; const last = store.get('last', '');
try { game = window.game = new Game(); } catch (e) { $('loading').hidden = false; $('loadText').textContent = 'This game needs WebGL 2. Turn on hardware acceleration in your browser settings, then reload.'; console.error(e); }
if (game) {
  const want = new URLSearchParams(location.search); if (Q[want.get('q')]) { game.quality = want.get('q'); $('q').value = game.quality; }
  const i = Math.max(0, MAPS.findIndex((m) => m.id === (want.get('map') || last))); game.pick(i); if (want.has('manual')) game.manual = true;
  game.load(MAPS[i].id, () => { game.menu(); game.ready = true; }).catch((e) => { console.error(e); game.fail('Could not start the 3D view: ' + e.message); });
  game.loop();
}
