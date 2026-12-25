// ================================================================ TEAM PLAY: pings, orders for computer teammates, and the movement course on the practice range
// ---------------------------------------------------------------- pings. Only these words exist: nobody can type anything to anybody
const TPK = ['foe', 'spot', 'attack', 'defend', 'group', 'help'];
const TPG = { foe: { n: 'Enemy here', life: 5, col: '#ff6a4a' }, spot: { n: 'Look here', life: 8, col: '#ffffff' }, attack: { n: 'Attack', life: 20, col: '#ff8a4a', order: true }, defend: { n: 'Defend', life: 20, col: '#58c8ff', order: true }, group: { n: 'Group up', life: 20, col: '#ffcf5a', order: true }, help: { n: 'Help', life: 20, col: '#7dffb0', order: true } };
const TPI = { foe: 'M16 4v7M16 21v7M4 16h7M21 16h7M16 12a4 4 0 100 8 4 4 0 000-8', spot: 'M3 16c6-9 20-9 26 0-6 9-20 9-26 0M16 12a4 4 0 100 8 4 4 0 000-8', attack: 'M6 6l16 16M26 6L10 22M6 22l5 5M26 22l-5 5M8 20l4 4M24 20l-4 4', defend: 'M16 4l10 4v8c0 6-5 10-10 12-5-2-10-6-10-12V8z', group: 'M16 6a3 3 0 100 6 3 3 0 000-6M8 17a3 3 0 100 6 3 3 0 000-6M24 17a3 3 0 100 6 3 3 0 000-6M16 14v5M12 19h8', help: 'M13 5h6v8h8v6h-8v8h-6v-8H5v-6h8z' };
const TPR = ['attack', 'defend', 'group', 'help']; // the ring: up, right, down, left
const TPTRIP = 45; // the arenas are big: each teammate keeps to an order for 20 seconds from when it gets there, and 45 at the very most
const TP = { list: [], ring: false, hold: 0, x: 0, y: 0, was: false, lines: [], paths: {} };
// one a second, three in six seconds. Every page keeps its own count of everybody, so a changed page cannot flood the others
function tmMay(u) { const n = HM.t, L = u.tpL = (u.tpL || []).filter(t => t <= n && n - t < 6); if (L.length >= 3 || L.length && n - L.at(-1) < 0.95) return false; L.push(n); return true; }
// u says k about the place p, or the bird t
function tmPing(u, k, p, t = null) {
  if (!u || !TPG[k] || HM.over || !tmMay(u)) return false; const G = TPG[k], e = { u, k, p: p.clone(), t, at: HM.t, life: G.life };
  TP.list = TP.list.filter(q => q.u !== u && HM.units.includes(q.u) && HM.t - q.at < q.life && HM.t >= q.at); TP.list.push(e); if (G.order) { HM.ord = HM.ord || []; HM.ord[u.team] = { ...e, until: HM.t + TPTRIP, id: 'o' + (HM.nextId++) }; }
  hmEv('tping', { u, k, t, p: e.p }); if (u.own && !u.bot) HM.sendPing?.(u, TPK.indexOf(k), e.p, t); return true;
}
// what you mean when you just tap: the enemy you look at, a hurt friend, yourself when low, or the place
function tmMean(u) {
  const o = eyeOf(u, HV()), d = aimVec(u, HV()), v = HV(); let b = null, bs = 0.0873; const near = (t, k) => { v.subVectors(t.pos, o); const L = v.length(), a = Math.acos(clamp(v.dot(d) / L, -1, 1)) - Math.atan(t.H.r / L); return L < 320 && a < bs && hmSees(o, t.pos) ? (bs = a, b = [k, t]) : 0; };
  for (const t of HM.units) if (t !== u && t.alive && foes(t, u) && !veiled(t)) near(t, 'foe'); if (!b) for (const t of HM.units) if (t !== u && t.alive && !foes(t, u) && frac(t) < 0.7) near(t, 'help');
  if (b) return { k: b[0], t: b[1], p: b[1].pos.clone() }; if (frac(u) < 0.35) return { k: 'help', t: u, p: u.pos.clone() }; const p = tmPlace(u, o, d); return { k: 'spot', t: null, p };
}
function tmPlace(u, o = eyeOf(u, HV()), d = aimVec(u, HV())) { const L = hmBlock(o, d, 420), p = o.clone().addScaledVector(d, L < 420 ? Math.max(0, L - 2) : 60), x = p.x - HM.C.x, z = p.z - HM.C.z, r = Math.hypot(x, z), m = HM.R - 20; if (r > m) { p.x = HM.C.x + x / r * m; p.z = HM.C.z + z / r * m; } p.y = clamp(p.y, hmFloor(p.x, p.y + 2, p.z) + 1.5, HM.C.y + HM.ceil - 6); return p; }
// an order picked from the ring. "Defend" with nothing in particular in view means the ground being fought over
function tmCall(u, k) { const M = tmMean(u), g = HM.mode?.goal?.(u); if (k === 'attack') return tmPing(u, k, M.p, M.k === 'foe' ? M.t : null); if (k === 'defend') { const o = eyeOf(u, HV()), sky = hmBlock(o, aimVec(u, HV()), 420) >= 420; return tmPing(u, k, sky ? (g ? g.p : u.pos) : tmPlace(u)); } return tmPing(u, k, u.pos, u); }

