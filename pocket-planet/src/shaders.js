// All the drawing recipes for the planet. Everything on screen is computed here; there are no image files.
const G = String.raw;

const COMMON = G`
uniform float uCrN,uTime,uT,uSea,uMolten,uGreen,uAmp,uCover,uCT,uNight,uFlash,uSpring;
uniform vec3 uSun,uSunL,uAtm,uFlashP,uGrassA,uGrassB,uSeaA,uSeaB;
uniform sampler3D uNoise,uCell;
uniform mat4 uShadowM;
uniform vec4 uCr[6];
uniform float uCrA[6];
float sat(float x){return clamp(x,0.,1.);}
float hash1(float n){return fract(sin(n)*43758.5453);}
float hash3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
vec3 lin(float r,float g,float b){return pow(vec3(r,g,b)/255.,vec3(2.2));}
vec3 rotY(vec3 p,float a){float c=cos(a),s=sin(a);return vec3(c*p.x+s*p.z,p.y,-s*p.x+c*p.z);}
// Bowl and rim left by meteors. xyz = slope, w = height.
vec4 craters(vec3 d){
  vec4 o=vec4(0.); if(uCrN<.5) return o;
  for(int i=0;i<6;i++){
    float r=uCr[i].w; if(r<=0.) continue;
    vec3 c=uCr[i].xyz; float x=distance(d,c)/r; if(x>2.4) continue;
    float k=r*.34*smoothstep(0.,.22,uCrA[i])*(1.-smoothstep(16.,26.,uCrA[i]));
    float e=(x-1.05)/.3, rim=.42*exp(-e*e), inb=step(x,1.);
    float h=inb*(x*x-1.)+rim, dh=inb*2.*x-rim*2.*e/.3;
    vec3 t=d-c; t-=d*dot(t,d); t/=max(length(t),1e-4);
    o.w+=k*h; o.xyz+=t*dh*k/r;
  }
  return o;
}
`;

const FRAG = G`
uniform highp sampler2DShadow uShadow;
float shadow(vec3 lp){
  vec4 s=uShadowM*vec4(lp,1.); vec3 q=s.xyz*.5+.5; q.z-=.0016;
  if(q.x<0.||q.y<0.||q.x>1.||q.y>1.) return 1.;
  const float o=.8/2048.;
  return .25*(texture(uShadow,q+vec3(-o,-o*.4,0.))+texture(uShadow,q+vec3(o*.4,-o,0.))+texture(uShadow,q+vec3(o,o*.4,0.))+texture(uShadow,q+vec3(-o*.4,o,0.)));
}
// How cloudy it is above a point (shared by the clouds and the shade they cast).
float cloudAt(vec3 p){
  vec3 q=rotY(p,uCT);
  float w=texture(uNoise,q*.33+.37).r, b=texture(uCell,q*.62+vec3(0.,uCT*.35,0.)).r;
  return smoothstep(1.-uCover,1.34-uCover,w*.62+b*.5);
}
float blast(vec3 d){
  float o=0.; if(uCrN<.5) return o;
  for(int i=0;i<6;i++){ if(uCr[i].w<=0.||uCrA[i]>2.2) continue;
    float w=(distance(d,uCr[i].xyz)-uCrA[i]*.75)/.045; o+=exp(-w*w)*exp(-uCrA[i]*2.1); }
  return o;
}
vec3 sunColor(vec3 up){ float s=dot(up,uSun); return mix(vec3(1.,.36,.12),vec3(1.,.93,.82),smoothstep(-.02,.38,s))*smoothstep(-.1,.16,s)*3.3; }
vec3 skyLight(vec3 N,vec3 up){
  float day=smoothstep(-.3,.45,dot(up,uSun));
  vec3 a=mix(vec3(.022,.034,.075),mix(vec3(.42,.52,.72),uAtm,.35)*.62,day);
  a+=vec3(1.,.25,.05)*uMolten*.10;
  return a*(.62+.38*dot(N,up));
}
vec3 lightUp(vec3 alb,vec3 N,vec3 up,float sh,vec3 wp){
  vec3 c=alb*(sunColor(up)*sat(dot(N,uSun))*sh+skyLight(N,up));
  // moonlight, so the dark side keeps its shape
  c+=alb*vec3(.13,.20,.42)*uNight*(1.-smoothstep(-.15,.15,dot(up,uSun)))*(.25+.95*sat(dot(N,normalize(vec3(.5,.62,.6)))))*.25;
  vec3 f=uFlashP-wp; float fd=dot(f,f);
  c+=alb*vec3(1.,.55,.22)*uFlash*sat(dot(N,normalize(f))*.7+.3)/(fd*26.+.25);
  return c;
}
// Air between the eye and the ground: strongest at the edge of the planet.
vec3 air(vec3 col,vec3 wp,vec3 up){
  vec3 V=normalize(cameraPosition-wp);
  float f=pow(1.-sat(dot(up,V)),3.);
  float s=dot(up,uSun), e=(s-.03)/.17;
  float day=smoothstep(-.22,.35,s);
  vec3 c=mix(uAtm,vec3(1.,.40,.14),exp(-e*e)*.72)*day*1.15+uAtm*.018;
  return mix(col,c,f*.82)+uAtm*day*.018;
}
`;

