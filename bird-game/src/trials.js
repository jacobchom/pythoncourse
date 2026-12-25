// ================================================================ FREE FLIGHT TRIALS: three timed courses per map through the landforms, medals per bird, and your own best run as a ghost.
// Everything lives here: gates, clock, ghost, storage, menus. The rest of the game only calls trialStep (one per physics step), trialFrame (one per frame) and trialStop (when a match starts).
// g: gates as [x, height above the sea, z, radius], metres from the village like LANDS. The heights are fixed numbers, not "so far above the ground", because Lite's ground is coarser: this way every gate is in
// the same place on every setting. m: gold, silver, bronze in seconds for each bird, from flown simulations. After moving a landform, run the gate check again.
const TRIALS = {
 island: [
  { id: 'round', name: 'Village round', text: 'A gentle lap over the houses.', g: [[90,57,-70,10],[10,59,-155,10],[-95,50,-225,10],[-205,55.5,-215,10],[-275,43.5,-115,10],[-270,63,5,10],[-205,74.5,115,10],[-95,63.5,190,10],[20,56,225,10],[120,58,240,8],[215,74,180,10],[240,79,20,10]], m: { falcon: [72.5, 85.5, 108.5], eagle: [74.5, 88, 111.5], osprey: [72, 85, 108], owl: [77, 91, 115.5] } },
  { id: 'gorge', name: 'Gorge run', text: 'Down into the ravine and through its bends.', g: [[-120,53.5,-130,8],[-240,62,-235,8],[-370,71.5,-320,8],[-490,73.5,-350,8],[-572,44,-278,9],[-500,23.5,-190,7],[-445,23.5,-95,7],[-410,25.5,-22,7],[-424,23.5,75,7],[-416.5,23.5,164.5,7],[-384.5,24.5,260,7],[-333,22.5,328,7],[-258,26.5,408,8],[-160,61,440,8],[-50,62.5,390,8],[20,59.5,300,8]], m: { falcon: [88.5, 104.5, 133], eagle: [91.5, 108.5, 137.5], osprey: [90, 106.5, 135.5], owl: [96.5, 114, 144.5] } },
  { id: 'stones', name: 'Falling stones', text: 'Off a floating island and through the cave.', g: [[-250,190,-420,8],[-215,186,-320,8],[-150,120,-250,8],[-95,50,-165,8],[0,62,-105,8],[110,92,-30,8],[155,122,110,8],[120,152,240,8],[200,83.5,345,8],[320,92.5,235,8],[387.5,98,103,7],[409.5,79.5,30,5.5],[382.5,72,-28,6],[393.5,58.5,-84,6],[369,77.5,-151,7],[270,94,-225,8],[150,103.5,-200,8]], m: { falcon: [102.5, 121.5, 154], eagle: [107.5, 127, 161], osprey: [105.5, 124.5, 158], owl: [109.5, 129, 164] } } ],
 desert: [
  { id: 'round', name: 'Mesa morning', text: 'A gentle lap round the adobe town.', g: [[60,59.5,110,10],[125,58,235,10],[90,70,345,10],[-10,74.5,395,10],[-130,66,360,10],[-250,67,310,10],[-335,60.5,220,10],[-350,64,100,10],[-320,67,-30,10],[-260,61,-140,10],[-150,61.5,-215,10],[10,56,-245,10],[110,70,-170,10]], m: { falcon: [80.5, 95, 121], eagle: [83.5, 98.5, 125], osprey: [81, 95.5, 121.5], owl: [86.5, 102.5, 130] } },
  { id: 'sisters', name: 'Three sisters', text: 'Two arches, then a cave.', g: [[30,72.5,320,8],[-60,65.5,365,8],[-92,43,441,7],[-130,69.5,520,8],[-212,63.5,530,8],[-189.5,47,410.5,8],[-245,63,320,8],[-303,50.5,372,8],[-370,68,440,8],[-455,64,390,8],[-480,54.5,270,8],[-448,43.5,160,8],[-440,40,85,8],[-436,41,16,6.5],[-424,43.5,-57,6],[-445.5,45.5,-108,6.5],[-433,41.5,-165,6],[-446,57.5,-224,7],[-380,62.5,-320,8]], m: { falcon: [96, 113.5, 144], eagle: [100, 118, 149.5], osprey: [99, 116.5, 148], owl: [102.5, 121, 153.5] } },
  { id: 'slot', name: 'Slot canyon', text: 'A dive into the narrow canyon.', g: [[-400,185,-300,8],[-300,180,-330,8],[-157,56,-452,8],[-30,70,-540,8],[90,86,-600,8],[184,51.5,-559,8],[249,31.5,-429,6.5],[319,27.5,-369,6.5],[368.5,33.5,-301,6.5],[352.5,33.5,-229.5,6.5],[348.5,32,-164.5,6.5],[379,35.5,-126,6.5],[440,70,-40,8],[535,24,45,7],[590,40,130,8]], m: { falcon: [85.5, 101.5, 128.5], eagle: [88.5, 104.5, 133], osprey: [87, 103, 131], owl: [89.5, 105.5, 134] } } ],
 arctic: [
  { id: 'round', name: 'Fjord view', text: 'A gentle lap over the bay.', g: [[60,66.5,70,10],[180,56.5,40,10],[300,48.5,30,10],[385,36,85,10],[395,28,195,10],[325,33,280,10],[225,42,370,10],[100,53.5,395,10],[-20,64.5,320,10],[-140,73.5,225,10],[-262,58,108,10],[-250,56.5,-15,10],[-150,55.5,-95,10]], m: { falcon: [78, 92, 116.5], eagle: [82, 97, 123], osprey: [80, 94.5, 120], owl: [88.5, 104.5, 132.5] } },
  { id: 'ice', name: 'Blue ice', text: 'Through the ice cave, then along the gorge.', g: [[-210,60,-120,8],[-320,106.5,-185,8],[-440,135.5,-215,8],[-442,96.5,-160.5,6],[-418.5,47.5,-96,6],[-434,33.5,-49,6],[-413,38.5,15,6],[-445.5,58.5,62,6.5],[-438,62,122,8],[-392,27,192,8],[-334,19,225,7],[-260,23.5,285,7],[-190,23.5,330,7],[-120,23.5,370,7],[-49,23.5,410,7],[20,23.5,440,7],[100,23.5,468,7],[210,20,490,8],[300,24,440,8],[339,14.5,357,8],[395,30,290,8]], m: { falcon: [96, 113.5, 144], eagle: [98.5, 116, 147.5], osprey: [98.5, 116, 147.5], owl: [105.5, 125, 158.5] } },
  { id: 'ridge', name: 'Off the ridge', text: 'A long dive to the ice arch and back up the gorge.', g: [[-20,130,-190,8],[60,66.5,-125,8],[160,55,-80,8],[290,93,-40,8],[385,136,85,8],[400,58,230,8],[339,14.5,359,8],[265,60,450,8],[170,60,500,8],[90,23.5,465,7],[15,23.5,438,7],[-49,23.5,410,7],[-130,40,365,8],[-210,100,270,8]], m: { falcon: [87.5, 103, 131], eagle: [95, 112, 142], osprey: [89.5, 105.5, 134], owl: [92, 108.5, 138] } } ],
 tropics: [
  { id: 'round', name: 'Lagoon tour', text: 'A gentle lap over the water.', g: [[45,52,-130,10],[45,28,-235,10],[10,26,-320,10],[-14,23,-397,9],[-55,28,-475,10],[-75,46,-560,10],[-20,44,-650,10],[90,36,-680,10],[175,34,-610,10],[175,32,-500,10],[130,49.5,-400,10],[115,45,-290,10],[80,45,-190,10]], m: { falcon: [69.5, 82, 104], eagle: [71.5, 84.5, 107], osprey: [69.5, 82.5, 104.5], owl: [73.5, 87, 110.5] } },
  { id: 'river', name: 'River gorge', text: 'Low along the river, wall to wall.', g: [[-120,122.5,300,8],[-200,149,390,8],[-245,177.5,490,8],[-190,128.5,533,8],[-120,27.5,465,7],[-60,23.5,410,7],[-10,23.5,370,7],[40.5,23.5,351,7],[100,23.5,322,7],[165,23.5,310,7],[240,23.5,325,7],[305,23.5,340,7],[345,25.5,382,8]], m: { falcon: [58, 68.5, 87], eagle: [61, 72, 91.5], osprey: [61, 72, 91], owl: [63, 74.5, 94.5] } },
  { id: 'cave', name: 'Sky to sea', text: 'From the floating islands down through the cave.', g: [[20,205,225,8],[-70,200,220,8],[-200,150.5,190,8],[-330,198,200,8],[-396,165,186,9],[-432,111,152,8],[-437.5,90,88.5,8],[-423,68,44,6],[-423,38.5,14.5,6],[-432,11.5,-27,5],[-417.5,14.5,-80,5],[-428.5,50,-129,7.5],[-441,66,-158,8]], m: { falcon: [58.5, 69.5, 88], eagle: [64.5, 76.5, 97], osprey: [60.5, 71, 90.5], owl: [63, 74, 94] } } ]
};
const TR_R = 8, TR_Q = 0.2, TR_HZ = 5, TR_SKIP = 8, TR_KEY = 'updraft.trials', TR_CAP = 40000; // gate radius of the ring course, ghost step in metres, ghost points a second, seconds for a missed gate, storage limit in characters
const TR = { st: 'off', c: null, i: 0, t: 0, n: 0, cool: 0, miss: 0, pen: 0, rec: [], sp: [], last: new THREE.Vector3(), dead: false, want: -1, map: '', menu: '', cards: 0, courses: [], ghost: null, best: null, res: null, mem: null, ver: 0 };
const _t1 = new THREE.Vector3(), _t2 = new THREE.Vector3(), _t3 = new THREE.Vector3(), _tm = new THREE.Matrix4();
const trSp = () => SPECIES[settings.species] ? settings.species : 'falcon';
const trFmt = (t, d = 2) => { const k = 10 ** d, v = Math.round(t * k), m = Math.floor(v / k / 60); return `${m}:${((v - m * 60 * k) / k).toFixed(d).padStart(d ? 3 + d : 2, '0')}`; };
const trGap = d => `${d < 0 ? '\u2212' : '+'}${Math.abs(d).toFixed(2)}`;
const TR_MED = ['Gold', 'Silver', 'Bronze'], TR_COL = ['#ffcf5a', '#d9e2ec', '#d3915c'];
const trMedal = (c, t) => { const m = c.m[trSp()]; return t <= m[0] ? 0 : t <= m[1] ? 1 : t <= m[2] ? 2 : 3; };

