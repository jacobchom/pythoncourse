// ================================================================ AIR: one shared field of air pushed by your wings. Plants, grass, water, dust, snow, leaves and smoke all read it (Ultra only)
const PUFF_N = 14, WAT_N = 16, AIR_OK = FILM_OK;
const v4s = n => Array.from({ length: n }, () => new THREE.Vector4(0, -1e4, 0, 99));
const AIR_U = { uAP: { value: v4s(PUFF_N) }, uAD: { value: v4s(PUFF_N).map(v => v.set(0, 0, 0, 0)) }, uAB: { value: new THREE.Vector4(0, 0, 0, 0) }, uDip: { value: new THREE.Vector4(0, -1e4, 0, 0) }, uWP: { value: v4s(WAT_N) }, uWB: { value: new THREE.Vector4(0, 0, 0, 0) } };
// a push spreads out at about 11 m/s; what it meets starts late, swings past, swings back and settles, like any springy thing
const AIR_GLSL = AIR_OK ? `uniform vec4 uAP[${PUFF_N}], uAD[${PUFF_N}], uAB, uDip;
  vec3 airBend(vec3 p, float w){ vec3 o = vec3(0.); if (uAB.w <= 0. || distance(p, uAB.xyz) > uAB.w) return o;
    for (int i = 0; i < ${PUFF_N}; i++) { if (uAD[i].w <= 0.) continue; vec3 r = p - uAP[i].xyz; float l = length(r), a = uAP[i].w - l * .09; if (a <= 0.) continue;
      o += (r / (l + .3) * .75 + uAD[i].xyz) * uAD[i].w * exp(-a * 2.1) * sin(a * w) / (1. + l * l * .05); } return o; }
  vec3 airDip(vec3 p){ if (uDip.w == 0.) return vec3(0.); vec3 r = p - uDip.xyz; float d = exp(-dot(r, r) * .32); return vec3(0., -uDip.w * d, 0.); }\n` : 'vec3 airBend(vec3 p, float w){ return vec3(0.); } vec3 airDip(vec3 p){ return vec3(0.); }\n';
// ring ripples on water: each source is a widening packet of waves that fades as it spreads
const AIRW_GLSL = AIR_OK ? `uniform vec4 uWP[${WAT_N}], uWB;
  vec2 airRings(vec2 p, float dist){ vec2 g = vec2(0.); if (uWB.w <= 0. || distance(p, uWB.xy) > uWB.w || dist > 110.) return g;
    for (int i = 0; i < ${WAT_N}; i++) { float s = uWP[i].w, a = uWP[i].z; if (s <= 0.) continue; vec2 r = p - uWP[i].xy; float l = length(r), R = .12 + a * 1.5, e = (l - R) / (.2 + a * .6); if (abs(e) > 2.2) continue;
      float k = 6.2832 / (.2 + .5 * min(s, 1.2) + a * .12); g += r / max(l, .05) * cos((l - a * 1.9) * k) * exp(-e * e) * exp(-a * .75) * min(s, 1.2) * .3 / (1. + a * .45); }
    return g * (1. - smoothstep(45., 110., dist)); }\n` : 'vec2 airRings(vec2 p, float d){ return vec2(0.); }\n';