// ---------------------------------------------------------------- computer teammates. An order is a place to hold for a while, in the shape of an objective, so they fly and fight there as they always do
function tmOrder(u) {
  const o = HM.ord?.[u.team]; if (!o || o.u === u || HM.t >= o.until || HM.t < o.at || !HM.units.includes(o.u) || o.u.team !== u.team) return null; if (!o.u.alive && (o.k === 'group' || o.k === 'help')) return null;
  if (o.k === 'attack' && o.t) { if (!o.t.alive || !foes(o.t, u)) return null; if (!veiled(o.t)) o.p.copy(o.t.pos); } if (o.k === 'group' || o.k === 'help') o.p.copy(o.u.pos);
  o.here = o.here || {}; if (o.here[u.id] === undefined) { if (o.p.distanceTo(u.pos) < 45) o.here[u.id] = HM.t; } else if (HM.t - o.here[u.id] > TPG[o.k].life) return null;
  const R = { attack: 26, defend: 18, group: 14, help: 16 }[o.k]; o.obj = o.obj || { p: o.p, r: R, h: 24, id: o.id }; return o;
}
// how much an order or a ping changes whom a computer bird goes for (lower is better)
function tmLean(u, t) { let s = 0; const o = u.ordN; if (o && o.k === 'attack' && o.t === t) s -= 45; if (o && o.k === 'help' && (o.u.lastBy === t && o.u.hurtT < 4 || t.pos.distanceTo(o.u.pos) < 25)) s -= 22; for (const q of TP.list) if (q.k === 'foe' && q.t === t && q.u.team === u.team && HM.t - q.at < q.life) s -= 14; return s; }

