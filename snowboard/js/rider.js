// The visible snowboarder: geometry, skin weights and a procedural pose driven by the simulation.
// Local space: nose of the board +X, toe side +Z, up +Y. A regular rider's left foot is forward.
import * as THREE from '../vendor/three.module.min.js';
import { smin, smax, cone, ell, box, mesh, N as noise } from './sdf.js';
import { gearMaterial } from './materials.js';
import { clamp, sat, lerp, damp, smooth, wrapPi } from './noise.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const J = { // bind pose joints, left side (+X)
  hips: [0, 0.95, 0], spine: [0, 1.08, 0], chest: [0, 1.25, 0], head: [0, 1.55, 0],
  sh: [0.185, 1.42, 0], el: [0.375, 1.205, -0.005], wr: [0.555, 1.005, 0], hip: [0.095, 0.92, 0], kn: [0.145, 0.50, 0.008], an: [0.185, 0.105, 0],
};
const mir = (a) => [-a[0], a[1], a[2]];
const BONES = ['hips', 'spine', 'chest', 'head', 'uaL', 'faL', 'haL', 'uaR', 'faR', 'haR', 'thL', 'caL', 'foL', 'thR', 'caR', 'foR'];
const ORG = { hips: J.hips, spine: J.spine, chest: J.chest, head: J.head, uaL: J.sh, faL: J.el, haL: J.wr, uaR: mir(J.sh), faR: mir(J.el), haR: mir(J.wr), thL: J.hip, caL: J.kn, foL: J.an, thR: mir(J.hip), caR: mir(J.kn), foR: mir(J.an) };
// weight capsules: bone, a, b, radius
const SEG = {
  hips: [[0, 0.78, 0], [0, 0.96, 0], 0.12], spine: [[0, 1.05, 0], [0, 1.14, 0], 0.12], chest: [[0, 1.27, 0], [0, 1.44, 0], 0.13],
  uaL: [[0.23, 1.37, 0], J.el, 0.055], faL: [J.el, J.wr, 0.05], thL: [[0.105, 0.86, 0], J.kn, 0.08], caL: [J.kn, J.an, 0.07],
};
for (const k of ['uaL', 'faL', 'thL', 'caL']) SEG[k.slice(0, 2) + 'R'] = [mir(SEG[k][0]), mir(SEG[k][1]), SEG[k][2]];

