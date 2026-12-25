// ================================================================ HERO MODE: the ways through an arena. Points in open air, inside every cave, under every arch and round every floating island,
// joined where a big bird can fly straight from one to the next. Computer players use it when they cannot fly straight to where they want to be.
const HNAV = { key: '', N: [], E: [], len: {} }; const _nx = HV(), _nw = HV();
function navClear(a, b) { // room for the widest bird all the way
  _nx.subVectors(b, a); const d = _nx.length(); if (d < 0.5) return true; _nx.divideScalar(d); for (let t = 3; t < d; t += 4.5) if (landD(a.x + _nx.x * t, a.y + _nx.y * t, a.z + _nx.z * t) < 1.7) return false;
  if (hmBlock(a, _nx, d) < d) return false; _nw.copy(a).setY(a.y - 1.1); return hmBlock(_nw, _nx, d) >= d;
}
function navBuild() {
  const key = biomeBuilt + ':' + HM.R; if (HNAV.key === key) return; HNAV.key = key; const N = HNAV.N = [], C = HM.C, top = C.y + HM.ceil - 8, add = (x, y, z) => { if (y > top || Math.hypot(x - C.x, z - C.z) > HM.R - 8 || y < hmGround(x, z) + 2.4 || landD(x, y, z) < 2.4 || hmFloor(x, y, z) > y - 1.6) return; N.push(HV(x, y, z)); };
  const q = 115, n = Math.floor(HM.R / q); for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) { const x = C.x + (i + (j & 1) * 0.5) * q, z = C.z + j * q; add(x, hmFloor(x, 1e4, z) + 13, z); }
  for (const L of LAND) { const S = L.S; if (S.k === 'cave') { const T = S.tun, m = T.length - 1, out = (a, b, d) => { const l = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1; const x = a[0] + (a[0] - b[0]) / l * d, z = a[1] + (a[1] - b[1]) / l * d; add(x, hmGround(x, z) + 9, z); }; T.forEach((p, i) => { add(p[0], terrainH(p[0], p[1]) + 7.5, p[1]); if (i) { const x = (p[0] + T[i - 1][0]) / 2, z = (p[1] + T[i - 1][1]) / 2; add(x, terrainH(x, z) + 7.5, z); } }); for (const d of [16, 45]) { out(T[0], T[1], d); out(T[m], T[m - 1], d); } for (const k of S.sky || []) for (let y = terrainH(k[0], k[1]) + 9; y < L.y1 + 14; y += 12) add(k[0], y, k[1]); }
    else if (S.k === 'arch') { const sx = S.b[1] - S.a[1], sz = S.a[0] - S.b[0], l = Math.hypot(sx, sz) || 1, nx = sx / l, nz = sz / l, k = S.skew || 0, x = (S.a[0] + S.b[0]) / 2 + nx * k, z = (S.a[1] + S.b[1]) / 2 + nz * k, t = landTop(x, 1e4, z), g = hmGround(x, z); for (const o of [-38, 0, 38]) add(x + nx * o, Math.max(hmGround(x + nx * o, z + nz * o) + 8, g + 12), z + nz * o); add(x, t + 12, z); }
    else if (S.k === 'isle') { const r = S.r * 1.5 + 6, sq = S.sq || 1; for (let i = 0; i < 6; i++) { const a = i * 1.0472; add(S.at[0] + Math.sin(a) * r * sq, S.y + 7, S.at[1] + Math.cos(a) * r); } add(S.at[0], landTop(S.at[0], 1e4, S.at[1]) + 14, S.at[1]); } }
  const [ox, oz] = LAND_AT[biomeBuilt]; for (const r of LANDS[biomeBuilt].rav) for (const [x, z] of lCurve(r.p.map(([x, z]) => [x + ox, z + oz]), 75)) add(x, hmGround(x, z) + 11, z);
  const E = HNAV.E = N.map(() => []); for (let i = 0; i < N.length; i++) for (let j = i + 1; j < N.length; j++) { const d = N[i].distanceTo(N[j]); if (d < 185 && navClear(N[i], N[j])) { E[i].push([j, d]); E[j].push([i, d]); } }
}
// both teams should reach a place together: the launch wind blows harder for the side with the longer way round
function navLen(a, b) { if (navClear(a, b)) return a.distanceTo(b); const P = navPath(a, b); if (!P) return a.distanceTo(b) * 1.3; let d = 0, q = a; for (const p of [...P, b]) { d += q.distanceTo(p); q = p; } return d; }
const HTRIM = { desertcontrol3: 0.1, arcticcontrol3: 0.045, arcticcontrol2: 0.05 }; // measured: what is left of one side's head start
function rushSpeed(u) {
  if (HM.mode?.windV) return HM.mode.windV(u);
  const M = HM.mode, g = M?.goal?.(u); if (!g || M.id === 'escort' || !HM.bases) return HRUSH; const k = biomeBuilt + M.id + g.id; let L = HNAV.len[k]; if (!L) { const to = _nl.copy(g.p); to.y += 7; L = HNAV.len[k] = HM.bases.map(b => navLen(b.p, to)); }
  const t = M.swap ? 1 - u.team : u.team; const e = HTRIM[k] || 0, v = HRUSH * clamp(2 * L[t] / (L[0] + L[1]), 0.72, 1.28) * (t ? 1 + e : 1 - e); u.rush = clamp((L[t] - g.r - 45) / v * 1.12, 6, 18); return v; // it lasts the whole way, so the longer way round is no worse
}
const _nl = HV();
const navNear = (p, m) => { const L = []; HNAV.N.forEach((q, i) => { const d = q.distanceTo(p); if (d < 230) L.push([d, i]); }); L.sort((a, b) => a[0] - b[0]); const o = []; for (const e of L.slice(0, 14)) { if (navClear(p, HNAV.N[e[1]])) { o.push(e); if (o.length >= m) break; } } return o; };
function navPath(a, b) {
  navBuild(); const N = HNAV.N, n = N.length, S = navNear(a, 4), T = navNear(b, 3); if (!S.length || !T.length) return null; const G = new Float64Array(n).fill(1e9), F = new Int32Array(n).fill(-1), D = new Uint8Array(n), end = new Map(T.map(([d, i]) => [i, d])); for (const [d, i] of S) G[i] = d; let best = 1e9, bi = -1;
  for (;;) { let k = -1, m = 1e9; for (let i = 0; i < n; i++) if (!D[i] && G[i] < m) { m = G[i]; k = i; } if (k < 0 || m >= best) break; D[k] = 1; if (end.has(k) && m + end.get(k) < best) { best = m + end.get(k); bi = k; } for (const [j, d] of HNAV.E[k]) if (m + d < G[j]) { G[j] = m + d; F[j] = k; } }
  if (bi < 0) return null; const P = []; for (let k = bi; k >= 0; k = F[k]) P.push(N[k]); return P.reverse();
}
// where a computer player should fly right now on the way to its goal
function navAim(u) {
  const b = u.bot, g = b.goal, d = u.pos.distanceTo(g); { const q = landD(g.x, g.y, g.z), r = u.H.r + 1.2; if (q < r) { landN(g.x, g.y, g.z, _nw); g.addScaledVector(_nw, Math.min(r - q, 14)); } } if (d < 7) { b.way = null; return g; } { const q = skWay(u); if (q) return q; }
  b.navT = (b.navT || 0) - 0.13; if (b.navT <= 0) { b.navT = 0.65 + HM.rnd() * 0.4; b.way = navClear(u.pos, g) ? null : navPath(u.pos, g); if (b.way) while (b.way.length > 1 && navClear(u.pos, b.way[1])) b.way.shift(); }
  if (b.way) { while (b.way.length && b.way[0].distanceTo(u.pos) < 8 + u.vel.length() * 0.3) b.way.shift(); if (b.way.length) return b.way[0]; } return g;
}
// coming back from a knockout: not at the base but on the way from it, FWD metres of flying short of the place being fought over, so both teams get back equally fast wherever that is
const FWD = 215;
function fwdSpawn(u, base) {
  const M = HM.mode, g = M?.goal?.(u); if (!g || M.ready > 0 || HM.over || M.id === 'escort' || HM.R < 500) return base; navBuild(); const end = M.swap ? 1 - u.team : u.team, k = biomeBuilt + M.id + g.id, W = HNAV.fwd ||= {};
  if (!W[k]) { const to = _nl.copy(g.p).clone(); to.y += 7; W[k] = HM.bases.map(b => { const P = [b.p, ...(navClear(b.p, to) ? [] : navPath(b.p, to) || []), to], L = []; let d = 0; for (let i = P.length - 1; i > 0; i--) { const l = P[i].distanceTo(P[i - 1]); for (let q = 0; q < l; q += 12) if (d + q >= FWD) L.push(P[i].clone().lerp(P[i - 1], q / l)); d += l; } return L.filter(p => p.distanceTo(to) > FWD * 0.6 && hmFloor(p.x, p.y, p.z) < p.y - 3); }); }
  for (const p of W[k][end]) { if (HM.units.some(t => t.alive && foes(t, u) && t.pos.distanceToSquared(p) < 8100)) continue; // never next to an enemy: further back along the way then
    const y = Math.atan2(g.p.x - p.x, g.p.z - p.z), s = ((u.slot || 0) - 1.5) * 5, q = HV(p.x - Math.cos(y) * s, p.y + 1.5, p.z + Math.sin(y) * s); return { p: navClear(p, q) && hmFloor(q.x, q.y, q.z) < q.y - 2 ? q : p.clone(), yaw: y }; }
  return base;
}