// ---------------------------------------------------------------- what you see and hear
function tmFx(d) {
  const me = HM.me, G = TPG[d.k]; if (!me || d.u.team !== me.team) return; HSND.play(d.k === 'foe' || d.k === 'attack' ? 'tpFoe' : 'tpGo', null, d.u === me ? 0.7 : 0.9); tmLine(d.u, d.t && d.t !== d.u && d.k === 'help' ? `Help ${d.t.name}` : d.t && d.k === 'attack' ? `Attack ${d.t.name}` : G.n);
  if (G.order && !HM.range) { const b = HM.units.filter(q => (q.bot || !q.own && !q.peer) && q !== d.u && q.alive && q.team === me.team).sort((a, c) => a.pos.distanceTo(d.p) - c.pos.distanceTo(d.p)); if (b.length) TP.ans = { u: b[0], at: clock + 0.7, s: b[0].bot?.retreat ? 'Hurt. Coming when I can' : { attack: 'Going in', defend: 'Holding here', group: 'On my way to you', help: b[0].H.role === 'support' ? 'Coming to mend you' : 'Coming to help' }[d.k] }; }
}
function tmLine(u, s) { const e = $('hteam'); if (!e) return; const r = document.createElement('div'), b = document.createElement('b'); b.textContent = u === HM.me ? 'You' : u.name; b.style.color = HTEAMS[u.team].css; r.append(b, ' ' + s); e.append(r); while (e.children.length > 4) e.firstChild.remove(); setTimeout(() => r.remove(), 5000); }
function tmSounds() { const K = HSND.kinds, n = (o, t, f, d, g) => { const s = o.context.createOscillator(), a = o.context.createGain(); s.type = 'triangle'; s.frequency.value = f; a.gain.setValueAtTime(0.0001, t); a.gain.exponentialRampToValueAtTime(g, t + 0.006); a.gain.exponentialRampToValueAtTime(0.0001, t + d); s.connect(a).connect(o); s.start(t); s.stop(t + d + 0.02); }; K.tpFoe = (o, t) => { n(o, t, 988, 0.12, 0.22); n(o, t + 0.09, 740, 0.2, 0.22); }; K.tpGo = (o, t) => { n(o, t, 587, 0.14, 0.2); n(o, t + 0.1, 880, 0.26, 0.2); }; }
// computer teammates speak up by themselves: one call every few seconds at most, and only things worth knowing
const TC = { t: 0, next: 0, who: {} };
function tmCalls(dt) {
  if ((TC.t -= dt) > 0) return; TC.t = 0.4; const me = HM.me; if (!me || HM.over || HM.range || HM.t < 6 || HM.mode?.ready > 0) return; if (HM.t < TC.last) { TC.next = 0; TC.who = {}; } TC.last = HM.t; if (HM.t < TC.next) return;
  const may = (u, k, gap) => { const i = u.id + k; if (HM.t - (TC.who[i] ?? -99) < gap) return false; TC.who[i] = HM.t; TC.next = HM.t + 5; return true; }, B = HM.units.filter(q => (q.bot || !q.own && !q.peer) && q !== me && q.alive && q.team === me.team);
  // someone is coming at you from outside your view, and a teammate can see them
  if (me.alive) { const f = aimVec(me, HV()), v = HV(); for (const e of HM.units) if (e.alive && foes(e, me) && !veiled(e)) { v.subVectors(e.pos, me.pos); const d = v.length(); if (d > 75 || v.dot(f) / d > 0.35 || aimVec(e, HV()).dot(v) / d > -0.9) continue; const w = B.find(b => b.pos.distanceTo(e.pos) < 150 && hmSees(b.pos, e.pos)); if (w && may(w, 'behind', 14)) { TP.list = TP.list.filter(q => q.u !== w); TP.list.push({ u: w, k: 'foe', p: e.pos.clone(), t: e, at: HM.t, life: 4 }); HSND.play('tpFoe', null, 0.9); tmLine(w, v.dot(f) < 0 ? 'Behind you!' : 'Beside you!'); return; } } }
  for (const u of B) { if (u.carry && may(u, 'egg', 25)) { HSND.play('tpGo', null, 0.7); tmLine(u, 'I have an egg. Cover me'); return; } if (frac(u) < 0.3 && u.hurtT < 2 && may(u, 'hurt', 30)) { tmLine(u, 'Hurt. Falling back'); return; } }
  for (const u of B) if (u.ult >= u.H.ult.cost && u.pos.distanceTo(me.pos) < 160 && may(u, 'ult', 60)) { tmLine(u, `${u.H.ult.name} is ready`); return; }
}
// every frame: the ping key or button. A tap says what you are looking at, holding it opens the ring
function tmFrame(dt) {
  if (!$('hteam')) { const e = document.createElement('div'); e.id = 'hteam'; e.setAttribute('role', 'log'); $('hh').append(e); tmSounds(); } FX.tping ??= tmFx; if (TP.ans && clock > TP.ans.at) { const a = TP.ans; TP.ans = null; if (a.u.alive && a.u.team === HM.me?.team) tmLine(a.u, a.s); }
  if (!HM.sim && playing()) tmCalls(dt); const u = HM.me, on = !!u && !HM.over && !HM.menu && !HS.on && playing() && (hkOn('ping') || hT.on.ping); if (on && !TP.was) { TP.hold = 0; TP.x = TP.y = 0; } if (on) { TP.hold += dt; if (TP.hold > 0.28) TP.ring = true; }
  if (!on && TP.was) { const live = !!u && !HM.over && playing() && !HM.menu; if (live) { const k = TP.ring ? tmPick() : null; let ok = true; if (k) ok = tmCall(u, k); else if (!TP.ring || !isTouch) { const m = tmMean(u); ok = tmPing(u, m.k, m.p, m.t); } if (!ok) HSND.play('tick', null, 0.6); } TP.ring = false; } TP.was = on;
}
const tmPick = () => Math.hypot(TP.x, TP.y) < 26 ? null : TPR[Math.abs(TP.x) > Math.abs(TP.y) ? TP.x > 0 ? 1 : 3 : TP.y < 0 ? 0 : 2];
// while the ring is open the mouse points into it instead of steering
function tmMouse(x, y) { if (!TP.ring) return false; TP.x += x; TP.y += y; const l = Math.hypot(TP.x, TP.y); if (l > 70) { TP.x *= 70 / l; TP.y *= 70 / l; } return true; }
const tmPath = k => TP.paths[k] || (TP.paths[k] = new Path2D(TPI[k]));
function tmGlyph(cx, k, x, y, s, col) { cx.save(); cx.translate(x - 16 * s, y - 16 * s); cx.scale(s, s); cx.lineWidth = 2.6; cx.lineCap = cx.lineJoin = 'round'; cx.strokeStyle = col; cx.stroke(tmPath(k)); cx.restore(); }
function tmDraw(cx, project, T) {
  const me = HM.me; for (const e of TP.list) { const a = HM.t - e.at; if (a < 0 || a > Math.min(e.life, TPG[e.k].order ? 9 : 9) || e.u.team !== me.team || e.t && e.t !== e.u && !e.t.alive || (e.k === 'help' || e.k === 'group') && e.u === me && e.t === me) continue; const G = TPG[e.k]; if (e.t && e.t !== me && !(foes(e.t, me) && veiled(e.t))) e.p.copy(e.t.pos); else if (e.t === me) continue;
    const q = project(e.p.x, e.p.y + (e.t ? 1.9 * e.t.H.scale : 1), e.p.z); let x = q.x, y = q.y - 16; if (!q.on || x < 40 || x > T.W - 40 || y < 88 || y > T.H - 120) { let dx = x - T.W / 2, dy = y - T.H / 2; if (!q.on) { dx = -dx; dy = Math.abs(dy); } const l = Math.hypot(dx, dy) || 1, k = Math.min((T.W / 2 - 50) / Math.abs(dx / l || 1e-6), (T.H / 2 - 124) / Math.abs(dy / l || 1e-6)); x = T.W / 2 + dx / l * k; y = T.H / 2 + dy / l * k; }
    const pop = 1 + 0.6 * Math.max(0, 1 - a * 5), r = 17 * pop; cx.globalAlpha = Math.min(1, (Math.min(e.life, 9) - a) * 1.5); cx.beginPath(); cx.arc(x, y, r, 0, 7); cx.fillStyle = 'rgba(16,26,21,.66)'; cx.fill(); cx.lineWidth = 2.5; cx.strokeStyle = G.col; cx.stroke(); tmGlyph(cx, e.k, x, y, 0.68 * pop, G.col); T.text(G.n, x, y - r - 7, T.F, G.col); T.text(Math.round(me.pos.distanceTo(e.p)) + ' m', x, y + r + 14, T.FM, '#ffffff'); cx.globalAlpha = 1; }
  if (!TP.ring) return; const x = T.W / 2, y = T.H / 2, R = Math.min(104, T.H * 0.24), p = tmPick(); cx.beginPath(); cx.arc(x, y, R + 40, 0, 7); cx.fillStyle = 'rgba(16,26,21,.34)'; cx.fill();
  TPR.forEach((k, i) => { const a = -Math.PI / 2 + i * Math.PI / 2, X = x + Math.cos(a) * R, Y = y + Math.sin(a) * R * 0.92, on = p === k, G = TPG[k]; cx.beginPath(); cx.arc(X, Y, on ? 34 : 29, 0, 7); cx.fillStyle = on ? G.col : 'rgba(16,26,21,.78)'; cx.fill(); cx.lineWidth = 2; cx.strokeStyle = G.col; cx.stroke(); tmGlyph(cx, k, X, Y - 6, 0.78, on ? '#0c141d' : G.col); cx.font = '700 10.5px "Inter Tight", system-ui, sans-serif'; cx.textAlign = 'center'; cx.fillStyle = on ? '#0c141d' : '#ffffff'; cx.fillText(G.n, X, Y + 17); });
  cx.beginPath(); cx.arc(x + TP.x, y + TP.y, 5, 0, 7); cx.fillStyle = '#ffffff'; cx.fill(); if (!p) T.text(isTouch ? 'Slide to an order' : 'Move the mouse to an order, or let go to point', x, y + R + 62, T.F, '#ffffff');
}
function tmMap(g, X, Y) { const me = HM.me; for (const e of TP.list) { const a = HM.t - e.at; if (a < 0 || a > Math.min(9, e.life) || e.u.team !== me.team) continue; const r = 5 + (a * 9) % 9; g.beginPath(); g.arc(X(e.p), Y(e.p), 4, 0, 7); g.fillStyle = TPG[e.k].col; g.fill(); g.beginPath(); g.arc(X(e.p), Y(e.p), r, 0, 7); g.lineWidth = 2; g.strokeStyle = TPG[e.k].col; g.stroke(); } }
// ---------------------------------------------------------------- online: somebody else's ping, checked before it is believed
function tmNet(u, a) { const k = TPK[a[2] | 0], p = hnG(a.slice(3, 6)); if (!k || !p || Math.hypot(p.x - HM.C.x, p.z - HM.C.z) > HM.R + 60) return; const t = a[6] >= 0 ? hnUnit(a[6] | 0) : null; if ((k === 'foe') !== !!(t && foes(t, u)) && k !== 'attack' || k === 'foe' && !t) return; tmPing(u, k, p, t); }

