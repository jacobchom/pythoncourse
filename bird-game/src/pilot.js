// ================================================================ FPV flight: the stick sets how fast the bird turns, not how far it leans. Nothing levels it, holds its height or aims it at prey
// Same air, weight and wings as normal flight; only the help is gone, so loops, rolls and flying upside down are possible, and so is a stall
const FPV = { x: 0, y: 0, brake: false, up: new THREE.Vector3(0, 1, 0), el: null };
const fpvOn = () => settings.flight === 'fpv' && !gaze.live && !HFL.bot;
const fpvEase = v => v * (0.45 + 0.55 * v * v); // fine near the middle, fast at the edge
const fpvRamp = (c, t, dt) => fpvOn() ? damp(c, t, 13, dt) : ramp(c, t, dt);
function fpvMouse(dx, dy) { FPV.x = clamp(FPV.x + dx / 260, -1, 1); FPV.y = clamp(FPV.y - dy / 260, -1, 1); }
// two sticks, as on a drone controller. Left: W or up flaps, S or down brakes, A and D yaw. Right (arrows, mouse or right thumb): pitch and roll
function fpvInput(dt, pads) {
  const k = c => keys.has(c) ? 1 : 0; let p = k('ArrowUp') - k('ArrowDown') + touchState.y, r = k('ArrowRight') - k('ArrowLeft') + touchState.x, y = k('KeyD') - k('KeyA');
  let flap = !!(k('KeyW') || k('Space') || touchState.flap), dive = !!(k('ShiftLeft') || k('ShiftRight') || touchState.dive || mouseBtn.dive); FPV.brake = !!k('KeyS');
  for (const gp of pads) { if (!gp) continue; const a = i => Math.abs(gp.axes[i] || 0) < 0.08 ? 0 : gp.axes[i], b = i => gp.buttons[i]?.pressed; y += a(0); r += a(2); p -= a(3); if (a(1) < -0.3 || b(0) || b(7)) flap = true; if (a(1) > 0.5) FPV.brake = true; if (b(1) || b(6)) dive = true; }
  if (mouseMode()) { p += FPV.y; r += FPV.x; const e = Math.exp(-1.7 * dt); FPV.x *= e; FPV.y *= e; } else FPV.x = FPV.y = 0;
  if (settings.invert) p = -p;
  usingAim = false; aim.yaw = travel.yaw; aim.pitch = travel.pitch; updateLock(lockDt()); input.strike = false;
  input.pitch = damp(input.pitch, clamp(p, -1, 1), 13, dt); input.roll = damp(input.roll, clamp(r, -1, 1), 13, dt); input.yaw = damp(input.yaw || 0, clamp(y, -1, 1), 11, dt); input.flap = flap; input.dive = dive;
}
function fpvTurn(dt, V, aoa, beta, q, Seff) {
  const g = clamp(V / 14, 0.35, 1), stall = smooth(0.22, 0.6, Math.abs(aoa)) * Math.sign(aoa) * 2.2 * (1 - 0.6 * Math.abs(input.pitch)) * g; // past the stall the nose falls back toward the wind by itself
  rotLocal(AX, -(fpvEase(input.pitch) * 3.4 * g - stall) * dt);
  rotLocal(AZ, fpvEase(input.roll) * 5.2 * SPEC.roll * g * dt);
  rotLocal(AY, -(fpvEase(input.yaw || 0) * 2 * g + clamp(beta * 2.4 * g, -2, 2)) * dt);
  F.addScaledVector(right, -q * Seff * 0.7 * Math.sin(beta)); // a bird turned side-on is pushed sideways by its own body and tail, so yaw carves instead of only pointing
}
function fpvCamUp(dt, on) { if (settings.flight !== 'fpv') return FPV.up.set(0, 1, 0); FPV.up.lerp(on ? up : AY, 1 - Math.exp(-8 * dt)); return FPV.up.lengthSq() < 0.01 ? FPV.up.copy(on ? up : AY) : FPV.up.normalize(); }
function fpvHud() { const e = FPV.el ||= $('fpvstick'), on = fpvOn() && playing() && !HM.on && bird.state === 'flying' && !kc.active; if (e.hidden === on) e.hidden = !on; if (on) e.firstElementChild.style.transform = `translate(${(input.roll * 25).toFixed(1)}px,${(input.pitch * (settings.invert ? 25 : -25)).toFixed(1)}px)`; }
function fpvSet() { // called when the setting changes
  FPV.x = FPV.y = 0; FPV.brake = false; input.yaw = 0; const on = settings.flight === 'fpv'; if (on !== (settings.view === 'eye')) setSetting('view', on ? 'eye' : 'chase');
  toast(on ? 'FPV flight. J to go back' : 'Normal flight: the bird levels itself', 2);
}
// ================================================================ wallpaper: record what the camera sees, then blend the end into the beginning so it loops without a jump
const REC = { st: 'off', max: 30, cv: null, c: null, mr: null, bits: [], t0: 0, T: 0, url: null, blob: null, ext: 'webm', run: 0, dl: null };
const REC_TYPES = ['video/mp4;codecs=avc1.64002a', 'video/mp4;codecs=avc1.640028', 'video/mp4;codecs=avc1.42E01F', 'video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'];
const recType = () => typeof MediaRecorder !== 'undefined' && HTMLCanvasElement.prototype.captureStream ? REC_TYPES.find(t => MediaRecorder.isTypeSupported(t)) || '' : '';
function recMake(rate) { const type = recType(), bits = [], m = new MediaRecorder(REC.cv.captureStream(), { mimeType: type, videoBitsPerSecond: rate }); m.ondataavailable = e => { if (e.data.size) bits.push(e.data); }; m.done = new Promise((ok, no) => { m.onstop = () => ok(new Blob(bits, { type: type.split(';')[0] })); m.onerror = e => no(e.error || new Error('recorder')); }); m.done.catch(() => {}); m.start(1000); return m; }
function recStart() {
  if (REC.st !== 'off' || !playing()) return; if (HM.on) { toast('Wallpapers are recorded in free flight', 2); return; } if (!recType()) { toast('This browser cannot record video. Try Chrome, Edge or Safari', 3); return; }
  const k = Math.min(1, 1920 / Math.max(canvas.width, canvas.height)), cv = REC.cv = document.createElement('canvas'); cv.width = Math.round(canvas.width * k / 2) * 2; cv.height = Math.round(canvas.height * k / 2) * 2; REC.c = cv.getContext('2d', { alpha: false }); // its own picture, so a change of graphics level cannot break the file
  try { REC.c.drawImage(canvas, 0, 0, cv.width, cv.height); REC.mr = recMake(24e6); } catch (e) { toast('Recording could not start here', 2.5); return; }
  REC.ext = recType().includes('mp4') ? 'mp4' : 'webm'; REC.t0 = performance.now(); REC.T = 0; REC.st = 'rec'; $('recbadge').hidden = false; toast(isTouch ? 'Recording. Tap the red badge to stop' : 'Recording. Press K to stop', 2);
}
function recFrame() { // straight after the world is drawn
  if (REC.st !== 'rec') return; if (!playing()) { recStop(); return; }
  REC.c.drawImage(canvas, 0, 0, REC.cv.width, REC.cv.height); REC.T = (performance.now() - REC.t0) / 1000; const s = `${Math.floor(REC.T)} s`, e = $('rectime'); if (e.textContent !== s) e.textContent = s; if (REC.T >= REC.max) recStop();
}
async function recStop() {
  if (REC.st !== 'rec') return; REC.st = 'end'; $('recbadge').hidden = true; const T = REC.T, m = REC.mr, run = ++REC.run; m.stop(); let raw; try { raw = await m.done; } catch (e) { raw = null; }
  if (!raw || !raw.size || T < 3) { REC.st = 'off'; toast(T < 3 ? 'Too short: record at least 3 seconds' : 'The recording failed. Try again', 2.5); return; }
  pause(); $('pause').hidden = true; REC.st = 'loop'; REC.dl = window.claude?.use ? window.claude.use('downloads').catch(() => null) : Promise.resolve(null);
  $('wall').hidden = false; $('wall').classList.remove('ready'); $('wallsay').textContent = 'Blending the end into the start…'; $('wallbar').style.width = '0'; $('wallhow').textContent = recHow();
  let out = null; try { out = await recLoop(raw, T, run); } catch (e) { out = null; } if (run !== REC.run) return;
  const seam = !out; REC.blob = out || raw; if (REC.url) URL.revokeObjectURL(REC.url); REC.url = URL.createObjectURL(REC.blob); const v = $('wallvid'); v.src = REC.url; v.play().catch(() => {});
  REC.st = 'view'; $('wall').classList.add('ready'); $('wallsay').textContent = `${seam ? 'Saved without the blend, so you may see a jump. ' : ''}${REC.cv.width} × ${REC.cv.height}, ${(REC.blob.size / 1048576).toFixed(1)} MB ${REC.ext.toUpperCase()}${Math.max(REC.cv.width, REC.cv.height) < 1200 ? '. Raise Graphics in the pause menu for a sharper one' : ''}`;
  const d = await REC.dl; if (run === REC.run) { $('wallsave').hidden = !d; if (!d) $('wallsay').textContent += '. Claude does not let people on a shared link save files. Press Full screen and record your screen to keep it'; } $('wallsave').focus();
}
// plays the recording back once. It starts X seconds in, and over the last X seconds the opening fades in on top, so the last frame is the first
async function recLoop(raw, T, run) {
  const src = URL.createObjectURL(raw), X = Math.min(1.2, T / 4), c = REC.c, W = REC.cv.width, H = REC.cv.height, vid = () => { const v = document.createElement('video'); v.muted = true; v.playsInline = true; v.preload = 'auto'; v.src = src; return v; }, A = vid(), Z = vid(); let m = null, from = X;
  const ready = v => new Promise((ok, no) => { v.onloadeddata = ok; v.onerror = no; setTimeout(no, 15000); });
  try {
    await Promise.all([ready(A), ready(Z)]); await A.play(); const t0 = performance.now(), lim = T * 4000 + 20000;
    await new Promise((ok, no) => { let fade = false; const step = () => {
      if (run !== REC.run || performance.now() - t0 > lim) { no(new Error('stopped')); return; } const t = A.ended ? T : A.currentTime; if (!fade && (t >= T - X || A.ended)) { fade = true; Z.play().catch(no); }
      const k = fade ? A.ended ? 1 : clamp(Z.currentTime / X, 0, 1) : 0; if (t >= X) { c.globalAlpha = 1; c.drawImage(A, 0, 0, W, H); if (k > 0) { c.globalAlpha = k * k * (3 - 2 * k); c.drawImage(Z, 0, 0, W, H); c.globalAlpha = 1; } if (!m) { m = recMake(18e6); from = t; } }
      $('wallbar').style.width = `${Math.min(100, t / T * 100).toFixed(1)}%`; if (fade && Z.currentTime >= Math.max(X, from - 0.02)) ok(); else requestAnimationFrame(step); }; step(); });
    m.stop(); return await m.done;
  } finally { if (m && m.state !== 'inactive') m.stop(); A.pause(); Z.pause(); A.removeAttribute('src'); Z.removeAttribute('src'); URL.revokeObjectURL(src); }
}
function recHow() {
  const u = navigator.userAgent; return /iPhone|iPad/.test(u) ? 'iPhone and iPad only take a moving wallpaper from a Live Photo, so you need an app that turns a video into one.' : /Android/.test(u) ? 'On many Android phones: open the video in your gallery, then Set as wallpaper. If yours has no such choice, use a video wallpaper app.' : /CrOS/.test(u) ? 'Chromebooks cannot use a video as wallpaper. Full screen here works as a moving background.'
    : /Mac/.test(u) ? 'macOS cannot use a video as wallpaper by itself. Save it, then add it in a live wallpaper app from the App Store.' : /Windows/.test(u) ? 'Windows needs an app for this. Save it, then drag it into Lively Wallpaper (free) or Wallpaper Engine.' : 'Save it, then add it in your desktop’s video wallpaper app.';
}
function recClose(again) { REC.run++; REC.st = 'off'; const v = $('wallvid'); v.pause(); v.removeAttribute('src'); v.load(); if (REC.url) URL.revokeObjectURL(REC.url); REC.url = REC.blob = null; $('wall').hidden = true; $('wall').classList.remove('full'); if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); resume(); if (again) recStart(); }
async function recSave() {
  const d = await REC.dl; if (!d || !REC.blob) return; try { await d.save({ filename: `updraft-${settings.biome}-loop.${REC.ext}`, data: REC.blob }); $('wallsay').textContent = 'Saved'; }
  catch (e) { const c = e && e.code; $('wallsay').textContent = c === 'declined' ? 'Not saved' : c === 'rate_limited' ? 'A save is already open. Wait a moment and try again' : c === 'too_large' ? 'Too big to save here. Record a shorter loop' : 'This view cannot save files. Press Full screen and record your screen to keep it'; }
}
function recFull() { const v = $('wallvid'), w = $('wall'), css = () => { w.classList.add('full'); }; try { const q = v.requestFullscreen ? v.requestFullscreen() : null; if (q) q.catch(css); else css(); } catch (e) { css(); } }
$('wallsave').addEventListener('click', recSave); $('wallfull').addEventListener('click', recFull); $('wallagain').addEventListener('click', () => recClose(true)); $('wallclose').addEventListener('click', () => recClose(false));
$('wallvid').addEventListener('click', () => $('wall').classList.remove('full')); $('recbadge').addEventListener('click', () => recStop()); $('recgo').addEventListener('click', () => { resume(); recStart(); });
addEventListener('keydown', e => { // before the game's own keys
  if (!$('wall').hidden) { e.stopImmediatePropagation(); if (e.code === 'Escape') { if ($('wall').classList.contains('full')) $('wall').classList.remove('full'); else if (!document.fullscreenElement) recClose(false); } return; }
  if (e.repeat || HM.on || !playing() || !$('eye').hidden) return; if (e.code === 'KeyK') { if (REC.st === 'rec') recStop(); else recStart(); } else if (e.code === 'KeyJ') setSetting('flight', settings.flight === 'fpv' ? 'normal' : 'fpv');
}, true);
