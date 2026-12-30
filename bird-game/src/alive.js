// ---------------------------------------------------------------- a living bird: steady head, bending feathers, wet and dry plumage, third eyelid, shaking, balance (Ultra, your own bird in free flight)
const BIRD_U = { uB: { value: new THREE.Vector4() }, uF: { value: new THREE.Vector4() }, uBT: { value: 0 } }; // uB: ruffle, puff, wet, on · uF: feather bend, flutter, coverts lifted, spare
const ALV = { b: null, wet: 0, shake: 0, shT: 0, need: 0, hy: 0, hp: 0, hr: 0, ly: 0, lp: 0, next: 1, bend: 0, bv: 0, stall: 0, lid: 0, lidN: 2, puff: 0, sway: 0, swT: 2, side: 1, hop: 1, was: '', lids: null, pup: null, alu: null, t: 0, on: false, rouse: 14, drops: 0, wF: [0, 0] };
const BIRD_V = `uniform vec4 uB, uF; uniform float uBT;`;
// the coat: feathers lift and ripple backwards in the airflow, fluff out when cold and lie flat in a stoop
const coatAlive = sh => { Object.assign(sh.uniforms, BIRD_U);
  sh.vertexShader = BIRD_V + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
    if (uB.w > 0.) { float neck = smoothstep(.36, .2, position.z), pt = fract(sin(dot(floor(position * 42.), vec3(12.99, 78.23, 37.7))) * 43758.5); transformed += normal * neck * (uB.y * (.0085 + .004 * pt) + uB.x * (.0011 * sin(position.z * 105. + uBT * 34. + pt * 3.) + .0022 * max(0., sin(position.z * 31. + uBT * 11. + position.x * 23.)) * pt)) * (1. - .7 * uB.z); }`);
  sh.fragmentShader = BIRD_V + sh.fragmentShader.replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
    float bead = 0.; if (uB.w > 0. && uB.z > .01) { float cl = fNoise(vec3(vCP.x * 95., vCP.y * 95., vCP.z * 22.)), cw2 = 1. - smoothstep(.002, .007, length(fwidth(vCP))); diffuseColor.rgb *= mix(1., .16 + .5 * smoothstep(.25, .75, cl), uB.z); roughnessFactor = mix(roughnessFactor, .34, uB.z);
      vec3 q = vCP * 78., c = floor(q); float r = fHash(c + 5.3), d = length(fract(q) - .5 - (vec3(fHash(c), fHash(c + 1.7), fHash(c + 9.1)) - .5) * .4); bead = smoothstep(.27, .2, d) * step(1. - uB.z * .55, r) * cw2; roughnessFactor = mix(roughnessFactor, .03, bead); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * .7 + .035, bead); }`)
    .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n if (bead > 0.) { float gl = pow(max(dot(normalize(normal + (fHash(floor(vCP * 78.)) - .5) * .7), normalize(vViewPosition)), 0.), 24.); totalEmissiveRadiance += vec3(.9) * bead * gl; }'); };