// ================================================================ the movement course: gates to fly in order, high over the range. It teaches your bird's own move, the dodge, a wind lane and a slipstream
const CRS = { lane: null };
const CGATES = [[0, 0, 0, 8, 'Start: fly through the gates in order'], [48, 10, 5, 7.5, ''], [92, -6, 24, 7.5, () => `Climb with your bird\u2019s own move: ${isTouch ? 'its button' : hkName(hkeys.skill)}`], [138, 8, 6, 7.5, 'Dive through'], [170, -14, 6, 6, () => `Quick sideways: dodge with ${isTouch ? 'the dodge button' : hkName(hkeys.rollL) + ' or ' + hkName(hkeys.rollR)}`], [205, -44, 6, 8.5, 'Into the wind: point along it and let it carry you'], [40, -100, 6, 8.5, 'Out of the wind'], [-34, -66, 8, 8, 'Tuck in behind the pace bird: its wake pulls you along'], [-8, 6, 5, 8, 'Finish']];
function courseBuild(M, S, yaw) {
  let best = null; const fx = Math.sin(yaw), fz = Math.cos(yaw); // try a few heights and shifts until every stretch is clear
  for (const h of [26, 38, 50, 64, 80]) for (const s of [0, 30, -30, 60, -60]) { if (best) break; const o = S.clone().add(HV(fx * 24 - fz * s, 0, fz * 24 + fx * s)); let y = -1e9; for (const [d, q] of CGATES) y = Math.max(y, hmFloor(o.x + fx * d - fz * q, 1e4, o.z + fz * d + fx * q)); y = Math.max(HM.C.y, Math.min(y, HM.C.y + 60)) + h; if (y > HM.C.y + HM.ceil - 32) continue; const P = CGATES.map(([d, q, v]) => HV(o.x + fx * d - fz * q, y + v, o.z + fz * d + fx * q)); if (P.every((p, i) => landD(p.x, p.y, p.z) > 11 && p.y > hmFloor(p.x, p.y + 4, p.z) + 9 && (!i || hmBlock(P[i - 1], HV().subVectors(p, P[i - 1]).normalize(), p.distanceTo(P[i - 1]), false) >= p.distanceTo(P[i - 1]) - 0.1))) best = P; }
  if (!best) return null; const C = M.course = { P: best, i: 0, t: 0, on: false, last: 0, best: settings.course?.[HM.me.hero] || 0, N: [] }; best.forEach((p, i) => { const a = best[Math.max(0, i - 1)], b = best[Math.min(best.length - 1, i + 1)]; C.N.push(HV().subVectors(b, a).normalize()); });
  const A = best[5], B = best[6], mid = A.clone().lerp(B, 0.5).add(HV(-fz * -26, 0, fx * -26)), k = [A.clone().addScaledVector(C.N[5], -16), A, mid, B, B.clone().addScaledVector(C.N[6], 14)]; CRS.lane = { n: 'Course wind', abs: true, p: k.map(q => [q.x, q.z, q.y, 7]) }; SKL.key = '';
  const u = newUnit('redline', 0, { name: 'Pace bird', dummy: true, home: B.clone() }); spawnUnit(u); u.protT = 0; const R = [B, best[7], best[8], best[8].clone().addScaledVector(C.N[8], 40)], cv = new THREE.CatmullRomCurve3(R), len = cv.getLength(); let s = 22; C.pace = u;
  u.drive = (u, dt) => { u.protT = 0; u.hp = u.H.hp; const go = C.on && C.i >= 7, me = HM.me; if (!go) s = 22; else s = Math.min(len - 2, s + (me.pos.distanceTo(u.pos) > 20 ? 15 : 27) * dt); const p = cv.getPointAt(clamp(s / len, 0, 1)), v = HV().subVectors(p, u.pos), t = cv.getTangentAt(clamp(s / len, 0, 1)); u.cmd.yaw = Math.atan2(t.x, t.z); u.cmd.pitch = 0; u.vel.copy(v).multiplyScalar(6); const l = u.vel.length(); if (l > 60) u.vel.multiplyScalar(60 / l); };
  return C;
}
// has the bird flown through gate i since the last step?
function courseThrough(C, i, a, b) { const p = C.P[i], n = C.N[i], x = _tc1.subVectors(a, p).dot(n), y = _tc2.subVectors(b, p).dot(n); if (x * y > 0 || x === y) return false; const k = x / (x - y); return _tc1.copy(a).lerp(b, k).distanceTo(p) < CGATES[i][3] + 0.5; }
const _tc1 = HV(), _tc2 = HV();
function courseStep(M, dt) {
  const C = M.course, u = HM.me; if (!C || !u) return; C.was = C.was || u.pos.clone(); if (!u.alive) { C.on = false; C.i = 0; C.was.copy(u.pos); return; } if (C.on) C.t += dt;
  if (courseThrough(C, 0, C.was, u.pos) && !(C.on && C.i === 1 && C.t < 1)) { C.on = true; C.i = 1; C.t = 0; hmEv('gate', { p: C.P[0], i: 0 }); } else if (C.on && courseThrough(C, C.i, C.was, u.pos)) { hmEv('gate', { p: C.P[C.i], i: C.i }); C.i++; if (C.i === C.P.length) { C.on = false; C.i = 0; C.last = C.t; const old = settings.course?.[u.hero] || 0; C.best = old ? Math.min(old, C.t) : C.t; if (!old || C.t < old) { settings.course = { ...settings.course, [u.hero]: +C.t.toFixed(2) }; if (!HM.sim) saveSettings(); } hmEv('courseEnd', { t: C.t, old }); } }
  if (C.on && C.t > 120) { C.on = false; C.i = 0; } C.was.copy(u.pos);
}
function courseDraw(M, cx, project, T) {
  const C = M.course, u = HM.me; if (!C) return; if (!C.g) { C.g = new THREE.Group(); C.m = C.P.map((p, i) => { const r = CGATES[i][3], m = new THREE.Mesh(new THREE.TorusGeometry(r, 0.28, 6, 36), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthWrite: false })); m.position.copy(p); m.quaternion.setFromUnitVectors(AZ, C.N[i]); C.g.add(m); return m; }); HG.add(C.g); FX.gate ??= d => { HSND.play('tpGo', null, 0.9); hRing(d.p.clone(), AY, 9, 0.6, 0xffcf5a); }; FX.courseEnd ??= d => { HSND.play('capture'); HUD.say(`${d.t.toFixed(1)} s${!d.old ? '' : d.t < d.old ? `: a new best, ${(d.old - d.t).toFixed(1)} s faster` : `. Your best is ${d.old.toFixed(1)} s`}`, 4); }; }
  C.best = settings.course?.[u.hero] || 0; const nx = C.on ? C.i : 0; C.m.forEach((m, i) => { const on = i === nx; m.material.color.set(on ? 0xffc53a : 0xdfeeff).multiplyScalar(on ? 1.5 : 1); m.material.opacity = on ? 1 : C.on && i > nx ? 0.4 : 0.16; });
  const p = C.P[nx], q = project(p.x, p.y, p.z); let x = q.x, y = q.y; if (!q.on || x < 50 || x > T.W - 50 || y < 90 || y > T.H - 130) { let dx = x - T.W / 2, dy = y - T.H / 2; if (!q.on) { dx = -dx; dy = Math.abs(dy); } const l = Math.hypot(dx, dy) || 1, k = Math.min((T.W / 2 - 60) / Math.abs(dx / l || 1e-6), (T.H / 2 - 130) / Math.abs(dy / l || 1e-6)); x = T.W / 2 + dx / l * k; y = T.H / 2 + dy / l * k; } T.text(C.on ? `${nx} of ${C.P.length - 1}` : 'Movement course', x, y - 6, T.F, '#ffcf5a'); T.text(Math.round(u.pos.distanceTo(p)) + ' m', x, y + 10, T.FM, '#ffffff');
  if (C.on) { const s = CGATES[nx][4], w = typeof s === 'function' ? s() : s; T.text(C.t.toFixed(1), T.W / 2, 112, '700 26px "Inter Tight", system-ui, sans-serif', '#ffffff'); if (w) T.text(w, T.W / 2, 136, '600 14px "Inter Tight", system-ui, sans-serif', '#ffcf5a'); }
}
