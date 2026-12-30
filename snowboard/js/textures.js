// Every surface texture is baked on the GPU from procedural noise: a height field first,
// then a tangent-space normal map and a separate roughness map derived from it.
import * as THREE from '../vendor/three.module.min.js';
import { NOISE, Pass, rt } from './gfx.js';

const SETS = {
  // wind-packed snow: soft drift, crust, loose grains
  snow: { n: 2.2, h: 'float w=tfbm(uv+vec2(0.),4.,4);float g=tfbm(uv,64.,3);float c=smoothstep(.45,.7,tfbm(uv+.37,8.,4));return w*.55+g*.16*mix(.5,1.2,c)+c*.12;',
    r: 'return clamp(.62+.3*tfbm(uv,48.,3)-.28*smoothstep(.52,.72,tfbm(uv+.37,8.,4)),0.,1.);' },
  // groomer corduroy: ridges run along v (downhill)
  cord: { n: 3.0, h: 'float x=uv.x*16.+.18*(tfbm(uv,6.,3)-.5);float w=pow(.5+.5*cos(x*6.2831),.7);float b=tfbm(uv,24.,4);return w*(.42+.25*tfbm(uv,5.,2))+b*.3;',
    r: 'return clamp(.55+.35*tfbm(uv,40.,3),0.,1.);' },
  ice: { n: 1.6, h: 'vec2 q=uv+.02*(vec2(vnoise(uv*9.,9.),vnoise(uv*9.+3.,9.))-.5);float a=1.-smoothstep(0.,.035,cell(q,5.,1.).y);float b=1.-smoothstep(0.,.05,cell(q,13.,7.).y);return .5+.25*tfbm(uv,5.,4)-a*.3-b*.1;',
    r: 'float s=tfbm(uv,7.,5);float sc=smoothstep(.985,1.,sin((uv.x*3.+tfbm(uv,3.,3)*.4)*62.));return clamp(.05+.5*smoothstep(.48,.75,s)+sc*.18,0.,1.);' },
  rock: { n: 5.5, h: 'vec2 q=uv+.05*(vec2(vnoise(uv*6.,6.),vnoise(uv*6.+2.,6.))-.5);float s=ridged(q,4.,6);float c=cell(q,7.,3.).y;float l=.5+.5*sin((q.y+.12*tfbm(q,4.,3))*6.2831*9.);return s*.6+smoothstep(0.,.18,c)*.25+l*.12;',
    r: 'return clamp(.7+.3*tfbm(uv,20.,4),0.,1.);' },
  // ripstop shell fabric
  cloth: { n: 1.8, h: 'vec2 p=uv*64.;float wv=.5+.25*sin(p.x*6.2831)*sign(sin(p.y*3.1416))+.25*sin(p.y*6.2831)*sign(sin(p.x*3.1416));vec2 g=abs(fract(uv*8.)-.5);float rs=smoothstep(.47,.5,max(g.x,g.y));return wv*.3+rs*.35+tfbm(uv,3.,3)*.5;',
    r: 'return clamp(.62+.2*tfbm(uv,12.,3),0.,1.);' },
  bark: { n: 5.0, h: 'vec2 q=vec2(uv.x,uv.y*.5);float s=ridged(vec2(uv.x,uv.y*.25+.05*tfbm(uv,4.,3)),16.,4);return s;', r: 'return .9;' },
};

export function bakeTextures(renderer, size) {
  const out = {};
  const o = { type: THREE.UnsignedByteType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, anisotropy: Math.min(8, renderer.capabilities.getMaxAnisotropy()) };
  for (const [name, d] of Object.entries(SETS)) {
    const N = name === 'bark' || name === 'cloth' ? size / 2 : size;
    const hgt = rt(N, N, { type: THREE.HalfFloatType, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping });
    const nor = rt(N, N, o), rough = rt(N, N, o);
    const fn = `${NOISE}\nfloat H(vec2 uv){${d.h}}\nfloat R(vec2 uv){${d.r}}\n`;
    const a = new Pass(fn + 'void main(){gl_FragColor=vec4(H(vUv),0.,0.,1.);}');
    a.render(renderer, hgt);
    const b = new Pass(`uniform sampler2D t;uniform float px;void main(){
      float l=texture2D(t,vUv-vec2(px,0.)).r,r=texture2D(t,vUv+vec2(px,0.)).r,d=texture2D(t,vUv-vec2(0.,px)).r,u=texture2D(t,vUv+vec2(0.,px)).r;
      vec3 n=normalize(vec3((l-r)*${(d.n * N / 256).toFixed(2)},(d-u)*${(d.n * N / 256).toFixed(2)},1.));gl_FragColor=vec4(n*.5+.5,1.);}`, { t: hgt.texture, px: 1 / N });
    b.render(renderer, nor);
    const c = new Pass(fn + 'void main(){float h=H(vUv);gl_FragColor=vec4(R(vUv),h,tfbm(vUv+.21,6.,5),1.);}');
    c.render(renderer, rough);
    out[name] = { normal: nor.texture, rough: rough.texture };
    hgt.dispose(); a.dispose(); b.dispose(); c.dispose();
  }
  renderer.setRenderTarget(null);
  return out;
}