// ---- distance fields -------------------------------------------------------
const fold = (x, y, z, f, a) => a * noise.noise(x * f + z * f * 0.7 + 3, y * f * 1.5 + z * 4);
const jacket = (x, y, z) => {
  const X = Math.abs(x);
  let d = cone(x, y, z / 0.72, [0, 0.90, 0], [0, 1.33, 0], 0.178, 0.172) * 0.86;
  d = smin(d, cone(X, y, z, [0, 1.40, 0], [0.165, 1.415, 0], 0.088, 0.072), 0.07);
  let s = cone(X, y, z, J.sh, J.el, 0.078, 0.064);
  s = smin(s, cone(X, y, z, J.el, J.wr, 0.066, 0.050), 0.02);
  // stacked creases inside the elbow and along the sleeve
  s += 0.0045 * Math.sin((y - X * 0.9) * 74 + 3 * noise.noise(y * 9, z * 12)) * smooth(0.21, 0.02, Math.abs(X - J.el[0]));
  d = smin(d, s, 0.05);
  d = smin(d, cone(x, y, z, [0, 1.45, 0.004], [0, 1.535, 0.012], 0.092, 0.084), 0.035);
  const hood = smax(ell(x, y, z, [0, 1.475, -0.115], [0.135, 0.075, 0.07]), -ell(x, y, z, [0, 1.535, -0.10], [0.085, 0.05, 0.045]), 0.02);
  d = smin(d, hood, 0.03);
  d += fold(x, y, z, 11, 0.007) + fold(x, y + 2, z, 24, 0.0028);
  d += 0.004 * Math.sin(y * 62 + 4 * noise.noise(x * 7, z * 7)) * smooth(1.0, 0.86, y);
  d = smax(d, 0.80 + 0.012 * noise.noise(x * 9, z * 9) - y, 0.012);
  return smax(d, cone(x, y, z, [0, 1.56, 0.015], [0, 1.66, 0.02], -0.066, -0.066) * -1 - 0.132 + 0.0, 0.008); // collar opening
};
const pants = (x, y, z) => {
  const X = Math.abs(x);
  let d = ell(x, y, z, [0, 0.90, -0.005], [0.165, 0.12, 0.128]);
  let l = cone(X, y, z, J.hip, J.kn, 0.105, 0.083);
  l = smin(l, cone(X, y, z, J.kn, [J.an[0], 0.12, -0.002], 0.085, 0.094), 0.03);
  l += 0.006 * Math.sin(y * 78 + 5 * noise.noise(X * 8, z * 10)) * smooth(0.36, 0.17, y) + 0.004 * Math.sin(y * 70 + z * 24) * smooth(0.12, 0.02, Math.abs(y - J.kn[1]));
  d = smin(d, l, 0.05) + fold(x, y, z, 10, 0.008) + fold(x + 5, y, z, 23, 0.003);
  return smax(d, 0.125 - y, 0.01);
};
const boot = (x, y, z) => {
  const X = Math.abs(x) - J.an[0];
  let d = cone(X, y, z / 1.12, [0, 0.10, -0.012], [0, 0.25, -0.012], 0.060, 0.064);
  d = smin(d, cone(X, y, z, [0, 0.062, -0.055], [0, 0.056, 0.135], 0.054, 0.045), 0.05);
  d = smin(d, box(X, y, z, [0, 0.02, 0.04], [0.053, 0.02, 0.15], 0.016), 0.006);
  d += 0.0022 * Math.sin(y * 150) * smooth(0.02, 0.05, z) * smooth(0.06, 0.09, y);
  return smax(d, 0.002 - y, 0.004);
};
const D = (() => { const a = J.el, b = J.wr, l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; })();
const glove = (x, y, z) => {
  const X = Math.abs(x) - J.wr[0], Y = y - J.wr[1], u = X * D[0] + Y * D[1], v = -X * D[1] + Y * D[0];
  let d = box(u, v, z, [0.075, 0, 0], [0.052, 0.023, 0.046], 0.021);
  for (let i = 0; i < 4; i++) { const w = -0.034 + i * 0.0228, L = [0.165, 0.176, 0.172, 0.155][3 - i]; let f = cone(u, v, z, [0.115, 0.002, w], [0.142, -0.008, w * 1.05], 0.0145, 0.0140); f = smin(f, cone(u, v, z, [0.142, -0.008, w * 1.05], [L, -0.031, w * 1.05], 0.0140, 0.0125), 0.004); d = smin(d, f, 0.009); }
  d = smin(d, smin(cone(u, v, z, [0.045, -0.006, 0.036], [0.085, -0.016, 0.066], 0.019, 0.0165), cone(u, v, z, [0.085, -0.016, 0.066], [0.115, -0.030, 0.068], 0.0165, 0.0135), 0.004), 0.014);
  d = smin(d, cone(u, v, z, [-0.05, 0, 0], [0.03, 0, 0], 0.057, 0.043), 0.02);
  return d + 0.0015 * noise.noise(u * 60, z * 60 + v * 40);
};
const skin = (x, y, z) => smin(ell(x, y, z, [0, 1.695, 0.012], [0.076, 0.108, 0.094]), cone(x, y, z, [0, 1.70, 0.10], [0, 1.668, 0.123], 0.010, 0.0145), 0.018);
const gaiter = (x, y, z) => {
  let d = cone(x, y, z, [0, 1.46, 0], [0, 1.60, 0.006], 0.082, 0.071);
  d = smin(d, ell(x, y, z, [0, 1.622, 0.028], [0.081, 0.068, 0.092]), 0.03);
  d = smin(d, ell(x, y, z, [0, 1.650, 0.116], [0.020, 0.018, 0.018]), 0.03);
  d += 0.0035 * Math.sin(y * 115 + 3 * noise.noise(x * 12, z * 12)) * smooth(1.60, 1.55, y) + fold(x, y, z, 26, 0.002);
  return smax(d, y - (1.660 + 0.016 * smooth(0.02, 0.11, z) * smooth(0.045, 0, Math.abs(x))), 0.005);
};
const helmetShell = (x, y, z) => ell(x, y, z, [0, 1.735, -0.010], [0.106, 0.116, 0.131]);
const helmet = (x, y, z) => {
  const X = Math.abs(x);
  let d = helmetShell(x, y, z);
  d += 0.0035 * smooth(0.012, 0, Math.abs(X - 0.052 - 0.10 * (1.86 - y) * 0.3)) * smooth(1.74, 1.79, y); // styling crease
  for (const c of [0.022, 0.066]) for (const s of [-0.055, 0.03]) d = smax(d, -cone(X, y, z, [c, 1.862 - c * 0.45 - Math.abs(s) * 0.12, s - 0.02], [c * 1.1, 1.862 - c * 0.45 - Math.abs(s) * 0.12, s + 0.022], 0.0095, 0.0075), 0.004);
  const cut = lerp(1.672, 1.768, smooth(-0.005, 0.075, z));
  d = smax(d, cut - y, 0.008);
  d = smin(d, ell(X, y, z, [0.092, 1.668, -0.004], [0.021, 0.052, 0.044]), 0.008);
  return smin(d, smax(Math.abs(ell(x, y, z, [0, 1.735, 0.002], [0.110, 0.118, 0.138])) - 0.003, Math.max(Math.abs(y - 1.770) - 0.004, 0.06 - z), 0.003), 0.006);
};
const strap = (x, y, z) => smax(Math.abs(helmetShell(x, y, z) - 0.002) - 0.0035, Math.max(Math.abs(y - 1.716 - 0.03 * smooth(0.02, -0.12, z)) - 0.017, z - 0.07), 0.003);
const frame = (x, y, z) => {
  const nose = ell(x, y, z, [0, 1.662, 0.125], [0.022, 0.026, 0.05]);
  let d = smax(ell(x, y, z, [0, 1.716, 0.012], [0.094, 0.052, 0.120]), 0.050 - z, 0.010);
  return smax(d, -nose, 0.008);
};
const lens = (x, y, z) => smax(smax(ell(x, y, z, [0, 1.717, 0.010], [0.0865, 0.0445, 0.1275]), 0.062 - z, 0.006), -ell(x, y, z, [0, 1.662, 0.128], [0.026, 0.028, 0.05]), 0.005);
const pack = (x, y, z) => {
  const X = Math.abs(x);
  let d = box(x, y, z + 0.10 * (y - 1.2) * 0.35, [0, 1.225, -0.185], [0.118, 0.175, 0.058], 0.048);
  d = smin(d, box(x, y, z, [0, 1.155, -0.248], [0.086, 0.078, 0.022], 0.018), 0.012);
  d = smin(d, cone(x, y, z, [-0.03, 1.40, -0.17], [0.03, 1.40, -0.17], 0.010, 0.010), 0.01);
  d = smin(d, box(X, y, z, [0.105, 1.22, -0.19], [0.012, 0.11, 0.045], 0.01), 0.008);
  // shoulder straps hug the jacket
  const st = Math.max(jacket(x, y, z) - 0.010, -(jacket(x, y, z) + 0.004), Math.abs(X - (0.088 + 0.25 * Math.max(0, 1.38 - y) * 0.35)) - 0.022, 1.10 - y);
  return smin(d + fold(x, y, z, 17, 0.003), st, 0.006);
};
const bindings = (x, y, z) => {
  const X = Math.abs(x) - 0.265;
  let d = box(X, y, z, [0, 0.022, 0.01], [0.056, 0.010, 0.145], 0.008);
  d = Math.min(d, box(Math.abs(X), y, z, [0.062, 0.045, -0.02], [0.006, 0.034, 0.105], 0.005));
  const r = Math.hypot(X, z + 0.035 + (y - 0.05) * -0.10);
  d = Math.min(d, smax(Math.abs(r - 0.083) - 0.0045, Math.max(0.03 - y, y - 0.275 + X * X * 4, z + 0.06), 0.004));
  const arc = (cz, cy, rx, ry, w, tl) => { const yy = y - cy, q = Math.hypot(X / rx, yy / ry), t = (q - 1) * Math.min(rx, ry); return smax(Math.abs(t) - 0.005, Math.max(Math.abs(z - cz - tl * yy) - w, -yy), 0.004); };
  return Math.min(d, arc(0.055, 0.045, 0.069, 0.095, 0.022, -0.55), arc(0.128, 0.03, 0.062, 0.076, 0.016, -0.2));
};