const SHELL_V = G`
varying vec3 vL,vW;
void main(){ vL=position; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`;

export const terrain = {
  v: COMMON + G`
attribute float aH; attribute vec3 aG;
varying vec3 vD,vN,vW,vL; varying float vH;
void main(){
  vec3 d=position; vec4 c=craters(d);
  float h=aH*uAmp+c.w; vH=h; vD=d;
  vec3 p=d*(1.+h); vL=p;
  vN=normalize(mat3(modelMatrix)*normalize(d-aG*uAmp-c.xyz));
  vec4 w=modelMatrix*vec4(p,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w;
}`,
  f: COMMON + FRAG + G`
varying vec3 vD,vN,vW,vL; varying float vH;
uniform mat4 modelMatrix;
void main(){
  vec3 d=normalize(vD), up=normalize(mat3(modelMatrix)*d);
  vec4 n1=texture(uNoise,d*1.13+.2), n2=texture(uNoise,d*4.7), n3=texture(uNoise,d*15.);
  vec3 dg=(n2.gba-.5)*.55+(n3.gba-.5)*.75; dg-=d*dot(dg,d);
  float slope0=1.-dot(normalize(vN),up);
  float rough=mix(1.,.35,uGreen*(1.-smoothstep(.02,.16,slope0)));
  vec3 N=normalize(normalize(vN)-mat3(modelMatrix)*dg*rough);
  float slope=1.-dot(N,up), h=vH+(n2.r-.5)*.008, lat=abs(d.y);
  float e=h-max(uSea,-.2);

  // Bare rock
  vec3 rock=mix(lin(74.,64.,60.),lin(140.,122.,106.),n2.r); rock=mix(rock,lin(160.,96.,66.),smoothstep(.55,.75,n1.r)*.55);
  rock*=.75+.5*n3.r;
  vec3 basalt=mix(lin(30.,27.,30.),lin(74.,66.,66.),n3.r);
  vec3 col=mix(basalt,rock,smoothstep(.7,1.7,uT));

  // Living ground: spreads outward in patches as uGreen rises
  float wet=n1.r+(n2.r-.5)*.3;
  float spread=smoothstep(0.,.22,uGreen*1.25-(1.-n1.r)*.55-smoothstep(.02,.09,h)*.45-(n2.r-.5)*.25);
  vec3 grass=mix(uGrassA,uGrassB,smoothstep(.34,.64,wet)); grass*=.78+.45*n3.r;
  vec3 dry=mix(lin(214.,178.,106.),lin(186.,142.,84.),n2.r);
  float desert=smoothstep(.55,.68,texture(uNoise,d*.8+.61).r)*(1.-smoothstep(.28,.5,lat));
  vec3 living=mix(grass,dry,desert*.85);
  living=mix(living,living*.72,smoothstep(2.3,3.,uT)*(1.-desert)*.7);
  float steep=smoothstep(.10,.30,slope+smoothstep(.045,.085,h)*.16);
  col=mix(col,living,spread*(1.-steep));
  // Beaches
  float beach=(1.-smoothstep(.0035,.0085,e))*smoothstep(1.35,1.9,uT);
  col=mix(col,mix(lin(236.,214.,160.),lin(214.,184.,126.),n3.r),beach*(1.-steep));
  col=mix(col,lin(60.,86.,80.),smoothstep(0.,-.03,e)*smoothstep(.6,1.,uT));
  // Snow on peaks and poles
  float cold=smoothstep(.74,.93,lat+(n2.r-.5)*.16);
  float snow=max(smoothstep(.056,.074,h+(n3.r-.5)*.02)*(1.-smoothstep(.2,.42,slope)),cold*step(-.002,e))*smoothstep(1.2,2.,uT);
  col=mix(col,lin(240.,246.,255.),snow);

  // Scorched ground around craters
  float hot=0.;
  for(int i=0;i<6;i++){ float r=uCr[i].w; if(r<=0.) continue; float x=distance(d,uCr[i].xyz)/r; if(x>3.) continue;
    float a=uCrA[i], heal=1.-smoothstep(15.,25.,a);
    col=mix(col,lin(34.,26.,24.),smoothstep(2.1+n2.r,.8,x)*heal*.92*smoothstep(0.,.1,a));
    hot+=smoothstep(1.05,.1,x+(n3.r-.5)*.7)*exp(-a*.32)*smoothstep(0.,.08,a); }

  float sh=shadow(vL)*(1.-.62*cloudAt(d*1.13+uSunL*.06));
  vec3 c=lightUp(col,N,up,sh,vW);
  // Snow and wet sparkle
  vec3 V=normalize(cameraPosition-vW), H=normalize(V+uSun);
  c+=sunColor(up)*sh*pow(sat(dot(N,H)),28.)*(.05+snow*.12);

  // Lava: glowing cracks between plates, pools in the lowlands
  if(uMolten>.001||hot>.001){
    vec3 q=d+(n1.gba-.5)*.16+(n2.gba-.5)*.035;
    float k1=texture(uCell,q*.47+.1).b, k2=texture(uCell,q*1.21+vec3(0.,0.,uTime*.0012)).b;
    float flow=texture(uNoise,d*2.3+vec3(uTime*.012,uTime*.009,0.)).r;
    float wdt=uMolten;
    float cr=smoothstep(.17*wdt+.001,.0,k1)*1.05+smoothstep(.10*wdt+.001,0.,k2)*(.25+.55*smoothstep(.45,.65,n1.r));
    float pool=smoothstep(-.022,-.040,vH+(1.-uMolten)*.09+(flow-.5)*.03);
    float heat=sat(cr*.85+pool*.8)*(.45+.9*flow)*uMolten;
    heat=max(heat,sat(hot)*(.7+.5*flow));
    vec3 em=vec3(1.,.10,.008)*smoothstep(.03,.5,heat)*1.5+vec3(1.,.36,.04)*smoothstep(.38,.85,heat)*2.2+vec3(1.,.72,.3)*smoothstep(.8,1.2,heat)*2.4;
    em+=vec3(1.,.12,.01)*uMolten*(smoothstep(.45,.0,k1)*.10+smoothstep(.0,-.04,vH)*.05);
    c=c*(1.-.75*sat(heat))+em;
  }
  c+=vec3(1.,.72,.4)*blast(d)*1.6;
  gl_FragColor=vec4(air(c,vW,up),1.);
}`,
};

