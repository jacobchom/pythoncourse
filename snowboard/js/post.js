// Frame pipeline: HDR scene (MSAA) -> ambient occlusion + volumetric light (half res) ->
// fog composite -> camera motion blur -> bloom -> tone map, colour grade, lens -> FXAA.
import * as THREE from '../vendor/three.module.min.js';
import { NOISE, Pass, rt } from './gfx.js';

const DEPTH = /* glsl */ `
uniform sampler2D tDepth;uniform mat4 iProj,iView;uniform vec3 eye;
vec3 viewPos(vec2 uv,float d){vec4 p=iProj*vec4(uv*2.-1.,d*2.-1.,1.);return p.xyz/p.w;}
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
`;

export class Post {
  constructor(renderer, q) {
    this.r = renderer; this.q = q;
    const I = () => new THREE.Matrix4();
    this.ao = new Pass(DEPTH + /* glsl */ `uniform vec2 px;uniform float frame;uniform mat4 proj;
      // always reconstruct at depth texel centres: anything else self-shadows flat snow at grazing angles
      vec2 sn(vec2 u){return (floor(u/px)+.5)*px;}
      void main(){vec2 vUv=sn(vUv);float d=texture2D(tDepth,vUv).r;if(d>=1.){gl_FragColor=vec4(1.,1.,0.,1.);return;}
       vec3 P=viewPos(vUv,d);
       vec2 o=px;vec3 l=viewPos(vUv-vec2(o.x,0.),texture2D(tDepth,vUv-vec2(o.x,0.)).r),r=viewPos(vUv+vec2(o.x,0.),texture2D(tDepth,vUv+vec2(o.x,0.)).r);
       vec3 b=viewPos(vUv-vec2(0.,o.y),texture2D(tDepth,vUv-vec2(0.,o.y)).r),t=viewPos(vUv+vec2(0.,o.y),texture2D(tDepth,vUv+vec2(0.,o.y)).r);
       vec3 dx=abs(l.z-P.z)<abs(r.z-P.z)?P-l:r-P,dy=abs(b.z-P.z)<abs(t.z-P.z)?P-b:t-P;vec3 N=normalize(cross(dx,dy));
       float z=-P.z;float occ=0.;float bias=.006+.0035*z/max(.15,dot(N,normalize(-P)));float a0=ign(gl_FragCoord.xy+frame*5.588)*6.2831853;
       // two radii: contact creases on the rider, and wide shade under trees and banks
       for(int k=0;k<2;k++){float R=k==0?.32:1.9;float sr=min(R*proj[1][1]*.5/z,.22);float s=0.;
        for(int i=0;i<${q.ao};i++){float f=(float(i)+.5)/${q.ao}.;float a=a0+float(i)*2.3999632+float(k)*1.3;vec2 u=vUv+vec2(cos(a)*proj[0][0]/proj[1][1],sin(a))*sr*sqrt(f);u=sn(u);
         vec3 v=viewPos(u,texture2D(tDepth,u).r)-P;float dd=dot(v,v);float c=max(0.,dot(N,v)-bias)/(sqrt(dd)+1e-4);s+=c*smoothstep(R*R*1.6,R*R*.1,dd);}
        occ+=s/${q.ao}.*(k==0?1.25:1.5);}
       float ao=clamp(1.-occ*1.15,0.,1.);ao=mix(ao,1.,smoothstep(120.,260.,z));
       gl_FragColor=vec4(ao,1.,z,1.);}`, { tDepth: null, iProj: I(), iView: I(), eye: new THREE.Vector3(), proj: I(), px: new THREE.Vector2(), frame: 0 });

    this.vol = new Pass(DEPTH + NOISE + /* glsl */ `
      #include <packing>
      uniform sampler2D tSh;uniform mat4 mSh;uniform vec3 sun;uniform vec2 sunUv;uniform float sunOn,mist,time,frame,base,hasSh,shafts;
      void main(){float d=texture2D(tDepth,vUv).r;vec3 P=viewPos(vUv,min(d,.99999));vec3 W=(iView*vec4(P,1.)).xyz;vec3 rd=W-eye;float L=length(rd);rd/=L;
       float mu=dot(rd,sun);float g=.62;float ph=(1.-g*g)/pow(1.+g*g-2.*g*mu,1.5)*.0796+.03;
       float D=min(L,95.);float st=D/${q.vol}.;float t=st*ign(gl_FragCoord.xy+frame*5.588);float T=1.,S=0.;
       for(int i=0;i<${q.vol};i++){vec3 p=eye+rd*t;float h=p.y-base;
         float n=vn3(p*vec3(.07,.11,.07)+vec3(time*.10,0.,time*.22))*.65+vn3(p*.23-vec3(0.,time*.10,0.))*.35;
         float den=mist*smoothstep(.22,.8,n)*1.9*exp(-max(h,0.)*.07);
         vec4 s=mSh*vec4(p,1.);float sh=1.;if(hasSh>.5&&s.x>0.&&s.x<1.&&s.y>0.&&s.y<1.&&s.z<1.)sh=step(s.z-.0015,unpackRGBAToDepth(texture2D(tSh,s.xy)));
         S+=T*den*st*sh;T*=exp(-den*st);t+=st;}
       // beyond the shadow map: shafts traced in screen space from the sun past the ridgelines
       float ray=0.;if(sunOn>.01){vec2 dl=(sunUv-vUv)/${q.rays}.;vec2 u=vUv+dl*ign(gl_FragCoord.xy+frame*3.1);float w=1.,ws=0.;for(int i=0;i<${q.rays};i++){float s=u.x<0.||u.x>1.||u.y<0.||u.y>1.?.35:step(.99999,texture2D(tDepth,u).r);ray+=s*w;ws+=w;w*=.965;u+=dl;}
         ray=ray/ws*pow(max(mu,0.),7.)*sunOn;}
       gl_FragColor=vec4(S*ph*shafts,ray*shafts,1.-T,-P.z);}`,
      { tDepth: null, iProj: I(), iView: I(), eye: new THREE.Vector3(), tSh: null, mSh: I(), sun: new THREE.Vector3(), sunUv: new THREE.Vector2(), sunOn: 0, mist: 0, time: 0, frame: 0, base: 0, hasSh: 0, shafts: 1 });

    // Depth-aware blur shared by both half-resolution buffers
    const blur = (get) => new Pass(`uniform sampler2D t;uniform vec2 px;void main(){vec4 c=texture2D(t,vUv);float z=${get('c')};vec4 s=vec4(0.);float w=0.;
      for(int y=-2;y<2;y++)for(int x=-2;x<2;x++){vec4 q=texture2D(t,vUv+(vec2(x,y)+.5)*px);float k=exp(-abs(${get('q')}-z)/(.04*z+.05));s+=q*k;w+=k;}
      gl_FragColor=w>1e-3?s/w:c;}`, { t: null, px: new THREE.Vector2() });
    this.aoBlur = blur((v) => v + '.z'); this.volBlur = blur((v) => v + '.w');

    this.comp = new Pass(DEPTH + /* glsl */ `uniform sampler2D t,tAO,tVol,tSky;uniform vec3 sunCol,sun;uniform float dens,fogH,base,aoOn,volOn;uniform vec3 dbg;
      void main(){vec4 c=texture2D(t,vUv);float d=texture2D(tDepth,vUv).r;vec3 P=viewPos(vUv,min(d,.999999));vec3 W=(iView*vec4(P,1.)).xyz;vec3 rd=W-eye;float L=length(rd);rd/=L;
       vec4 a=texture2D(tAO,vUv);vec4 v=texture2D(tVol,vUv);
       float ao=mix(1.,a.x,aoOn);float lum=dot(c.rgb,vec3(.2126,.7152,.0722));
       // occlusion bites ambient light hardest; sunlit snow keeps its brightness, and shade picks up blue
       ao=mix(ao,1.,smoothstep(.7,2.6,lum)*.55);c.rgb*=d<1.?pow(vec3(ao),vec3(1.12,1.,.88)):vec3(1.);
       if(d<1.){float k=1./fogH;float hy=rd.y*L*k;float f=abs(hy)>1e-3?(1.-exp(-hy))/hy:1.;float od=dens*L*f*exp(-(eye.y-base)*k*0.);float fg=1.-exp(-od);
         float az=atan(rd.x,-rd.z)/6.2831853+.5;vec3 hz=textureLod(tSky,vec2(az,.5+.035),4.5).rgb*.62+textureLod(tSky,vec2(az,.5+.12),5.).rgb*.38;
         float mu=max(dot(rd,sun),0.);hz+=sunCol*(.03*pow(mu,5.)+.07*pow(mu,40.));
         c.rgb=mix(c.rgb,hz,vec3(fg)*vec3(.94,.98,1.));}
       vec3 amb=textureLod(tSky,vec2(.5,.62),6.).rgb;
       c.rgb=c.rgb*(1.-v.z*volOn)+(sunCol*v.x*.42+amb*v.z*.42+sunCol*v.y*.032)*volOn;
       gl_FragColor=vec4(clamp(c.rgb,0.,80.),c.a);}`,
      { t: null, tAO: null, tVol: null, tSky: null, tDepth: null, iProj: I(), iView: I(), eye: new THREE.Vector3(), sun: new THREE.Vector3(), sunCol: new THREE.Vector3(), dens: 0, fogH: 100, base: 0, aoOn: 1, volOn: 1, dbg: new THREE.Vector3() });

    // Per-pixel camera velocity from depth reprojection. Alpha is 0 on the rider, who stays sharp.
    this.mb = new Pass(DEPTH + /* glsl */ `uniform sampler2D t;uniform mat4 prev;uniform float amt,frame;uniform vec2 res;
      void main(){vec4 c=texture2D(t,vUv);float d=texture2D(tDepth,vUv).r;vec3 P=viewPos(vUv,min(d,.99999));vec4 W=iView*vec4(P,1.);vec4 q=prev*W;vec2 pu=q.xy/q.w*.5+.5;
       vec2 v=(vUv-pu)*amt;float l=length(v*res);float mx=res.y*.055;if(l>mx)v*=mx/l;if(q.w<0.)v=vec2(0.);
       if(l<.75||c.a<.5){gl_FragColor=vec4(c.rgb,1.);return;}
       vec3 s=c.rgb;float w=1.;float j=ign(gl_FragCoord.xy+frame*5.588)-.5;
       for(int i=0;i<${q.mb};i++){float f=(float(i)+.5+j)/${q.mb}.-.5;vec2 u=vUv+v*f;vec4 k=texture2D(t,u);float m=step(.5,k.a)*step(0.,u.x)*step(u.x,1.);s+=min(k.rgb,vec3(12.))*m;w+=m;}
       gl_FragColor=vec4(s/w,1.);}`,
      { t: null, tDepth: null, iProj: I(), iView: I(), eye: new THREE.Vector3(), prev: I(), amt: 1, frame: 0, res: new THREE.Vector2() });

    this.down = new Pass(`uniform sampler2D t;uniform vec2 px;uniform float th;void main(){vec3 s=vec3(0.);float w=0.;
      for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec3 c=texture2D(t,vUv+vec2(x,y)*px*1.4).rgb;float k=(2.-abs(float(x)))*(2.-abs(float(y)));if(th>0.){float l=max(c.r,max(c.g,c.b));k/=1.+l*.6;c*=smoothstep(th*.6,th*2.2,l);}s+=c*k;w+=k;}
      gl_FragColor=vec4(s/w,1.);}`, { t: null, px: new THREE.Vector2(), th: 0 });
    this.up = new Pass(`uniform sampler2D t;uniform vec2 px;void main(){vec3 s=vec3(0.);for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++)s+=texture2D(t,vUv+vec2(x,y)*px).rgb*(2.-abs(float(x)))*(2.-abs(float(y)));gl_FragColor=vec4(s/16.*.82,1.);}`,
      { t: null, px: new THREE.Vector2() }, { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor });

    this.final = new Pass(NOISE + /* glsl */ `uniform sampler2D t,tB;uniform float expo,sat,con,time,pov,drops,aspect,flash,fade,speed,bloom;uniform vec3 lift,gain,gam,shC,hiC,sunCol;uniform vec2 sunUv;uniform float sunVis;
      vec3 aces(vec3 c){c=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777)*c;c=(c*(c+.0245786)-.000090537)/(c*(.983729*c+.4329510)+.238081);return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*c,0.,1.);}
      void main(){vec2 uv=vUv,c=uv-.5;float wet=0.;
       // meltwater beads on the goggle lens bend the view
       if(pov>.5&&drops>.01){for(int k=0;k<2;k++){float s=k==0?9.:19.;vec2 g=vec2(uv.x*aspect,uv.y)*s;vec2 id=floor(g),f=fract(g)-.5;vec2 h=h22(id+float(k)*31.);float r=.10+.20*h.x;vec2 o=(h22(id+7.)-.5)*.5;vec2 e=f-o;float m=smoothstep(r,r*.55,length(e))*step(1.-drops*.30,h.y);uv+=e*m*.030*(k==0?1.4:.8);wet+=m;}}
       float r2=dot(c,c);vec2 ca=c*r2*(.006+.010*speed);
       vec3 col=vec3(texture2D(t,uv-ca).r,texture2D(t,uv).g,texture2D(t,uv+ca).b);
       vec3 b=texture2D(tB,uv).rgb;col=mix(col,b,.055*bloom)+b*.028*bloom;
       if(pov>.5)col=mix(col,b*1.02,clamp(wet,0.,1.)*.05);
       // sun ghosts from the lens
       if(sunVis>.01){vec2 sd=.5-sunUv;for(int i=0;i<4;i++){float f=float(i);vec2 q=(uv-(sunUv+sd*(.62+.52*f)))*vec2(aspect,1.);float rr=.030+.030*mod(f*1.7,2.);float l=length(q);col+=sunCol*sunVis*.0065*smoothstep(rr,rr*.86,l)*(.35+.65*smoothstep(rr*.5,rr,l))*mix(vec3(1.,.55,.3),vec3(.35,.8,1.),fract(f*.37));}}
       col*=expo;
       col=aces(col*.92);
       col=pow(col,vec3(1./2.2));
       // grade: lift / gamma / gain, split tone, contrast, saturation
       col=pow(max(col*gain+lift*(1.-col),0.),1./gam);float l=dot(col,vec3(.2126,.7152,.0722));
       col*=mix(mix(vec3(1.),shC,.55),mix(vec3(1.),hiC,.55),smoothstep(.12,.88,l));
       l=dot(col,vec3(.2126,.7152,.0722));col=mix(vec3(l),col,sat);col=mix(col,smoothstep(0.,1.,col),(con-1.)*2.2);
       float vg=1.-r2*mix(.40,.70,speed);col*=vg;
       if(pov>.5){ // goggle frame, soft because it sits millimetres from the eye
         vec2 q=vec2(c.x*1.96,c.y*1.90);float nose=.10*smoothstep(.30,.0,abs(c.x))*smoothstep(0.,-.5,c.y);float e=pow(pow(abs(q.x),4.)+pow(abs(q.y)+nose,4.),.25);float m=smoothstep(.95,1.09,e);col=mix(col,vec3(.012,.013,.016)+.018*smoothstep(1.02,.93,e),m);col*=mix(vec3(1.),vec3(1.015,1.0,.985),1.-m);}
       col+=(h21(gl_FragCoord.xy+fract(time)*913.)-.5)*.022*(1.2-l);
       col=mix(col,vec3(.93,.96,1.),flash);col*=fade;
       gl_FragColor=vec4(col,dot(col,vec3(.299,.587,.114)));}`,
      { t: null, tB: null, expo: 1, sat: 1, con: 1, time: 0, pov: 0, drops: 0, aspect: 1, flash: 0, fade: 1, speed: 0, bloom: 1, lift: new THREE.Vector3(), gain: new THREE.Vector3(1, 1, 1), gam: new THREE.Vector3(1, 1, 1), shC: new THREE.Vector3(1, 1, 1), hiC: new THREE.Vector3(1, 1, 1), sunCol: new THREE.Vector3(), sunUv: new THREE.Vector2(), sunVis: 0 });

    this.fxaa = new Pass(`uniform sampler2D t;uniform vec2 px;void main(){float a=texture2D(t,vUv+vec2(-1.,-1.)*px).a,b=texture2D(t,vUv+vec2(1.,-1.)*px).a,c=texture2D(t,vUv+vec2(-1.,1.)*px).a,d=texture2D(t,vUv+vec2(1.,1.)*px).a;vec4 M=texture2D(t,vUv);float m=M.a;
      float lo=min(m,min(min(a,b),min(c,d))),hi=max(m,max(max(a,b),max(c,d)));if(hi-lo<max(.045,hi*.12)){gl_FragColor=vec4(M.rgb,1.);return;}
      vec2 D=vec2(-((a+b)-(c+d)),(a+c)-(b+d));float r=max((a+b+c+d)*.03,.0078);D=clamp(D/(min(abs(D.x),abs(D.y))+r),-8.,8.)*px;
      vec3 A=.5*(texture2D(t,vUv+D*(1./3.-.5)).rgb+texture2D(t,vUv+D*(2./3.-.5)).rgb),B=A*.5+.25*(texture2D(t,vUv-D*.5).rgb+texture2D(t,vUv+D*.5).rgb);float l=dot(B,vec3(.299,.587,.114));gl_FragColor=vec4(l<lo||l>hi?A:B,1.);}`, { t: null, px: new THREE.Vector2() });
    this.prevVP = new THREE.Matrix4(); this.frame = 0; this.cut = true;
  }