const PARTS = [ // name, field, bounds, cell, rigid bone (or weight list), material
  ['jacket', jacket, [-0.66, 0.76, -0.24], [0.66, 1.62, 0.2], 0.0115, ['hips', 'spine', 'chest', 'uaL', 'faL', 'uaR', 'faR']],
  ['pants', pants, [-0.34, 0.09, -0.18], [0.34, 1.05, 0.18], 0.0115, ['hips', 'thL', 'caL', 'thR', 'caR']],
  ['boot', boot, [-0.28, -0.02, -0.16], [0.28, 0.34, 0.24], 0.0075, 'foot'],
  ['glove', glove, [-0.76, 0.80, -0.1], [0.76, 1.11, 0.12], 0.0062, 'hand'],
  ['skin', skin, [-0.1, 1.57, -0.1], [0.1, 1.82, 0.16], 0.006, 'head'],
  ['gaiter', gaiter, [-0.11, 1.40, -0.11], [0.11, 1.69, 0.16], 0.0065, 'head'],
  ['helmet', helmet, [-0.14, 1.60, -0.16], [0.14, 1.88, 0.16], 0.0055, 'head'],
  ['strap', strap, [-0.13, 1.67, -0.16], [0.13, 1.78, 0.1], 0.0055, 'head'],
  ['frame', frame, [-0.12, 1.64, 0.02], [0.12, 1.79, 0.16], 0.0048, 'head'],
  ['lens', lens, [-0.11, 1.65, 0.04], [0.11, 1.78, 0.16], 0.0048, 'head'],
  ['pack', pack, [-0.2, 0.98, -0.32], [0.2, 1.56, 0.2], 0.0085, 'chest'],
];