// ---------------------------------------------------------------- best runs: { v: 1, b: { 'map.course.gates.bird': [seconds, splits, ghost, when] } } in one small string
// Splits are hundredths in base 36. A ghost is its first point, then two characters a point: how far it is from where straight, steady flight would have put it. A bird can't jerk, so that is nearly always a few steps of 20 cm.
const TR_A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_', TR_I = new Int16Array(128).fill(-1); for (let i = 0; i < 64; i++) TR_I[TR_A.charCodeAt(i)] = i;
function trPack(P) { // P: whole numbers x, y, z, x, y, z...
  if (P.length < 6) return ''; let s = [P[0], P[1], P[2]].map(v => v.toString(36)).join(','), a = [P[0], P[1], P[2]], b = a, o = []; const ch = (v, n) => { for (let k = n - 1; k >= 0; k--) o.push(TR_A[v >> 6 * k & 63]); };
  for (let i = 3; i < P.length; i += 3) { const d = [0, 1, 2].map(k => P[i + k] - 2 * a[k] + b[k]); if (d.every(v => Math.abs(v) < 8)) ch(d[0] + 8 << 8 | d[1] + 8 << 4 | d[2] + 8, 2); else { ch(0, 2); for (const v of d) ch(clamp(v, -131071, 131071) + 131072, 3); } b = a; a = [P[i], P[i + 1], P[i + 2]]; }
  return s + ',' + o.join('');
}
function trUnpack(s) { // back to metres, or null if anything about it is wrong
  if (typeof s !== 'string') return null; const h = s.split(','); if (h.length !== 4) return null; let a = h.slice(0, 3).map(v => /^-?[0-9a-z]{1,5}$/.test(v) ? parseInt(v, 36) : NaN), b = a, D = h[3], i = 0; const P = [...a];
  const rd = n => { let v = 0; for (let k = 0; k < n; k++, i++) { const c = i < D.length ? TR_I[D.charCodeAt(i) & 127] : -1; if (c < 0) return NaN; v = v << 6 | c; } return v; };
  while (i < D.length) { const v = rd(2); let d; if (v === 0) d = [rd(3) - 131072, rd(3) - 131072, rd(3) - 131072]; else d = [(v >> 8) - 8, (v >> 4 & 15) - 8, (v & 15) - 8]; if (!(v >= 0)) return null; const n = [0, 1, 2].map(k => 2 * a[k] - b[k] + d[k]); b = a; a = n; P.push(...n); if (P.length > 6000) return null; }
  return P.length >= 9 && P.every(v => Number.isFinite(v) && Math.abs(v) < 2e5) ? Float32Array.from(P, v => v * TR_Q) : null;
}
const trHash = g => { let h = 7; for (const p of g) for (const v of p) h = Math.imul(h, 31) + Math.round(v * 10) | 0; return (h >>> 0).toString(36); }; // moved gates make old times worthless, so they are part of the name
const trKey = (c, sp = trSp()) => `${TR.map}.${c.id}.${c.h}.${sp}`;
function trRead() { // whatever is in storage, with every damaged entry left out
  const out = {}; let d = null; try { d = JSON.parse(localStorage.getItem(TR_KEY) || 'null'); } catch (e) { d = null; } if (!d || typeof d !== 'object' || !d.b || typeof d.b !== 'object') return out;
  for (const k of Object.keys(d.b).slice(0, 200)) { const e = d.b[k]; if (!/^[\w-]+(\.[\w-]+){3}$/.test(k) || !Array.isArray(e) || !(typeof e[0] === 'number' && e[0] > 2 && e[0] < 3600) || typeof e[1] !== 'string' || !/^[0-9a-z]+(\.[0-9a-z]+)*$/.test(e[1])) continue; out[k] = [e[0], e[1], typeof e[2] === 'string' ? e[2] : '', Number.isFinite(e[3]) ? e[3] : 0]; }
  return out;
}
const trBests = () => TR.mem || (TR.mem = trRead());
function trWrite() { // another tab may have a better time: keep the best of both. If it won't fit, the oldest ghosts go first, then all of them; times alone always fit in practice
  const M = trBests(), old = trRead(); for (const k in old) if (!M[k] || old[k][0] < M[k][0]) M[k] = old[k];
  const S = {}; for (const k in M) S[k] = M[k].slice(); const age = Object.keys(S).filter(k => S[k][2]).sort((a, b) => S[a][3] - S[b][3]); let j = JSON.stringify({ v: 1, b: S });
  while (j.length > TR_CAP && age.length) { S[age.shift()][2] = ''; j = JSON.stringify({ v: 1, b: S }); }
  for (;;) { try { localStorage.setItem(TR_KEY, j); return true; } catch (e) { if (!age.length) return false; S[age.shift()][2] = ''; j = JSON.stringify({ v: 1, b: S }); } } // full: drop ghosts until it fits. Blocked: the times last as long as the page
}
function trBest(c, sp) { const e = trBests()[trKey(c, sp)]; if (!e) return null; const s = e[1].split('.').map(v => parseInt(v, 36) / 100); return s.length === c.g.length && s.every((v, i) => v > 0 && (!i || v >= s[i - 1])) ? { t: e[0], s, g: e[2] } : { t: e[0], s: null, g: e[2] }; }