const AIR = { on: false, i: 0, w: 0, ph: 0, trail: 0, wt: 0, dip: 0, dv: 0, was: '', perch: false, P: [], n: 0, mesh: null, V: new THREE.Vector3(), col: new THREE.Color(), kind: 'grass', gh: 0, shed: 0, pr: 0 };
const airSize = () => 0.52 * Math.sqrt(SPEC.m);
function airPulse(x, y, z, dx, dy, dz, s) { const k = AIR.i = (AIR.i + 1) % PUFF_N; AIR_U.uAP.value[k].set(x, y, z, 0); AIR_U.uAD.value[k].set(dx, dy, dz, s); }
function airRing(x, z, s) { const k = AIR.w = (AIR.w + 1) % WAT_N; AIR_U.uWP.value[k].set(x, z, 0, s); }
// the same push as a wind speed (m/s), for loose things that are simulated here
function airAt(x, y, z, out) {
  out.set(0, 0, 0); const b = AIR_U.uAB.value; if (b.w <= 0 || (x - b.x) ** 2 + (y - b.y) ** 2 + (z - b.z) ** 2 > b.w * b.w) return out;
  for (let i = 0; i < PUFF_N; i++) { const q = AIR_U.uAP.value[i], d = AIR_U.uAD.value[i]; if (d.w <= 0) continue; const rx = x - q.x, ry = y - q.y, rz = z - q.z, l = Math.hypot(rx, ry, rz), a = q.w - l * 0.09; if (a <= 0 || a > 1) continue;
    const e = d.w * Math.exp(-a * 5) * Math.min(1, a * 14) * 7.5 / (1 + l * l * 0.05), k = 0.75 / (l + 0.3); out.x += (rx * k + d.x) * e; out.y += (ry * k + d.y) * e; out.z += (rz * k + d.z) * e; }
  return out;
}
// ---------------------------------------------------------------- loose stuff: dust, sand grains, powder snow, drops, seeds. One draw for all of it
const LOOSE_N = 900, LK = { puff: 0, grain: 1, spark: 2, drop: 3, seed: 4 };
function buildLoose() {
  if (AIR.mesh || !AIR_OK) return; const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  for (const [n, k] of [['aP', 4], ['aC', 4], ['aV', 4], ['aM', 2]]) { const a = new THREE.InstancedBufferAttribute(new Float32Array(LOOSE_N * k), k); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); }
  g.instanceCount = 0; const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uSky: CLOUD_U.sky, uSun: CLOUD_U.sun, uSD: { value: sunDir }, uFogC2: { value: FOG_COLOR }, uFD: SMOKE_U.uFD, uFogA: { value: FOGA }, uFogB: { value: FOGB }, uFogC: { value: FOGC }, uT: swayU.uTime },
    vertexShader: `attribute vec4 aP, aC, aV; attribute vec2 aM; uniform float uT; varying vec2 vU; varying vec4 vC; varying float vK, vR, vG; varying vec3 vRay;
      void main(){ vU = position.xy; vC = aC; vK = aV.w; vR = aM.x; vec4 mv = viewMatrix * vec4(aP.xyz, 1.); vec2 q = position.xy; float s = aP.w;
        if (vK > 2.5 && vK < 3.5) { vec2 v = (viewMatrix * vec4(aV.xyz, 0.)).xy; float l = length(v); vec2 d = l > .01 ? v / l : vec2(0., 1.); q = d * q.y * (1. + l * .32) + vec2(-d.y, d.x) * q.x; s = max(s, -mv.z * .0011); }
        else { float an = aM.x * 6.28 + (vK > 3.5 ? uT * 2.4 : uT * .22 * (aM.x - .5)); q = mat2(cos(an), sin(an), -sin(an), cos(an)) * q; if (vK > .5) s = max(s, -mv.z * .0009); }
        mv.xy += q * s; vec3 w = (vec4(mv.xyz, 1.) * viewMatrix).xyz; w = (transpose(mat3(viewMatrix)) * mv.xyz) + cameraPosition; vG = w.y - aM.y; vRay = w - cameraPosition; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: FOG_GLSL + `uniform vec3 uSky, uSun, uFogC2, uSD; uniform float uFD, uT; varying vec2 vU; varying vec4 vC; varying float vK, vR, vG; varying vec3 vRay;
      void main(){ float r = length(vU), a = 0.; vec3 L = uSky * .85 + uSun * .75, c = vC.rgb; float fw = pow(max(dot(normalize(vRay), uSD), 0.), 5.);
        if (r > 1.) discard;
        if (vK < .5) { float n = csNoise(vU * 1.7 + vR * 40.) * .6 + csNoise(vU * 4.3 + vR * 17.) * .4; a = smoothstep(.95, .25, r + (n - .5) * 1.5) * (.35 + .9 * n) * smoothstep(-.04, .22, vG); L = (uSky * .8 + uSun * (.5 + .45 * n + 1.5 * fw)) * (c.b > .9 ? 1.75 : 1.); }
        else if (vK < 1.5) { a = smoothstep(1., .5, r); L += uSun * fw; }
        else if (vK < 2.5) { a = smoothstep(1., .2, r); float tw = pow(.5 + .5 * sin(uT * (7. + vR * 9.) + vR * 80.), 9.); L += uSun * (tw * 5. + 2. * fw); }
        else if (vK < 3.5) { a = smoothstep(1., .35, r) * (.45 + .55 * smoothstep(.2, .9, r)); L = uSky * 1.1 + uSun * (.35 + 2.4 * fw + 2.2 * smoothstep(.35, .0, length(vU - vec2(-.3, .35)))); }
        else { float s = abs(vU.x) * 5. + vU.y * vU.y; a = max(smoothstep(1., .7, s), .55 * smoothstep(.16, .0, abs(fract(atan(vU.y, vU.x) * 2.55) - .5) * r) * step(.1, r)); L += uSun * fw * 1.5; }
        a *= vC.a; if (a < .004) discard; gl_FragColor = vec4(applyFog(c * L, vRay, uFogC2, uFD), a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
  AIR.mesh = new THREE.Mesh(g, m); AIR.mesh.frustumCulled = false; AIR.mesh.renderOrder = 3; scene.add(AIR.mesh);
}
function loose(kind, x, y, z, vx, vy, vz, size, life, a, col, o) {
  if (AIR.P.length >= LOOSE_N) return; const p = { k: kind, x, y, z, vx, vy, vz, s: size, s0: size, L: life, t: 0, a, r: col.r, g: col.g, b: col.b, rd: Math.random(), dr: 2.4, gr: 0.25, grow: 0, gh: -1e4, ...o }; AIR.P.push(p); return p;
}
const _aa = new THREE.Vector3(), _ac = new THREE.Color(), _ab = new THREE.Color(), WHITE_C = new THREE.Color(0.86, 0.92, 1), DROP_C = new THREE.Color(0.8, 0.9, 1);
function stepLoose(dt) {
  const L = AIR.P, g = AIR.mesh.geometry, aP = g.attributes.aP.array, aC = g.attributes.aC.array, aV = g.attributes.aV.array, aM = g.attributes.aM.array, calm = HM.on ? 0.5 : 1; let n = 0;
  for (let i = 0; i < L.length; i++) { const p = L[i]; p.t += dt; if (p.t >= p.L) continue; const light = p.k !== 3; airAt(p.x, p.y, p.z, _aa); const e = Math.exp(-p.dr * dt), wk = light ? 0.55 : 0;
    p.vx = lerp(WIND.x * wk + _aa.x * (light ? 1 : 0.1), p.vx, e); p.vz = lerp(WIND.z * wk + _aa.z * (light ? 1 : 0.1), p.vz, e); p.vy = (p.vy + _aa.y * (light ? 0.5 : 0) * dt) * e - p.gr * dt * (light ? 2.4 : 1);
    p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.gh < -9e3 || (i + AIR.n) % 4 === 0) p.gh = Math.max(terrainH(p.x, p.z), SEA);
    if (p.y < p.gh + 0.02) { if (p.k === 3) { if (p.gh <= SEA + 0.01 && p.s > 0.018) airRing(p.x, p.z, 0.16); continue; } if (p.k === 1) { p.vx = p.vz = 0; } p.y = p.gh + 0.02; p.vy = Math.max(0, p.vy); }
    p.s = p.s0 + p.grow * (1 - Math.exp(-p.t * 1.6)); const u = p.t / p.L, a = p.a * Math.min(1, p.t * 9) * (p.k === 0 ? (1 - u) ** 1.6 : Math.min(1, (1 - u) * 3)) * calm, j = n * 4;
    aP[j] = p.x; aP[j + 1] = p.y; aP[j + 2] = p.z; aP[j + 3] = p.s; aC[j] = p.r; aC[j + 1] = p.g; aC[j + 2] = p.b; aC[j + 3] = a; aV[j] = p.vx; aV[j + 1] = p.vy; aV[j + 2] = p.vz; aV[j + 3] = p.k; aM[n * 2] = p.rd; aM[n * 2 + 1] = p.gh; L[n++] = p; }
  L.length = n; g.instanceCount = n; AIR.mesh.visible = n > 0; AIR.n++; if (n) for (const k of ['aP', 'aC', 'aV', 'aM']) g.attributes[k].needsUpdate = true;
}
// what the ground under a point is made of, and its colour, so what lifts off it matches
function airGround(x, z) {
  const h = terrainH(x, z); AIR.gh = Math.max(h, SEA); if (h < SEA) return AIR.kind = 'water'; const c = B.paint(x, z, h, slopeAt(x, z), noise(x * 0.004, z * 0.004), 0, AIR.col), hi = Math.max(c.r, c.g, c.b), lo = Math.min(c.r, c.g, c.b);
  if (wx.p.wet > 0.3 && B !== BIOMES.arctic) return AIR.kind = 'wet'; return AIR.kind = (lo > 0.45 && hi - lo < 0.16) || (B === BIOMES.arctic && lo > 0.4) ? 'snow' : c.r > c.g * 1.1 && c.g > c.b && (B === BIOMES.desert || (h < 5 && hi > 0.3)) ? 'sand' : 'grass';
}
// a skirt of loose stuff rolling out from under the wings: R = how wide, s = how hard
function airSkirt(x, z, R, s, dx = 0, dz = 0) {
  const kind = airGround(x, z), y = AIR.gh, C = AIR.col; if (kind === 'wet') return;
  if (kind === 'water') { airRing(x, z, Math.min(1.1, s)); for (let i = Math.round(3 + s * 9); i--;) { const a = Math.random() * 6.28, r = R * (0.5 + Math.random() * 0.6), v = 1.2 + Math.random() * 2.4 * s; loose(3, x + Math.cos(a) * r, y + 0.03, z + Math.sin(a) * r, Math.cos(a) * v + dx, 0.6 + Math.random() * 1.5 * s, Math.sin(a) * v + dz, 0.008 + Math.random() ** 2 * 0.02, 1.4, 0.75, DROP_C, { dr: 0.5, gr: 9.8 }); } return; }
  const sand = kind === 'sand', snow = kind === 'snow'; _ac.copy(C); if (sand) _ac.lerp(_ab.setRGB(0.93, 0.76, 0.55), 0.35).multiplyScalar(1.15); if (snow) _ac.copy(WHITE_C); if (kind === 'grass') _ac.lerp(_ab.setRGB(0.62, 0.55, 0.42), 0.75);
  const np = Math.round((kind === 'grass' ? 3 : 15) * (0.4 + s)), ng = Math.round((kind === 'grass' ? 5 : 42) * (0.3 + s));
  for (let i = 0; i < np; i++) { const a = (i + Math.random()) / np * 6.28, r = R * (0.45 + Math.random() * 0.5), v = (2.2 + Math.random() * 3.6) * s, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r;
    loose(0, px, Math.max(terrainH(px, pz), SEA) + 0.08, pz, Math.cos(a) * v + dx, (0.3 + Math.random() * 1.1) * s, Math.sin(a) * v + dz, 0.1 + Math.random() * 0.16, 1.1 + Math.random() * 1.9, (kind === 'grass' ? 0.12 : snow ? 0.6 : 0.62) * Math.min(1, 0.35 + s) * (0.5 + Math.random() * 0.7), _ac, { dr: 2.6, gr: -0.03, grow: (0.45 + Math.random() * 0.7) * (0.5 + s * 0.6) }); }
  for (let i = 0; i < ng; i++) { const a = Math.random() * 6.28, r = R * (0.3 + Math.random() * 0.7), v = (1.5 + Math.random() * 5) * s, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r, seed = kind === 'grass';
    loose(seed ? 4 : snow ? 2 : 1, px, Math.max(terrainH(px, pz), SEA) + 0.05, pz, Math.cos(a) * v + dx, (0.6 + Math.random() * 2.1) * s, Math.sin(a) * v + dz, seed ? 0.02 + Math.random() * 0.015 : 0.006 + Math.random() * 0.009, seed ? 2 + Math.random() * 3 : 0.7 + Math.random() * (snow ? 2.2 : 0.7), 0.85, seed ? WHITE_C : _ac, seed ? { gr: 0.05 } : snow ? { dr: 2.2, gr: 0.5 } : { dr: 1.2, gr: 3.2 }); }
  if (!seedless(kind) && s > 0.3) printAdd(1, x, z, Math.random() * 6.28, R * 1.5, 0.5 * Math.min(1, s), 9);
}
const seedless = k => k !== 'sand' && k !== 'snow';
// ---------------------------------------------------------------- marks on the ground: wingbeat fans, footprints, wet patches. They fade
const PRINT_N = 360, PR = { mesh: null, L: [], i: 0, dirty: false }, _pm = new THREE.Matrix4(), _pn = new THREE.Vector3(), _px = new THREE.Vector3(), _pz = new THREE.Vector3();
function buildPrints() {
  if (PR.mesh || !AIR_OK) return; const g = new THREE.PlaneGeometry(1, 1); g.rotateX(-Math.PI / 2); g.setAttribute('aK', new THREE.InstancedBufferAttribute(new Float32Array(PRINT_N * 4), 4));
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6, uniforms: { uSD: { value: sunDir }, uT: swayU.uTime, uSun: CLOUD_U.sun },
    vertexShader: 'attribute vec4 aK; varying vec4 vK; varying vec2 vU, vS; varying float vD; uniform vec3 uSD; void main(){ vK = aK; vU = uv * 2. - 1.; mat3 m = mat3(instanceMatrix); vS = normalize(vec2(dot(m[0], uSD), -dot(m[2], uSD)) + 1e-4); vec4 mv = viewMatrix * instanceMatrix * vec4(position, 1.); vD = -mv.z; gl_Position = projectionMatrix * mv; }',
    fragmentShader: FOG_GLSL + `uniform float uT; uniform vec3 uSD, uSun; varying vec4 vK; varying vec2 vU, vS; varying float vD;
      float seg(vec2 p, vec2 a, vec2 b, float w){ vec2 q = p - a, d = b - a; return length(q - d * clamp(dot(q, d) / dot(d, d), 0., 1.)) - w; }
      float H(vec2 p){ int k = int(vK.x + .5); // depth of the mark, 0 to 1
        if (k == 1) { float r = length(p), a = atan(p.y, p.x), n = csNoise(vec2(a * 5., r * 1.4 + vK.w)); return smoothstep(1., .55, r) * smoothstep(.12, .45, r) * n * .6; }
        if (k == 2) { float d = min(min(seg(p, vec2(0., -.05), vec2(0., .85), .055), seg(p, vec2(0.), vec2(.52, .62), .05)), min(seg(p, vec2(0.), vec2(-.52, .62), .05), seg(p, vec2(0.), vec2(0., -.6), .045))); return smoothstep(.09, -.03, d); } // a bird: three toes and one behind
        if (k == 3) { vec2 q = vec2(abs(p.x), p.y); return max(smoothstep(.3, .1, length((q - vec2(.42, .5)) / vec2(1., 2.2))), smoothstep(.24, .08, length((q - vec2(.16, -.55)) / vec2(1., 1.2)))); } // a rabbit's bound: two long hind feet ahead, two small behind
        if (k == 4) { vec2 q = vec2(abs(p.x), p.y); float f = smoothstep(.42, .25, length((p - vec2(0., -.32)) * vec2(1., 1.3))); f = max(f, smoothstep(.22, .1, length((q - vec2(.2, .5)) * vec2(1.3, .8)))); return max(f, smoothstep(.2, .1, length((q - vec2(.5, .12)) * vec2(1.3, .8)))); } // a fox: pad and four toes
        if (k == 5) { vec2 q = vec2(abs(p.x) - .24, p.y); return smoothstep(.25, .1, length(q * vec2(1.25, .42) + vec2(q.y * .12, 0.))); } // a hoof
        if (k == 7) return smoothstep(.24, .0, abs(p.x + .3 * sin(p.y * 4.))) * smoothstep(1., .8, abs(p.y)); // a snake's line
        return smoothstep(1., .55, length(p) + (csNoise(p * 2.5 + vK.w) - .5) * .7); }
      void main(){ float a = vK.y; if (a <= .003 || vD > 90.) discard; float h = H(vU), e = .05; if (vK.x > 5.5 && vK.x < 6.5) { gl_FragColor = vec4(.03, .035, .03, h * a); return; } // damp patch
        float hs = H(vU + vS * e * 1.6), sh = clamp((hs - h) * 1.6, -1., 1.), lit = -min(sh, 0.), dk = h * .32 + max(sh, 0.) * .1; dk = clamp(h * .3 - sh * .35, -.35, .6); // the wall away from the sun is lit, the one toward it is in shade
        float al = abs(dk) * a * (1. - smoothstep(50., 90., vD)); if (al < .003) discard; gl_FragColor = vec4(dk > 0. ? vec3(.05, .05, .075) : uSun, al);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
  PR.mesh = new THREE.InstancedMesh(g, m, PRINT_N); PR.mesh.frustumCulled = false; PR.mesh.renderOrder = 1; scene.add(PR.mesh); for (let i = 0; i < PRINT_N; i++) { PR.L.push({ k: 0, t: 0, L: 0, a: 0 }); PR.mesh.setMatrixAt(i, _pm.makeScale(0, 0, 0)); }
}
function printAdd(k, x, z, yaw, size, a, life, lz = 1) {
  if (!PR.mesh) return; const y = terrainH(x, z); if (y < SEA + 0.02) return; terrainNormal(x, z, _pn); _pz.set(Math.sin(yaw), 0, Math.cos(yaw)); _px.crossVectors(_pn, _pz).normalize(); _pz.crossVectors(_px, _pn).normalize();
  const i = PR.i = (PR.i + 1) % PRINT_N, q = PR.L[i]; q.k = k; q.t = 0; q.L = life; q.a = a; q.r = Math.random() * 9; _pm.makeBasis(_px.multiplyScalar(-size), _pn, _pz.multiplyScalar(-size * lz)).setPosition(x, y + 0.02, z); PR.mesh.setMatrixAt(i, _pm); PR.mesh.instanceMatrix.needsUpdate = true;
}
function stepPrints(dt) { const A = PR.mesh.geometry.attributes.aK, a = A.array; let any = false; for (let i = 0; i < PRINT_N; i++) { const q = PR.L[i], j = i * 4; if (q.t < q.L) { q.t += dt * (1 + 2.5 * clamp(wx.p.wet, 0, 1)); any = true; } a[j] = q.k; a[j + 1] = q.t < q.L ? q.a * Math.min(1, (1 - q.t / q.L) * 2) : 0; a[j + 3] = q.r || 0; } PR.mesh.visible = any; if (any) A.needsUpdate = true; }
// ---------------------------------------------------------------- each frame: turn what the bird is doing into pushes of air
function airOff() { if (!AIR.on) return; AIR.on = false; AIR_U.uAB.value.w = AIR_U.uWB.value.w = AIR_U.uDip.value.w = 0; AIR.P.length = 0; if (AIR.mesh) AIR.mesh.visible = false; if (PR.mesh) PR.mesh.visible = false; }
function updateAirField(dt) {
  if (!AIR_OK || !qual.ultra) { airOff(); return; } if (!AIR.on) { AIR.on = true; buildLoose(); buildPrints(); } dt = Math.min(dt, 0.05);
  const p = bird.pos, v = bird.vel, S = airSize(), fly = bird.state === 'flying' && started, spd = fly ? v.length() : 0, gh = Math.max(terrainH(p.x, p.z), SEA), agl = p.y - gh, span = SPEC.scale * 1.7;
  let live = 0; for (let i = 0; i < PUFF_N; i++) { const a = AIR_U.uAP.value[i], d = AIR_U.uAD.value[i]; if (d.w <= 0) continue; a.w += dt; if (a.w > 2.4) d.w = 0; else live = 1; } AIR_U.uAB.value.set(p.x, p.y, p.z, live ? 17 + Math.min(spd, 60) * 0.8 : 0);
  live = 0; for (const a of AIR_U.uWP.value) if (a.w > 0) { a.z += dt; if (a.z > 5) a.w = 0; else live = 1; } AIR_U.uWB.value.set(p.x, p.z, 0, live ? 14 + spd * 5 : 0);
  // one push for each downstroke, let go as the wings pass level
  const flap = fly ? Math.max(bird.wAmp, ab.hover) : bird.tkT > 0 ? 0.9 : 0, sn = Math.sin(bird.flapPhase);
  if (flap > 0.15 && AIR.ph > 0 && sn <= 0) { const hard = S * flap * (bird.tkAir > 0 || bird.tkT > 0 || ab.hover > 0.3 ? 1.45 : 1) * (1 + 0.35 * clamp(1 - spd / 14, 0, 1)); airPulse(p.x, p.y - 0.35, p.z, -fwd.x * 0.3, -0.55, -fwd.z * 0.3, hard);
    const reach = span * 2.6, near = clamp(1 - (agl - 0.4) / reach, 0, 1); if (near > 0.02) airSkirt(p.x - fwd.x * agl * 0.25, p.z - fwd.z * agl * 0.25, span * (0.42 + 0.25 * Math.min(1, agl / span)), hard * near, v.x * 0.12, v.z * 0.12); if (hard > 0.3) airShake(p, hard); }
  AIR.ph = sn;
  // a fast pass drags a gust along behind it, and lifts what is loose off the ground
  if (spd > 9) { AIR.trail += spd * dt; const step = 3 + spd * 0.07; if (AIR.trail > step) { AIR.trail %= step; if (agl < 26) { const s = S * (0.18 + spd / 85); airPulse(p.x - fwd.x * 0.6, p.y - 0.2, p.z - fwd.z * 0.6, fwd.x * 0.9, -0.25, fwd.z * 0.9, s); airShake(p, s * 0.8);
      const near = clamp(1 - agl / (span * 1.5 + spd * 0.035), 0, 1); if (near > 0.03) for (const sd of [-1, 1]) airSkirt(p.x + right.x * sd * span * 0.42, p.z + right.z * sd * span * 0.42, span * 0.22, near * Math.min(1.3, s * 1.3), v.x * 0.16 + right.x * sd * 1.6, v.z * 0.16 + right.z * sd * 1.6); } } }
  // skimming water: the lower wingtip or the feet draw a line of rings and drops
  if (fly && gh <= SEA && agl < 1.1 + Math.abs(bankAngle()) * span * 0.5) { AIR.wt += spd * dt; if (AIR.wt > 0.7 + spd * 0.035) { AIR.wt = 0; const b = bankAngle(), sd = Math.abs(b) > 0.35 ? (right.y < 0 ? 1 : -1) * span * 0.5 : 0, x = p.x + right.x * sd, z = p.z + right.z * sd; airRing(x, z, agl < 0.6 || sd ? 0.6 : 0.3);
      if (agl < 0.7 || sd) for (let i = 9; i--;) loose(3, x + (Math.random() - 0.5) * 0.2, SEA + 0.04, z + (Math.random() - 0.5) * 0.2, v.x * (0.25 + Math.random() * 0.35) + (Math.random() - 0.5) * 2, 0.8 + Math.random() * 2.6, v.z * (0.25 + Math.random() * 0.35) + (Math.random() - 0.5) * 2, 0.008 + Math.random() ** 2 * 0.022, 1.5, 0.8, DROP_C, { dr: 0.6, gr: 9.8 }); } }
  // landing puffs; a branch sags under the bird, bounces, and kicks up when it leaves
  const st = bird.state + (bird.perched || ''); if (st !== AIR.was) { const land = bird.state === 'landed' && AIR.was.startsWith('flying'); if (land) { airPulse(p.x, p.y, p.z, 0, -0.5, 0, S * 1.5); if (!bird.perched) airSkirt(p.x, p.z, span * 0.35, S * 0.9); }
    if (bird.perched === 'tree') { AIR.dv = 1.5 * Math.sqrt(SPEC.m); AIR.perch = true; AIR_U.uDip.value.set(p.x, p.y - 0.15, p.z, 0); airShake(p, 1.2); } else if (AIR.perch) { AIR.perch = false; AIR.dv -= 1.1 * Math.sqrt(SPEC.m); airShake(p, 1); } AIR.was = st; }
  { const rest = AIR.perch ? 0.05 + 0.055 * SPEC.m : 0, w = 8.5 - 0.6 * SPEC.m; AIR.dv += (-w * w * (AIR.dip - rest) - 0.34 * w * AIR.dv) * dt; AIR.dip += AIR.dv * dt; if (!AIR.perch && Math.abs(AIR.dip) + Math.abs(AIR.dv) < 0.004) AIR.dip = AIR.dv = 0; AIR_U.uDip.value.w = AIR.dip; }
  stepLoose(dt); stepPrints(dt);
}
// leaves torn from the crowns the push reaches, or powder shaken off them where it snows
function airShake(p, s) {
  if (HM.on && s < 0.6) return; let n = 0; nearObstacles(p.x, p.z, o => { if (!o.leafy || n > 2) return; const dx = o.x - p.x, dz = o.z - p.z, d = Math.hypot(dx, dz) - o.r, base = terrainH(o.x, o.z); if (d > 3.5 + s * 3 || p.y > o.top + 3.5 || p.y < base + 0.5) return; n++;
    const k = s * (1 - clamp(d, 0, 6) / 7), a = Math.atan2(-dz, -dx), y = clamp(p.y, base + 1.5, o.top); if (o.palm || Math.random() > k * 1.6) return;
    if (B === BIOMES.arctic) { for (let i = Math.round(8 + 20 * k); i--;) { const b = a + (Math.random() - 0.5) * 1.6, r = o.r * (0.5 + Math.random() * 0.7); loose(i % 3 ? 2 : 0, o.x + Math.cos(b) * r, y - Math.random() * 1.2, o.z + Math.sin(b) * r, Math.random() - 0.5, -0.4 - Math.random(), Math.random() - 0.5, i % 3 ? 0.008 + Math.random() * 0.012 : 0.16, 2.2 + Math.random(), i % 3 ? 0.9 : 0.4, WHITE_C, { dr: 1.4, gr: 0.9, grow: i % 3 ? 0 : 0.5 }); } }
    else for (let i = Math.round(1 + 4 * k), j = 0; i-- && j < leaves.length;) { while (j < leaves.length && leaves[j].life > 0 && !(leaves[j].rest > 3)) j += 7; const l = leaves[j]; if (!l) break; const b = a + (Math.random() - 0.5) * 1.8, r = o.r * (0.6 + Math.random() * 0.5); l.p.set(o.x + Math.cos(b) * r, y + Math.random() - 0.5, o.z + Math.sin(b) * r); l.life = 9 + Math.random() * 5; l.w = 0; l.s = 1; l.rest = 0; l.sp = 0.8 + Math.random() * 0.6; l.size = 0.14 + Math.random() * 0.14; l.vx = -Math.cos(a) * 0; l.torn = 1; leafMesh.setColorAt(j, _ac.setHex(B === BIOMES.desert ? 0x7d7a3a : 0x5f8a2e).multiplyScalar(0.7 + Math.random() * 0.6)); leafMesh.instanceColor.needsUpdate = true; j += 7; } });
}