const PAINT = {
  jacket: `float yk=smoothstep(.002,-.002,1.335-p.y+.05*abs(p.x)-.0);vec3 A=vec3(.80,.135,.022),B=vec3(.022,.030,.040),C=vec3(.86,.80,.68);
    float ax=abs(p.x);col=mix(A,B,yk);
    float arm=smoothstep(.235,.24,ax);float band=step(.395,ax)*step(ax,.425);col=mix(col,mix(A,B,step(.41,ax)),arm);col=mix(col,C,band);
    if(p.z>0.&&ax<.0105&&p.y<1.53){col=B*.8;rg=.35;met=.3*step(.004,ax);bump=1.4;}
    float hem=smoothstep(.835,.832,p.y);col=mix(col,B,hem);
    seam=max(seam,smoothstep(.0035,.0,abs(p.y-1.335+0.-.05*ax))*(1.-arm));seam=max(seam,smoothstep(.003,0.,abs(ax-.237)));seam=max(seam,smoothstep(.003,0.,abs(p.y-.97))*step(ax,.13)*step(0.,p.z));
    float pk=step(.055,ax)*step(ax,.062)*step(.93,p.y)*step(p.y,1.05)*step(0.,p.z);col=mix(col,B,pk);
    if(p.z<0.&&ax<.028&&abs(p.y-1.375)<.007){col=C;}`,
  pants: `vec3 A=vec3(.060,.068,.062),B=vec3(.026,.029,.030);float ax=abs(p.x);col=A;
    float kn=smoothstep(.10,.095,abs(p.y-.50))*step(0.,p.z);col=mix(col,B,kn);seam=smoothstep(.003,0.,abs(abs(p.y-.50)-.0975))*step(0.,p.z);
    seam=max(seam,smoothstep(.003,0.,abs(p.z+.004))*step(.14,ax));float ck=step(.10,p.y)*step(p.y,.20);col=mix(col,B,ck);
    if(abs(p.z-.02)<.05&&ax>.17&&p.y>.66&&p.y<.80){col=mix(A*.85,B,smoothstep(.0,.004,abs(p.y-.795)-.003)*0.);seam=max(seam,smoothstep(.003,0.,abs(abs(p.y-.73)-.068)));}`,
  boot: `vec3 A=vec3(.045,.043,.040),B=vec3(.42,.38,.31);col=mix(B*.6,A,smoothstep(.040,.044,p.y));rg=.6;if(p.z>.03&&p.y>.07){float l=smoothstep(.35,.5,abs(fract(p.y*28.+abs(abs(p.x)-.185)*9.)-.5));col=mix(col,vec3(.5,.46,.40),l*step(abs(abs(p.x)-.185),.03));}bump=.9;`,
  glove: `col=vec3(.034,.036,.040);float u=(abs(p.x)-.555)*.66-(p.y-1.005)*.75;if(u<-.004){col=vec3(.80,.135,.022)*.85;}if(abs(u+.006)<.006){col=vec3(.015);}rg=.68;bump=1.1;float pl=smoothstep(.0,.01,-((abs(p.x)-.555)*.75+(p.y-1.005)*.66)-.012);col=mix(col,vec3(.12,.085,.055),pl*step(.0,u));`,
  skin: `float n1=fbm3(p*60.,3);col=mix(vec3(.60,.36,.26),vec3(.74,.46,.35),n1);col=mix(col,vec3(.70,.27,.20),smoothstep(.03,.0,length(p-vec3(0.,1.668,.13)))*.5);col=mix(col,vec3(.72,.33,.25),smoothstep(.05,.0,length(vec3(abs(p.x)-.05,p.y-1.665,p.z-.075)))*.35);rg=.46;bump=.12;`,
  gaiter: `col=vec3(.030,.038,.050);float k=smoothstep(.35,.5,abs(fract((p.y+p.x*.4*sign(p.x))*24.)-.5));col=mix(col,vec3(.40,.37,.31),k*step(p.y,1.60)*step(1.53,p.y)*.8);bump=1.2;rg=.9;`,
  helmet: `col=vec3(.80,.81,.79);float ax=abs(p.x);float v=smoothstep(.0,.0025,length(vec3(p.x,p.y-1.735,(p.z+.01)*.87)/vec3(.106,.116,.114))-.965);col=mix(vec3(.012),col,v);rg=mix(.9,.34,v);if(p.y<1.692){col=vec3(.020,.022,.025);rg=.85;}
    if(ax<.0085&&p.z<.09){col=vec3(.80,.135,.022);}if(p.z>.09&&p.y<1.777){col=vec3(.02);}bump=.05;`,
  strap: `col=vec3(.022,.026,.030);float s=step(abs(fract(p.y*30.)-.5),.16);col=mix(col,vec3(.80,.135,.022),s*.9);bump=1.3;`,
  frame: `col=vec3(.018,.020,.022);rg=.45;bump=.15;`,
  lens: `float t=dot(normalize(vViewPosition),normal);col=mix(vec3(.95,.30,.10),vec3(.20,.42,.95),smoothstep(.25,.95,t+(p.y-1.717)*5.));col=mix(col,vec3(.85,.62,.16),smoothstep(.7,.2,t));rg=.035;met=1.;bump=0.;`,
  pack: `col=vec3(.050,.066,.070);vec3 B=vec3(.018,.020,.022);if(p.z>-.12){col=B;}float zp=smoothstep(.0035,.0,abs(p.y-1.325-.02*cos(p.x*20.)));col=mix(col,B,zp);if(p.z<-.20){seam=smoothstep(.003,0.,abs(abs(p.x)-.088))+smoothstep(.003,0.,abs(p.y-1.215));if(abs(p.x)<.026&&abs(p.y-1.275)<.010){col=vec3(.80,.135,.022);}}
    if(p.z<-.255&&abs(p.x)<.05&&abs(p.y-1.16)<.004)col=vec3(.75,.72,.66);bump=1.1;`,
  bindings: `col=vec3(.026,.028,.030);rg=.42;bump=.25;if(p.y>.075&&p.z>.0){col=vec3(.045);bump=.9;rg=.7;}if(p.z<-.06&&p.y>.20)col=vec3(.80,.135,.022);if(p.y<.034&&abs(abs(p.x)-.265)<.03&&abs(p.z)<.03){met=.9;col=vec3(.6);rg=.3;}`,
  board: `float w=.125+.026*p.x*p.x/.38;float up=step(.0,vBn.y);float ax=abs(p.x);
    vec3 A=vec3(.018,.050,.075),B=vec3(.80,.135,.022),C=vec3(.84,.80,.70);
    float r=0.;for(int i=0;i<3;i++){float f=float(i);r=max(r,step(p.z*2.6-.10+f*.12,(vnoise(vec2(p.x*7.+f*9.,f),99.)-.5)*.34+(vnoise(vec2(p.x*19.+f*5.,f),99.)-.5)*.13+.10*sin(p.x*4.+f))*(f+1.));}
    vec3 top=r<.5?C:r<1.5?B:r<2.5?mix(A,vec3(.10,.30,.36),.7):A;vec3 base=mix(vec3(.02),B,step(.5,fract(p.x*1.2+p.z*2.6+.1)));
    col=up>.5?top:base;rg=up>.5?.30:.42;bump=.03;float ed=step(w-.0045,abs(p.z))*step(ax,.66);if(abs(vBn.y)<.7||ed*(1.-up)>.5){met=.95;col=vec3(.72,.74,.76);rg=.26;}
    float sc=smoothstep(.93,1.,vnoise(vec2(p.x*9.+p.z*70.,p.z*160.),977.));col=mix(col,col*1.35+.03,sc*.5);`,
};
const MAT = {
  jacket: { folds: 0.04, flap: 0.006, bump: 0.55, sheen: 0.25, sheenColor: 0xffb090, scale: 6, roughness: 0.62 }, pants: { folds: 0.045, flap: 0.004, bump: 0.6, scale: 6, roughness: 0.74 },
  boot: { scale: 9 }, glove: { scale: 11, folds: 0.02 }, skin: { sss: [0.46, 0.17, 0.09], thin: 0.5, scale: 12 }, gaiter: { folds: 0.03, scale: 14 }, helmet: { clearcoat: 0.6, scale: 9 },
  strap: { scale: 14 }, frame: { clearcoat: 0.3 }, lens: { clearcoat: 1, env: 1.5 }, pack: { folds: 0.04, scale: 8, roughness: 0.75 }, bindings: { scale: 9 }, board: { clearcoat: 0.75 },
};