// ---------------------------------------------------------------- gates: the same gold rings as the ring course; the first and last have a chequered band
const trG = new THREE.Group(); trG.visible = false; scene.add(trG);
const trGeo = new THREE.TorusGeometry(TR_R, 0.55, 12, 48), trGeoC = trGeo.clone();
{ const n = trGeoC.attributes.position.count, c = new Float32Array(n * 3).fill(1); for (let i = 0; i < n; i++) { const u = i % 49, v = Math.floor(i / 49), k = (Math.floor(u / 2) + Math.floor(v / 3)) % 2 ? 1 : 0.03; c.set([k, k, k], i * 3); } trGeoC.setAttribute('color', new THREE.BufferAttribute(c, 3)); }
const trMat = (op, em, chk) => new THREE.MeshStandardMaterial({ color: chk ? 0xffffff : 0xffc94a, emissive: chk ? 0x2a2418 : 0xffa800, emissiveIntensity: em, metalness: chk ? 0.1 : 0.6, roughness: chk ? 0.5 : 0.3, transparent: true, opacity: op, vertexColors: chk });
const trM = [trMat(1, 1.6), trMat(0.6, 0.4), trMat(0.32, 0.2)], trMC = [trMat(1, 1, true), trMat(0.7, 0.8, true), trMat(0.4, 0.6, true)];
const trRings = [0, 1, 2].map(() => { const m = new THREE.Mesh(trGeo, trM[0]); m.castShadow = true; m.visible = false; trG.add(m); return m; }); // three on show at a time: the next, and two to read the line by
function trShow(m, G, k) { if (!G) { m.visible = false; return; } const chk = G.i === 0 || G.end; m.visible = true; m.geometry = chk ? trGeoC : trGeo; m.material = (chk ? trMC : trM)[k]; m.position.copy(G.p); m.quaternion.copy(G.q); m.scale.setScalar(G.r / TR_R); }
function trPlace() { // work out this map's gates once
  TR.map = biomeBuilt; TR.courses = (TRIALS[TR.map] || []).map((C, idx) => { const G = C.g.map(([x, y, z, r], i) => ({ i, p: new THREE.Vector3(village.x + x, y, village.z + z), r: r || TR_R, end: i === C.g.length - 1 }));
    G.forEach((o, i) => { const a = G[i - 1], b = G[i + 1], n = o.n = new THREE.Vector3(); if (b) n.add(_t1.subVectors(b.p, o.p).normalize()); if (a) n.add(_t1.subVectors(o.p, a.p).normalize()); if (!i || o.end) n.y *= 0.4; n.normalize(); o.q = new THREE.Quaternion().setFromRotationMatrix(_tm.lookAt(n, _t2.set(0, 0, 0), AY)); });
    let L = 0; for (let i = 1; i < G.length; i++) L += G[i].p.distanceTo(G[i - 1].p); return { ...C, idx, h: trHash(C.g), G, len: L }; }); TR.ver++;
}