export const ocean = {
  v: COMMON + G`
attribute float aH;
varying vec3 vD,vW,vL; varying float vH;
void main(){ vec3 d=position; vH=aH*uAmp+craters(d).w; vD=d; vec3 p=d*(1.+uSea); vL=p;
  vec4 w=modelMatrix*vec4(p,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
  f: COMMON + FRAG + G`
varying vec3 vD,vW,vL; varying float vH;
uniform mat4 modelMatrix;
void main(){
  vec3 d=normalize(vD), up=normalize(mat3(modelMatrix)*d);
  float t=uTime;
  vec4 a=texture(uNoise,d*5.+vec3(t*.018,0.,t*.011)), b=texture(uNoise,d*13.-vec3(0.,t*.03,t*.02)), c0=texture(uNoise,d*1.7+vec3(t*.004));
  float depth=uSea-vH; if(depth<-.004) discard;
  vec3 g=(a.gba-.5)*.16+(b.gba-.5)*.15;
  float ring=0.;
  for(int i=0;i<6;i++){ if(uCr[i].w<=0.||uCrA[i]>7.) continue; vec3 v=d-uCr[i].xyz; float x=length(v),f=uCrA[i]*.13;
    float ev=(x-f)/.05, env=exp(-ev*ev)*exp(-uCrA[i]*.55); g+=v/max(x,1e-3)*sin((x-f)*150.)*env*.55; ring+=env*smoothstep(.2,1.,sin((x-f)*150.)); }
  g-=d*dot(g,d);
  vec3 N=normalize(up-mat3(modelMatrix)*g), V=normalize(cameraPosition-vW);
  float sh=shadow(vL)*(1.-.55*cloudAt(d*1.13+uSunL*.06));
  float k=exp(-max(depth,0.)*95.);
  vec3 deep=mix(uSeaA,uSeaA*.62,smoothstep(.35,.7,c0.r));
  vec3 alb=mix(deep,uSeaB,k);
  vec3 c=lightUp(alb,N,up,sh,vW);
  float fr=.03+.97*pow(1.-sat(dot(N,V)),5.);
  float day=smoothstep(-.2,.4,dot(up,uSun));
  c=mix(c,mix(uAtm,vec3(.8,.9,1.),.4)*day*.9,fr*.7);
  vec3 H=normalize(V+uSun); float nh=sat(dot(N,H));
  c+=sunColor(up)*sh*(pow(nh,520.)*2.6+pow(nh,70.)*.13);
  c+=vec3(.30,.42,.75)*uNight*(1.-day)*pow(sat(dot(N,normalize(V+vec3(.5,.62,.6)))),90.)*.55;
  // Surf along the shore, breathing in and out
  float wv=.5+.5*sin(depth*900.-t*1.3+a.r*9.);
  float foam=smoothstep(.0045,.0,depth+(b.r-.5)*.006)*.8+smoothstep(.013,.004,depth)*smoothstep(.72,1.,wv)*.5;
  foam=max(foam*smoothstep(1.3,2.,uT)+foam*.35,ring*.8);
  c=mix(c,lightUp(vec3(.86,.93,.96),up,up,sh,vW),sat(foam));
  // Sea ice
  float ice=smoothstep(.86,.93,abs(d.y)+(a.r-.5)*.2+(b.r-.5)*.08)*smoothstep(1.4,2.,uT);
  c=mix(c,lightUp(vec3(.84,.92,.98),up,up,sh,vW),ice*.92);
  c+=vec3(1.,.8,.5)*blast(d)*1.2;
  float al=max(smoothstep(-.001,.005,depth)*mix(.97,.62,k),sat(foam+ice)*step(0.,depth));
  gl_FragColor=vec4(air(c,vW,up),al);
}`,
};

// Everything that stands on the ground or moves about: trees, animals, houses, towers, boats, satellites.
export const thing = {
  v: COMMON + G`
attribute vec3 aCol; attribute vec3 aAnim; attribute vec4 iLife; attribute vec3 iCol;
varying vec3 vN,vW,vL,vC,vP,vPN,vUp; varying float vE,vR; varying vec3 vS;
float grow(){
  float a=sat((uT-iLife.x)/.32), b=1.-sat((uT-iLife.y)/.25);
  float s=a*a*(3.-2.*a); s+=sin(a*3.14159)*.18*a; return s*b*b*(3.-2.*b);
}
void main(){
  vec3 base=instanceMatrix[3].xyz, up=normalize(base);
  float s=grow(); vec3 push=vec3(0.);
#ifndef FREE
#ifndef SHADE
  vec3 cw=normalize(mat3(modelMatrix)*up); if(dot(cw,normalize(cameraPosition))<-.12) s=0.;
#endif
  if(s<.004){ gl_Position=vec4(2.,2.,2.,1.); return; }
  if(uCrN>.5) for(int i=0;i<6;i++){ float r=uCr[i].w; if(r<=0.) continue; vec3 v=up-uCr[i].xyz; float x=length(v),a=uCrA[i];
    if(x<r*1.75) s*=1.-smoothstep(.0,.12,a)*(1.-smoothstep(17.+iLife.z*7.,20.+iLife.z*7.,a));
    float w=(x-a*.75)/.12; push+=v/max(x,1e-3)*exp(-w*w)*exp(-a*1.6)*.9; }
#endif
  vec3 p=position; vP=p; vPN=normal; vE=aAnim.z; vR=iLife.z;
  vS=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
#ifdef LEGS
  if(aAnim.x>.5){ float ph=uTime*5.*iLife.w+iLife.z*20.+aAnim.x*3.14159*(aAnim.x>2.5?1.5:1.); float an=sin(ph)*.42; vec3 q=p-vec3(0.,.55,0.); q.xz=q.xz; float cx=aAnim.y; q.x-=cx; q=vec3(q.x*cos(an)-q.y*sin(an),q.x*sin(an)+q.y*cos(an),q.z); p=q+vec3(cx,.55,0.); }
  else { float nk=smoothstep(.35,1.3,p.x); p.z+=sin(uTime*.9+iLife.z*30.)*.16*nk*nk; p.y+=sin(uTime*1.3+iLife.z*12.)*.05*nk; float tl=smoothstep(-.4,-1.5,p.x); p.z+=sin(uTime*2.+iLife.z*9.)*.22*tl; }
#endif
#ifdef WINGS
  p.y+=abs(p.z)*sin(uTime*7.+iLife.z*25.)*.75*step(.09,abs(p.z));
#endif
#ifdef SPIN
  if(aAnim.x>.5){ float an=uTime*1.1+iLife.z*9.; vec3 q=p-vec3(0.,aAnim.y,0.); p=vec3(q.x*cos(an)-q.y*sin(an),q.x*sin(an)+q.y*cos(an)+aAnim.y,q.z); }
#endif
  p*=s;
  vec4 q=instanceMatrix*vec4(p,1.);
#ifdef SWAY
  float wv=sin(uTime*1.4+dot(base,vec3(9.,7.,11.)))*.07; vec3 tg=normalize(cross(up,vec3(.2,1.,.1)));
  q.xyz+=(tg*wv+push*1.4)*p.y*vS.y;
#else
  q.xyz+=push*p.y*vS.y*.25;
#endif
  vC=aCol*iCol; vL=q.xyz;
  vec3 n=mat3(instanceMatrix)*(normal/(vS*vS)); vN=normalize(mat3(modelMatrix)*n);
  vUp=normalize(mat3(modelMatrix)*up);
  vec4 w=modelMatrix*vec4(q.xyz,1.); vW=w.xyz;
  gl_Position=projectionMatrix*viewMatrix*w;
  if(s<.004) gl_Position=vec4(2.,2.,2.,1.);
}`,
  f: COMMON + FRAG + G`
varying vec3 vN,vW,vL,vC,vP,vPN,vUp; varying float vE,vR; varying vec3 vS;
void main(){
  vec3 N=normalize(vN), up=normalize(vUp), c=vC; vec3 em=vec3(0.);
  float ao=1.;
#ifdef SWAY
  N=normalize(mix(N,up,.3)); ao=mix(.42,1.12,sat(vP.y*1.1));
#endif
#ifdef TOWER
  if(abs(vPN.y)<.5){
    vec2 uv=vec2(abs(vPN.x)>.5?vP.z*vS.z:vP.x*vS.x,vP.y*vS.y)/vec2(.0040,.0056);
    vec2 id=floor(uv),f=fract(uv); float m=step(.2,f.x)*step(.22,f.y);
    float r=hash1(dot(id,vec2(12.98,78.23))+vR*331.+floor(vPN.x*2.+vPN.z*5.)*17.);
    float fw=smoothstep(.35,1.1,max(fwidth(uv.x),fwidth(uv.y)));
    float own=.35+1.1*fract(vR*91.7); float lit=mix(m*step(.58,r)*(.35+r),.13,fw)*own;
    c=mix(c,c*.35+vec3(.04,.07,.1),mix(m,.6,fw)*.75);
    vec3 wc=mix(vec3(1.,.62,.26),vec3(.72,.86,1.),step(.82,fract(r*7.3+vR)));
    em=wc*lit*uNight*2.1; em+=vec3(1.,.42,.10)*uNight*.32*exp(-vP.y*vS.y/.012); ao=mix(.6,1.,sat(vP.y*3.));
  }
#endif
#ifdef FREE
  float sh=1.;
#else
  float sh=shadow(vL+normalize(vL)*.002)*(1.-.5*cloudAt(normalize(vL)*1.13+uSunL*.06));
#endif
  vec3 o=lightUp(c*ao,N,up,sh,vW);
#ifdef FREE
  o=c*(vec3(1.,.95,.86)*3.*sat(dot(N,uSun))+.16);
#endif
  float blink=vE>1.5?step(.6,fract(uTime*.8+vR*7.)):1.;
  if(vE>.01) em+=vC*vE*blink*(vE>1.5?4.:mix(.15,2.4,uNight));
  o+=em;
#ifndef FREE
  o=air(o,vW,up);
#endif
  gl_FragColor=vec4(o,1.);
}`,
};

export const depthF = G`void main(){gl_FragColor=vec4(1.);}`;

// Farmland that turns into streets
export const town = {
  v: COMMON + G`
attribute vec3 aUV; attribute float aId;
varying vec3 vL,vW,vD; varying vec3 vUV; varying float vId;
void main(){ vUV=aUV; vId=aId; vD=normalize(position); vec3 p=position+vD*craters(vD).w; vL=p; vec4 w=modelMatrix*vec4(p,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
  f: COMMON + FRAG + G`
varying vec3 vL,vW,vD; varying vec3 vUV; varying float vId;
uniform mat4 modelMatrix;
void main(){
  vec3 d=normalize(vD), up=normalize(mat3(modelMatrix)*d);
  float n=texture(uNoise,d*6.).r, rr=length(vUV.xy)/vUV.z; // 0 centre .. 1 edge
  float a=vId*2.4; vec2 u=mat2(cos(a),-sin(a),sin(a),cos(a))*vUV.xy;
  // fields
  vec2 fu=u/vec2(.036,.026); fu.x+=floor(fu.y)*.37; vec2 fi=floor(fu),ff=fract(fu); float r=hash1(dot(fi,vec2(3.1,17.7))+vId);
  vec3 fc=r<.3?lin(226.,184.,78.):r<.5?lin(150.,176.,64.):r<.72?lin(92.,142.,58.):r<.86?lin(150.,108.,66.):lin(206.,206.,110.);
  float row=sin((r<.5?u.x:u.y)*1700.); fc*=1.+.14*row*(1.-smoothstep(.6,2.2,fwidth(u.x)*1700.));
  float hedge=1.-smoothstep(.03,.10,min(min(ff.x,1.-ff.x),min(ff.y,1.-ff.y))); fc=mix(fc,lin(52.,84.,40.),hedge*.8);
  float fa=smoothstep(3.35,4.,uT+ (1.-rr)*.35-.25)*step(rr+ (hash1(dot(fi,vec2(7.7,3.3))+vId)-.5)*.6,.86);
  fa*=1.-smoothstep(4.35,4.8,uT-rr*.25);
  // streets
  vec2 g=vUV.xy/.027; vec2 gf=abs(fract(g)-.5); float rd=.5-max(gf.x,gf.y); // blocks centred on whole numbers + .5
  vec2 gd=min(fract(g),1.-fract(g)); vec2 gi=floor(g+.5); float mx=step(mod(gi.x+floor(vId*3.),3.),.5), my=step(mod(gi.y+floor(vId*5.),4.),.5);
  float ave=max(mx*(1.-smoothstep(.13,.19,gd.x)),my*(1.-smoothstep(.13,.19,gd.y))); float road=max(1.-smoothstep(.09,.13,min(gd.x,gd.y)),ave);
  float ca=smoothstep(4.3,4.85,uT+(1.-rr)*.35-.2)*smoothstep(1.,.72,rr+(n-.5)*.7);
  vec3 cc=mix(lin(124.,126.,128.),lin(54.,57.,64.),road); cc=mix(cc,lin(96.,130.,70.),step(.86,hash1(dot(floor(g),vec2(5.3,9.1))+vId))*(1.-road));
  float alpha=max(fa,ca); vec3 alb=mix(fc,cc,ca/max(alpha,1e-3)*ca);
  for(int i=0;i<6;i++){ float q=uCr[i].w; if(q<=0.) continue; alpha*=1.-smoothstep(2.,1.2,distance(d,uCr[i].xyz)/q)*(1.-smoothstep(15.,25.,uCrA[i])); }
  if(alpha<.01) discard;
  float sh=shadow(vL)*(1.-.5*cloudAt(d*1.13+uSunL*.06));
  vec3 c=lightUp(alb,up,up,sh,vW);
  // lamps and moving cars at night
  float al=gd.x<gd.y?vUV.y:vUV.x, dir=(gd.x<gd.y?floor(g.x+.5):floor(g.y+.5));
  float car=step(.80,fract(al*16.+uTime*(mod(dir,2.)<.5?.22:-.22)+hash1(dir)*7.));
  vec3 night=vec3(1.,.40,.09)*(road*(.13+.95*ave)+.035+.10*exp(-rr*rr*5.))*(1.35-rr*.8)+ave*car*(mod(dir,2.)<.5?vec3(2.4,2.1,1.6):vec3(2.4,.25,.1))*.8;
  c+=night*uNight*ca*1.25;
  c+=vec3(1.,.72,.4)*blast(d)*1.6;
  gl_FragColor=vec4(air(c,vW,up),alpha);
}`,
};

export const road = {
  v: COMMON + G`
attribute vec3 aUV; varying vec3 vL,vW,vUV;
void main(){ vUV=aUV; vec3 d=normalize(position); vec3 p=position+d*craters(d).w; vL=p; vec4 w=modelMatrix*vec4(p,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
  f: COMMON + FRAG + G`
varying vec3 vL,vW,vUV; uniform mat4 modelMatrix;
void main(){
  vec3 up=normalize(mat3(modelMatrix)*vL);
  float a=vUV.z*smoothstep(3.7,4.2,uT)*(1.-smoothstep(.75,1.,abs(vUV.x))); vec3 rd=normalize(vL);
  for(int i=0;i<6;i++) if(uCr[i].w>0.) a*=1.-smoothstep(1.7,1.2,distance(rd,uCr[i].xyz)/uCr[i].w)*(1.-smoothstep(15.,25.,uCrA[i])); if(a<.01) discard;
  float city=smoothstep(4.4,5.,uT);
  vec3 c=lightUp(mix(lin(190.,158.,108.),lin(70.,72.,78.),city),up,up,shadow(vL),vW);
  float s=vUV.x>0.?1.:-1.; float car=smoothstep(.72,.8,fract(vUV.y*26.*1.-uTime*.35*s+s*.3));
  c+=uNight*city*(vec3(1.,.48,.14)*.8+car*(s>0.?vec3(2.6,2.2,1.6):vec3(2.6,.3,.12)));
  gl_FragColor=vec4(air(c,vW,up),a);
}`,
};

export const clouds = {
  v: SHELL_V,
  f: COMMON + FRAG + G`
varying vec3 vL,vW; uniform vec3 uCamL; uniform float uFade,uSteps;
const float C0=1.105,C1=1.185;
float dens(vec3 p,float r){
  float k=(r-C0)/(C1-C0); if(k<0.||k>1.) return 0.;
  float d=cloudAt(p);
  if(d<.01) return 0.;
  float det=texture(uCell,rotY(p,uCT)*2.3).g, fine=texture(uCell,rotY(p,uCT)*5.1).g;
  d*=smoothstep(0.,.16,k)*(1.-smoothstep(.25+.7*d,.45+.75*d,k));
  return sat(d*1.25-(1.-det)*.55-(1.-fine)*.2);
}
void main(){
  vec3 ro=uCamL, rd=normalize(vL-ro);
  float b=dot(ro,rd), c1=dot(ro,ro)-C1*C1, c0=dot(ro,ro)-C0*C0, h1=b*b-c1; if(h1<0.) discard;
  float t0=max(-b-sqrt(h1),0.), h0=b*b-c0, t1=h0>0.?-b-sqrt(h0):-b+sqrt(h1);
  if(h0<=0.) t1=min(t1,t0+.62);
  float dt=(t1-t0)/uSteps;
  float j=.25+.5*fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  float T=1.; vec3 L=vec3(0.); vec3 up0=normalize(ro+rd*t0);
  float rc=sqrt(max(dot(ro,ro)-b*b,0.)), edge=1.-smoothstep(.99,1.095,rc); if(edge<.01) discard;
  float hole=0.; for(int i=0;i<6;i++){ if(uCr[i].w<=0.) continue; float a=uCrA[i]; hole=max(hole,smoothstep(.16+min(a,1.2)*.22,.02+min(a,1.2)*.12,distance(up0,uCr[i].xyz))*(1.-smoothstep(4.,12.,a))); }
  if(hole>.98) discard;
  for(int i=0;i<12;i++){ if(float(i)>=uSteps) break;
    vec3 p=ro+rd*(t0+dt*(float(i)+j)); float r=length(p), d=dens(p,r)*(1.-hole);
    if(d>.004){
      vec3 u=p/r; float s=dot(u,uSunL);
      vec3 pl=p+uSunL*.028; float ds=dens(pl,length(pl)), k=(r-C0)/(C1-C0);
      float li=exp(-ds*2.4)*(.55+.45*k);
      vec3 sc=mix(vec3(1.,.38,.15),vec3(1.,.95,.88),smoothstep(-.05,.34,s))*smoothstep(-.18,.12,s)*2.5;
      float phase=.85+.9*pow(sat(dot(rd,uSunL)),6.);
      vec3 amb=mix(vec3(.018,.026,.055),vec3(.40,.50,.66)*.75,smoothstep(-.25,.4,s));
      vec3 col=(sc*li*phase+amb)*mix(vec3(1.),vec3(.30,.20,.18),uMolten)*mix(1.,.72,smoothstep(1.6,.9,uT)*(1.-uMolten));
      col+=vec3(1.,.22,.04)*uMolten*(1.-k)*.75+vec3(1.,.5,.18)*uNight*(1.-k)*.03;
      float a=1.-exp(-d*dt*62.);
      L+=T*a*col; T*=1.-a; if(T<.02) break;
    }
  }
  float a=(1.-T)*uFade*edge;
  if(a<.004) discard;
  vec3 col=L/max(1.-T,1e-3);
  vec3 up=normalize(vW); 
  gl_FragColor=vec4(mix(col,air(col,vW,up),.55),a);
}`,
};

export const atmosphere = {
  v: SHELL_V,
  f: COMMON + G`
varying vec3 vL,vW; uniform float uPS;
void main(){
  vec3 ro=cameraPosition, rd=normalize(vW-ro); float b=dot(ro,rd);
  vec3 cp=ro-rd*b; float r=length(cp)/max(uPS,.001); vec3 u=normalize(cp);
  float x=max(r-1.,0.); float dn=exp(-x*17.)*.95+exp(-x*6.)*.16; dn*=smoothstep(.42,.12,x);
  float s=dot(u,uSun), day=smoothstep(-.45,.45,s);
  float fwd=pow(sat(dot(rd,uSun)),5.);
  float e=(s-.0)/.3; vec3 c=mix(uAtm,vec3(1.,.42,.16),exp(-e*e)*.55);
  vec3 o=c*dn*(day*1.05+fwd*1.5+.035);
  o+=vec3(1.,.2,.03)*uMolten*dn*.35;
  gl_FragColor=vec4(o,1.);
}`,
};

export const moon = {
  v: G`varying vec3 vL,vN; void main(){ vL=position; vN=normalize(mat3(modelMatrix)*normal); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  f: COMMON + G`
varying vec3 vL,vN;
void main(){ vec3 d=normalize(vL); vec4 n=texture(uNoise,d*.9), m=texture(uNoise,d*3.1); float k=texture(uCell,d*1.1).r, k2=texture(uCell,d*2.7).g;
  vec3 N=normalize(normalize(vN)-(m.gba-.5)*.5-(n.gba-.5)*.5);
  vec3 a=mix(vec3(.16,.16,.18),vec3(.50,.48,.46),smoothstep(.35,.62,n.r))*(.7+.5*k2)*(.75+.4*k);
  gl_FragColor=vec4(a*(vec3(1.,.96,.9)*3.*sat(dot(N,uSun))+.02+vec3(1.,.2,.05)*uMolten*.05),1.); }`,
};

export const ring = {
  v: SHELL_V,
  f: COMMON + G`
varying vec3 vL,vW; uniform vec3 uRing;
void main(){ float r=length(vL.xz); float n=texture(uNoise,vec3(r*3.1,.5,.5)).r, m=texture(uNoise,vec3(r*11.,.2,.7)).r;
  // broad bands, fine grooves, and two dark gaps you can see space through
  float wide=.5+.5*sin(r*31.+n*5.), fine=.5+.5*sin(r*170.+m*6.);
  float gap=smoothstep(.0,.014,abs(r-1.70)-.012)*smoothstep(.0,.014,abs(r-1.90)-.022);
  float a=smoothstep(1.5,1.55,r)*smoothstep(2.12,2.05,r)*gap*(.16+.62*wide)*(.55+.45*fine);
  float b=dot(vW,uSun); float d=length(vW-uSun*b); float sh=b<0.?smoothstep(.96,1.04,d):1.;
  vec3 tone=mix(uRing*vec3(.50,.36,.30),uRing,smoothstep(.15,.85,wide*.7+fine*.3));
  gl_FragColor=vec4(tone*(.04+sh*.95),a*smoothstep(.5,1.1,uT)); }`,
};

export const sky = {
  v: G`varying vec3 vD; void main(){ vD=position; vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.); gl_Position=p.xyww; }`,
  f: G`
varying vec3 vD; uniform sampler3D uNoise; uniform vec3 uTint,uSun; uniform float uSunVis;
void main(){ vec3 d=normalize(vD); 
  float bd=dot(d,normalize(vec3(.35,.9,.25)))*2.6, band=exp(-bd*bd);
  float n=texture(uNoise,d*.55+.3).r, m=texture(uNoise,d*2.1).r;
  vec3 c=vec3(.0035,.0045,.010)+uTint*.012;
  c+=mix(vec3(.05,.06,.12),uTint*.22+vec3(.03,.02,.05),n)*band*smoothstep(.35,.85,n*.6+m*.5)*.20;
  float s=max(dot(d,uSun),0.);
  c+=vec3(1.,.72,.42)*(pow(s,14000.)*90.+pow(s,2600.)*1.6+pow(s,420.)*.22+pow(s,40.)*.05)*uSunVis;
  vec3 sx=normalize(cross(uSun,vec3(0.,1.,0.))), sy=cross(sx,uSun); vec2 q=vec2(dot(d,sx),dot(d,sy)); float qr=length(q)+1e-4, qa=atan(q.y,q.x);
  c+=vec3(1.,.74,.46)*step(0.,dot(d,uSun))*exp(-qr*11.)*.20*(.45+.55*pow(abs(cos(qa*4.+.5)),22.)+.25*pow(abs(cos(qa*7.)),30.))*uSunVis;
  gl_FragColor=vec4(c,1.); }`,
};

export const stars = {
  v: G`attribute vec4 aS; varying vec4 vS; uniform float uTime,uDot;
void main(){ vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.); gl_Position=p.xyww; vS=aS; float tw=.75+.25*sin(uTime*(1.+aS.w*3.)+aS.w*60.); vS.rgb*=tw; gl_PointSize=max(1.4,(1.+aS.w*aS.w*2.6)*uDot); }`,
  f: G`varying vec4 vS; void main(){ float d=length(gl_PointCoord-.5)*2.; gl_FragColor=vec4(vS.rgb*smoothstep(1.,.1,d),1.); }`,
};

// Small lights scattered around towns and coasts, seen at night
export const lamps = {
  v: COMMON + G`attribute vec4 aS; varying vec3 vC; uniform float uPx;
void main(){ vec3 d=normalize(position); vec4 w=modelMatrix*vec4(position,1.); vec3 up=normalize(mat3(modelMatrix)*d);
  float dark=1.-smoothstep(-.1,.25,dot(up,uSun)); float on=smoothstep(aS.x,aS.x+.2,uT)*uNight*dark;
  float k=1.; for(int i=0;i<6;i++) if(uCr[i].w>0.) k*=1.-smoothstep(2.2,1.6,distance(d,uCr[i].xyz)/uCr[i].w)*(1.-smoothstep(15.,25.,uCrA[i]));
  vC=mix(vec3(1.,.52,.18),vec3(1.,.82,.55),aS.y)*on*k*(.5+aS.z)*(.85+.15*sin(uTime*3.*aS.y+aS.z*40.));
  gl_Position=projectionMatrix*viewMatrix*w; gl_PointSize=(.0055+.0075*aS.z)*uPx/gl_Position.w; if(on<.01) gl_Position=vec4(2.); }`,
  f: G`varying vec3 vC; void main(){ float d=length(gl_PointCoord-.5)*2.; float g=exp(-d*d*5.)-.01; if(g<0.) discard; gl_FragColor=vec4(vC*g*2.2,1.); }`,
};

export const puffs = {
  v: G`attribute vec3 aV; attribute vec4 aM; attribute vec4 aC; varying vec4 vC; varying float vK; uniform float uTime,uPx; uniform vec3 uSun;
void main(){ float a=uTime-aM.x, k=a/aM.y; vK=k; if(k<0.||k>=1.){ gl_Position=vec4(2.); gl_PointSize=0.; return; }
  float dr=aM.w; vec3 p=position+aV*(dr>0.?(1.-exp(-a*dr))/dr:a); if(dr<=0.) p-=normalize(position)*a*a*.32;
  float r=length(p); if(dr<=0.&&r<1.) p*=1./r;
  vec4 w=modelMatrix*vec4(p,1.); gl_Position=projectionMatrix*viewMatrix*w;
  float l=.12+.95*smoothstep(-.2,.35,dot(normalize(w.xyz),uSun));
  vC=aC; if(aC.a>.01) vC.rgb*=l; gl_PointSize=min(aM.z*(aC.a>.01?.5+1.6*k:1.-.6*k)*uPx/gl_Position.w,240.); }`,
  f: G`varying vec4 vC; varying float vK; void main(){ float d=length(gl_PointCoord-.5)*2.; if(d>1.) discard; float f=(1.-vK)*smoothstep(0.,.06,vK);
  float g=vC.a>.01?smoothstep(1.,.15,d):exp(-d*d*4.); gl_FragColor=vec4(vC.rgb*g*f*(vC.a>.01?vC.a:1.),g*f*vC.a); }`,
};

const QUAD_V = G`varying vec2 vU; void main(){ vU=uv; gl_Position=vec4(position.xy,0.,1.); }`;
export const down = { v: QUAD_V, f: G`varying vec2 vU; uniform sampler2D uTex; uniform vec2 uPix; uniform float uFirst;
vec3 s(vec2 o){ vec3 c=min(texture2D(uTex,vU+o*uPix).rgb,vec3(24.)); if(uFirst>.5){ float l=max(c.r,max(c.g,c.b)); c*=smoothstep(.85,2.2,l); } return c; }
void main(){ vec3 c=s(vec2(0.))*4.+s(vec2(-1.))+s(vec2(1.))+s(vec2(1.,-1.))+s(vec2(-1.,1.)); gl_FragColor=vec4(c/8.,1.); }` };
export const upsample = { v: QUAD_V, f: G`varying vec2 vU; uniform sampler2D uTex; uniform vec2 uPix; uniform float uK;
#define S(x,y) texture2D(uTex,vU+vec2(x,y)*uPix).rgb
void main(){ vec3 c=(S(-2.,0.)+S(2.,0.)+S(0.,2.)+S(0.,-2.)+2.*(S(-1.,1.)+S(1.,1.)+S(1.,-1.)+S(-1.,-1.)))/12.; gl_FragColor=vec4(c*uK,1.); }` };
export const final = { v: QUAD_V, f: G`varying vec2 vU; uniform sampler2D uTex,uBloom; uniform float uTime,uExp,uFadeIn,uWhite,uAsp;
vec3 aces(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
void main(){ vec3 c=texture2D(uTex,vU).rgb+texture2D(uBloom,vU).rgb*.16; c*=uExp;
  c=aces(c*.82); c=pow(c,vec3(1./2.2)); float l=dot(c,vec3(.3,.59,.11)); c=mix(vec3(l),c,1.12);
  vec2 q=vU-.5; q.x*=min(uAsp,1.4); c*=1.-dot(q,q)*.42; c=mix(c,vec3(1.,.96,.88),uWhite);
  float g=fract(52.9829189*fract(dot(gl_FragCoord.xy+fract(uTime)*60.,vec2(.06711056,.00583715))))-.5; c+=g/160.;
  gl_FragColor=vec4(c*uFadeIn,1.); }` };
