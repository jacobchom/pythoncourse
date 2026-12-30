// ================================================================ FLYING SKILL: slipstream, wind lanes, ambush perches and dive momentum.
// The rules run inside hmStep for every bird this page flies (skStep), and once a frame in Free flight (skFrame). Drawing, sounds and the cues are at the end.
const SKL = { on: true, V: 46, key: '', L: [], F: { slip: 0, ln: 0, dir: 0 }, nav: { key: '' }, spots: new Map() }; // on = false switches the whole file off, for comparing balance
// metres from the village and height above the sea: [x, z, y, radius]. Checked by script: the tube is clear of rock, ground, trees and cover all the way
const LANES = {
  island: [{ n: 'Ravine wind', p: [[-498,-215,11.4,8.4],[-478,-140,9,8.3],[-439,-76,11.4,8.0],[-408,-26,9,8.0],[-412,50,10.6,8.3],[-425,130,11.4,8.5],[-400,205,11.6,8.3],[-364,275,11.4,8.3],[-322,323,10.6,8.5]] }, { n: 'Cave wind', v: 29, p: [[392,-215,62.6,8.5],[381,-173,65.7,8.5],[368,-152,62.4,4.2],[400,-87,58,4.2],[382,-29,71.6,4.9],[405,12,76.9,5.0],[396,85,91.4,5.0],[393,125,93.6,8.5],[395,165,89.5,8.5]] }],
  desert: [{ n: 'Cave wind', v: 29, p: [[-444,-299,69,8.2],[-447,-257,65.8,8.0],[-446,-220,45.1,7.4],[-433,-165,41.3,7.4],[-447,-108,45,7.5],[-424,-57,43.1,6.4],[-435,14,40.6,6.4],[-439,50,45.6,8.5],[-440,88,38,8.5]] }, { n: 'Slot canyon wind', p: [[369,-296,20.1,8.1],[352,-229,21.5,8.1],[346,-172,13,8.2],[378,-115,13.3,8.4],[425,-60,16.1,8.5],[482,0,12.5,8.5],[530,46,9,8.5]] }],
  arctic: [{ n: 'Ice cave wind', v: 29, p: [[-449,-232,170.1,8.1],[-451,-202,134.6,8.1],[-445,-160,86.9,6.1],[-417,-96,47.1,6.1],[-434,-49,32.7,6.3],[-413,15,38.3,6.3],[-434,65,48.7,6.6],[-435,101,60.8,8.3],[-439,131,59.6,8.3]] }, { n: 'Gorge wind', p: [[-430,170,9,8.3],[-335,225,9,8.3],[-262,277,9,8.3],[-190,330,9,8.3],[-120,372,9,8.3],[-50,410,9,8.3],[20,440,9,8.3],[90,465,9,8.3]] }],
  tropics: [{ n: 'Cave wind', v: 29, p: [[-442,-188,83.8,8.0],[-441,-150,58.3,8.0],[-440,-126,40.3,7.9],[-424,-94,23.8,7.8],[-418,-79,13.2,4.2],[-434,-33,10.3,4.2],[-432,-27,12.3,4.2],[-426,15,35.1,4.2],[-406,37,61,4.8],[-420,58,62.4,7.4],[-426,91,80.7,8.0],[-435,117,90.6,8.0],[-431,158,113.5,8.5]] }, { n: 'Gorge wind', p: [[370,412,17.4,8.3],[310,350,11.1,8.3],[240,326,9.6,8.5],[165,310,9.5,8.3],[95,322,9,8.3],[30,345,9,8.3],[-30,388,9,8.3],[-85,430,9,8.3]] }]
};
function laneList() {
  if (SKL.key === biomeBuilt) return SKL.L; SKL.key = biomeBuilt; SKL.L = []; if (SKL.mesh) { scene.remove(SKL.mesh); SKL.mesh.geometry.dispose(); SKL.mesh = null; } const [ox, oz] = LAND_AT[biomeBuilt] || [0, 0];
  for (const o of [...(LANES[biomeBuilt] || []).filter(l => LANDB.on || !/cave/i.test(l.n)), ...HM.range && CRS.lane ? [CRS.lane] : []]) { const c = new THREE.CatmullRomCurve3(o.p.map(([x, z, y]) => o.abs ? HV(x, y, z) : HV(x + ox, y, z + oz))), n = Math.ceil(c.getLength() / 4), len = c.getLength(), P = [], T = [], R = []; let b = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9];
    for (let i = 0; i <= n; i++) { const t = c.getUtoTmapping(i / n), p = c.getPoint(t), k = t * (o.p.length - 1), j = Math.min(Math.floor(k), o.p.length - 2), r = lerp(o.p[j][3], o.p[j + 1][3], k - j); P.push(p); T.push(c.getTangent(t)); R.push(r); b = [Math.min(b[0], p.x - r), Math.min(b[1], p.y - r), Math.min(b[2], p.z - r), Math.max(b[3], p.x + r), Math.max(b[4], p.y + r), Math.max(b[5], p.z + r)]; }
    SKL.L.push({ i: SKL.L.length, name: o.n, v: o.v || SKL.V, P, T, R, n, len, ds: len / n, b }); }
  return SKL.L;
}
// where a point is in the lanes: how far along, how far from the middle, and how strong the wind is there (0..1). It dies away at both ends
const LF = { L: null, s: 0, d: 0, r: 7, k: 0, t: HV(), o: HV() }, _sk = HV(), _sk2 = HV(), _skq = new THREE.Quaternion();
function laneAt(p, only = null) {
  LF.L = null; LF.k = 0; let bd = 1e9; for (const L of laneList()) { if (only && L !== only) continue; const b = L.b; if (p.x < b[0] || p.x > b[3] || p.y < b[1] || p.y > b[4] || p.z < b[2] || p.z > b[5]) continue; let m = 1e9, i = 0; for (let j = 0; j <= L.n; j++) { const q = L.P[j], d = (q.x - p.x) ** 2 + (q.y - p.y) ** 2 + (q.z - p.z) ** 2; if (d < m) { m = d; i = j; } }
    const T = L.T[i], q = L.P[i], a = clamp((p.x - q.x) * T.x + (p.y - q.y) * T.y + (p.z - q.z) * T.z, -L.ds, L.ds), s = clamp(i * L.ds + a, 0, L.len); _sk.copy(q).addScaledVector(T, s - i * L.ds).sub(p); const d = _sk.length(); if (d >= bd) continue; bd = d; Object.assign(LF, { L, s, d, r: L.R[i], k: smooth(L.R[i] * 1.15, L.R[i] * 0.75, d) * smooth(0, 14, Math.min(s, L.len - s)) }); LF.t.copy(T); LF.o.copy(_sk); }
  if (LF.L && SKL.calm) LF.k *= smooth(SKL.calm.r, SKL.calm.r + 12, p.distanceTo(SKL.calm.p)); return LF.L;
}
const lanePt = (L, s, out) => { const x = clamp(s, 0, L.len) / L.ds, i = Math.min(Math.floor(x), L.n - 1); return out.lerpVectors(L.P[i], L.P[i + 1], x - i); };
// ---------------------------------------------------------------- the rules
function skReset(u) { Object.assign(u, { slip: 0, ln: 0, lnDir: 0, diveT: 0, diveV: 0, holdT: 0, skV: 0, perchT: 0, amb: false, ambL: -9, ambH: -9, ride: false }); if (u.bot) u.bot.lw = u.bot.am = null; }
// enemies lose sight of a cloaked bird up to a few metres away, and of a hidden one's name, health and map dot at any distance
const veiled = u => cloaked(u) || !!u.amb;
// is q flying a few metres ahead of p, the same way?
function inWake(p, v, V, q, w) { const x = q.x - p.x, y = q.y - p.y, z = q.z - p.z, d = Math.hypot(x, y, z); if (d < 3 || d > 16) return false; const W = Math.hypot(w.x, w.y, w.z); return W > 10 && x * v.x + y * v.y + z * v.z > 0.906 * d * V && v.x * w.x + v.y * w.y + v.z * w.z > 0.5 * V * W; }
// the lane carries a bird along the way it is already going and leans it back to the middle. Strength k already holds what the bird wants, so any turn, climb or brake wins
function laneFlow(v, V, k, dir, dt, turn) {
  const L = LF.L, top = L.v, j = clamp(Math.round((LF.s + dir * (V * 0.22 + 2)) / L.ds), 0, L.n); // looks a little way ahead, so it leans into a bend before the bend comes
  _sk2.copy(L.T[j]).multiplyScalar(dir).addScaledVector(LF.o, 0.75 * smooth(0.08, 0.8, LF.d / LF.r) / Math.max(LF.d, 0.1)).normalize(); _sk.copy(v).divideScalar(V); const a = Math.acos(clamp(_sk.dot(_sk2), -1, 1)); if (a > 0.003) { _skq.setFromUnitVectors(_sk, _sk.clone().lerp(_sk2, Math.min(1, turn * k * dt / a)).normalize()); v.applyQuaternion(_skq); } else _skq.identity();
  if (V < top) v.multiplyScalar(1 + Math.min((top - V) * 2.5, 24) * k * dt / V); else if (top < SKL.V && V > top + 3) v.multiplyScalar(1 - Math.min((V - top) * 1.2, 22) * k * dt / V); return _skq; // cave wind also holds a fast bird back to what the bends allow
}
function skStep(dt) {
  if (!SKL.on) return; const U = HM.units, g = HM.mode?.goal?.(U[0]); SKL.calm = g && !HM.range ? { p: g.p, r: g.r * 0.8 } : null; // no wind where the fight is
  for (const u of U) {
    if (!u.alive) { if (u.amb || u.slip || u.ln) skReset(u); continue; } const v = u.vel, V = v.length(), me = u.fly, f = !me && u.bot && u.fb, real = me || f; let w = false; // real: flown on the Free flight physics, by a person or a computer
    if (V > 10) for (const t of U) if (t !== u && t.alive && !(cloaked(t) && foes(t, u)) && Math.abs(t.pos.x - u.pos.x) < 16 && Math.abs(t.pos.z - u.pos.z) < 16 && inWake(u.pos, v, V, t.pos, t.vel)) { w = true; break; }
    u.slip = clamp((u.slip || 0) + (w ? dt / 0.4 : -dt / 0.5), 0, 1); if (!u.own) continue; const loose = !u.dash && !(u.dragT > 0) && u.stunT <= 0;
    // ---- lanes
    u.ln = 0; if (V > 7 && loose && !u.perched && laneAt(u.pos) && LF.k > 0) { const a = (v.x * LF.t.x + v.y * LF.t.y + v.z * LF.t.z) / V, dir = a < 0 ? -1 : 1; let k = LF.k * smooth(0.45, 0.8, Math.abs(a));
      if (me) k *= (HFL.man ? 1 - Math.min(1, Math.abs(HFL.r) + Math.abs(HFL.p) * 0.6) : smooth(0.25, 0.7, aimVec(u, _sk).dot(LF.t) * dir)) * clamp(1 - 2 * Math.max(ab.brake, ab.hover), 0, 1);
      else if (f) k *= u.ride ? 1 : 0; else { wishDir(u, _sk); k *= smooth(0.3, 0.8, _sk.dot(LF.t) * dir); }
      if (k > 0.02) { u.ln = k; u.lnDir = dir; const q = laneFlow(v, V, k, dir, dt, 3.6); if (me && HFL.state === 'flying') HFL.q.premultiply(q); else if (f) f.q.premultiply(q); } }
    // ---- slipstream: the pull of the bird ahead, up to 15% past flapping speed
    if (real && u.slip > 0 && u.ln < 0.1 && V < (me ? SPEC : hfSp(u.H.kind)).vFlap * (1 + 0.15 * u.slip)) v.multiplyScalar(1 + 7 * u.slip * dt / Math.max(V, 5));
    // ---- a dive of a second or more, then pulling out: the speed stays for two
    const down = V > 28 && v.y < -0.34 * V && loose && !u.perched; if (down) { u.diveT += dt; u.diveV = V; } else { if (u.diveT >= 1 && loose && !u.perched) { u.holdT = 2; hmEv('held', { u }); } u.diveT = 0; }
    if (u.holdT > 0) { u.holdT -= dt; const no = me ? ab.brake > 0.25 || ab.hover > 0.25 || HFL.state !== 'flying' : f ? f.A.brake > 0.25 || f.A.hover > 0.25 : wishDir(u, _sk).dot(v) < 0.2 * V; if (no || !loose || u.perched || u.slowT > 0 || V < 16) u.holdT = 0; else if (real && u.skV > 0) { const lost = u.skV - V - 9.81 * v.y / V * dt; if (lost > 0 && lost < 40 * dt) v.multiplyScalar(1 + lost * 0.85 / V); } } // height still costs speed, the air hardly does
    u.skV = v.length();
    // ---- ambush: two seconds still on something high
    const high = u.perched && V < 1 && u.shotT > dt * 1.5 && u.hurtT > dt * 1.5 && u.markT <= 0 && u.groundY > hmGround(u.pos.x, u.pos.z) + 1.5; if (high) { u.perchT += dt; if (u.perchT >= 2 && !u.amb) { u.amb = true; u.ambH = -9; hmEv('ambush', { u }); } } else { if (u.amb) { u.amb = false; u.ambL = u.hurtT <= dt * 1.5 ? -9 : HM.t; } u.perchT = 0; }
  }
}
// speed a hovering bird may hold: more behind another bird, the lane's own speed inside one, and what it brought out of a dive
function skSp(u, dt, sp) { if (!SKL.on) return sp; sp *= 1 + 0.15 * (u.slip || 0); if (u.ln > 0) sp = Math.max(sp, lerp(sp, LF.L?.v || SKL.V, Math.min(1, u.ln * 1.6))); if (u.holdT > 0) { const V = u.vel.length(); sp = Math.max(sp, V - (1.5 + 9.8 * Math.max(0, u.vel.y / V)) * dt); } return sp; }
// the first hit from hiding, or within a second of leaving, does a fifth more: one shot, or half a second of an automatic gun. Worked out once, on the shooter's page
function skHit(u, t, o) {
  if (!SKL.on || !u || o.net || !u.own || !foes(u, t) || !(u.amb || HM.t - (u.ambL ?? -9) < 1)) return 1; const k = o.kind, auto = k === 'smg' || k === 'darts' || k === 'beam'; if (k !== u.H.gun.id && !['talon', 'stoop', 'slam'].includes(k)) return 1;
  if (u.ambH > 0 && HM.t - u.ambH > (auto ? 0.5 : 0.001)) return 1; if (u.ambH < 0) { u.ambH = HM.t; hmEv('ambHit', { u, t }); } return 1.2;
}
// someone else's bird says it is hiding: believed only when it has been seen resting on something high for that long
function skNet(u, on) { const n = performance.now(), ok = u.alive && u.perched && u.np && u.nv.lengthSq() < 1.5 && u.np.y < hmFloor(u.np.x, u.np.y, u.np.z) + 0.3 * u.H.scale + 1.2 && hmFloor(u.np.x, u.np.y, u.np.z) > hmGround(u.np.x, u.np.z) + 1.2; if (!ok) u.stillAt = 0; else if (!u.stillAt) u.stillAt = n; u.amb = SKL.on && on && ok && n - u.stillAt > 1400 && u.shotT > 0.3; }

