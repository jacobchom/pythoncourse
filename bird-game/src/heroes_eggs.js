// ================================================================ HERO MODE: Egg heist. Three eggs in each nest: take theirs, carry them home, keep your own
// The referee page owns every egg (who has it, where it lies, how long it waits); other pages read that from state() and work out what to announce.
// Where the nests stand, in metres from the village: [Azure's, Ember's]
const ENEST = { island: [[-10, 240], [10, -240]], desert: [[-135, -189], [135, 189]], arctic: [[-206, -97], [206, 97]], tropics: [[122, -152], [-122, 152]] };
const EGG = { reach: 4.5, take: 0.3, slow: 0.85, back: 15, home: 5.5, let: 0.6, need: 3, time: 480, extra: 90 }; // metres and seconds
const EST = { home: 0, held: 1, down: 2, won: 3 }; // where an egg can be
HTUNE.eggs = { hush: 0.66, patch: 1.42, bastille: 1.08, ironclaw: 0.96 }; // measured, as for the other modes
const _eg1 = HV(), _eg2 = HV();
// the solid foot of a nest: a stump of rock on the highest ground or rock surface at that spot
function nestSpot([x, z], t) { x += HM.C.x; z += HM.C.z; let lo = 1e9, hi = -1e9; for (let i = 0; i < 13; i++) { const r = i ? i < 5 ? 2 : 3.6 : 0, a = i * 1.5708 + (i > 4 ? i * 0.3927 : 0), X = x + Math.sin(a) * r, Z = z + Math.cos(a) * r, y = Math.max(landTop(X, 1e4, Z), hmGround(X, Z)); lo = Math.min(lo, y); hi = Math.max(hi, y); } const top = hi + 1.4; return { t, x, z, base: lo - 1.2, top, p: HV(x, top + 0.5, z) }; }
HMODES.eggs = (hero, o = {}) => {
  arenaSetup(); const swap = HM.rnd() < 0.5, spots = () => { const L = ENEST[biomeBuilt]; return [0, 1].map(t => nestSpot(L[M_swap ? 1 - t : t], t)); }; let M_swap = swap; const N = spots(); /* who has which end is drawn by lot */ for (const n of N) AR.extra.push({ x: n.x, z: n.z, r: 3.7, base: n.base, top: n.top, kind: 'nest', st: 0 }); buildArenaGrid(HM.C, HM.R + 60);
  HM.packs = HM.packs.filter(p => N.every(n => p.pos.distanceTo(n.p) > 26)); // no health pack within a nest's own fight
  const E = []; for (const t of [0, 1]) for (let k = 0; k < 3; k++) E.push({ i: E.length, t, k, st: EST.home, u: null, p: HV(), v: 0, tm: 0, lock: null, lockT: 0 });
  // eggs lie in a ring; eggs brought in lie outside the nest's own
  const slot = (e, out) => { const w = e.st === EST.won, n = N[w ? 1 - e.t : e.t], a = e.k * 2.094 + (w ? 1.047 : 0) + n.x, r = w ? 1.5 : 0.62; return out.set(n.x + Math.sin(a) * r, n.top + (w ? 0.75 : 0.5), n.z + Math.cos(a) * r); };
  const say = (k, d) => hmEv(k, d), left = t => { let n = 0; for (const e of E) if (e.t === t && e.st === EST.home) n++; return n; };
  // the one place an egg changes hands, so that u.carry always agrees with e.u
  const put = (e, st, u = null) => { if (e.u && e.u.carry === e) e.u.carry = null; e.st = st; e.u = u; if (u) { u.carry = e; u.rush = 0; u.eggT = u.letT = 0; e.p.copy(u.pos); } else if (st === EST.home || st === EST.won) slot(e, e.p); };
  const M = HM.mode = { id: 'eggs', swap, name: 'Egg heist', N, E, need: o.score || EGG.need, time: o.time || EGG.time, ready: 5, spawn: u => { if (u.carry) M.let(u); u.job = null; return baseSpawn(u); }, nearBase: u => !u.carry && nearBase(u), respawn: () => 6, frozen: () => M.ready > 0, slot, left, n: { up: [0, 0], down: 0, back: 0, timed: 0, won: [0, 0] },
    speedK: u => u.carry ? EGG.slow : 1,
    // ---- letting go: knocked out, sent back to base, or on purpose
    drop(e, at, by) {
      const u = e.u; put(e, EST.down); e.p.copy(at || u.pos); e.v = 0; e.tm = EGG.back; e.lock = by || null; e.lockT = by ? 1.2 : 0; const p = e.p, dx = p.x - HM.C.x, dz = p.z - HM.C.z, r = Math.hypot(dx, dz), m = HM.R - 8; if (r > m) { p.x = HM.C.x + dx / r * m; p.z = HM.C.z + dz / r * m; } // never out of reach past the edge
      p.y = Math.min(Math.max(p.y, hmGround(p.x, p.z) + 0.5), HM.C.y + HM.ceil); if (landD(p.x, p.y, p.z) < 0.8) { p.y = Math.max(landTop(p.x, 1e4, p.z), hmGround(p.x, p.z)) + 0.6; } M.n.down++; say('eggDown', { e, u });
    },
    let(u, on) { const e = u.carry; if (!e) return; if (HM.guest) { hnEmit(['j', u.sid, hr1(u.pos.x), hr1(u.pos.y), hr1(u.pos.z)]); return; } M.drop(e, u.pos.clone(), on ? u : null); },
    netLet(u, a) { if (HM.guest || !u || !u.carry) return; const p = hnG(a.slice(2, 5)); M.drop(u.carry, p && p.distanceTo(u.carry.p) < 60 ? p : u.carry.p.clone(), u); }, // another page says its bird let go
    onKo(t) { if (!HM.guest && t.carry) M.drop(t.carry, t.pos.clone()); },
    win(e, u) { const t = u.team; put(e, EST.won); HM.score[t]++; M.n.won[t]++; u.eggs = (u.eggs || 0) + 1; charge(u, u.H.ult.cost * 0.15); say('eggHome', { e, u, t }); if (HM.score[t] >= M.need || M.time <= 0) finish(t); },
    pre(dt) { for (const u of HM.units) if (u.own && u.carry && u.alive && !u.bot) { u.letT = u.cmd.melee ? (u.letT || 0) + dt : 0; if (u.letT > EGG.let) { u.letT = -9; M.let(u, true); } } },
    step(dt) {
      if (HM.over) return; if (M.ready > 0) { const a = Math.ceil(M.ready); M.ready -= dt; if (Math.ceil(M.ready) !== a) hmEv('count', { n: Math.ceil(M.ready) }); return; }
      guardBases(dt); const was = M.time; M.time -= dt; if (was > 0 && M.time <= 0 && HM.score[0] === HM.score[1]) say('eggLast', {});
      // how long each bird has been touching the other nest: every page counts it for the ring on screen, only the referee acts on it
      const ripe = []; for (const u of HM.units) { const n = N[1 - u.team]; if (u.alive && !u.carry && u.stunT <= 0 && u.pos.distanceTo(n.p) < EGG.reach + u.H.r && left(1 - u.team)) { u.eggT = (u.eggT || 0) + dt; if (u.eggT >= EGG.take) ripe.push(u); } else u.eggT = Math.max(0, (u.eggT || 0) - dt * 2); if (u.carry) u.objT += dt; }
      if (HM.guest) { for (const e of E) if (e.st === EST.down) e.tm = Math.max(0, e.tm - dt); return; }
      ripe.sort((a, b) => a.pos.distanceToSquared(N[1 - a.team].p) - b.pos.distanceToSquared(N[1 - b.team].p)); // on the same step the nearer bird is served first
      for (const u of ripe) { const e = E.find(e => e.t !== u.team && e.st === EST.home); if (!e) continue; put(e, EST.held, u); M.n.up[u.team]++; u.steals = (u.steals || 0) + 1; say('eggUp', { e, u, nest: true }); }
      for (const e of E) {
        if (e.st === EST.held) { const u = e.u; if (!HM.units.includes(u) || !u.alive) { M.drop(e, HM.units.includes(u) ? u.pos.clone() : e.p.clone()); continue; } if (u.pos.distanceTo(e.p) > 60) { M.drop(e, e.p.clone()); continue; } // carried off by a respawn on another page
          e.p.copy(u.pos); if (u.pos.distanceTo(N[u.team].p) < EGG.home + u.H.r) { M.win(e, u); if (HM.over) return; } }
        else if (e.st === EST.down) { e.lockT -= dt; const f = hmFloor(e.p.x, e.p.y, e.p.z) + 0.5; if (e.p.y > f + 0.01) { e.v = Math.min(30, e.v + 14 * dt); e.p.y = Math.max(f, e.p.y - e.v * dt); } else e.v = 0;
          let b = null, bd = 1e9; for (const u of HM.units) { if (!u.alive || u.stunT > 0 || u === e.lock && e.lockT > 0 || u.team !== e.t && u.carry) continue; const d = u.pos.distanceTo(e.p) - u.H.r; if (d < EGG.reach && (d < bd || d === bd && u.team === e.t)) { bd = d; b = u; } } // both sides at once: the nearer one, and its owners if level
          if (b && b.team === e.t) { put(e, EST.home); b.saves = (b.saves || 0) + 1; M.n.back++; charge(b, b.H.ult.cost * 0.06); say('eggBack', { e, u: b }); } else if (b) { put(e, EST.held, b); say('eggUp', { e, u: b }); } else if ((e.tm -= dt) <= 0) { put(e, EST.home); M.n.timed++; say('eggBack', { e, u: null }); } }
      }
      if (M.time <= 0) { const [a, b] = HM.score; if (a !== b) finish(a > b ? 0 : 1); else if (M.time < -EGG.extra) finish(-1); if (HM.over) return; }
      if ((M.planT = (M.planT || 0) - dt) <= 0) { M.planT = 0.4; eggPlan(M, 0); eggPlan(M, 1); }
    },
    // ---- where a bird should go. For a person this is also the diamond on the arena map
    goal(u) { return eggGoal(M, u); }, bot: (u, best) => eggBot(M, u, best), windV: u => { u.rush = 13; return HRUSH; },
    // ready, clock, score, then every egg: 0 | 1 who | 2 x y z seconds | 3
    state: () => { const s = [hr1(M.ready), hr1(M.time), HM.score[0], HM.score[1]]; for (const e of E) { s.push(e.st); if (e.st === EST.held) s.push(e.u.sid); else if (e.st === EST.down) s.push(hr1(e.p.x), hr1(e.p.y), hr1(e.p.z), hr1(e.tm)); } s.push(M.swap ? 9 : 8); return s; },
    // the referee drew the other ends: move the nests, the banners and my own birds
    ends(w) { M.swap = M_swap = w; const L = spots(); L.forEach((n, t) => Object.assign(N[t], n)); for (const e of E) if (e.st === EST.home || e.st === EST.won) slot(e, e.p); if (HSET.g) { HG.remove(HSET.g); HSET.g = null; } gateCols(); if (M.ready > 0) for (const u of HM.units) if (u.own) { const q = u.ult, h = u.hero; spawnUnit(u); if (u.hero === h) u.ult = q; } },
    load(s) {
      if (s.length < 10) return; const w = s.at(-1); if (w === 8 || w === 9) { if ((w === 9) !== M.swap) M.ends(w === 9); } const first = !M.seen; M.seen = true; if (Math.abs(M.ready - s[0]) > 0.5) M.ready = s[0]; if (M.time > 0 && s[1] <= 0 && s[2] === s[3] && !first) say('eggLast', {}); M.time = s[1]; HM.score = [clamp(s[2] | 0, 0, 9), clamp(s[3] | 0, 0, 9)];
      let i = 4; for (const e of E) { const st = s[i++], old = e.st, ou = e.u; let u = null; if (st === EST.held) { u = hnUnit(s[i++]); if (!u) continue; } if (st === EST.down) { const x = s[i], y = s[i + 1], z = s[i + 2], tm = s[i + 3]; i += 4; if (!(tm >= 0)) continue; if (old !== st) put(e, st); e.p.set(clamp(x, HM.C.x - 700, HM.C.x + 700), clamp(y, -200, 900), clamp(z, HM.C.z - 700, HM.C.z + 700)); e.tm = Math.min(tm, EGG.back); if (old !== st && !first) say('eggDown', { e, u: ou }); continue; }
        if (st === old && u === ou || !(st >= 0 && st <= 3)) continue; put(e, st, u); if (first) continue; if (st === EST.held) say('eggUp', { e, u, nest: old === EST.home }); else if (st === EST.home) say('eggBack', { e, u: null }); else if (st === EST.won) say('eggHome', { e, u: ou, t: 1 - e.t }); }
    },
    view(dt) { eggView(M, dt); }, draw(cx, project, T) { eggDraw(M, cx, project, T); }, map(g, X, Y, col) { eggMap(M, g, X, Y, col); }, hud() { eggHud(M); } };
  for (const e of E) slot(e, e.p); if (!HM.sim) eggFx(); fillTeams(hero, o); return M;
};
// ---------------------------------------------------------------- computer players: every bird has a job, given out for the whole team a few times a second
// carry: get home. chase: catch whoever has our egg. fetch: reach an egg on the ground. run: go in for an egg. cover: fight round their nest. guard: fight round ours. escort: stay with our carrier
const eggPace = u => u.H.spd * 1.35;
// where a chaser can cut the thief off on its way home, and how long that takes
function eggMeet(M, u, c, out) { const h = M.N[c.team].p, D = c.pos.distanceTo(h), vu = eggPace(u), vc = eggPace(c) * EGG.slow; for (let s = 0; s <= 1.001; s += 0.1) { out.lerpVectors(c.pos, h, s); const t = u.pos.distanceTo(out) / vu; if (t <= s * D / vc + 0.6) return t; } out.copy(h); return u.pos.distanceTo(h) / vu + 6; }
function eggPlan(M, t) {
  const A = HM.units.filter(u => u.team === t && u.alive), F = A.filter(u => u.bot && u.own && !u.carry), mine = M.N[t].p, theirs = M.N[1 - t].p, R = HM.rnd; if (!F.length && !A.some(u => u.bot)) return; const S = M.plan = M.plan || [{ t: 0, n: 1 }, { t: 0, n: 1 }], P = S[t];
  if (HM.t > P.t) { const lead = HM.score[t] - HM.score[1 - t], r = R(); P.t = HM.t + 22 + R() * 16; P.n = r < 0.3 ? 0 : r < 0.82 ? 1 : 2; if (M.time < 100 && lead > 0) P.n = 2; else if (M.time < 100 && lead < 0) P.n = 0; }
  const job = new Map(), give = (u, k, x) => { job.set(u, { k, ...x }); F.splice(F.indexOf(u), 1); }, near = (f, n, k, x) => { const L = F.map(u => [f(u) - (u.job?.k === k && (u.job.e === x.e) && u.job.c === x.c ? 2 : 0), u]).sort((a, b) => a[0] - b[0]); for (const [s, u] of L.slice(0, n)) if (s < 1e6) give(u, k, x); };
  for (const u of A) if (u.carry) job.set(u, { k: 'carry' });
  const thieves = A.length ? HM.units.filter(c => c.alive && c.team !== t && c.carry) : [], last = HM.score[1 - t] >= M.need - 1 || M.time < 45;
  for (const e of M.E) if (e.st === EST.down) near(u => u.pos.distanceTo(e.p) / eggPace(u), e.t === t && last ? 2 : 1, 'fetch', { e });
  for (const c of thieves) near(u => { const q = eggMeet(M, u, c, _eg1); return u.H.role === 'support' ? q + 4 : q; }, last ? 3 : 2, 'chase', { c });
  for (const u of A) if (u.carry) near(q => q.pos.distanceTo(u.pos) / eggPace(q) - (q.H.role === 'support' ? 3 : 0), 1, 'escort', { c: u });
  const man = A.filter(u => !u.bot && !u.carry && u.pos.distanceTo(mine) < 130).length; // a person guarding the nest counts
  near(u => (u.pos.distanceTo(mine) + (u.hero === 'longshot' ? -40 : u.hero === 'redline' ? 50 : u.H.role === 'support' ? 25 : 0) - (u.job?.k === 'guard' ? 70 : 0)) / 20, Math.max(0, P.n - man), 'guard', {});
  if (M.left(1 - t)) near(u => frac(u) < 0.5 ? 1e7 : u.pos.distanceTo(theirs) / eggPace(u) - (u.job?.k === 'run' ? 3 : 0), 1, 'run', {}); for (const u of F.slice()) give(u, 'cover', {});
  for (const [u, j] of job) { if (u.job?.k !== j.k) u.jobT = HM.t; u.job = j; }
}
const _egG = { p: HV(), r: 20, h: 26, id: 0 };
function eggGoal(M, u) {
  const g = _egG, j = u.bot ? u.job : null, mine = M.N[u.team], theirs = M.N[1 - u.team], at = (p, r, id) => { g.p.copy(p); g.r = r; g.id = id; return g; }; if (u.carry) return at(mine.p, 8, 40 + u.team);
  if (!u.bot) { const e = M.E.find(e => e.t === u.team && (e.st === EST.held || e.st === EST.down)); if (e) return at(e.p, 10, 50 + e.i); return at(theirs.p, 20, 40 + 1 - u.team); }
  if (!j || j.k === 'run' || j.k === 'cover' || j.k === 'carry') return at(theirs.p, 26, 40 + 1 - u.team); if (j.k === 'guard') return at(mine.p, 24, 40 + u.team); if (j.k === 'fetch') return at(j.e.p, 12, 50 + j.e.i); if (j.k === 'escort') return at(j.c.pos, 14, 60 + (j.c.id & 7)); eggMeet(M, u, j.c, _eg1); return at(_eg1, 14, 70 + (j.c.id & 7));
}
// called in the middle of a computer player's decision. Returns true when the job alone says where to fly; otherwise it fights round the job's place as in the other modes
function eggBot(M, u, best) {
  const b = u.bot, j = u.job, G = b.goal; if (u.carry) { G.copy(M.N[u.team].p).y += 1.3; b.tgt = b.heal = b.last = null; b.lastT = -9; b.retreat = true; b.fast = true; b.near = 1; return true; } // eyes on the way home; retreat lets it use its escapes
  if (!j) return false;
  if (j.k === 'fetch') { const d = u.pos.distanceTo(j.e.p); if (j.e.st !== EST.down || b.retreat && d > 45 && j.e.t !== u.team) return false; G.copy(j.e.p).y += 0.9; b.fast = d > 16; b.near = 1; return true; }
  if (j.k === 'run') { const p = M.N[1 - u.team].p, d = u.pos.distanceTo(p); if (b.retreat && d > 22) return false; if (d > 85) return false; G.copy(p).y += 1.3; b.fast = d > 18; b.near = 1; return true; }
  if (j.k === 'chase') { const c = j.c; if (!c.carry || !c.alive || b.retreat) return false; const d = c.pos.distanceTo(u.pos), r0 = BRANGE[u.hero][0]; if (best === c || d < 40) { G.copy(c.pos).addScaledVector(c.vel, clamp(d / 40, 0.2, 1)); G.y += 2 + 3 * (b.rise ?? 0.5); b.near = Math.min(r0, 8); b.fast = d > r0 + 3; } else { eggMeet(M, u, c, G); G.y += 4; b.near = 3; b.fast = true; } return true; }
  return false;
}
// ---------------------------------------------------------------- the nests and eggs on screen
let _egG0 = null, _egBeam = null; const _egQ = new THREE.Quaternion();
const eggMesh = m => { _egG0 = _egG0 || eggGeo(); const o = new THREE.Mesh(_egG0, m); o.castShadow = true; o.scale.setScalar(0.36); return o; };
// a thin shaft of light over a place that matters
function eggBeam(r, h) { _egBeam = _egBeam || new THREE.CylinderGeometry(1, 1, 1, 20, 1, true).translate(0, 0.5, 0); const m = new THREE.Mesh(_egBeam, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { c: { value: new THREE.Color(1, 1, 1) }, k: { value: 1 } }, vertexShader: 'varying float h; varying vec3 n, e; void main(){ h = position.y; vec4 p = modelViewMatrix * vec4(position, 1.); n = normalMatrix * vec3(position.x, 0., position.z); e = -p.xyz; gl_Position = projectionMatrix * p; }', fragmentShader: 'varying float h; varying vec3 n, e; uniform vec3 c; uniform float k; void main(){ float f = abs(dot(normalize(n), normalize(e))); gl_FragColor = vec4(c * k * pow(f, 1.6) * pow(1. - h, 1.8), 1.); }' })); m.scale.set(r, h, r); m.renderOrder = 5; m.userData.own = 0; return m; }
function nestBuild(M) {
  const G = HSET.g = new THREE.Group(); HG.add(G); const dry = biomeBuilt === 'desert', rock = new THREE.Color(dry ? 0xa8674a : biomeBuilt === 'arctic' ? 0x8a8f96 : 0x8f8470), mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.97 }); if (!LITE) { mat.onBeforeCompile = buildShader('rock', 'stone'); mat.customProgramCacheKey = () => 'bldstone' + settings.biome; }
  M.eggM = [0, 1].map(() => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5 })); M.banM = []; M.beams = []; let woven = null;
  for (const n of M.N) { const H = n.top - n.base, g = new THREE.CylinderGeometry(1, 1, 1, LITE ? 26 : 48, LITE ? 8 : 14), P = g.attributes.position, K = new Float32Array(P.count * 3), A = new THREE.Group(); // the stump: broken beds of rock, wider at the foot, as under the home nest
    for (let i = 0; i < P.count; i++) { const x = P.getX(i), z = P.getZ(i), t = P.getY(i) + 0.5, y = t * H, a = Math.atan2(z, x), rr = Math.hypot(x, z), c = Math.cos(a), s = Math.sin(a), bed = y / 1.1 + vn3(c * 1.5 + n.t * 9, 1, s * 1.5) * 0.9, f = bed - Math.floor(bed), r = 3.55 + 1.5 * Math.pow(1 - t, 1.6) + (vn3(c * 1.7 + Math.floor(bed) * 3.1, n.t * 5, s * 1.7) - 0.5) * 1.3 - 0.3 * smooth(0.8, 1, f) + (vn3(c * 7, y * 1.3, s * 7) - 0.5) * 0.45; P.setXYZ(i, c * rr * r, y - (t > 0.99 ? 0.5 * smooth(0.75, 1, rr) * vn3(c * 5, 2, s * 5) : 0), s * rr * r); const k = (0.6 + 0.5 * vn3(c * 5, y * 1.2, s * 5)) * (1 - 0.35 * smooth(0.85, 1, f)); K[i * 3] = rock.r * k; K[i * 3 + 1] = rock.g * k; K[i * 3 + 2] = rock.b * k; }
    g.setAttribute('color', new THREE.BufferAttribute(K, 3)); g.computeVertexNormals(); const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; m.userData.own = 1; A.add(m);
    if (!woven) { woven = new THREE.Group(); nestBowl(woven, 0, mulberry32(77), 1.85, LITE ? 150 : 420); woven.traverse(q => { if (q.isMesh) q.userData.own = 1; }); } const w = n.t ? woven.clone() : woven; w.position.y = H; w.rotation.y = n.t * 2; A.add(w); A.position.set(n.x, n.base, n.z); G.add(A);
    const bm = M.banM[n.t] = banner(new THREE.Color(1, 1, 1)); for (const s of [-1, 1]) { const x = s * 3.5, pole = new THREE.Mesh(_barGeo, _ironM), bar = new THREE.Mesh(_barGeo, _ironM), b = new THREE.Mesh(_banG, bm), q = new THREE.Group(); pole.scale.set(0.12, 6.4, 0.12); pole.position.y = 2.6; bar.scale.set(1.5, 0.08, 0.08); bar.position.y = 5.7; b.scale.set(0.72, 0.62, 0.72); b.position.set(0, 5.68, 0.1); pole.castShadow = b.castShadow = true; q.add(pole, bar, b); q.position.set(x, H, 0); A.add(q); } const c = HM.C; A.rotation.y = Math.atan2(c.x - n.x, c.z - n.z); // two banners, square on to the middle of the arena
    const l = M.beams[n.t] = eggBeam(2.6, 46); l.position.set(n.x, n.top, n.z); G.add(l); }
  for (const e of M.E) { e.mesh = eggMesh(M.eggM[e.t]); e.ray = eggBeam(0.7, 26); e.ray.visible = false; e.vp = e.p.clone(); G.add(e.mesh, e.ray); }
}
const _egc = new THREE.Color();
function eggView(M, dt) {
  if (!HSET.g) nestBuild(M); const me = HM.me; for (const t of [0, 1]) { const c = HTEAMS[t].col; M.eggM[t].color.set(c).lerp(_egc.set(0xffffff), 0.5).multiplyScalar(1.9); M.eggM[t].emissive.set(c); M.eggM[t].emissiveIntensity = 0.1; M.banM[t].color.set(c).lerp(_egc.set(0x303030), 0.2); const u = M.beams[t].material.uniforms; u.c.value.set(c); u.k.value = damp(u.k.value, me && t !== me.team && !me.carry && M.left(t) || me && t === me.team && me.carry ? 0.34 + 0.08 * Math.sin(clock * 3) : 0.1, 5, dt); }
  for (const e of M.E) {
    const m = e.mesh, u = e.u, c = HTEAMS[e.t].col; e.ray.visible = e.st === EST.down;
    if (e.st === EST.held && u) { const g = u.mesh?.group; m.visible = !!g && (g.visible || u === me); if (g) { const s = u.H.scale; e.vp.set(0, -0.4, 0.04).multiplyScalar(s / (g.scale.x || 1)); g.localToWorld(e.vp); m.quaternion.copy(g.getWorldQuaternion(_egQ)); if (Math.random() < dt * 16 && g.visible) puff(e.vp, _uw.copy(u.vel).multiplyScalar(0.12), { col: c, hot: 2, a: 0.6, s0: 0.22, s1: 0.04, life: 1.1, jit: 0.5, drag: 2 }); } }
    else { m.visible = true; if (e.st === EST.down) { e.vp.x = e.p.x; e.vp.z = e.p.z; e.vp.y = damp(e.vp.y, e.p.y, 14, dt); if (Math.abs(e.vp.y - e.p.y) > 12) e.vp.y = e.p.y; const u = e.ray.material.uniforms; u.c.value.set(c); u.k.value = 0.5 + 0.25 * Math.sin(clock * (e.tm < 5 ? 14 : 5)); e.ray.position.copy(e.vp); m.rotation.set(0.25 * Math.sin(clock * 2.4), clock * 0.9, 0.2 * Math.cos(clock * 2.1)); } else { M.slot(e, e.vp); m.rotation.set(1.15 + e.k * 0.2, e.k * 2.1, 0.3); } }
    m.position.copy(e.vp);
  }
}
// what each moment looks and sounds like. Added when the first match starts, because the effects are built after this file
function eggFx() {
  if (FX.eggUp) return; const mine = e => e.t === HM.me.team, burst = (p, c, n = 22) => { hRing(p.clone(), AY, 5, 0.8, c); puffs(n, p, HV(0, 3, 0), { col: c, hot: 2, a: 0.8, s0: 0.25, s1: 0.04, life: 0.9, spread: 6, drag: 1.6 }); };
  FX.eggUp = d => { const { e, u } = d; burst(u.pos, HTEAMS[e.t].col); if (d.nest) puffs(12, u.pos, HV(0, 2, 0), { col: 0xb59f6a, a: 0.9, s0: 0.14, s1: 0.1, life: 1.4, spread: 5, kind: 3, add: 0, g: 3 }); if (mine(e)) { HSND.play('alarm', null, 0.8); HUD.say(`${u.name} has your egg!`, 2); } else { HSND.play('egg', u === HM.me ? null : u.pos, u === HM.me ? 0.9 : 1.4); HUD.say(u === HM.me ? 'You have an egg: carry it home' : `${u.name} has an egg`, u === HM.me ? 2.6 : 1.6); } };
  FX.eggDown = d => { burst(d.e.p, HTEAMS[d.e.t].col, 12); HSND.play('pop', d.e.p, 1); HUD.say(mine(d.e) ? 'Your egg is down: touch it to send it back' : d.u === HM.me && HM.me.alive ? 'You let the egg go' : 'Egg dropped: pick it up', 2); };
  FX.eggBack = d => { const m = mine(d.e); burst(d.e.p, HTEAMS[d.e.t].col, 14); HSND.play(m ? 'chime' : 'pop', null, 0.8); HUD.say(m ? d.u === HM.me ? 'You saved the egg' : 'Your egg is safe in the nest' : 'The egg went back to their nest', 1.8); };
  FX.eggHome = d => { const w = d.t === HM.me.team, n = HM.score[d.t]; HSND.play(w ? 'capture' : 'lose'); if (!HM.over) HUD.say(w ? `Egg home: ${n} of ${HM.mode.need}` : `They got one home: ${n} of ${HM.mode.need}`, 2.4); const p = HM.mode.N[d.t].p; hRing(p.clone(), AY, 16, 1.3, HTEAMS[d.t].col); burst(p, HTEAMS[d.t].col, 40); if (d.u) HR.score(d.u, 140); };
  FX.eggLast = () => { HSND.play('count'); HUD.say('Level: the next egg home wins', 3); };
}
// ---------------------------------------------------------------- the match display
// an egg on a dark disc at a place in the world, held at the edge of the screen when it is out of view
function eggMark(cx, project, T, p, up, col, o) {
  const q = project(p.x, p.y + up, p.z), W = T.W, H = T.H; let x = q.x, y = q.y; if (!q.on || x < 44 || x > W - 44 || y < 92 || y > H - 130) { let dx = x - W / 2, dy = y - H / 2; if (!q.on) { dx = -dx; dy = Math.abs(dy); } const l = Math.hypot(dx, dy) || 1, k = Math.min((W / 2 - 54) / Math.abs(dx / l || 1e-6), (H / 2 - 130) / Math.abs(dy / l || 1e-6)); x = W / 2 + dx / l * k; y = H / 2 + dy / l * k; }
  const r = o.big ? 19 : 15; cx.globalAlpha = o.faint ? 0.5 : 0.96; cx.fillStyle = 'rgba(8,14,22,.6)'; cx.strokeStyle = col; cx.lineWidth = 2.5; cx.beginPath(); if (o.nest) { cx.moveTo(x - r, y - r * 0.35); cx.quadraticCurveTo(x, y - r * 1.7, x + r, y - r * 0.35); cx.quadraticCurveTo(x + r * 0.9, y + r, x, y + r); cx.quadraticCurveTo(x - r * 0.9, y + r, x - r, y - r * 0.35); } else cx.arc(x, y, r, 0, 7); cx.fill(); cx.stroke();
  if (o.nest) T.text(o.nest, x, y + 6, '700 16px sans-serif', col); else { cx.fillStyle = col; cx.beginPath(); cx.ellipse(x, y + 1, 6.2, 8.2, 0, 0, 7); cx.fill(); cx.fillStyle = 'rgba(255,255,255,.7)'; cx.beginPath(); cx.ellipse(x - 2, y - 2, 1.6, 2.6, 0.4, 0, 7); cx.fill(); }
  if (o.ring > 0) { cx.strokeStyle = o.ringCol || '#fff'; cx.lineWidth = 3.5; cx.beginPath(); cx.arc(x, y, r + 6, -1.571, -1.571 + 6.283 * Math.min(1, o.ring)); cx.stroke(); } if (o.txt) T.text(o.txt, x, y - r - 9, T.F, col); T.text(Math.round(HM.me.pos.distanceTo(p)) + ' m', x, y + r + 17, T.FM, '#ffffff'); cx.globalAlpha = 1;
}
function eggDraw(M, cx, project, T) {
  const me = HM.me, a = me.team, b = 1 - a, css = t => HTEAMS[t].css, th = M.N[b], hm = M.N[a]; if (me.carry) eggMark(cx, project, T, hm.p, 4.5, css(a), { nest: '\u2302', txt: 'Home', big: true }); else if (hm.p.distanceTo(me.pos) > 45) eggMark(cx, project, T, hm.p, 4.5, css(a), { nest: String(M.left(a)), faint: true });
  if (M.left(b)) eggMark(cx, project, T, th.p, 4.5, css(b), { nest: String(M.left(b)), txt: me.carry ? '' : 'Take an egg', faint: !!me.carry });
  for (const e of M.E) if (e.st === EST.down) eggMark(cx, project, T, e.p, 1.6, css(e.t), { txt: e.t === a ? 'Save it' : 'Pick it up', ring: e.tm / EGG.back, big: true }); else if (e.st === EST.held && e.u && e.u !== me) eggMark(cx, project, T, e.u.pos, 1.9 * e.u.H.scale, css(e.t), { txt: e.t === a ? 'Stop them' : 'Guard them', big: e.t === a, ring: e.t === a && Math.sin(clock * 8) > 0 ? 1 : 0, ringCol: '#ff5a4a' });
  if (me.alive && me.eggT > 0.02 && !me.carry) { const x = T.W / 2, y = T.H / 2, k = Math.min(1, me.eggT / EGG.take); cx.lineWidth = 9; cx.strokeStyle = 'rgba(8,14,22,.5)'; cx.beginPath(); cx.arc(x, y, 44, 0, 7); cx.stroke(); cx.lineWidth = 5; cx.strokeStyle = css(b); cx.beginPath(); cx.arc(x, y, 44, -1.571, -1.571 + 6.283 * k); cx.stroke(); T.text('Taking an egg', x, y + 70, T.F, '#ffffff'); }
  if (me.carry && me.alive) T.text(me.letT > 0.12 ? 'Letting go...' : me.cmd.fire ? 'No guns while you carry an egg' : `${isTouch ? 'Hold the talon button' : 'Hold ' + hkName(hkeys.melee)} to let go`, T.W / 2, T.H * 0.685, T.F, me.cmd.fire && !(me.letT > 0.12) ? '#ffcf5a' : '#ffffff');
}
function eggMap(M, g, X, Y, col) {
  const on = Math.sin(clock * 9) > -0.3; for (const n of M.N) { g.beginPath(); g.arc(X(n.p), Y(n.p), 9, 0, 7); g.fillStyle = 'rgba(12,20,29,.8)'; g.fill(); g.lineWidth = 3; g.strokeStyle = col(n.t); g.stroke(); g.fillStyle = '#fff'; g.font = '700 12px sans-serif'; g.textAlign = 'center'; g.fillText(String(M.left(n.t)), X(n.p), Y(n.p) + 4.5); }
  for (const e of M.E) if ((e.st === EST.held || e.st === EST.down) && on) { const p = e.st === EST.held ? e.u.pos : e.p; g.beginPath(); g.ellipse(X(p), Y(p) - 1, 5.4, 7.4, 0, 0, 7); g.fillStyle = col(e.t); g.fill(); g.lineWidth = 2.5; g.strokeStyle = '#fff'; g.stroke(); }
}
function eggHud(M) {
  const [a, b] = strip(), me = HM.me, t = me.team, s = HM.score, pip = q => `<span class="pips">${Array.from({ length: M.need }, (_, i) => `<i class="${s[q] > i ? 'f' : ''}"></i>`).join('')}</span>`, L = M.E.filter(e => e.st === EST.held), ours = L.filter(e => e.t === t).length, theirs = L.length - ours, down = M.E.some(e => e.st === EST.down && e.t === t);
  const tx = M.ready > 0 ? 'Steal their eggs, guard yours' : me.carry ? 'Carry it home' : ours ? 'They have your egg' : down ? 'Your egg is on the ground' : theirs ? 'Help your carrier home' : 'Take an egg from their nest';
  HUD.set('hobj', 'html', `<div class="hs">${a}<b class="t0">${s[0]}</b>${pip(0)}<small class="mid">${M.time > 0 ? clockTxt(M.time) : 'Next egg wins'}<br>${tx}</small>${pip(1)}<b class="t1">${s[1]}</b>${b}</div>`);
}
