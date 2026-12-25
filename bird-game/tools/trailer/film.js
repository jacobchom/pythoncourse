// film.js <shots.js> <shot> [scale|test] : renders a shot frame by frame on a fake clock, with the game's own sound in step
const { launch, open } = require('../h.js'), fs = require('fs'), cp = require('child_process');
const [, , F, N, MODE = 'full'] = process.argv; const s = require(require('path').resolve(F))[N]; const FPS = 24, W = +(process.env.W || 1280), H = +(process.env.H || 720), every = MODE === 'test' ? +(process.env.EV || 10) : 1;
(async () => {
  const b = await launch(); const out = `${__dirname}/${MODE === 'test' ? 't' : 'r'}_${N}`; fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(out);
  const p0 = b.newPage.bind(b); b.newPage = async o => { const p = await p0(o); await p.addInitScript(L => {
    // sound: an offline context that is stepped with the picture
    const OAC = window.OfflineAudioContext; class AC extends OAC { constructor() { super(2, Math.ceil(48000 * L), 48000); window.__ac = this; this.hold = super.suspend.bind(this); this.go = super.resume.bind(this); } get state() { return 'running'; } resume() { return Promise.resolve(); } suspend() { return Promise.resolve(); } close() { return Promise.resolve(); } } window.AudioContext = window.webkitAudioContext = AC;
    const raf = window.requestAnimationFrame.bind(window), rnow = performance.now.bind(performance); let q = [], id = 1, fake = null; window.__q = () => q.length;
    window.requestAnimationFrame = f => { if (fake === null) return raf(f); q.push(f); return id++; }; performance.now = () => fake === null ? rnow() : fake;
    window.__film = () => { fake = rnow(); }; window.__tick = ms => { fake += ms; const l = q; q = []; for (const f of l) f(fake); };
    window.HTMLElement.prototype.requestPointerLock = function () { return Promise.resolve(); };
  }, s.secs + 1); return p; };
  const p = await open(b, { biome: s.map, quality: s.q || 'ultra', holdUltra: true, tod: s.tod || 'noon', weather: 'clear', species: s.sp || 'falcon', sound: true, killcam: !!s.killcam, predators: false, survival: 'relaxed', online: false, ...(s.set || {}) }, { width: W, height: H }, true, __dirname + '/game'); p.setDefaultTimeout(0);
  if (!s.hud) await p.addStyleTag({ content: 'body > *:not(canvas):not(script){display:none!important}' }); else await p.addStyleTag({ content: s.css || '' });
  const ev = c => p.evaluate(c => window.__updraft.ev(c), c);
  await p.waitForFunction('!document.getElementById("herogo").disabled', null, { timeout: 180000 });
  await p.evaluate(() => window.__film()); await p.waitForTimeout(300); await p.evaluate(() => { if (!window.__q()) window.__stuck = 1; });
  await ev(`window.FS = { t: 0, i: 0 }; (() => { settings.weather = '${s.w ? 'dynamic' : 'clear'}'; setWeather('${s.w || 'clear'}', false); for (let k = 0; k < 400; k++) updateWeather(.2); })(); 1`);
  const info = await ev(`(() => { ${fs.readFileSync(__dirname + '/lib.js', 'utf8')}; ${s.setup || ''}; window.FS.step = (t, i) => { ${s.step || ''} }; return window.FS.note || ''; })()`); console.log(N, 'setup', JSON.stringify(info));
  const warm = s.warm ?? 20; for (let i = 0; i < warm; i++) await p.evaluate(([ms, d]) => { const R = window.__updraft.renderer; R.__o ??= R.render; R.render = d ? R.__o : () => {}; FS.step(-1, -1); window.__tick(ms); }, [1000 / FPS, i >= warm - 3]);
  if (s.after) console.log(N, 'after', JSON.stringify(await ev(`(() => { ${s.after} })()`)));
  const n = Math.round(s.secs * FPS), t0 = Date.now();
  await p.evaluate(() => { const c = window.__ac; if (!c) return; window.__hold = c.hold(.001).catch(() => 0); window.__done = OfflineAudioContext.prototype.startRendering.call(c); });
  for (let i = 0; i < n; i++) {
    const shoot = i % every === 0, t = i / FPS; const r = await p.evaluate(async ([t, i, ms, shoot, hud, next, slow]) => { if (window.__ac) await window.__hold; { const R = window.__updraft.renderer; R.__o ??= R.render; R.render = shoot ? R.__o : () => {}; } FS.t = t; FS.i = i; FS.step(t, i); window.__tick(ms * (FS.slow ?? 1)); let u = null; if (shoot && !hud) u = document.querySelector('canvas').toDataURL('image/jpeg', .96); if (window.__ac) { window.__hold = window.__ac.hold(next).catch(() => 0); window.__ac.go(); } return u; }, [t, i, 1000 / FPS, shoot, !!s.hud, (i + 1) / FPS + .001, 1]);
    const f = `${out}/${String(i / every | 0).padStart(4, '0')}.jpg`; if (shoot) { if (s.hud) await p.screenshot({ path: f, type: 'jpeg', quality: 95 }); else fs.writeFileSync(f, Buffer.from(r.split(',')[1], 'base64')); }
    if (i % 30 === 0) console.log(N, i, '/', n, ((Date.now() - t0) / (i + 1) | 0) + ' ms', await ev('JSON.stringify(FS.log?.() ?? "")'));
  }
  // sound out as 16-bit wav
  const wav = await p.evaluate(async () => { const c = window.__ac; if (!c) return null; await window.__hold; c.go(); const b = await window.__done, L = b.getChannelData(0), R = b.getChannelData(1), o = new Int16Array(L.length * 2); for (let i = 0; i < L.length; i++) { o[2 * i] = Math.max(-1, Math.min(1, L[i] * .8)) * 32767; o[2 * i + 1] = Math.max(-1, Math.min(1, R[i] * .8)) * 32767; } const u = new Uint8Array(o.buffer); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode.apply(null, u.subarray(i, i + 32768)); return btoa(s); }).catch(e => (console.log('AUDIO', e.message.slice(0, 200)), null));
  if (wav) { fs.writeFileSync(out + '/a.raw', Buffer.from(wav, 'base64')); cp.execSync(`ffmpeg -y -loglevel error -f s16le -ar 48000 -ac 2 -i ${out}/a.raw ${out}/a.wav && rm ${out}/a.raw`); }
  console.log(N, 'DONE', n, 'frames', (Date.now() - t0) / 1000 | 0, 's errs', JSON.stringify(p.errs.slice(0, 3)).slice(0, 600)); await b.close();
})().catch(e => { console.log(N, 'FAIL', e.stack.slice(0, 900)); process.exit(1); });