// ---------------------------------------------------------------- the ghost: your bird's shape in five plain pieces (body, two arms, two hands) with one see-through material, so it costs five small draws
const trGM = new THREE.MeshLambertMaterial({ color: 0xcfe9ff, emissive: 0x3f6f96, transparent: true, opacity: 0 }), _tgp = {}, _tgR = { finger: 0.45 };
function trGhostMesh(sp) {
  const S = SPECIES[sp], b = buildBirdMesh(S.scale, S.kind), root = b.group; root.updateMatrixWorld(true); const own = [b.body, ...b.wings.flatMap(w => [w.shoulder, w.elbow])], part = own.map(() => []); b.legs.visible = false;
  const walk = (o, k) => { const j = own.indexOf(o); if (j >= 0) k = j; if (o.isMesh && !b.legs.getObjectById(o.id) && !b.eyes.includes(o)) { let g = new THREE.BufferGeometry(); const P = o.geometry.attributes.position, A = new Float32Array(P.count * 3); for (let i = 0; i < P.count; i++) { if (o.isSkinnedMesh) o.getVertexPosition(i, _t1); else _t1.fromBufferAttribute(P, i); _t1.applyMatrix4(o.matrixWorld).toArray(A, i * 3); } // the skin is baked in its flying pose
    g.setAttribute('position', new THREE.BufferAttribute(A, 3)); if (o.geometry.index) { g.setIndex(o.geometry.index.clone()); g = g.toNonIndexed(); } g.applyMatrix4(_tm.copy(own[k].matrixWorld).invert()); part[k].push(g); } for (const c of o.children) walk(c, k); };
  walk(root, 0); const mk = k => { const g = mergeVertices(mergeGeometries(part[k])); g.computeVertexNormals(); const m = new THREE.Mesh(g, trGM); m.renderOrder = 2; return m; };
  const G = new THREE.Group(), body = new THREE.Group(); G.add(body); body.add(mk(0)); const wings = b.wings.map((w, i) => { const shoulder = new THREE.Group(), elbow = new THREE.Group(); shoulder.position.copy(w.shoulder.position); elbow.position.copy(w.elbow.position); body.add(shoulder); shoulder.add(elbow); shoulder.add(mk(1 + i * 2)); elbow.add(mk(2 + i * 2)); return { s: w.s, shoulder, elbow, prims: [] }; });
  root.traverse(o => { if (o.isSkinnedMesh) o.skeleton.dispose(); if (o.material) o.material.dispose?.(); }); G.scale.setScalar(S.scale); G.visible = false; scene.add(G); return { G, wings, kind: S.kind, sp, beat: S.beat, ph: 0, flap: 0, tuck: 0, bank: 0 };
}
function trGhostOff() { if (TR.ghost) TR.ghost.G.visible = false; }
function trGhostNew() { // the best run at this course with this bird
  TR.gp = TR.best && trUnpack(TR.best.g); trGhostOff(); if (!TR.gp) return; const sp = trSp(); if (TR.ghost && TR.ghost.sp !== sp) { TR.ghost.G.traverse(o => { if (o.geometry) o.geometry.dispose(); }); scene.remove(TR.ghost.G); TR.ghost = null; } if (!TR.ghost) TR.ghost = trGhostMesh(sp);
}
function trAt(t, out) { const P = TR.gp, n = P.length / 3, u = clamp(t * TR_HZ, 0, n - 1.001), i = Math.floor(u), k = u - i, at = (j, a) => P[clamp(j, 0, n - 1) * 3 + a], k2 = k * k, k3 = k2 * k; for (let a = 0; a < 3; a++) { const p0 = at(i - 1, a), p1 = at(i, a), p2 = at(i + 1, a), p3 = at(i + 2, a); out.setComponent(a, p1 + 0.5 * ((p2 - p0) * k + (2 * p0 - 5 * p1 + 4 * p2 - p3) * k2 + (3 * p1 - p0 - 3 * p2 + p3) * k3)); } return out; }
function trGhostDraw(dt) {
  const g = TR.ghost; if (!g || !TR.gp || TR.st === 'off' || TR.st === 'done') return trGhostOff(); const t = TR.st === 'run' ? TR.t : 0, T = (TR.gp.length / 3 - 1) / TR_HZ; if (t > T || kc.pend && clock + 0.06 >= kc.pend.until) return trGhostOff(); // gone at its finish, and never in the kill replay
  const p = trAt(t, _t1), a = trAt(t + 0.2, _t2).sub(p).multiplyScalar(5), b = trAt(t - 0.2, _t3).sub(p).multiplyScalar(-5), v = a.length() || 1, w = b.length() || v, sp = (v + w) / 2, cl = clamp((a.y + b.y) / 2 / sp, -1, 1), turn = wrapPi(Math.atan2(a.x, a.z) - Math.atan2(b.x, b.z)) / 0.2, push = (v - w) / 0.2 + 9.81 * cl; // it beats its wings when it gains height or speed that a glide can't
  g.bank = damp(g.bank, clamp(-turn * sp / 9.81, -1.2, 1.2), 5, dt); g.flap = damp(g.flap, push > -0.4 ? 1 : 0, 6, dt); g.tuck = damp(g.tuck, cl < -0.42 && push < 0.5 ? 1 : 0, 5, dt); g.ph += dt * 6.283 * g.beat;
  g.G.position.copy(p); if (sp > 1) { g.G.lookAt(_t2.add(p)); g.G.rotateZ(g.bank); } wingBase({ flapAmp: g.flap, flapPhase: g.ph, ext: 1 - g.tuck, speed: sp, t: t }, ANIM[g.kind] || ANIM.eagle, _tgp); Object.assign(_tgR, { twist: _tgp.twist, wrist: _tgp.wrist, fbend: 0 }); poseWings(g, _tgp.flap, _tgp.elbow, _tgp.sweep, 0, _tgR);
  const d = p.distanceTo(bird.pos), o = 0.5 * smooth(1.5, 7, d) * smooth(T, T - 0.6, t); trGM.opacity = o; g.G.visible = o > 0.02; // faint when it would sit on top of you
}