// ---------------------------------------------------------------- computer players. Lanes join the ways through the arena, priced by time
const LNSP = u => hfSp(u.H.kind).vFlap * 0.92; // what a computer player averages over a long way, sprinting when it can
function laneNav() {
  navBuild(); const G = SKL.nav; if (G.key === HNAV.key) return G; G.key = HNAV.key; const N = G.N = HNAV.N.slice(), E = G.E = HNAV.E.map(e => e.map(([j, d]) => [j, d, 0])), I = G.I = [], n0 = G.n0 = N.length;
  for (const L of laneList()) { const m = Math.max(2, Math.round((L.len - 24) / 34)); let last = -1; for (let i = 0; i <= m; i++) { const s = 12 + (L.len - 24) * i / m, p = lanePt(L, s, HV()), k = N.length; if (Math.hypot(p.x - HM.C.x, p.z - HM.C.z) > HM.R - 6 || p.y > HM.C.y + HM.ceil - 6) { last = -1; continue; } N.push(p); I[k] = { L, s }; E.push([]); for (let j = 0; j < n0; j++) { const d = N[j].distanceTo(p); if (d < 150 && navClear(N[j], p)) { E[k].push([j, d, 0]); E[j].push([k, d, 0]); } } if (last >= 0) { const d = (L.len - 24) / m; E[k].push([last, d, 1]); E[last].push([k, d, 1]); } last = k; } }
  return G;
}
// the quickest way from a to b. Returns the lane to take when it saves enough, else null
function laneWay(u, a, b) {
  const G = laneNav(), n = G.N.length; if (n === G.n0) return null; const v = LNSP(u), near = p => { const l = []; for (let i = 0; i < n; i++) { const d = G.N[i].distanceTo(p); if (d < 230) l.push([d, i]); } l.sort((x, y) => x[0] - y[0]); const o = []; let k = 0; for (const e of l) { if (++k > 18 || o.length > 5) break; if (navClear(p, G.N[e[1]])) o.push(e); } return o; };
  const S = near(a), T = near(b); if (!S.length || !T.length) return null; const run = lanes => { const C = new Float64Array(n).fill(1e9), F = new Int32Array(n).fill(-1), D = new Uint8Array(n), end = new Map(T.map(([d, i]) => [i, d / v])); for (const [d, i] of S) C[i] = d / v; let best = 1e9, bi = -1; for (;;) { let k = -1, m = 1e9; for (let i = 0; i < n; i++) if (!D[i] && C[i] < m) { m = C[i]; k = i; } if (k < 0 || m >= best) break; D[k] = 1; if (end.has(k) && m + end.get(k) < best) { best = m + end.get(k); bi = k; } for (const [j, d, l] of G.E[k]) { const c = m + (l && lanes ? d / G.I[k].L.v + 0.1 : d / v); if (c < C[j]) { C[j] = c; F[j] = k; } } } return { t: best, bi, F }; };
  const A = run(true); if (A.bi < 0) return null; const dir = navClear(a, b) ? a.distanceTo(b) / v : run(false).t; if (A.t > dir * 0.88 || A.t > dir - 1) return null; const P = []; for (let k = A.bi; k >= 0; k = A.F[k]) P.push(k); P.reverse();
  let i = 0; for (; i < P.length - 1; i++) { const p = G.I[P[i]], q = G.I[P[i + 1]]; if (p && q && p.L === q.L) break; } if (i >= P.length - 1) return null; let j = i + 1; while (j + 1 < P.length && G.I[P[j + 1]]?.L === G.I[P[i]].L) j++; const p = G.I[P[i]], q = G.I[P[j]]; if (Math.abs(q.s - p.s) < 45) return null;
  return { L: p.L, s0: p.s, s1: q.s, dir: q.s > p.s ? 1 : -1, pre: P.slice(0, i + 1).map(k => G.N[k]), save: dir - A.t };
}
const _lw = HV();
// where to steer for a bot that is taking a lane, or that can sit behind a friend on the way; null leaves the usual way finding alone
function skWay(u) {
  if (!SKL.on) return null; const b = u.bot, g = b.goal, d = u.pos.distanceTo(g), free = !b.tgt || b.tgt.pos.distanceTo(u.pos) > 75; let W = b.lw; u.ride = false;
  if (W && (!free || b.am || u.rush > 0 || HM.t > W.till || g.distanceTo(W.g) > 70)) W = b.lw = null;
  if (!W && b.fast && free && d > 110 && !(u.rush > 0) && HM.t > (b.lwT || 0)) { b.lwT = HM.t + 1.6 + HM.rnd() * 1.2; W = laneWay(u, u.pos, g); if (W) { b.lw = W; W.g = g.clone(); W.till = HM.t + 40; W.t = 0; hmEv('ride', { u, L: W.L }); } }
  if (W) { laneAt(u.pos, W.L); if (LF.L && LF.d < LF.r * 1.3 && (W.in || Math.abs(LF.s - W.s0) < 40)) { W.in = true; if ((W.s1 - LF.s) * W.dir < 10) { b.lw = null; b.navT = 0; return null; } u.ride = true; return lanePt(W.L, LF.s + W.dir * 20, _lw); } // carried
    if (W.in) { b.lw = null; b.navT = 0; return null; } if ((W.t -= 0.13) <= 0) { W.t = 0.6; while (W.pre.length > 1 && navClear(u.pos, W.pre[1])) W.pre.shift(); } if (W.pre.length > 1 && W.pre[0].distanceTo(u.pos) < 9) W.pre.shift(); return _lw.copy(W.pre[0]); }
  if (b.fast && free && d > 60 && !b.am) { if (HM.t > (b.slT || 0)) { b.slT = HM.t + 0.7; b.sl = null; for (const t of HM.units) { if (t === u || !t.alive || t.team !== u.team || t.vel.lengthSq() < 150) continue; _sk.subVectors(t.pos, u.pos); const q = _sk.length(); if (q > 34 || q < 3 || _sk.dot(b.dir) < 0.75 * q || t.vel.dot(b.dir) < 0.85 * t.vel.length() || !hmSees(u.pos, t.pos)) continue; b.sl = t; break; } } const t = b.sl; if (t && t.alive && t.pos.distanceTo(u.pos) > 8 && _sk.subVectors(g, u.pos).dot(t.vel) > 0) return _lw.copy(t.pos).addScaledVector(t.vel, 0.25); } else b.sl = null; // tuck in behind a friend going the same way
  return null;
}
// places to lie in wait: something high and level that looks onto the objective
function ambSpots(o) {
  const key = biomeBuilt + HM.mode.id + o.id, M = SKL.spots; if (M.has(key)) return M.get(key); const L = [], eye = HV(o.p.x, o.p.y + 4, o.p.z); for (let i = 0; i < 130 && L.length < 14; i++) { const a = i * 2.39996, r = 14 + 74 * Math.sqrt(i / 130), x = o.p.x + Math.sin(a) * r, z = o.p.z + Math.cos(a) * r, h = hmFloor(x, 1e4, z); if (h < hmGround(x, z) + 3 || h > o.p.y + 48 || h > HM.C.y + HM.ceil - 20 || Math.hypot(x - HM.C.x, z - HM.C.z) > HM.R - 20) continue; let lo = h, hi = h; for (const [p, q] of [[1.1, 0], [-1.1, 0], [0, 1.1], [0, -1.1]]) { const e = hmFloor(x + p, 1e4, z + q); lo = Math.min(lo, e); hi = Math.max(hi, e); } if (hi - lo > 1.1 || L.some(q => q.p.distanceTo(_sk.set(x, h, z)) < 9)) continue; const p = HV(x, h, z); if (hmSees(_sk.set(x, h + 1.2, z), eye)) L.push({ p, r }); }
  M.set(key, L); if (M.size > 60) M.delete(M.keys().next().value); return L;
}
const AMBP = { longshot: 0.55, ironclaw: 0.2, redline: 0.14, hush: 0.1, bastille: 0.1, patch: 0.05 }; // how often each hero lies in wait when it could
// after a bot has decided what to do: maybe lie in wait instead. Never when the team needs it on the ground
function skMind(u) {
  if (!SKL.on || !u.bot) return; const b = u.bot, A = b.am, far = u.hero === 'longshot';
  if (A) { const R = [u.H.r, BRANGE[u.hero][1]], near = b.tgt ? b.tgt.pos.distanceTo(u.pos) : 999; if (b.retreat || u.hurtT < 0.4 || HM.t > A.till || near < (far ? 14 : R[1] * 0.75) || u.perched && u.shotT < 0.5 && HM.t > (A.shot ??= HM.t) + (far ? 5 : 1.2) || HM.mode?.goal?.(u)?.id !== A.id) { b.am = null; b.amT = HM.t + 14 + HM.rnd() * 14; return; } b.goal.copy(A.p).y += u.pos.distanceTo(A.p) > 26 ? 7 : 0.6; b.near = 0; b.fast = u.pos.distanceTo(A.p) > 40; return; }
  if (b.retreat || HM.t < (b.amT || 0) || b.lw) return; const o = HM.mode?.goal?.(u); if (!o || HM.mode.id === 'escort' && !far) return; const d = u.pos.distanceTo(o.p); if (d > 170 || b.close || b.tgt && b.tgt.pos.distanceTo(u.pos) < 45) return; b.amT = HM.t + 5 + HM.rnd() * 5; if (HM.rnd() > (AMBP[u.hero] ?? 0.1) * (0.4 + 0.8 * b.L.skill)) return;
  if (HM.units.filter(q => q !== u && q.alive && q.team === u.team && q.pos.distanceTo(o.p) < Math.max(40, o.r * 1.6)).length < 2) return; let s = null, bs = 1e9; for (const q of ambSpots(o)) { if (HM.units.some(t => t !== u && t.alive && (t.bot?.am?.k === q.p || t.pos.distanceToSquared(q.p) < 16))) continue; const c = q.p.distanceTo(u.pos) + Math.abs(q.r - (far ? 52 : 26)) * 1.4; if (c < bs && c < 130) { bs = c; s = q; } } if (s) b.am = { p: s.p.clone(), k: s.p, id: o.id, at: o.p, till: HM.t + 22 + HM.rnd() * 8 };
}
// lying in wait: come down onto the spot, keep still, watch the objective, and let the first shot count
function skHold(u, T, dt) {
  const b = u.bot, A = b?.am, f = u.fb, c = u.cmd; if (!SKL.on || !A || !f) return false; const x = A.p.x - u.pos.x, z = A.p.z - u.pos.z, d = Math.hypot(x, z), V = u.vel.length(), y = A.p.y + 0.4 - u.pos.y;
  if (u.perched && d < 9 && u.groundY > hmGround(u.pos.x, u.pos.z) + 1.5) { f.flap = f.brake = f.dive = f.hover = false; f.pitch = 0; c.mv = false; A.p.set(u.pos.x, u.groundY, u.pos.z); if (!T) { const w = wrapPi(Math.atan2(A.at.x - u.pos.x, A.at.z - u.pos.z) - c.yaw); c.yaw = wrapPi(c.yaw + clamp(w, -b.L.turn * dt, b.L.turn * dt)); } return true; }
  if (!u.perched && d < 60) f.hover = false;
  if (!u.perched && d < V * 1.7 + 5 && y < 3) { f.dive = f.hover = c.mv = false; f.yaw = Math.atan2(x, z); f.pitch = clamp(Math.atan2(y, Math.max(d, 1)), -0.9, 0.1); f.brake = V > 6.5; f.flap = V < 6; } // comes in slowly onto the spot, like a person landing on a roof
  return false;
}