  resize(w, h) {
    this.w = w; this.h = h; this.free();
    const q = this.q, W = Math.ceil(w / 2), H = Math.ceil(h / 2);
    this.main = rt(w, h, { depthBuffer: true, samples: q.msaa, minFilter: THREE.LinearFilter });
    this.main.depthTexture = new THREE.DepthTexture(w, h, THREE.UnsignedIntType); this.main.depthTexture.minFilter = this.main.depthTexture.magFilter = THREE.NearestFilter;
    this.a = rt(w, h); this.b = rt(w, h); this.ldr = rt(w, h, { type: THREE.UnsignedByteType });
    this.h1 = rt(W, H); this.h2 = rt(W, H); this.v1 = rt(W, H); this.v2 = rt(W, H);
    this.mips = []; for (let i = 0, a = W, b = H; i < 6 && b > 6; i++, a >>= 1, b >>= 1) this.mips.push(rt(a, b));
    this.targets = [this.main, this.a, this.b, this.ldr, this.h1, this.h2, this.v1, this.v2, ...this.mips];
    this.cut = true;
  }
  free() { this.main?.depthTexture?.dispose(); this.targets?.forEach((t) => t.dispose()); this.targets = null; }

  setMap(map, sky, world) {
    const g = map.grade_, f = this.final.u, V = (u, a) => u.value.set(...a);
    V(f.lift, g.lift); V(f.gain, g.gain); V(f.gam, g.gamma); V(f.shC, g.shadows); V(f.hiC, g.highs); f.sat.value = g.sat; f.con.value = g.contrast; f.expo.value = map.exposure;
    this.world = world; this.sky = sky; this.map = map; this.cut = true;
    const c = this.comp.u; c.tSky.value = sky.target.texture; c.dens.value = map.fog.density; c.fogH.value = map.fog.height;
    c.sunCol.value.copy(world.U.uSunCol.value); c.sun.value.copy(world.sunDir); this.vol.u.sun.value.copy(world.sunDir); this.vol.u.mist.value = map.fog.mist; this.vol.u.shafts.value = map.fog.shafts; f.sunCol.value.copy(world.U.uSunCol.value);
  }