// ---------------------------------------------------------------- display: made here so the page needs no edits
{ const st = document.createElement('style'); st.textContent = `
#trhud { top: calc(12px + env(safe-area-inset-top, 0px)); left: 50%; transform: translateX(-50%); padding: 7px 16px 8px; text-align: center; min-width: 178px; box-sizing: border-box; font-size: 12px; color: var(--ink-dim); }
#trhud b { display: block; font: 600 12px var(--f-body); color: var(--ink); } #trhud em { display: block; font: 500 27px/1.15 var(--f-data); color: var(--ink); font-variant-numeric: tabular-nums; }
#trhud .r { display: flex; justify-content: space-between; gap: 14px; font-family: var(--f-data); font-variant-numeric: tabular-nums; } #trhud .f { color: var(--lift); } #trhud .s { color: var(--sink); } #trhud .g { color: var(--gold); }
#trhud button { pointer-events: auto; font: 600 12px var(--f-body); color: var(--ink); background: none; border: 1px solid var(--glass-edge); border-radius: 999px; padding: 7px 14px; margin: 6px 3px 0; }
#trbig { top: 27%; left: 50%; transform: translateX(-50%); font: italic 600 clamp(64px, 13vw, 116px)/1 var(--f-display); text-shadow: 0 3px 24px rgba(0,0,0,.45); }
#trcard { top: calc(12px + env(safe-area-inset-top, 0px)); left: 50%; transform: translateX(-50%); width: min(330px, calc(100vw - 32px)); box-sizing: border-box; padding: 14px 18px 13px; z-index: 3; font-size: 13px; color: var(--ink-dim); }
#trcard .h { display: grid; grid-template-columns: 46px 1fr auto; gap: 0 13px; align-items: center; } #trcard h4 { margin: 0; font: italic 600 25px/1.1 var(--f-display); color: var(--ink); } #trcard .h em { font: 500 24px var(--f-data); color: var(--ink); font-variant-numeric: tabular-nums; } #trcard .h svg { width: 46px; height: 46px; }
#trcard dl { display: grid; grid-template-columns: 1fr auto; gap: 3px 12px; margin: 11px 0 0; padding-top: 9px; border-top: 1px solid var(--glass-edge); } #trcard dd { margin: 0; font-family: var(--f-data); color: var(--ink); text-align: right; font-variant-numeric: tabular-nums; } #trcard .f { color: var(--lift); }
#trcard .k { margin-top: 11px; display: flex; gap: 8px; justify-content: center; } #trcard .k .btn { font-size: 13px; padding: 8px 15px; pointer-events: auto; } #trcard kbd { font: 11px var(--f-data); color: var(--ink); border: 1px solid var(--glass-edge); border-radius: 4px; padding: 0 5px; margin-right: 3px; }
.trs { margin: 0 0 18px; } .trs .pick { margin: 0; grid-template-columns: repeat(3, 1fr); } .trs .m { display: flex; grid-template-columns: none; gap: 7px; align-items: center; font: 12px var(--f-data); letter-spacing: 0; text-transform: none; color: var(--ink); margin-top: auto; } .trs .m svg { width: 18px; height: 18px; flex: none; } .trs .row { margin: 0 0 10px; }
@media (max-width: 760px) { .trs .pick { grid-template-columns: 1fr; } }
body.trial #chip { top: calc(118px + env(safe-area-inset-top, 0px)); } body.trial #eyepill { top: auto; bottom: 10px; } body.trial #ringmark, body.trial #liftmark { display: none !important; } body.cine #trcard, body.cine #trbig { opacity: 0 !important; }
@media (pointer: coarse) { #trhud, #trcard { top: calc(56px + env(safe-area-inset-top, 0px)); } body.trial #chip { top: calc(190px + env(safe-area-inset-top, 0px)); } }
@media (max-height: 520px) and (pointer: coarse) { #trhud { padding: 4px 12px 5px; } #trhud em { font-size: 19px; } #trhud b { display: none; } #trhud button { padding: 4px 11px; margin-top: 3px; } #trcard { padding: 9px 14px; } #trcard dl { margin-top: 6px; padding-top: 6px; } #trcard .k { margin-top: 7px; } }
@media (max-width: 640px) { #trhud, #trcard { top: calc(262px + env(safe-area-inset-top, 0px)); } #trbig { top: 46%; } #trhud { min-width: 0; } body.trial #chip { top: calc(178px + env(safe-area-inset-top, 0px)); } body.trial #toast { top: 44%; } }
`; document.head.append(st);
  const add = (id, cls, tag = 'div') => { const e = document.createElement(tag); e.id = id; e.className = cls; e.hidden = true; $('board').before(e); return e; };
  add('trhud', 'hud panel').innerHTML = '<b></b><em>0:00.0</em><div class="r"><span></span><span></span></div>' + (isTouch ? '<button type="button" data-tr="again">Restart</button><button type="button" data-tr="leave">Leave</button>' : ''); add('trbig', 'hud'); add('trcard', 'hud panel');
  const mk = $('ringmark').cloneNode(true); mk.id = 'trmark'; $('ringmark').after(mk);
  for (const [at, how] of [['howto', 'before'], ['pause', 'in']]) { const d = document.createElement('div'); d.className = 'trs'; if (how === 'in') $('pause').querySelector('.set').before(d); else $(at).before(d); }
}
const trMark = $m('trmark'), trEl = { hud: $('trhud'), name: $('trhud').querySelector('b'), t: $('trhud').querySelector('em'), l: $('trhud').querySelector('.r').children[0], r: $('trhud').querySelector('.r').children[1], big: $('trbig'), card: $('trcard') };
const trSet = (e, k, v) => { if (e['_' + k] !== v) { e['_' + k] = v; e[k] = v; } }; // touch the page only when something changed
const trIcon = m => `<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="14.5" fill="none" stroke="${TR_COL[m] || 'rgba(255,255,255,.28)'}" stroke-width="${m < 3 ? 7 : 3}"/>${m < 3 ? '<path d="M9 14.5A12.5 12.5 0 0 1 24 8.2" fill="none" stroke="rgba(255,255,255,.75)" stroke-width="1.8" stroke-linecap="round"/>' : ''}</svg>`;
function trMenus() { // the list on the start screen and in the pause menu
  const key = [TR.map, trSp(), TR.st === 'off' ? 0 : 1, TR.ver].join(); if (TR.menu === key) return; TR.menu = key; const on = TR.st !== 'off';
  const cards = TR.courses.map(c => { const b = trBest(c), m = b ? trMedal(c, b.t) : 3; return `<button type="button" data-tr="${c.idx}"><span class="nm">${c.name}</span><span class="bl">${c.text}</span><span class="m">${trIcon(m)}${b ? `<span>${trFmt(b.t)}</span>` : `<span style="color:var(--ink-dim)">${(c.len / 1000).toFixed(1)} km</span>`}</span></button>`; }).join('');
  document.querySelectorAll('.trs').forEach(d => { d.innerHTML = `<h3>Flight trials</h3>${on && d.closest('#pause') ? '<div class="row"><button type="button" class="btn ghost" data-tr="again">Restart this trial</button><button type="button" class="btn ghost" data-tr="leave">Leave the trial</button></div>' : ''}<div class="pick">${cards}</div>`; d.hidden = !cards; });
}
document.addEventListener('click', e => { const b = e.target.closest?.('[data-tr]'); if (!b || building || HM.on) return; const v = b.dataset.tr; if (paused) resume();
  if (v === 'leave') return trialStop('Trial left'); if (v === 'again') return trialGo(TR.c ? TR.c.idx : 0); if (!started) { $('go').click(); if (!started) return; } trialGo(+v); });