let GEO = null; // built once, shared by every run
export function* buildRiderGeometry() {
  if (GEO) return;
  const out = {}; let n = 0;
  for (const [name, f, lo, hi, h, rig] of PARTS) {
    const m = mesh(f, lo, hi, h), g = new THREE.BufferGeometry(), c = m.P.length / 3;
    const si = new Uint16Array(c * 4), sw = new Float32Array(c * 4);
    for (let i = 0; i < c; i++) {
      const x = m.P[i * 3], y = m.P[i * 3 + 1], z = m.P[i * 3 + 2];
      if (typeof rig === 'string') { si[i * 4] = BONES.indexOf(rig === 'foot' ? (x > 0 ? 'foL' : 'foR') : rig === 'hand' ? (x > 0 ? 'haL' : 'haR') : rig); sw[i * 4] = 1; continue; }
      const w = rig.map((b) => { const [a, e, r] = SEG[b]; if ((b.endsWith('L') && x < -0.03) || (b.endsWith('R') && x > 0.03)) return [0, b]; return [1 / Math.pow(Math.max(0, cone(x, y, z, a, e, r, r)) + 0.014, 3.4), b]; }).sort((p, q) => q[0] - p[0]).slice(0, 4);
      const s = w.reduce((p, q) => p + q[0], 0);
      w.forEach(([v, b], k) => { si[i * 4 + k] = BONES.indexOf(b); sw[i * 4 + k] = v / s; });
    }
    g.setAttribute('position', new THREE.BufferAttribute(m.P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(m.N, 3));
    g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); g.setIndex(m.I);
    out[name] = g; yield ++n / (PARTS.length + 1);
  }
  const b = mesh(bindings, [-0.36, 0.0, -0.17], [0.36, 0.30, 0.19], 0.0062);
  out.bindings = new THREE.BufferGeometry(); out.bindings.setAttribute('position', new THREE.BufferAttribute(b.P, 3)); out.bindings.setAttribute('normal', new THREE.BufferAttribute(b.N, 3)); out.bindings.setIndex(b.I);
  out.board = boardGeometry();
  GEO = out; yield 1;
}