// the flight feathers: they bend under load, tremble at their tips, and the small ones on top stand up just before a stall
const plumeAlive = sh => { Object.assign(sh.uniforms, BIRD_U);
  sh.vertexShader = 'attribute vec3 aWide;\n' + BIRD_V + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
    if (uB.w > 0.) { transformed += aWide; float tl = max(-position.z - .035, 0.), t2 = tl * tl; float ph = floor(position.x * 46.) * 1.7; transformed.y += t2 * (uF.x * 1.9 + uF.y * sin(uBT * 58. + ph) * .75) ; transformed.x += t2 * uF.y * .5 * sin(uBT * 47. + ph * 1.3);
      float cv = smoothstep(.004, .014, position.y) * smoothstep(-.012, -.05, position.z) * smoothstep(-.13, -.08, position.z), pt = fract(sin(floor(position.x * 52.) * 12.9 + floor(position.z * 40.) * 4.1) * 4375.8); transformed.y += cv * uF.z * (.006 + .02 * pt * (.7 + .3 * sin(uBT * 31. + pt * 9.))); }`);
  sh.fragmentShader = BIRD_V + sh.fragmentShader.replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n if (uB.w > 0.) { diffuseColor.rgb *= mix(1., .36, uB.z); roughnessFactor = mix(roughnessFactor, .33, uB.z); }'); };
// the drawn bird never sinks its feet into the ground: near it, the body rides up on its legs instead
function keepFeetUp(g, dt) {
  const L = ALV, gh = bird.perched ? bird.landY : terrainH(bird.pos.x, bird.pos.z); let need = 0; if (!bird.onWater && gh > SEA && bird.pos.y - gh < 1.3 && !hunt.carry) { g.updateMatrixWorld(true); let y = 1e9; for (const l of birdMesh.legRigs) { l.foot.getWorldPosition(_tg1); y = Math.min(y, _tg1.y); } need = clamp(gh + 0.035 * SPEC.scale - y, 0, 0.6); }
  L.lift = need > (L.lift || 0) ? damp(L.lift || 0, need, 26, dt) : damp(L.lift || 0, need, 7, dt); g.position.y += L.lift;
}
function aliveOff() { if (!ALV.on) return; ALV.on = false; BIRD_U.uB.value.set(0, 0, 0, 0); BIRD_U.uF.value.set(0, 0, 0, 0); for (const L of [ALV.lids, ALV.pup, ALV.alu]) if (L) for (const o of L) o.visible = false; if (ALV.b) { ALV.b.body.rotation.z = 0; ALV.b.body.position.x = 0; } }
// parts the plain bird does not have: a milky third eyelid, a pupil that opens and closes, and the thumb feathers on each wrist
let lidGeo = null, lidMat = null, pupGeo = null, pupMat = null;
function aliveParts(b) {
  if (!lidGeo) { lidGeo = new THREE.SphereGeometry(1.07, 14, 10, 0, Math.PI * 0.92); lidMat = new THREE.MeshStandardMaterial({ color: 0x7f8b92, transparent: true, opacity: 0.8, roughness: 0.12, side: THREE.DoubleSide, envMapIntensity: 1 }); pupGeo = new THREE.SphereGeometry(1.012, 14, 6, 0, 6.2832, 0, 0.5).rotateX(Math.PI / 2); pupMat = new THREE.MeshStandardMaterial({ color: 0x040303, roughness: 0.05 }); }
  ALV.lids = b.eyes.map(e => { const m = new THREE.Mesh(lidGeo, lidMat); m.scale.setScalar(e.userData.sy); m.visible = false; e.parent.add(m); m.userData.s = Math.sign(e.getWorldPosition(new THREE.Vector3()).sub(b.head.getWorldPosition(new THREE.Vector3())).applyQuaternion(b.head.getWorldQuaternion(new THREE.Quaternion()).invert()).x) || 1; return m; });
  ALV.pup = ['eagle', 'osprey'].includes(b.kind) ? b.eyes.map(e => { const m = new THREE.Mesh(pupGeo, pupMat); m.scale.setScalar(e.userData.sy); e.parent.add(m); return m; }) : null;
  const F = b.kit.fingers; ALV.alu = F ? b.wings.map(w => { const g = new THREE.Group(); for (let i = 0; i < 3; i++) { const m = new THREE.Mesh(F[Math.min(i + 1, F.length - 1)], b.kit.mat); m.castShadow = true; m.scale.set(0.34, 1, 0.25 - i * 0.035); m.rotation.y = -Math.PI / 2 + 0.12 + i * 0.12; m.position.set(0, -0.002 * i, 0); g.add(m); } g.scale.x = w.s; g.position.set(w.s * 0.012, 0.012, 0.052 * b.kit.ch); w.elbow.add(g); g.visible = false; return g; }) : null;
}
function aliveRig(b, R, S, A, dt) {
  const L = ALV, d = Math.max(dt, 1e-4); if (L.b !== b) { L.b = b; aliveParts(b); L.wet = 0; L.shake = 0; } L.on = true; L.t += dt; const t = L.t, fly = S.mode === 'fly', land = S.mode === 'land', V = S.speed || 0, dn = fly ? (_wb.beatDn || 0) : 0, amp = S.flapAmp || 0;
  // --- wetness: rain, cloud mist and water put it on; airflow and time take it off
  const rain = WEATHER[wx.kind].precip === 'rain' ? wx.p.wet : 0; let on = rain * 0.09 + HOLE.k * 0.16 * Math.min(1, V / 12 + 0.2) + (AIR.skim || 0) * 0.35; if (land && S.onWater) on += 0.5; if (L.dunk > 0) { on += 3; L.dunk -= dt; } L.wet = clamp(L.wet + on * dt - (0.012 + 0.0009 * V) * dt * (on > 0.02 ? 0 : 1), 0, 1);
  // --- shaking dry: the whole bird twists from the head back, feathers out, water thrown off in a ring
  L.need = L.wet > 0.4 && on < 0.2 ? L.need + dt : 0; L.rouse -= dt; const calm = land && !S.onWater && !S.takeoff && Math.abs(S.walkSpeed || 0) < 0.1 && bird.landT > 1.2;
  if (L.shake <= 0 && ((L.need > 1.4 && (calm || fly && V < 24 && !S.strike && agBird() > 6)) || calm && L.rouse < 0)) { L.shake = L.shT = fly ? 0.75 : 1.25; L.rouse = 22 + Math.random() * 25; L.need = 0; L.dry = L.wet < 0.15; sfx.rustle?.(L.dry ? 0.4 : 1); }
  let sk = 0; if (L.shake > 0) { L.shake -= dt; const u = 1 - L.shake / L.shT; sk = Math.sin(Math.PI * clamp(u, 0, 1)) ** 0.7; if (!L.dry) { L.wet *= Math.exp(-dt * 1.9); L.drops += dt * 620 * sk * Math.min(1, L.wet * 1.6 + 0.2); while (L.drops > 1) { L.drops--; const a = Math.random() * 6.283, r = (0.05 + Math.random() * 0.2) * SPEC.scale, z = (Math.random() - 0.4) * 0.8 * SPEC.scale, vx = Math.cos(a), vy = Math.sin(a), q = 0.7 + Math.random() * 3.4; _tg1.copy(right).multiplyScalar(vx).addScaledVector(up, vy); loose(3, bird.pos.x + _tg1.x * r + fwd.x * z, bird.pos.y + _tg1.y * r + 0.03, bird.pos.z + _tg1.z * r + fwd.z * z, bird.vel.x + _tg1.x * q, bird.vel.y + _tg1.y * q + Math.random() * 1.1, bird.vel.z + _tg1.z * q, 0.004 + Math.random() ** 3 * 0.016, 0.9, 1, DROP_C, { dr: 1.2, gr: 9.8 }); } } }
  const roll = sk * Math.sin(t * 47) * (fly ? 0.3 : 0.34);
  // --- head: the eyes are a camera on a gimbal. It cancels the body's roll and pitch and moves in small quick jumps between things worth looking at
  L.next -= dt; if (fly && S.lookYaw === undefined && !S.carry) { if (L.next <= 0) { L.next = 0.7 + Math.random() * 2.6; const p = aliveLook(); if (p) { L.ly = p[0]; L.lp = p[1]; } else { L.ly = Math.random() < 0.4 ? 0 : (Math.random() - 0.5) * 1.1; L.lp = Math.random() * 0.35; } }
    const lim = 1.15, gl = 1 - smooth(18, 40, V), ty = L.ly * gl + S.rIn * 0.35, tr = clamp(-S.bank, -lim, lim), tp = clamp(S.pitchAng, -0.9, 0.9) * 0.6 + L.lp * gl * 0.7; L.hy = damp(L.hy, ty, 20, d); L.hp = damp(L.hp, tp, 16, d); L.hr = damp(L.hr, tr, 24, d); if (S.hover < 0.3) { R.hy = L.hy; R.hp = L.hp; R.hr = L.hr; } }
  else { L.hy = R.hy; L.hp = R.hp; L.hr = R.hr; }
  if (sk > 0) { R.hr += -roll * 0.6 + sk * Math.sin(t * 47 - 0.9) * 0.55; R.hy += sk * Math.sin(t * 41) * 0.12; R.eyeOpen *= 1 - 0.75 * sk; }
  // --- wings: feathers part on the downstroke and close on the way up; each wing makes its own small corrections
  if (fly) { const up2 = Math.max(0, Math.cos(S.flapPhase || 0)) * amp; R.finger = clamp(R.finger + dn * 0.28 - up2 * 0.3, 0, 1.15); }
  if (fly && R.elbow < -0.3) R.elbow = -0.3 - 0.34 * Math.tanh((-0.3 - R.elbow) / 0.5); // the wrist flexes on the way up but never folds the hand shut
  const load = fly ? dn * 1.15 * amp - Math.max(0, _wb.surge || 0) * 0.35 + clamp((S.gload || 1) - 1, -0.6, 4) * 0.42 + 0.18 * (1 - amp) : 0; L.bv += (260 * (load - L.bend) - 17 * L.bv) * dt; L.bv = clamp(L.bv, -40, 40); L.bend = clamp(L.bend + L.bv * dt, -1.2, 2.2);
  L.stall = damp(L.stall, fly ? Math.max(smooth(10, 6.5, V) * (1 - amp * 0.6), S.landK * smooth(18, 9, V), smooth(0.2, 0.34, S.aoa ?? bird.aoa ?? 0)) : 0, 9, d);
  const gust = 0.3 + 0.25 * wx.p.wind; for (let i = 0; i < 2; i++) L.wF[i] = fly ? (Math.sin(t * 2.3 + i * 2.4) * 0.5 + Math.sin(t * 5.1 + i * 4.4) * 0.3 + Math.sin(t * 9.7 + i) * 0.14) * 0.05 * gust * (1 - amp) * S.ext : sk * Math.sin(t * 47 + i * 3) * 0.1;
  if (sk > 0 && land) { R.fold = R.fold * (1 - 0.32 * sk); R.flap += 0.1 * sk; }
  // --- balance on the ground: a hop out of the landing, weight moved from foot to foot, wings out to steady
  if (L.was !== 'land' && land) L.hop = 0; L.was = S.mode; if (L.hop < 1) { L.hop += dt / 0.55; if (!S.onWater) { const h = Math.sin(Math.PI * clamp(L.hop * 1.6 - 0.35, 0, 1)); R.bodyY += h * 0.075; R.hipL -= h * 0.35; R.hipR -= h * 0.25; R.kneeL -= h * 0.5; R.kneeR -= h * 0.45; R.bodyP -= 0.12 * Math.sin(L.hop * 9) * (1 - L.hop); } }
  L.swT -= dt; if (L.swT < 0) { L.swT = 2.5 + Math.random() * 5; L.side = -L.side; } L.sway = damp(L.sway, calm ? L.side * 0.012 : 0, 5, d);
  // --- how the coat lies
  const cold = B === BIOMES.arctic || WEATHER[wx.kind].precip === 'snow' ? 1 : 0; L.puff = damp(L.puff, sk > 0 ? 2.1 * sk : land ? 0.5 + 0.8 * cold : clamp(0.25 * cold + 0.25 - V / 40, -0.45, 0.4), sk > 0 ? 14 : 2.5, d);
  const u = BIRD_U.uB.value; u.set(fly ? clamp(V / 22, 0, 1.6) * (0.35 + 0.65 * smooth(1.4, 0, V / 45)) : 0.12 * wx.p.wind, L.puff, L.wet, 1); BIRD_U.uF.value.set(L.bend, fly ? clamp(V / 30, 0, 1.5) * (0.4 + L.stall) + 0.35 * amp : sk * 1.6, L.stall, 0); BIRD_U.uBT.value = t % 600;
  // --- eyes: the third lid sweeps across from the beak side, more often in fast air; pupils follow the light
  L.lidN -= dt; if (L.lidN < 0) { L.lid = 1; L.lidN = V > 45 ? 0.7 + Math.random() : 2.5 + Math.random() * 5; } L.lid = Math.max(0, L.lid - dt / 0.24); const k = Math.max(Math.sin(Math.PI * L.lid), S.strike > 0.75 || sk > 0.3 ? 1 : 0), close = camera.position.distanceToSquared(bird.pos) < 60 && !b.group.userData.eyeL;
  for (const m of L.lids) { m.visible = close && k > 0.03; m.rotation.y = m.userData.s * lerp(1.75, 0.12, k); }
  if (L.pup) { const lit = clamp(0.5 + 0.5 * (fwd.x * sunDir.x + fwd.z * sunDir.z), 0, 1) * clamp(sunDir.y * 3, 0.2, 1) * (1 - 0.6 * wx.p.over); L.pq = damp(L.pq ?? 1, 1.35 - 0.55 * lit + (S.strike > 0.2 ? -0.15 : 0), 3, d); for (const m of L.pup) { m.visible = close; const s = b.eyes[0].userData.sy; m.scale.set(s * L.pq, s * L.pq * R.eyeOpen, s * (1.0 + 0.03 * (1 - L.pq))); } }
  return { roll, sk };
}
const agBird = () => bird.pos.y - Math.max(terrainH(bird.pos.x, bird.pos.z), SEA);
function aliveLook() { // the nearest living thing ahead, as a turn of the head
  let best = 90, r = null; for (const p of prey) { if (!p.alive) continue; _tg1.copy(p.pos).sub(bird.pos); const l = _tg1.length(); if (l > best || l < 4) continue; _tg1.applyQuaternion(_tgq.copy(bird.q).invert()); const y = Math.atan2(_tg1.x, _tg1.z); if (Math.abs(y) > 1.2) continue; best = l; r = [y, clamp(-Math.asin(clamp(_tg1.y / l, -1, 1)), -0.5, 0.8)]; } return r;
}
function alivePose(b, R, o) { // after the rig has been posed
  const L = ALV; b.body.rotation.z = o.roll; b.body.position.x = L.sway; if (!hunt.carry) for (const l of b.legRigs) l.hip.rotation.z = L.sway * -5 - (bird.state === 'landed' ? o.roll : 0); b.wings.forEach((w, i) => { w.shoulder.rotation.z += w.s * L.wF[i]; });
  if (L.alu) L.alu.forEach((g, i) => { const k = L.stall; g.visible = k > 0.04; g.rotation.set(-0.12 * k, b.wings[i].s * (0.03 + 0.17 * k), b.wings[i].s * 0.12 * k); });
}