$('birdpick').addEventListener('click', trMenus); $('home').addEventListener('click', () => trialStop());
addEventListener('keydown', e => { // while a trial is on, R flies it again instead of going back to the village, and the speed keys wait
  if (TR.st === 'off' || HM.on || !playing() || kc.active || !$('eye').hidden) return; if (e.code === 'KeyR') { e.stopImmediatePropagation(); if (!e.repeat) trialGo(TR.c.idx); }
  else if (e.code === 'KeyL') { if (!e.repeat) trialStop(TR.st === 'done' ? '' : 'Trial left'); } else if (e.code === 'BracketLeft' || e.code === 'BracketRight') { e.stopImmediatePropagation(); if (!e.repeat) toast('Speed scale is off in a trial', 1.4); }
}, true);

// ---------------------------------------------------------------- the run
function trialGo(idx) {
  if (TR.map !== biomeBuilt) trPlace(); const c = TR.courses[idx]; if (!c || HM.on || building) return; const G = c.G[0], yaw = Math.atan2(G.n.x, G.n.z);
  if (hunt.carry) { hunt.carry.parent?.remove(hunt.carry); hunt.carry = null; } hunt.target = null; LOCK.on = false; LOCK.t = 0; LOCK.who = null; gazeRelease(0.8); if (tut.active) { tut.active = false; $('coach').hidden = true; } kc.pend = null; kc.buf.length = 0;
  Object.assign(TR, { st: 'count', c, i: 0, t: 0, n: TR.c === c && TR.st !== 'off' ? 2.1 : 3, miss: 0, pen: 0, rec: [], sp: [], recN: 0, dead: false, want: -1, res: null, yaw }); TR.best = trBest(c); TR.rec.length = 0; trGhostNew(); trEl.card.hidden = true; document.body.classList.add('trial');
  bird.pos.copy(G.p); bird.pos.x -= Math.sin(yaw) * 45; bird.pos.z -= Math.cos(yaw) * 45; trReset(yaw); surv.energy = 1; if (surv.health <= 0) surv.health = 0.7; bird.dead = false; bird.crashT = 0; TR.last.copy(bird.pos); camSnap = true; for (const t of trails) t.fresh = true; trGates(); sfx.fx('zoom');
}
function trReset(yaw) { // the same bird at the same speed for every run: whatever boost, move or roll was going on is over
  bird.state = 'flying'; bird.perched = bird.onWater = false; bird.pull = null; bird.q.copy(headingQuat(yaw, 0)); axes(); bird.vel.copy(fwd).multiplyScalar(SPEC.vGlide); bird.flapAmp = 0; bird.ext = 1; bird.flare = 0; bird.tkAir = bird.climbT = 0; bird.lastGamma = 0; bird.gload = 1;
  ab.boost = 1; ab.brake = ab.hover = ab.silent = 0; ab.roll.t = 0; ab.roll.cd = 0; Object.assign(ab.skill, { t: 0, cd: 0, on: false }); if (ab.skill.ch) fillCh(ab.skill.ch); input.pitch = input.roll = 0; aim.yaw = yaw; aim.pitch = 0; bird.safe.pos.copy(bird.pos); bird.safe.q.copy(bird.q); bird.safeT = 1; updateTravel();
}
function trialStop(msg) { // also called when a match starts
  trG.visible = false; trGhostOff(); trMark.el.style.display = 'none'; if (TR.st === 'off') return; TR.st = 'off'; TR.cool = 2.5; TR.want = -1; ab.boost = 1; for (const e of [trEl.hud, trEl.big, trEl.card]) e.hidden = true; document.body.classList.remove('trial');
  if (msg && !HM.on) toast(msg, 1.4); else if (!HM.on && mulSpeed() > 1) toast(`Speed \u00d7${settings.speedMul} is back`, 1.8);
}
function trGates() { const run = TR.st === 'count' || TR.st === 'run'; for (let k = 0; k < 3; k++) trShow(trRings[k], run ? TR.c.G[TR.i + k] : TR.st === 'done' ? null : TR.courses[k] && TR.courses[k].G[0], run ? k : 1); } // with no run on, the three start gates wait near the village
// did the path from a to b cross this gate's circle? The part of the step before it, or -1; -2: past it but outside the ring
function trCross(G, a, b) { const da = _t1.subVectors(a, G.p).dot(G.n), db = _t2.subVectors(b, G.p).dot(G.n); if (da < 0 === db < 0) return -1; const f = da / (da - db), d = _t3.lerpVectors(a, b, f).distanceTo(G.p); return d < G.r + 0.2 ? f : d < G.r + 45 && da < 0 ? -2 : -1; }
function trialStep(a, b, dt) {
  if (TR.st === 'off') { if (TR.cool <= 0 && TR.want < 0 && started && !tut.active && !building) for (const c of TR.courses) if (trCross(c.G[0], a, b) >= 0) TR.want = c.idx; return; }
  if (TR.st !== 'run') return; bird.safeT = 1; // knocked out of the air, you start again from the last gate
  if (TR.last.distanceToSquared(a) > 1600) { if (a.distanceToSquared(bird.safe.pos) > 1600) { TR.want = -2; return; } } TR.last.copy(b); // carried off to the nest or the village: that ends the run
  const G = TR.c.G, t0 = TR.t; TR.t += dt; while (TR.recN <= TR.t * TR_HZ && TR.rec.length < 3600) { const f = clamp((TR.recN / TR_HZ - t0) / dt, 0, 1); _t1.lerpVectors(a, b, f); TR.rec.push(Math.round(_t1.x / TR_Q), Math.round(_t1.y / TR_Q), Math.round(_t1.z / TR_Q)); TR.recN++; }
  let f = trCross(G[TR.i], a, b), j = TR.i; if (f === -2 && !TR.miss) { TR.miss = 1; sfx.fx('brake'); toast(G[j].end ? 'Missed the last gate \u00b7 turn back' : `Missed gate ${j + 1} \u00b7 turn back, or fly on for +${TR_SKIP} s`, 2.6); }
  if (f < 0 && !G[j].end) { f = trCross(G[j + 1], a, b); if (f >= 0) { TR.sp.push(t0 + dt * f + TR.pen + TR_SKIP); TR.pen += TR_SKIP; j++; toast(`Gate ${j} missed \u00b7 +${TR_SKIP} s`, 1.8); } }
  if (f < 0) return; const t = t0 + dt * f + TR.pen; TR.sp.push(t); TR.i = j + 1; TR.miss = 0; TR.hitT = 1.6; surv.energy = Math.min(1, surv.energy + 0.2); spawnRing(G[j].p, G[j].n, G[j].r / 7, 0.7, 0xffd98a); sfx.chime(TR.i);
  if (G[j].end) { TR.t = t; trDone(); return; } bird.safe.pos.copy(G[j].p); _t1.subVectors(G[j + 1].p, G[j].p); bird.safe.q.copy(headingQuat(Math.atan2(_t1.x, _t1.z), 0)); TR.move = true;
}
function trDone() {
  const c = TR.c, t = Math.round(TR.t * 100) / 100, m = trMedal(c, t), old = TR.best, M = trBests(), best = !old || t < old.t; TR.rec.push(...[bird.pos.x, bird.pos.y, bird.pos.z].map(v => Math.round(v / TR_Q))); TR.st = 'done'; TR.n = 14; if (TR.t < 2) return;
  let kept = true; if (best) { M[trKey(c)] = [t, TR.sp.map(v => Math.round(v * 100).toString(36)).join('.'), TR.rec.length < 3600 ? trPack(TR.rec) : '', Math.floor(Date.now() / 1000)]; kept = trWrite(); TR.ver++; }
  const med = c.m[trSp()], nx = m === 0 ? null : m - 1; TR.res = { t, m, best, pen: TR.pen, kept }; spawnRing(c.G[c.G.length - 1].p, c.G[c.G.length - 1].n, 2.2, 1, TR_COL[m] || 0xffffff); setTimeout(() => sfx.chime(4), 160);
  trEl.card.innerHTML = `<div class="h">${trIcon(m)}<h4>${TR_MED[m] || 'Finished'}</h4><em>${trFmt(t)}</em></div><dl>${best ? `<dt class="f">New best${old ? '' : ' with this bird'}</dt><dd class="f">${old ? trGap(t - old.t) : ''}</dd>` : `<dt>Your best</dt><dd>${trFmt(old.t)} (${trGap(t - old.t)})</dd>`}${TR.pen ? `<dt>Missed gates</dt><dd>+${TR.pen} s</dd>` : ''}${nx === null ? '<dt>The best medal there is</dt><dd></dd>' : `<dt>${TR_MED[nx]}</dt><dd>${trFmt(med[nx])} (${trGap(med[nx] - t)})</dd>`}</dl><div class="k">${isTouch || !mouseMode() ? `<button type="button" class="btn" data-tr="again">Fly again</button><button type="button" class="btn ghost" data-tr="leave">Close</button>` : ''}${isTouch ? '' : mouseMode() ? '<span><kbd>R</kbd>fly again</span><span><kbd>L</kbd>close</span>' : ''}</div>`;
}
let trHudT = 0;
function trialFrame(dt) {
  if (TR.map !== biomeBuilt) { if (TR.st !== 'off') trialStop(); trPlace(); } trMenus(); if (!started || HS.on || HM.menu) { if (TR.st !== 'off' || trG.visible) trialStop(); return; }
  const live = playing(); if (live) TR.cool -= dt; if (TR.want !== -1) { const w = TR.want; TR.want = -1; if (w === -2) trialStop('Trial left'); else trialGo(w); }
  if (TR.st === 'count' && live) { const n0 = Math.ceil(TR.n); TR.n -= dt; bird.vel.copy(fwd).setY(0).normalize().multiplyScalar(SPEC.vGlide); if (Math.ceil(TR.n) !== n0 && TR.n > 0) sfx.beep(1); if (TR.n <= 0) { trReset(TR.yaw); TR.st = 'run'; TR.t = 0; TR.recN = 0; TR.last.copy(bird.pos); TR.goT = 0.7; sfx.chime(2); } }
  if (TR.st === 'run') { for (const r of raptors) { r.cool = Math.max(r.cool, 4); if (r.state === 'chase') { r.state = 'leave'; r.t = 0; } } if (bird.dead) trialStop(); // the birds of prey leave a racing bird alone
    if (bird.state === 'crashed') TR.dead = true; else if (TR.dead) { TR.dead = false; aim.yaw = yawOf(bird.q); aim.pitch = 0; } }
  if (TR.st === 'done' && live && (TR.n -= dt) <= 0) trialStop();
  // gates, marker and arrow
  const run = TR.st === 'count' || TR.st === 'run', G = run ? TR.c.G[TR.i] : null; trG.visible = true; trGates(); let near = null, nd = 420; if (TR.st === 'off') for (const c of TR.courses) { const d = c.G[0].p.distanceTo(bird.pos), s = d < nd && screenOf(c.G[0].p); if (s && s[0] > 0 && s[0] < innerWidth && s[1] > 0 && s[1] < innerHeight) { nd = d; near = c; } }
  placeMarker(trMark, G ? G.p : near && bird.state === 'flying' && !tut.active ? near.G[0].p : null, G ? `${TR.i + 1}/${TR.c.G.length} \u00b7 ${Math.round(G.p.distanceTo(bird.pos))} m` : near ? `Trial: ${near.name} \u00b7 ${Math.round(nd)} m` : ''); trGhostDraw(dt);
  // clock, splits, count
  TR.goT = Math.max(0, (TR.goT || 0) - dt); TR.hitT = Math.max(0, (TR.hitT || 0) - dt); trSet(trEl.hud, 'hidden', !run); trSet(trEl.card, 'hidden', TR.st !== 'done' || !TR.res); trSet(trEl.big, 'hidden', !(TR.st === 'count' || TR.goT > 0)); trSet(trEl.big, 'textContent', TR.st === 'count' ? String(Math.max(1, Math.ceil(TR.n))) : 'Go');
  if (!run || (trHudT -= dt) > 0) return; trHudT = 0.045; const B = TR.best, k = TR.i - 1, d = B && B.s && k >= 0 && TR.sp.length > k ? TR.sp[k] - B.s[k] : null;
  trSet(trEl.name, 'textContent', TR.c.name); trSet(trEl.t, 'textContent', trFmt(TR.st === 'run' ? TR.t + TR.pen : 0, 1)); trSet(trEl.l, 'textContent', `Gate ${TR.i + 1}/${TR.c.G.length}`); trSet(trEl.r, 'textContent', TR.miss ? 'missed' : d !== null ? trGap(d) : B ? `best ${trFmt(B.t, 1)}` : `gold ${trFmt(TR.c.m[trSp()][0], 1)}`); trSet(trEl.r, 'className', TR.miss ? 's' : d !== null ? d <= 0 ? 'f' : 's' : 'g');
}