export const boardRise = (x) => { const a = Math.abs(x); return a > 0.58 ? 0.105 * Math.pow((a - 0.58) / 0.2, 1.9) : -0.003 * Math.cos((x / 0.58) * Math.PI); };
function boardGeometry() {
  const nx = 72, nz = 10, L = 0.78, T = 0.0105, P = [], I = [];
  const half = (x) => { const a = Math.abs(x), w = 0.125 + (0.026 * a * a) / 0.38; return a < 0.62 ? w : w * Math.sqrt(Math.max(0, 1 - Math.pow((a - 0.62) / 0.16, 2.3))); };
  const grid = (top) => {
    const o = P.length / 3;
    for (let i = 0; i <= nx; i++) { const u = (i / nx) * 2 - 1, x = Math.sign(u) * L * (1 - Math.pow(1 - Math.abs(u), 1.35)); for (let j = 0; j <= nz; j++) P.push(x, boardRise(x) + (top ? T : 0), ((j / nz) * 2 - 1) * half(x)); }
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const a = o + i * (nz + 1) + j, b = a + 1, c = a + nz + 1, d = c + 1; top ? I.push(a, b, c, b, d, c) : I.push(a, c, b, b, c, d); }
  };
  grid(true); grid(false);
  const wall = (s) => { const o = P.length / 3; for (let i = 0; i <= nx; i++) { const u = (i / nx) * 2 - 1, x = Math.sign(u) * L * (1 - Math.pow(1 - Math.abs(u), 1.35)); for (const t of [0, T]) P.push(x, boardRise(x) + t, s * half(x)); } for (let i = 0; i < nx; i++) { const a = o + i * 2; s > 0 ? I.push(a, a + 2, a + 1, a + 1, a + 2, a + 3) : I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } };
  wall(1); wall(-1);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals();
  return g;
}

const Y = V(0, 1, 0), X = V(1, 0, 0), Z = V(0, 0, 1);
const basis = (d, p) => { const a = d.clone().normalize(), b = p.clone().addScaledVector(a, -p.dot(a)).normalize(); return new THREE.Matrix4().makeBasis(a, b, V().crossVectors(a, b)); };
const LIMB = {}; // inverse bind bases per limb segment
for (const [n, a, b, p] of [['uaL', J.sh, J.el, -1], ['faL', J.el, J.wr, -1], ['uaR', mir(J.sh), mir(J.el), -1], ['faR', mir(J.el), mir(J.wr), -1], ['thL', J.hip, J.kn, 1], ['caL', J.kn, J.an, 1], ['thR', mir(J.hip), mir(J.kn), 1], ['caR', mir(J.kn), mir(J.an), 1]])
  LIMB[n] = { inv: basis(V(...b).sub(V(...a)), V(0, 0, p)).transpose(), len: V(...b).distanceTo(V(...a)) };

export class RiderView {
  constructor(U, tex) {
    this.root = new THREE.Group(); this.board = new THREE.Group(); this.root.add(this.board);
    this.bones = BONES.map(() => new THREE.Bone()); this.bones.forEach((b) => this.root.add(b));
    this.B = Object.fromEntries(BONES.map((n, i) => [n, this.bones[i]]));
    const inv = BONES.map((n) => new THREE.Matrix4().makeTranslation(-ORG[n][0], -ORG[n][1], -ORG[n][2]));
    this.skel = new THREE.Skeleton(this.bones, inv);
    this.head = [];
    for (const [name] of PARTS) {
      const m = new THREE.SkinnedMesh(GEO[name], gearMaterial(U, tex.cloth, PAINT[name], MAT[name]));
      m.bind(this.skel, new THREE.Matrix4()); m.frustumCulled = false; m.castShadow = m.receiveShadow = true; this.root.add(m);
      if (['skin', 'gaiter', 'helmet', 'strap', 'frame', 'lens'].includes(name)) this.head.push(m);
    }
    for (const name of ['board', 'bindings']) { const m = new THREE.Mesh(GEO[name], gearMaterial(U, tex.cloth, PAINT[name], MAT[name])); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; if (name === 'bindings') m.position.y = 0.0; this.board.add(m); }
    this.p = { crouch: 0.4, look: 1, twist: 0, lean: 0, air: 0, skid: 0, armL: V(), armR: V(), t: 0, grab: null, grabMix: 0, tuck: 0, flail: 0 };
    this.eye = V(); this.eyeQ = new THREE.Quaternion(); this.first = true; this.rootQ = new THREE.Quaternion(); this.headBob = V();
  }

  setPOV(on) { for (const m of this.head) m.material.userData.hide.value = on ? 1 : 0; }