  render(cam, dt, o) {
    const r = this.r, w = this.world, { main } = this; this.frame = (this.frame + 1) % 64;
    r.setRenderTarget(main); r.clear(); r.render(w.scene, cam);
    const depth = main.depthTexture, W = this.w, H = this.h;
    const common = (p) => { p.u.tDepth.value = depth; p.u.iProj.value.copy(cam.projectionMatrixInverse); p.u.iView.value.copy(cam.matrixWorld); p.u.eye.value.copy(cam.position); if (p.u.frame) p.u.frame.value = this.frame; };
    [this.ao, this.vol, this.comp, this.mb].forEach(common);

    const hx = 1 / this.h1.width, hy = 1 / this.h1.height;
    if (o.ao) { this.ao.u.proj.value.copy(cam.projectionMatrix); this.ao.u.px.value.set(1 / W, 1 / H); this.ao.render(r, this.h1); this.aoBlur.u.t.value = this.h1.texture; this.aoBlur.u.px.value.set(hx, hy); this.aoBlur.render(r, this.h2); }
    const S = this._s || (this._s = new THREE.Vector4()); S.set(w.sunDir.x, w.sunDir.y, w.sunDir.z, 0).applyMatrix4(cam.matrixWorldInverse).applyMatrix4(cam.projectionMatrix);
    const front = S.w > 0.05, su = front ? S.x / S.w * 0.5 + 0.5 : 0, sv = front ? S.y / S.w * 0.5 + 0.5 : 0, edge = front ? Math.max(0, 1 - Math.max(Math.abs(su - 0.5), Math.abs(sv - 0.5)) * 0.75) : 0;
    if (o.vol) {
      const u = this.vol.u, sh = w.sun.shadow; u.tSh.value = sh.map?.texture || null; u.hasSh.value = sh.map ? 1 : 0; u.mSh.value.copy(sh.matrix); u.time.value = o.time; u.base.value = o.base; u.sunUv.value.set(su, sv); u.sunOn.value = edge;
      this.vol.render(r, this.v1); this.volBlur.u.t.value = this.v1.texture; this.volBlur.u.px.value.set(hx, hy); this.volBlur.render(r, this.v2);
    }
    const c = this.comp.u; c.t.value = main.texture; c.tAO.value = this.h2.texture; c.tVol.value = this.v2.texture; c.aoOn.value = o.ao ? 1 : 0; c.volOn.value = o.vol ? 1 : 0; c.base.value = o.base; this.comp.render(r, this.a);

    const vp = this._vp || (this._vp = new THREE.Matrix4()); vp.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
    if (this.cut) { this.prevVP.copy(vp); this.cut = false; }
    let src = this.a;
    if (o.blur > 0) { const u = this.mb.u; u.t.value = this.a.texture; u.prev.value.copy(this.prevVP); u.amt.value = o.blur * Math.min(1.5, 0.018 / Math.max(dt, 0.004)); u.res.value.set(W, H); this.mb.render(r, this.b); src = this.b; }
    this.prevVP.copy(vp);

    let t = src; this.mips.forEach((m, i) => { const u = this.down.u; u.t.value = t.texture; u.px.value.set(1 / t.width, 1 / t.height); u.th.value = i ? 0 : 1.0; this.down.render(r, m); t = m; });
    for (let i = this.mips.length - 1; i > 0; i--) { const u = this.up.u; u.t.value = this.mips[i].texture; u.px.value.set(1 / this.mips[i].width, 1 / this.mips[i].height); this.up.render(r, this.mips[i - 1]); }
    const f = this.final.u; f.t.value = src.texture; f.tB.value = this.mips[0].texture; f.time.value = o.time; f.pov.value = o.pov ? 1 : 0; f.drops.value = o.drops; f.aspect.value = W / H; f.flash.value = o.flash; f.fade.value = o.fade; f.speed.value = o.speed;
    f.sunUv.value.set(su, sv); f.sunVis.value = this.map.sky.night ? 0 : edge > 0.62 ? o.sunVis * Math.min(1, (edge - 0.62) * 6) : 0;
    this.final.render(r, this.ldr); this.fxaa.u.t.value = this.ldr.texture; this.fxaa.u.px.value.set(1 / W, 1 / H); this.fxaa.render(r, null);
  }
}