// ---------------------------------------------------------------- Free flight: lanes and slipstream for your own bird, behind wild birds, hunters and other people. Never behind a recorded ghost
function wildWake(p, v, V) {
  for (const o of net.players.values()) if (o.st === 'flying' && inWake(p, v, V, o.pos, o.vel)) return true; for (const r of raptors) if (inWake(p, v, V, r.pos, r.vel)) return true;
  for (const q of prey) if (q.alive && (q.type === 'bird' || q.type === 'duck') && Math.abs(q.pos.x - p.x) < 16 && inWake(p, v, V, q.pos, q.vel)) return true;
  for (const f of flock) { const g = f.b.group.position; if (Math.abs(g.x - p.x) > 16 || Math.abs(g.z - p.z) > 16) continue; const w = f.sp * f.r; if (f.t && inWake(p, v, V, g, _sk2.set(-Math.sin(f.a) * w, 1.2, Math.cos(f.a) * w))) return true; } return false;
}
function skFrame(dt) {
  const S = SKL.F, v = bird.vel, V = v.length(), ok = SKL.on && playing() && bird.state === 'flying' && mulSpeed() < 2; SKL.calm = null; S.slip = clamp(S.slip + (ok && V > 10 && wildWake(bird.pos, v, V) ? dt / 0.4 : -dt / 0.5), 0, 1); S.ln = 0;
  if (ok && V > 7 && !bird.pull && !input.strike && laneAt(bird.pos) && LF.k > 0) { const a = (v.x * LF.t.x + v.y * LF.t.y + v.z * LF.t.z) / V, dir = a < 0 ? -1 : 1, k = LF.k * smooth(0.45, 0.8, Math.abs(a)) * (1 - 0.95 * Math.min(1, Math.max(Math.abs(input.roll), Math.abs(input.pitch)) * 1.4)) * clamp(1 - 2 * Math.max(ab.brake, ab.hover), 0, 1); if (k > 0.02) { S.ln = k; S.dir = dir; bird.q.premultiply(laneFlow(v, V, k, dir, dt, 3.6)); } }
  if (ok && S.slip > 0 && S.ln < 0.1 && V < SPEC.vFlap * (1 + 0.15 * S.slip)) v.multiplyScalar(1 + 7 * S.slip * dt / Math.max(V, 5));
  HL.n = 0; laneDraw(dt, S.ln > 0.15 ? LF.L : null, S.dir); if (S.slip > 0.15 && bird.state === 'flying') wakeLines(birdMesh, v, S.slip, 0xe8f3ff); flushStreaks(); skCues(dt, S.slip, S.ln, 0, 0, false, bird.pos);
}
// ---------------------------------------------------------------- lanes on screen: thin wisps drifting along the tube, both ways until you join, then with you. One draw for the whole map
function laneMesh() {
  const L = laneList(); if (!L.length) return null; const P = [], T = [], Q = [], A = [], I = [], N = LITE ? 9 : 18, st = LITE ? 2 : 1; let R = mulberry32(911);
  for (const l of L) for (let q = 0; q < N; q++) { const a0 = q / N * 6.2832 + R() * 0.5, rr = 0.42 + 0.56 * Math.sqrt(R()), tw = (R() - 0.5) * 0.02, sd = R(), sg = q & 1 ? 1 : -1; let b = -1; const e = HV(), f = HV();
    for (let i = 0; i <= l.n; i += st) { const p = l.P[i], t = l.T[i], s = i * l.ds, ends = smooth(0, 26, Math.min(s, l.len - s)), r = l.R[i] * rr * (1.45 - 0.45 * ends) * (1 + 0.12 * Math.sin(s * 0.07 + sd * 40)), a = a0 + s * tw; e.set(-t.z, 0, t.x).normalize(); f.crossVectors(t, e); const c = Math.cos(a) * r, d = Math.sin(a) * r, x = p.x + e.x * c + f.x * d, y = p.y + e.y * c + f.y * d, z = p.z + e.z * c + f.z * d, k = P.length / 3; for (const h of [-1, 1]) { P.push(x, y, z); T.push(t.x, t.y, t.z); Q.push(h, s, sd, 0.35 + 0.65 * ends); A.push(l.i, sg); } if (b >= 0) I.push(b, b + 1, k, k, b + 1, k + 1); b = k; } }
  const g = new THREE.BufferGeometry(), S = (n, a, k) => g.setAttribute(n, new THREE.Float32BufferAttribute(a, k)); S('position', P, 3); S('aT', T, 3); S('aQ', Q, 4); S('aL', A, 2); g.setIndex(I); g.computeBoundingSphere();
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { uPh: { value: new THREE.Vector2() }, uMe: { value: new THREE.Vector3(-1, 1, 0) }, uCalm: { value: new THREE.Vector4(0, 0, 0, 0) }, uC: { value: new THREE.Color() }, uFar: { value: LITE ? 80 : 165 }, uDens: { value: 0 } },
    vertexShader: `attribute vec3 aT; attribute vec4 aQ; attribute vec2 aL; uniform vec3 uMe; uniform vec4 uCalm; uniform float uFar; varying vec4 vQ; varying vec3 vA;
      void main(){ vec4 p = viewMatrix * vec4(position, 1.); float d = -p.z, r = length(p.xyz); vec3 t = (viewMatrix * vec4(aT, 0.)).xyz, s = normalize(cross(t, p.xyz) + 1e-5); float w = max(.045, d * .0011); p.xyz += s * aQ.x * w; vQ = aQ;
        float mine = abs(aL.x - uMe.x) < .5 ? uMe.z : 0., a = aQ.w * smoothstep(uFar, uFar * .6, r) * smoothstep(1.2, 5., r) * min(1., .045 / w + .45); if (uCalm.w > 0.) a *= smoothstep(uCalm.w, uCalm.w + 12., distance(position, uCalm.xyz)); vA = vec3(a, mine, aL.y); gl_Position = a < .004 ? vec4(2., 2., 2., 1.) : projectionMatrix * p; }`,
    fragmentShader: `uniform vec2 uPh; uniform vec3 uMe, uC; varying vec4 vQ; varying vec3 vA;
      float wisp(float dir, float ph, float per){ float q = fract((vQ.y * dir - ph) / per + vQ.z * 7.3); return smoothstep(0., .34, q) * smoothstep(.42, .36, q); }
      void main(){ float e = 1. - abs(vQ.x), a = mix(wisp(vA.z, uPh.x, 52.) * .34, wisp(uMe.y, uPh.y, 38.) * .62, vA.y) * vA.x * e * (.6 + .4 * e); if (a < .003) discard; gl_FragColor = vec4(uC * a, a * .8);
#include <tonemapping_fragment>
#include <colorspace_fragment>
      }` });
  const o = new THREE.Mesh(g, m); o.renderOrder = 4; o.name = 'lanes'; scene.add(o); return o;
}
function laneDraw(dt, mine, dir) {
  if (!SKL.on) { if (SKL.mesh) SKL.mesh.visible = false; return; } laneList(); const m = SKL.mesh || (SKL.mesh = laneMesh()); if (!m) return; const c = camera.position, far = m.material.uniforms.uFar.value, U = m.material.uniforms; m.visible = SKL.L.some(l => c.x > l.b[0] - far && c.x < l.b[3] + far && c.y > l.b[1] - far && c.y < l.b[4] + far && c.z > l.b[2] - far && c.z < l.b[5] + far);
  U.uMe.value.z = damp(U.uMe.value.z, mine ? 1 : 0, mine ? 7 : 3, dt); if (!m.visible) return; if (mine) { U.uMe.value.x = mine.i; U.uMe.value.y = dir; } U.uPh.value.x += dt * 9; U.uPh.value.y += dt * 40; U.uC.value.copy(FOG_COLOR).lerp(_lwc, 0.3); const q = SKL.calm; if (q) U.uCalm.value.set(q.p.x, q.p.y, q.p.z, q.r); else U.uCalm.value.w = 0;
}
const _lwc = new THREE.Color(0xffffff);
// thin lines off both wingtips while a bird rides the air behind another, or holds the speed of a dive
function wakeLines(m, v, k, col) { if (!m?.wings || !HL.a) return; const V = v.length() || 1; for (const w of m.wings) { w.elbow.localToWorld(_sk.set(w.s * w.tipX * 0.9, 0, -0.08)); _sk2.copy(v).multiplyScalar(-(1.2 + 3.4 * k) / V).add(_sk); streak(_sk2, _sk, 0.012 + 0.008 * k, col, 0.3 * k, 0, 0.9); } }
function skDraw(dt) { // every frame of a match, after the birds have moved
  const me = HM.me; if (!me) return; laneDraw(dt, me.alive && me.ln > 0.15 ? laneAt(me.pos) : null, me.lnDir || 1); if (!SKL.on || HR.play || HS.on) { skCues(dt, 0, 0, 0, 0, false, null); return; } const T = HP.uT.value;
  for (const u of HM.units) { if (!u.alive || !u.mesh || !u.mesh.group.visible) continue; const n = u.pos.distanceToSquared(camera.position); if (n < 8000 && (u.slip > 0.15 || u.holdT > 0)) wakeLines(u.mesh, u.vel, u.holdT > 0 ? Math.min(1, u.holdT) : u.slip, u.holdT > 0 ? 0xffe6bf : 0xe8f3ff);
    if (u.amb && n < 48400) { const t = (T + u.id * 0.37) % 2, was = u.glT ?? 9; u.glT = t; if (t < was && was < 9) { _sk.copy(u.pos); _sk.y += 0.55 * u.H.scale; const d = Math.sqrt(n), s = clamp(d * 0.016, 0.3, 1.9); puff(_sk, _sk2.set(0, 0, 0), { col: 0xfff2d8, hot: 3, a: 0.95, s0: s, s1: s * 0.2, life: 0.32, kind: 0 }); puff(_sk, _sk2, { col: 0xffffff, hot: 4, a: 1, s0: s * 0.35, s1: s * 0.1, life: 0.22, kind: 2 }); } } else u.glT = 9; } // the glint that gives it away
  const a = me.alive; skCues(dt, a ? me.slip : 0, a ? me.ln : 0, a ? me.holdT : 0, a ? me.perchT : 0, a && me.amb, me.pos);
}
// ---------------------------------------------------------------- cues: one small label under the crosshair, a soft rush of air, and a word of help the first time
const SKC = { e: null, k: '', t: 0, seen: {}, snd: null };
const SKTXT = { amb: ['Hidden', 'Your next hit does 20% more'], perch: ['Keep still to hide', ''], lane: ['Wind lane', 'It carries you along. Turn or brake to leave'], hold: ['Speed held', 'Climb or run with it. Braking ends it'], slip: ['Slipstream', 'Stay close behind to fly faster'] };
function skCues(dt, slip, ln, hold, perch, amb, at) {
  const k = amb ? 'amb' : perch > 0.5 ? 'perch' : ln > 0.15 ? 'lane' : hold > 0 ? 'hold' : slip > 0.1 ? 'slip' : ''; skSound(k === 'lane' ? 0.5 + 0.5 * ln : k === 'slip' ? 0.6 * slip : k === 'hold' ? 0.45 : 0, k === 'lane' ? 520 : k === 'hold' ? 1500 : 950);
  let e = SKC.e; if (!e) { if (!k) return; e = SKC.e = document.createElement('div'); e.id = 'hskl'; e.setAttribute('aria-live', 'off'); e.className = 'hud'; e.style.cssText = 'position:fixed;left:50%;top:67%;transform:translateX(-50%);display:flex;flex-direction:column;align-items:center;gap:4px;font:600 13px var(--f-body);color:#eef6fd;text-shadow:0 1px 5px rgba(0,0,0,.75);opacity:0;transition:opacity .18s;pointer-events:none;z-index:4;white-space:nowrap'; e.innerHTML = '<b style="font-weight:600"></b><i style="display:block;width:84px;height:3px;border-radius:2px;background:rgba(16,26,21,.5);overflow:hidden"><s style="display:block;height:100%;width:0;background:#bfe3ff"></s></i><small style="font:500 12px var(--f-body);opacity:.9"></small>'; document.body.appendChild(e); SKC.b = e.children[0]; SKC.bar = e.children[1]; SKC.s = e.children[1].firstChild; SKC.h = e.children[2]; }
  if (k !== SKC.k) { const was = SKC.k; SKC.k = k; e.style.opacity = k ? 1 : 0; if (k) { SKC.b.textContent = SKTXT[k][0]; const n = SKC.seen[k] = (SKC.seen[k] || 0) + 1; SKC.h.textContent = n < 4 || k === 'amb' ? SKTXT[k][1] : ''; SKC.bar.style.visibility = k === 'lane' || k === 'amb' ? 'hidden' : 'visible'; SKC.s.style.background = k === 'hold' ? '#ffd79a' : '#bfe3ff'; skTone(k, was); } }
  if (k) { const p = k === 'slip' ? slip : k === 'hold' ? hold / 2 : perch / 2, w = (100 * clamp(p, 0, 1)).toFixed(0) + '%'; if (SKC.w !== w) { SKC.w = w; SKC.s.style.width = w; } }
}
function skSound(g, f) { // the same looping noise for all three, pitched by what makes it. Built the first time it is needed
  if (!SKC.snd) { if (g <= 0 || !settings.sound) return; const K = sfx.kit(); if (!K) return; const s = K.ctx.createBufferSource(), b = K.ctx.createBiquadFilter(), v = K.ctx.createGain(); s.buffer = K.noiseBuf; s.loop = true; b.type = 'bandpass'; b.Q.value = 1.1; b.frequency.value = f; v.gain.value = 0; s.connect(b).connect(v).connect(K.master); s.start(0, 0.6); SKC.snd = { K, b, v }; SKC.g = 0; }
  const S = SKC.snd, q = Math.round(g * 20) / 20; if (q === SKC.g) return; SKC.g = q; const t = S.K.ctx.currentTime; S.v.gain.setTargetAtTime(q * 0.32, t, q ? 0.15 : 0.25); if (q) S.b.frequency.setTargetAtTime(f, t, 0.2);
}
function skTone(k, was) { if (!settings.sound || k !== 'amb' && k !== 'lane' && k !== 'hold') return; const K = sfx.kit(); if (!K) return; const t = K.ctx.currentTime; for (const [f, d, g, l] of k === 'amb' ? [[392, 0, 0.07, 0.35], [294, 0.1, 0.07, 0.5]] : k === 'lane' ? [[330, 0, 0.04, 0.5], [440, 0.08, 0.035, 0.6]] : [[523, 0, 0.03, 0.4]]) { const o = K.ctx.createOscillator(), a = K.ctx.createGain(); o.type = 'sine'; o.frequency.value = f; a.gain.setValueAtTime(0.0001, t + d); a.gain.exponentialRampToValueAtTime(g, t + d + 0.03); a.gain.exponentialRampToValueAtTime(0.0001, t + d + l); o.connect(a).connect(K.master); o.start(t + d); o.stop(t + d + l + 0.02); } }
// the lanes on the arena map
function skMap(g, X, Y) { if (!SKL.on) return; g.save(); g.lineWidth = 2.5; g.lineCap = 'round'; g.setLineDash([5, 5]); g.strokeStyle = 'rgba(205,236,255,.75)'; for (const L of laneList()) { g.beginPath(); for (let i = 0; i <= L.n; i += 4) g[i ? 'lineTo' : 'moveTo'](X(L.P[i]), Y(L.P[i])); g.stroke(); } g.restore(); }
// a line of help for both help texts
const skHelp = hero => `<div><b>Wind</b>${hero ? 'Pale streaks in canyons, caves and arches carry you along both ways: turn or brake to leave. ' : 'Pale streaks in canyons, caves and arches carry you along. Turn or brake to leave. '}Close behind another bird you fly up to 15% faster.${hero ? ' Pull out of a long dive and you keep the speed for 2 seconds. Keep still for 2 seconds on a rock, roof or arch to hide: your next hit does 20% more, but a glint gives you away.' : ''}</div>`;
if ($('howto')) $('howto').insertAdjacentHTML('beforeend', skHelp(false));