  update(r, dt, pov) {
    const p = this.p, B = this.B, sw = r.sw ? -1 : 1, first = this.first; this.first = false;
    if (first) p.look = sw;
    p.t += dt;
    const air = r.mode === 'air', crash = r.mode === 'crash', E = (k, v, s) => { p[k] = first ? v : damp(p[k], v, s, dt); };
    const speed = r.speed;
    E('look', sw, 6); E('lean', r.lean, 9); E('air', air ? 1 : 0, 6); E('tuck', r.tuck, 5); E('flail', crash ? 1 : 0, 8);
    E('skid', r.brake * 1.05 * sw, 8);
    const flipTuck = air ? sat(Math.abs(r.flipV) / 5) : 0;
    E('crouch', clamp(0.30 + 0.34 * r.tuck + 0.45 * r.charge + 0.16 * Math.abs(r.lean) + 0.22 * r.brake + (air ? 0.12 + 0.42 * flipTuck : 0) + 0.52 * r.grabMix, 0, 1), 9);
    const cr = clamp(p.crouch + r.susp * 1.5, -0.12, 1.12);
    p.grab = r.grab || (r.grabMix > 0.05 ? p.grab : null); p.grabMix = r.grabMix;

    // Root frame: terrain normal, heading, whole-body inclination into the turn, then flips.
    const n = V(r.nx, r.ny, r.nz).normalize(), tilt = new THREE.Quaternion().setFromUnitVectors(Y, n);
    const lean = p.lean * p.look; // towards the toes; mirrored when riding switch
    const yaw = r.yaw + p.skid, incl = clamp(lean * Math.min(speed * 0.034, 0.80), -0.85, 0.85) + r.brake * -0.32 * 1;
    const q = this.rootQ.setFromAxisAngle(Y, yaw); q.premultiply(tilt);
    q.multiply(new THREE.Quaternion().setFromAxisAngle(X, incl)); // positive lean tips towards the toes (+Z), the rider's right
    // Flip about the takeoff's lateral axis, pivoting near the body's centre of mass.
    const pos = V(r.x, r.y, r.z);
    if (Math.abs(r.flip) > 1e-3) {
      const ax = V(Math.sin(r.flipDir), 0, Math.cos(r.flipDir)).negate(), f = new THREE.Quaternion().setFromAxisAngle(ax, r.flip);
      const piv = V(0, 0.85 * sat(Math.abs(wrapPi(r.flip)) * 1.2 + (crash ? 0 : 0)), 0).applyQuaternion(q);
      const c0 = pos.clone().add(piv); q.premultiply(f); pos.copy(c0).sub(piv.applyQuaternion(f));
      if (crash) pos.y += 0.25;
    }
    this.root.quaternion.copy(q); this.root.position.copy(pos);
    this.root.position.addScaledVector(n, Math.abs(incl) * 0.11 * (r.mode === 'ground' || r.mode === 'done' ? 1 : 0)); // stands on its edge

    // Board: extra edge angle on snow, tweaked by grabs in the air.
    const g = p.grab, gm = p.grabMix;
    const eg = clamp(lean * 0.30, -0.35, 0.35) - r.brake * 0.22;
    const lift = gm * 0.13 + p.air * 0.03;
    this.board.position.set(0, lift, g === 'method' ? -0.16 * gm : 0);
    this.board.rotation.set(eg + (g === 'method' ? 0.65 * gm : g === 'indy' ? -0.18 * gm : g === 'melon' ? 0.22 * gm : 0), 0, (g === 'nose' ? 0.30 : g === 'tail' ? -0.30 : 0) * gm + (air ? clamp(r.vy * 0.018, -0.12, 0.16) * sw * (1 - gm) : 0));
    this.board.updateMatrix();
    const bm = this.board.matrix, on = (x, y, z) => V(x, y, z).applyMatrix4(bm);

    // Pelvis and spine.
    const wob = Math.sin(p.t * 2.1) * 0.012 + Math.sin(p.t * 7.3) * 0.004 * sat(speed / 20);
    const hy = lerp(0.955, 0.50, cr), side = p.look;
    const hips = V(0.05 * side * p.tuck + wob * 0.6 + (g === 'nose' ? 0.10 : g === 'tail' ? -0.10 : 0) * gm, hy + lift * 0.3, -0.045 - 0.16 * cr - eg * 0.12);
    const rot = (pitch, yw, roll) => new THREE.Quaternion().setFromEuler(new THREE.Euler(pitch, yw, roll, 'YXZ'));
    const bend = 0.20 + 0.52 * cr + 0.22 * p.tuck + 0.25 * gm * (g === 'indy' || g === 'nose' || g === 'tail' ? 1 : g === 'melon' ? 0.6 : -0.6) - lean * 0.22;
    const tw = side * (0.42 + 0.30 * p.tuck) - r.yawRate * -0.10 + (air ? clamp(r.spinV * 0.10, -0.5, 0.5) : 0) - p.skid * 0.65;
    const qh = rot(bend * 0.42, tw * 0.22, 0), qs = qh.clone().multiply(rot(bend * 0.34, tw * 0.38, wob)), qc = qs.clone().multiply(rot(bend * 0.24, tw * 0.45, -wob + (g === 'indy' ? 0.35 : g === 'melon' ? -0.3 : 0) * gm * 0.7));
    const put = (name, P, Q) => { B[name].position.copy(P); B[name].quaternion.copy(Q); };
    const rel = (a, b, Q) => V(b[0] - a[0], b[1] - a[1], b[2] - a[2]).applyQuaternion(Q);
    const ps = hips.clone().add(rel(J.hips, J.spine, qh)), pc = ps.clone().add(rel(J.spine, J.chest, qs)), ph = pc.clone().add(rel(J.chest, J.head, qc));
    put('hips', hips, qh); put('spine', ps, qs); put('chest', pc, qc);

    // Head: eyes stay on the line of travel, and mostly level through a carve.
    const lookY = side * Math.PI / 2; // +X when regular, through +Z, to -X in switch
    const hq = new THREE.Quaternion().setFromAxisAngle(X, -incl * 0.55).multiply(new THREE.Quaternion().setFromAxisAngle(Y, lookY - p.skid - r.yawRate * -0.12 * 1)).multiply(new THREE.Quaternion().setFromAxisAngle(X, 0.10 + 0.05 * p.tuck));
    const hb = qc.clone().slerp(hq, 0.86); put('head', ph, hb);

    // Legs: ankles are locked to the bindings, knees bend over the toes.
    const limb = (up, lo, A, T, pole) => {
      const la = LIMB[up].len, lb = LIMB[lo].len, d = T.clone().sub(A); let l = d.length(); const mx = (la + lb) * 0.998;
      d.divideScalar(l || 1); if (l > mx) l = mx; l = Math.max(l, 0.12);
      const pl = pole.clone().addScaledVector(d, -pole.dot(d)).normalize(), c = clamp((la * la + l * l - lb * lb) / (2 * la * l), -1, 1), s = Math.sqrt(1 - c * c);
      const M = A.clone().addScaledVector(d, la * c).addScaledVector(pl, la * s), Eb = A.clone().addScaledVector(d, l);
      const set = (n, a, b) => put(n, a, new THREE.Quaternion().setFromRotationMatrix(basis(b.clone().sub(a), pl).multiply(LIMB[n].inv)));
      set(up, A, M); set(lo, M, Eb); return Eb;
    };
    const bq = this.board.quaternion;
    for (const [s, S] of [[1, 'L'], [-1, 'R']]) {
      const yawF = s > 0 ? 0.26 : -0.10, fq = bq.clone().multiply(new THREE.Quaternion().setFromAxisAngle(Y, yawF));
      const ank = on(s * 0.265, 0.032 + J.an[1], -0.012);
      const hp = hips.clone().add(rel(J.hips, s > 0 ? J.hip : mir(J.hip), qh));
      const e = limb('th' + S, 'ca' + S, hp, ank, V(s * (0.34 + 0.25 * cr), 0.12, 1).applyQuaternion(bq));
      put('fo' + S, e.distanceTo(ank) < 0.03 ? ank : e, fq);
    }

    // Arms: balance poses, blended to the board for grabs. Targets live in chest space.
    const sp = sat(speed / 26), sway = (k) => 0.03 * Math.sin(p.t * k) + 0.018 * Math.sin(p.t * k * 2.7 + 1);
    const flap = p.air * 0.10 * Math.sin(p.t * 5.2), up = p.air * 0.20 * (1 - flipTuck * 0.8) + clamp(r.susp, 0, 0.3) * 0.5;
    const front = V(0.46 + (pov ? 0.10 : 0) - 0.16 * p.tuck - 0.12 * flipTuck, -0.24 + up + sway(1.7) + 0.14 * Math.max(0, -p.lean) + flap + (pov ? 0.20 : 0), 0.24 + 0.12 * p.tuck + 0.10 * flipTuck);
    const back = V(-0.45 + (pov ? 0.30 : 0) + 0.20 * p.tuck + 0.16 * flipTuck, -0.22 + up * 1.15 + sway(1.3) + 0.12 * Math.max(0, p.lean) - flap, 0.16 + (pov ? 0.26 : 0) + 0.16 * p.tuck + 0.12 * flipTuck);
    if (side < 0) { const a = front.x, b = back.x; front.x = -b; back.x = -a; }
    if (p.flail > 0.02) { const f = p.flail; front.add(V(0.15 * Math.sin(p.t * 11), 0.35 * Math.sin(p.t * 9.1) + 0.2, 0.2 * Math.cos(p.t * 8)).multiplyScalar(f)); back.add(V(0.15 * Math.cos(p.t * 10), 0.35 * Math.cos(p.t * 8.3) + 0.2, 0.2 * Math.sin(p.t * 12)).multiplyScalar(f)); }
    p.armL.lerp(front, first ? 1 : 1 - Math.exp(-9 * dt)); p.armR.lerp(back, first ? 1 : 1 - Math.exp(-9 * dt));
    const chestT = (v) => v.clone().applyQuaternion(qc).add(pc);
    const TL = chestT(p.armL), TR = chestT(p.armR);
    const spot = g && { indy: [0, on(-0.04, 0.05, 0.15)], melon: [1, on(0.02, 0.05, -0.15)], method: [1, on(0.05, 0.05, -0.15)], nose: [1, on(0.70, 0.08, 0.06)], tail: [0, on(-0.70, 0.08, 0.06)] }[g];
    if (spot) (spot[0] ? TL : TR).lerp(spot[1], smooth(0, 1, gm));
    for (const [s, S, T] of [[1, 'L', TL], [-1, 'R', TR]]) {
      const A = pc.clone().add(rel(J.chest, s > 0 ? J.sh : mir(J.sh), qc));
      const e = limb('ua' + S, 'fa' + S, A, T, V(s * 0.75, -0.55, -0.75).applyQuaternion(qc));
      put('ha' + S, e, B['fa' + S].quaternion);
    }
    this.root.updateMatrixWorld(true);

    // Eyes, for the first-person camera: driven by the head bone, so every bump, carve and flip moves it.
    this.eye.set(0, 0.165, 0.085).applyQuaternion(hb).add(ph).applyMatrix4(this.root.matrixWorld);
    this.eyeQ.copy(q).multiply(hq).multiply(new THREE.Quaternion().setFromAxisAngle(Y, Math.PI));
    this.headPos = ph.clone().applyMatrix4(this.root.matrixWorld);
  }
}
