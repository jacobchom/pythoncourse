// Small GPU helpers: fullscreen passes and a shared GLSL noise library.
import * as THREE from '../vendor/three.module.min.js';

export const NOISE = /* glsl */ `
float h11(float p){p=fract(p*.1031);p*=p+33.33;p*=p+p;return fract(p);}
float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec2 h22(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xx+q.yz)*q.zy);}
float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
// tileable value noise, period in cells
float vnoise(vec2 p,float per){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);
 vec4 a=vec4(i,i+1.);a=mod(a,per);
 return mix(mix(h21(a.xy),h21(a.zy),f.x),mix(h21(a.xw),h21(a.zw),f.x),f.y);}
float tfbm(vec2 uv,float per,int oct){float s=0.,a=.5;for(int i=0;i<oct;i++){s+=a*vnoise(uv*per,per);per*=2.;a*=.5;}return s;}
float ridged(vec2 uv,float per,int oct){float s=0.,a=.5;for(int i=0;i<oct;i++){float n=1.-abs(2.*vnoise(uv*per,per)-1.);s+=a*n*n;per*=2.;a*=.5;}return s;}
// tileable cellular noise: x = distance to nearest, y = distance to cell border
vec2 cell(vec2 uv,float per,float seed){vec2 p=uv*per,i=floor(p),f=fract(p);float d1=9.,d2=9.;
 for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y);vec2 o=h22(mod(i+g,per)+seed);float d=length(g+o-f);
  if(d<d1){d2=d1;d1=d;}else if(d<d2)d2=d;}
 return vec2(d1,d2-d1);}
float vn3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),
            mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm3(vec3 p,int o){float s=0.,a=.5;for(int i=0;i<o;i++){s+=a*vn3(p);p=p*2.03+7.1;a*=.5;}return s;}
`;

const tri = new THREE.BufferGeometry();
tri.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

export class Pass {
  constructor(frag, uniforms = {}, opts = {}) {
    this.mat = new THREE.ShaderMaterial({
      vertexShader: 'varying vec2 vUv;void main(){vUv=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: 'varying vec2 vUv;\n' + frag,
      uniforms: Object.fromEntries(Object.entries(uniforms).map(([k, v]) => [k, { value: v }])),
      depthTest: false, depthWrite: false, toneMapped: false, ...opts,
    });
    this.mesh = new THREE.Mesh(tri, this.mat);
    this.mesh.frustumCulled = false;
    this.scene = new THREE.Scene(); this.scene.add(this.mesh);
    this.u = this.mat.uniforms;
  }
  render(r, target) {
    const auto = r.autoClear; r.autoClear = false;
    r.setRenderTarget(target); r.render(this.scene, cam); r.autoClear = auto;
  }
  dispose() { this.mat.dispose(); }
}

export const rt = (w, h, o = {}) => new THREE.WebGLRenderTarget(Math.max(1, w | 0), Math.max(1, h | 0), {
  type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, ...o,
});
