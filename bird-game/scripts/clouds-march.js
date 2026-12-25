// draws the sixteen cloud pictures (ray-marched billows). Only scripts/bake-clouds.js runs this; the game loads the finished pictures.
// It took a second or more of graphics time at every start, and the result never changed.
export default (THREE, renderer, LITE, mulberry32, clamp) => {
  const T = LITE ? 176 : 416, NS = 32, nd = new Uint8Array(NS * NS * NS), R = mulberry32(77); for (let i = 0; i < nd.length; i++) nd[i] = R() * 256;
  const n3 = new THREE.Data3DTexture(nd, NS, NS, NS); n3.format = THREE.RedFormat; n3.type = THREE.UnsignedByteType; n3.minFilter = n3.magFilter = THREE.LinearFilter; n3.wrapS = n3.wrapT = n3.wrapR = THREE.RepeatWrapping; n3.unpackAlignment = 1; n3.needsUpdate = true;
  const rt = new THREE.WebGLRenderTarget(T * 4, T * 4, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
  const mat = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { uN: { value: n3 }, uB: { value: Array.from({ length: 14 }, () => new THREE.Vector4()) }, uSeed: { value: 0 }, uSoft: { value: 0 } },
    vertexShader: 'varying vec2 vU; void main(){ vU = uv * 2. - 1.; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: `precision highp sampler3D; uniform sampler3D uN; uniform vec4 uB[14]; uniform float uSeed, uSoft; varying vec2 vU;
      float bl(vec3 p){ return abs(texture(uN, p / 32.).r * 2. - 1.); }
      float hull(vec3 p){ float h = -1.; for (int i = 0; i < 14; i++) h = max(h, uB[i].w - length(p - uB[i].xyz)); return h; }
      float dens(vec3 p, bool fine){
        float h = hull(p); if (h < -.2 || p.y < -.45) return 0.;
        vec3 q = p + uSeed; h += (texture(uN, q * 2.6 / 32.).r - .5) * .16; q += (texture(uN, q * 3.7 / 32. + .3).r - .5) * .12; h += (texture(uN, q * vec3(1.5, 4., 2.) / 32. + .6).r - .62) * .5 * uSoft; // bend the heap so it stops reading as balls
        float n = bl(q * 5.) * .5 + bl(q * 11. + 5.) * .28; if (fine) n += bl(q * 24. + 9.) * .15 + bl(q * 52. + 3.) * .09;
        float e = h + (n - .42) * (.26 + .2 * uSoft); return clamp(e * mix(5., mix(15., 4., uSoft), smoothstep(-.05, .1, h)), 0., 1.) * smoothstep(-.43, mix(-.37, -.15, uSoft), p.y + (n - .4) * mix(.06, .3, uSoft));
      }
      float od(vec3 p, vec3 l){ float s = 0., t = .035; for (int i = 0; i < 5; i++) { s += dens(p + l * t, false) * (.04 + float(i) * .02); t += .05 + float(i) * .03; } return s; }
      float beer(float o){ return max(exp(-o * 9.), .42 * exp(-o * 2.4)); }
      void main(){
        vec3 p = vec3(vU, .62), L1 = normalize(vec3(-.62, .66, .42)), L2 = normalize(vec3(.62, .66, .42)), c = vec3(0.); float tr = 1., st = .022;
        p.z -= fract(sin(dot(gl_FragCoord.xy, vec2(12.99, 78.23))) * 43758.5) * st;
        for (int i = 0; i < 56; i++) {
          float d = dens(p, true);
          if (d > .01) { float a = 1. - exp(-d * st * mix(26., 9., uSoft)); vec3 li = vec3(beer(od(p, L1)), beer(od(p, L2)), (.35 + .65 * smoothstep(-.45, .25, p.y)) * (.55 + .45 * exp(-od(p, vec3(0., 1., 0.)) * 3.))); c += tr * a * li; tr *= 1. - a; if (tr < .02) break; }
          p.z -= st;
        }
        float A = 1. - tr; gl_FragColor = vec4(A > .004 ? c / A : vec3(.8, .8, .8), smoothstep(.0, .98, A));
      }` });
  const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat); q.frustumCulled = false; const sc = new THREE.Scene(), cam = new THREE.Camera(); sc.add(q);
  const old = renderer.getRenderTarget(), ac = renderer.autoClear; renderer.autoClear = false;
  // [half width, height, billow size, lean, softness (torn wisps), number of heads]
  const KIND = [[0.74, 0.42, 1, 0], [0.62, 0.62, 1, 0.1], [0.82, 0.2, 0.8, 0], [0.5, 0.85, 1.05, -0.08], [0.4, 0.3, 0.75, 0], [0.8, 0.34, 0.85, 0.25], [0.66, 0.5, 0.85, -0.3], [0.84, 0.12, 0.62, 0], [0.56, 0.7, 0.9, 0.22],
    [0.8, 0.62, 0.8, 0.1, 0, 2], [0.84, 0.6, 0.72, -0.15, 0, 3], [0.78, 0.26, 0.8, 0.1, 1], [0.6, 0.45, 0.8, -0.2, 0.85], [0.84, 0.16, 0.7, 0, 0.7], [0.86, 0.8, 0.85, -0.05, 0, 2], [0.45, 0.24, 0.7, 0.2, 1]];
  for (let k = 0; k < 16; k++) {
    const [wide, tall, big, lean, soft = 0, heads = 0] = KIND[k], pk = lean * 1.6; // the tallest part sits off centre
    mat.uniforms.uB.value.forEach((b, i) => { const x = (i / 13 * 2 - 1) * wide + (R() - 0.5) * 0.14, u = (x / wide - pk) / (1 + Math.abs(pk)), dome = Math.sqrt(Math.max(0, 1 - Math.min(1, u * u * 0.9))) * (0.7 + 0.3 * R()), r = (0.1 + dome * (0.13 + R() * 0.13)) * (0.35 + 0.65 * big), y = -0.42 + r * 0.5 + dome * R() * tall; b.set(clamp(x + lean * (y + 0.42) * 0.5, -0.93 + r, 0.93 - r), Math.min(y, 0.9 - r), (R() - 0.5) * 0.34 * dome, r); });
    if (heads) { // heads: five billows make the shared base, the rest climb in overlapping stacks of different heights
      const N = Math.round(heads), per = Math.floor(9 / N), H = Array.from({ length: N }, (_, h) => [((h + 0.5) / N * 2 - 1) * wide * 0.62 + (R() - 0.5) * 0.16, tall * (h === (k % N) ? 1 : 0.45 + R() * 0.25)]);
      mat.uniforms.uB.value.forEach((b, i) => { if (i < 5) { const r = 0.17 + R() * 0.07 - Math.abs(i - 2) * 0.02; b.set(clamp((i / 4 * 2 - 1) * wide * 0.8, -0.93 + r, 0.93 - r), -0.4 + r * 0.55, (R() - 0.5) * 0.12, r); return; }
        const j = i - 5, h = Math.min(N - 1, Math.floor(j / per)), n = h === N - 1 ? 9 - per * (N - 1) : per, t = (j - per * h + 1) / n, r = (0.36 - 0.12 * t) * (N > 2 ? 0.75 : 1) * (0.9 + R() * 0.2), hx = H[h]; b.set(clamp(hx[0] + (R() - 0.5) * (0.34 - 0.2 * t) + lean * t, -0.93 + r, 0.93 - r), Math.min(-0.3 + t * hx[1] * 0.95, 0.9 - r), (R() - 0.5) * 0.12, r); }); }
    mat.uniforms.uSeed.value = k * 3.7; mat.uniforms.uSoft.value = soft; rt.viewport.set((k % 4) * T, Math.floor(k / 4) * T, T, T); rt.scissor.copy(rt.viewport); rt.scissorTest = true; renderer.setRenderTarget(rt); renderer.render(sc, cam);
  }
  const px = new Uint8Array(T * T * 64); renderer.readRenderTargetPixels(rt, 0, 0, T * 4, T * 4, px); renderer.setRenderTarget(old); renderer.autoClear = ac; mat.dispose(); n3.dispose(); rt.dispose(); return { S: T * 4, px };
};
