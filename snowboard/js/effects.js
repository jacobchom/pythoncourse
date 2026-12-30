// Snow in the air: spray thrown by the edge, landing bursts, and falling flakes.
import * as THREE from '../vendor/three.module.min.js';
import { rng, clamp, sat } from './noise.js';

const BLEND = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor };
const LIT = 'uniform vec3 sun,sunCol,amb;vec3 lit(vec3 v){float m=dot(v,sun);return amb+sunCol*(.13+.55*pow(max(m,0.),6.)+.12*max(m,0.));}';

export class Effects {
  constructor(world, count, amb) {
    this.w = world; this.n = count; this.i = 0; this.r = rng(9);
    const g = (this.g = new THREE.BufferGeometry());
    this.P = new Float32Array(count * 3); this.D = new Float32Array(count * 4); this.V = new Float32Array(count * 3); this.life = new Float32Array(count); this.max = new Float32Array(count).fill(1); this.size = new Float32Array(count);
    g.setAttribute('position', new THREE.BufferAttribute(this.P, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('d', new THREE.BufferAttribute(this.D, 4).setUsage(THREE.DynamicDrawUsage));
    const u = (this.u = { sun: world.U.uSun, sunCol: world.U.uSunCol, amb: { value: amb }, hpx: { value: 500 }, eye: { value: new THREE.Vector3() }, time: world.U.uTime, vel: { value: new THREE.Vector3() }, amt: { value: 1 } });
    // d = size, opacity, seed, fine/coarse
    const m = new THREE.ShaderMaterial({ ...BLEND, uniforms: u,
      vertexShader: 'attribute vec4 d;varying vec4 vd;varying vec3 vv;uniform float hpx;void main(){vd=d;vec4 p=viewMatrix*vec4(position,1.);vv=position-cameraPosition;gl_Position=projectionMatrix*p;gl_PointSize=clamp(d.x*hpx*projectionMatrix[1][1]/max(-p.z,.1),0.,240.);vd.y*=smoothstep(.25,1.1,-p.z);}',
      fragmentShader: LIT + 'varying vec4 vd;varying vec3 vv;float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}void main(){vec2 q=gl_PointCoord-.5;float r=length(q)*2.;float a;if(vd.w>.5){a=smoothstep(1.,.35,r);}else{float k=n(q*5.+vd.z*40.)*.6+n(q*12.+vd.z*70.)*.4;a=smoothstep(1.,.1,r+(k-.5)*.9)*(.35+.65*k);}a*=vd.y;if(a<.004)discard;gl_FragColor=vec4(lit(normalize(vv)),a);}' });
    this.pts = new THREE.Points(g, m); this.pts.frustumCulled = false; this.pts.renderOrder = 15; world.scene.add(this.pts);

    // Flakes live in a box that wraps around the camera and streak with relative motion.
    const N = 2600, f = new THREE.InstancedBufferGeometry(), s = new Float32Array(N * 4);
    f.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); f.setIndex([0, 1, 2, 0, 2, 3]);
    for (let i = 0; i < N * 4; i++) s[i] = this.r();
    f.setAttribute('s', new THREE.InstancedBufferAttribute(s, 4)); f.instanceCount = Math.round(N * clamp(world.map.snowfall * 1.6, 0.05, 1));
    const fm = new THREE.ShaderMaterial({ ...BLEND, uniforms: u,
      vertexShader: 'attribute vec4 s;varying vec2 q;varying vec3 vv;varying float a;uniform vec3 eye,vel;uniform float time;void main(){vec3 B=vec3(26.,16.,26.);vec3 p=s.xyz*B+vec3(sin(time*.7+s.w*40.)*.7+time*.9,-time*(.8+s.w*.7),cos(time*.5+s.w*70.)*.7);p=eye+mod(p-eye,B)-B*.5;vv=p-eye;vec4 c=viewMatrix*vec4(p,1.);vec3 rv=mat3(viewMatrix)*(vec3(.9,-1.1,0.)-vel);float z=-c.z;vec2 sv=(rv.xy*z+c.xy*rv.z)/max(z,.2)*.011;float L=length(sv);vec2 d=L>1e-4?sv/L:vec2(0.,1.);float w=.006+.007*s.w;L=min(L,.5);c.xy+=d*position.y*(w+L)+vec2(d.y,-d.x)*position.x*w;gl_Position=projectionMatrix*c;q=position.xy;a=smoothstep(.5,2.,z)*smoothstep(13.,8.,length(vv))*w/(w+L*.55);}',
      fragmentShader: LIT + 'varying vec2 q;varying vec3 vv;varying float a;void main(){float k=smoothstep(1.,.2,length(q))*a*.85;if(k<.004)discard;gl_FragColor=vec4(lit(normalize(vv))*1.25,k);}' });
    this.fl = new THREE.Mesh(f, fm); this.fl.frustumCulled = false; this.fl.renderOrder = 16; world.scene.add(this.fl);
  }

  emit(x, y, z, vx, vy, vz, size, life, coarse) {
    const i = this.i = (this.i + 1) % this.n;
    this.P.set([x, y, z], i * 3); this.V.set([vx, vy, vz], i * 3); this.life[i] = this.max[i] = life; this.size[i] = size; this.D[i * 4 + 2] = this.r(); this.D[i * 4 + 3] = coarse ? 1 : 0;
  }

  burst(r, k) {
    const R = this.r; for (let i = 0; i < 40 + k * 90; i++) { const a = R() * 6.283, s = (0.8 + R() * 3) * (0.5 + k); this.emit(r.x + Math.cos(a) * 0.4, r.y + 0.05, r.z + Math.sin(a) * 0.5, r.vx * 0.55 + Math.cos(a) * s, 0.6 + R() * 2.6 * k + r.vy * 0.3, r.vz * 0.55 + Math.sin(a) * s, 0.25 + R() * 0.7 * k, 0.5 + R() * 1.0, i % 4 === 0); }
  }

  update(dt, r, cam, hpx) {
    const R = this.r, sp = r.speed, c = this.w.c;
    this.u.eye.value.copy(cam.position); this.u.hpx.value = hpx; this.u.vel.value.set(r.vx, r.vy, r.vz);
    if ((r.mode === 'ground' || r.mode === 'done') && sp > 3) {
      // Spray leaves the working edge, outwards from the turn.
      const edge = sat(Math.abs(r.lean) * 0.9 + r.skid * 1.6 + r.brake * 1.3), powder = r.surf.powder, soft = r.surf.lake ? 0.25 : 1;
      this.carry = (this.carry || 0) + dt * soft * (edge * 420 * sat(sp / 16) + powder * 130 * sat(sp / 12) + 14);
      const rx = -r.vz / sp, rz = r.vx / sp, side = -Math.sign(r.lean || 0.001);
      for (; this.carry > 1; this.carry--) {
        const u = R(), al = (R() - 0.65) * 1.2, k = (0.35 + edge) * (0.5 + R()) * Math.min(sp, 26) * 0.17;
        const px = r.x - r.vx * u * dt + (r.vx / sp) * al + rx * side * 0.12, pz = r.z - r.vz * u * dt + (r.vz / sp) * al + rz * side * 0.12;
        const coarse = R() < 0.35;
        this.emit(px, c.h(px, pz) + 0.03, pz, r.vx * 0.42 + rx * side * k + (R() - 0.5) * 0.9, r.vy * 0.4 + (0.5 + R() * 1.7) * (0.4 + edge) * sat(sp / 12) + powder * 0.5, r.vz * 0.42 + rz * side * k + (R() - 0.5) * 0.9, coarse ? 0.018 + R() * 0.026 : 0.16 + R() * (0.45 + 0.4 * edge), coarse ? 0.4 + R() * 0.6 : 0.35 + R() * 0.85, coarse);
      }
    }
    if (r.mode === 'crash' && sp > 2) for (let i = 0; i < 3; i++) this.emit(r.x + R() - 0.5, r.y + R() * 0.4, r.z + R() - 0.5, r.vx * 0.5 + R() * 2 - 1, 1 + R() * 2, r.vz * 0.5 + R() * 2 - 1, 0.4 + R() * 0.6, 0.6 + R() * 0.8, false);
    const { P, V, D, life } = this;
    for (let i = 0; i < this.n; i++) {
      if (life[i] <= 0) { D[i * 4] = 0; D[i * 4 + 1] = 0; continue; }
      life[i] -= dt; const co = D[i * 4 + 3] > 0.5, t = 1 - life[i] / this.max[i], q = Math.exp(-(co ? 0.6 : 2.6) * dt), j = i * 3;
      V[j] *= q; V[j + 2] *= q; V[j + 1] = V[j + 1] * q - (co ? 7.5 : 1.7) * dt;
      P[j] += V[j] * dt; P[j + 1] += V[j + 1] * dt; P[j + 2] += V[j + 2] * dt;
      D[i * 4] = this.size[i] * (co ? 1 : 0.5 + 1.9 * Math.sqrt(t)); D[i * 4 + 1] = co ? 0.9 * (1 - t) : 0.42 * (1 - t) * (1 - t) * Math.min(1, t * 12);
    }
    this.g.attributes.position.needsUpdate = this.g.attributes.d.needsUpdate = true;
  }
}
