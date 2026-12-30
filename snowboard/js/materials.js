// Surface shaders, built on Three's physically based material so sun, lamps, HDRI light and
// shadows all agree. The additions: subsurface scattering, layered normal/roughness maps,
// baked long-range shade, snow glints, board tracks and planar reflections.
import * as THREE from '../vendor/three.module.min.js';
import { NOISE } from './gfx.js';

export const TRACK_SIZE = 64; // metres covered by the wrapping board-track texture

// Uniforms shared by all materials of a world.
export function sharedUniforms() {
  return {
    uTime: { value: 0 }, uSun: { value: new THREE.Vector3(0, 1, 0) }, uSunCol: { value: new THREE.Vector3(1, 1, 1) },
    uSnowN: { value: null }, uSnowR: { value: null }, uCordN: { value: null }, uCordR: { value: null }, uRockN: { value: null }, uRockR: { value: null }, uIceN: { value: null }, uIceR: { value: null },
    uSurf: { value: null }, uMask: { value: null }, uGrid: { value: new THREE.Vector4() }, uTrack: { value: null }, uFocus: { value: new THREE.Vector4() },
    uIce: { value: 0 }, uShadowFar: { value: 70 }, uWind: { value: 0 }, uForest: { value: 0 },
  };
}

// Light arrives in RE_Direct with one shadow value; both hooks tint how it spreads under the surface.
const SSS_DIRECT = /* glsl */ `
vec3 gScatter=vec3(0.);vec3 gThin=vec3(0.);float gBaked=1.;float gFarMix=0.;
vec3 sssIrradiance(vec3 n,vec3 l){float d=dot(n,l);vec3 w=gScatter;vec3 q=clamp((vec3(d)+w)/((1.+w)*(1.+w*.5)),0.,1.);return q;}
`;
function patchLights(sh, thin) {
  const C = THREE.ShaderChunk;
  sh.fragmentShader = sh.fragmentShader
    .replace('#include <lights_physical_pars_fragment>', SSS_DIRECT + C.lights_physical_pars_fragment
      .replace('reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );', `
        vec3 sss=sssIrradiance(geometryNormal,directLight.direction)*directLight.color;
        // forward scattering: light entering the far side of a thin edge and leaving towards the eye
        float fwd=pow(saturate(dot(geometryViewDir,-normalize(directLight.direction+geometryNormal*.35))),3.);
        sss+=gThin*fwd*directLight.color;
        reflectedLight.directDiffuse += sss * BRDF_Lambert( material.diffuseColor );`))
    .replace('#include <lights_fragment_begin>', C.lights_fragment_begin.replace(
      'directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ]',
      `float shD=1.;shD=( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ]`)
      .replace('vDirectionalShadowCoord[ i ] ) : 1.0;', `vDirectionalShadowCoord[ i ] ) : 1.0;
        shD=mix(shD,1.,gFarMix)*gBaked;
        // coloured penumbra: scattered light bleeds into the shadow edge, longest-travelling colour last
        directLight.color*=pow(vec3(shD),1./(1.+gScatter*1.6));`));
}

const SNOW_COMMON = NOISE + /* glsl */ `
uniform float uTime,uIce,uShadowFar,uForest;uniform vec3 uSun,uSunCol;uniform vec4 uGrid,uFocus;
uniform sampler2D uSnowN,uSnowR,uCordN,uCordR,uRockN,uRockR,uIceN,uIceR,uSurf,uMask,uTrack;
varying vec3 vWp;
vec3 nm(sampler2D t,vec2 uv){return texture2D(t,uv).xyz*2.-1.;}
`;

export function snowMaterial(U, far) {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, metalness: 0 });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp;varying vec3 vWn;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvWp=(modelMatrix*vec4(position,1.)).xyz;vWn=normal;');
    patchLights(sh);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWn;\n' + SNOW_COMMON)
      .replace('#include <normal_fragment_maps>', /* glsl */ `
        vec2 P=vWp.xz;float dist=length(vWp-cameraPosition);
        float lod=smoothstep(140.,20.,dist);
        ${far ? `
        vec3 N=normalize(vWn);float ao=1.,curv=0.,piste=0.,treeSun=1.;gBaked=1.;gFarMix=1.;
        vec3 b1=nm(uRockN,P/310.),b2=nm(uRockN,P/83.+.3);
        float steep=1.-N.y;float hv=vn3(vec3(P/140.,1.));
        N=normalize(N+vec3(b1.x+b2.x*.55,0.,b1.y+b2.y*.55)*(.28+.75*smoothstep(.08,.35,steep)));
        float rock=smoothstep(.20,.36,1.-N.y+(hv-.5)*.18);
        // distant woodland mottling on the lower slopes
        float wood=uForest*smoothstep(.42,.58,fbm3(vec3(P/150.,4.),4))*smoothstep(.45,.2,steep);
        ` : `
        vec2 gu=(vec2(P.x,-P.y)-uGrid.xy+.5)*uGrid.zw;
        vec4 sf=texture2D(uSurf,gu),mk=texture2D(uMask,gu);
        vec3 N=normalize(vec3(sf.x,sqrt(max(.02,1.-sf.x*sf.x-sf.y*sf.y)),sf.y));
        float ao=sf.z,curv=sf.w,piste=mk.r,rock=mk.a,treeSun=mk.b,wood=0.;
        gFarMix=smoothstep(uShadowFar*.72,uShadowFar,distance(P,uFocus.xy));
        gBaked=mk.g*mix(1.,treeSun,gFarMix);`}
        // layered normal maps at unrelated scales so nothing visibly tiles
        mat2 R1=mat2(.8,.6,-.6,.8),R2=mat2(.788,-.616,.616,.788);vec2 r1=R1*P,r2=R2*P;
        vec4 s1=vec4(nm(uSnowN,r2/3.1),0.),s2=vec4(nm(uSnowN,r1/11.7+.31),0.),s3=vec4(nm(uSnowN,P/47.),0.);
        s1.xy=s1.xy*R2;s2.xy=s2.xy*R1;
        vec3 det=vec3(s2.xy*.55+s3.xy*.5,0.);
        det.xy+=s1.xy*.55*lod;
        vec3 rg=texture2D(uSnowR,r2/3.1).rgb,rg2=texture2D(uSnowR,r1/23.).rgb;
        float rough=mix(.72,rg.r,lod)*mix(.85,1.12,rg2.b);
        float cd=smoothstep(120.,8.,dist)*piste;
        if(cd>.001){vec2 cu=vec2(P.x/1.05+.35*rg2.b,P.y/13.7+.21*rg2.g);vec3 c=nm(uCordN,cu);float worn=smoothstep(.62,.38,rg2.b);
          det.xy=mix(det.xy,c.xy*.95*worn+det.xy*.5,cd);rough=mix(rough,texture2D(uCordR,cu).r,cd*.7);}
        float ice=${far ? '0.' : `uIce*smoothstep(.50,.66,texture2D(uSnowR,P/38.+.17).b+.12*rg2.g)*(1.-rock)*smoothstep(.3,-.2,curv)`};
        vec3 albedo=mix(vec3(.925,.945,.965),vec3(.86,.90,.94),smoothstep(.35,.7,rg.b)*.5);
        if(ice>.001){vec3 in1=nm(uIceN,P/6.5);det=mix(det,vec3(in1.xy*.45,0.),ice*.85);rough=mix(rough,.12+.4*texture2D(uIceR,P/6.5).r,ice);albedo=mix(albedo,vec3(.50,.71,.80),ice*.72);}
        // carved groove left by the board
        float tr=0.;
        ${far ? '' : `
        if(max(abs(P.x-uFocus.x),abs(P.y-uFocus.y))<${(TRACK_SIZE / 2 - 1).toFixed(1)}){
          vec2 tu=P/${TRACK_SIZE.toFixed(1)};float e=1./2048.;tr=texture2D(uTrack,tu).r;
          float gx=texture2D(uTrack,tu+vec2(e*1.5,0.)).r-texture2D(uTrack,tu-vec2(e*1.5,0.)).r,gz=texture2D(uTrack,tu+vec2(0.,e*1.5)).r-texture2D(uTrack,tu-vec2(0.,e*1.5)).r;
          det.xy=det.xy*(1.-tr*.6);N=normalize(N+vec3(gx,0.,gz)*1.5);ao*=1.-tr*.26;rough=mix(rough,.55,tr);curv-=tr*.4;}`}
        vec3 rn=nm(uRockN,P/7.),rn2=nm(uRockN,vec2(P.x+P.y,vWp.y*1.4)/9.);vec4 rr=texture2D(uRockR,P/7.);
        // snow settles in the hollows of exposed rock
        rock*=smoothstep(.30,.52,rr.g+rock*.42-.12);
        vec3 rockC=mix(vec3(.105,.098,.095),vec3(.27,.245,.225),rr.b*rr.g*1.5);
        det.xy=mix(det.xy,(rn.xy+rn2.xy)*1.0,rock);rough=mix(rough,.55+.4*rr.r,rock);albedo=mix(albedo,rockC,rock);
        albedo=mix(albedo,vec3(.028,.045,.036)+.05*rg2.b,wood*.8);
        N=normalize(N+vec3(det.x,0.,det.y)*mix(1.05,.66,max(piste,rock)));
        normal=normalize((viewMatrix*vec4(N,0.)).xyz);
        // Snow is a dense scatterer: red dies first, blue travels furthest.
        gScatter=vec3(.14,.24,.40)*(1.-rock)*(1.-wood);
        gThin=vec3(.30,.58,.95)*(.10+.75*clamp(curv,0.,1.)+.35*ice)*(1.-rock)*(1.-wood);
        diffuseColor.rgb=albedo;roughnessFactor=clamp(rough,.06,1.);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=roughness;')
      .replace('#include <lights_fragment_end>', /* glsl */ `#include <lights_fragment_end>
        float hemi=ao;
        reflectedLight.indirectDiffuse*=mix(vec3(ao),pow(vec3(ao),vec3(1.,.86,.72)),1.-rock);
        reflectedLight.indirectSpecular*=ao;
        // multiple scattering lifts the shade towards blue
        reflectedLight.indirectDiffuse+=reflectedLight.indirectDiffuse*vec3(.02,.07,.15)*(1.-rock);
        {// glints: individual crystals that catch the sun as the camera moves
          float gd=smoothstep(42.,3.,dist);
          if(gd>.01){float sc=exp2(ceil(log2(max(dist,1.)*.55)));vec2 g=P*170./sc;vec2 id=floor(g);vec2 f=fract(g)-.5;
            vec3 cn=normalize(vec3(h21(id)-.5,.62,h21(id+17.)-.5));vec3 hv2=normalize(uSun+normalize(cameraPosition-vWp));
            float k=pow(max(dot(normalize(cn+N*.8),hv2),0.),900.)*smoothstep(.42,.1,length(f))*step(.55,h21(id+5.));
            reflectedLight.directSpecular+=uSunCol*k*gd*7.*gBaked*(1.-rock)*step(.35,dot(reflectedLight.directDiffuse,vec3(.333)));}}`);
  };
  m.customProgramCacheKey = () => 'snow' + far;
  return m;
}

// Frozen lake: planar reflection blurred by the roughness map, refracted depth, trapped cracks and bubbles.
export function lakeMaterial(U) {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.1, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  m.userData.u = { uRefl: { value: null }, uReflM: { value: new THREE.Matrix4() }, uReflOn: { value: 0 }, uLake: { value: new THREE.Vector4() } };
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U, m.userData.u);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp;varying vec4 vRef;varying float vEdge;attribute float edge;uniform mat4 uReflM;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvWp=(modelMatrix*vec4(position,1.)).xyz;vRef=uReflM*vec4(vWp,1.);vEdge=edge;');
    patchLights(sh);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vRef;varying float vEdge;uniform sampler2D uRefl;uniform float uReflOn;\n' + SNOW_COMMON)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=roughness;')
      .replace('#include <normal_fragment_maps>', /* glsl */ `
        vec2 P=vWp.xz;vec3 V=normalize(cameraPosition-vWp);
        vec2 gu=(vec2(P.x,-P.y)-uGrid.xy+.5)*uGrid.zw;vec4 mk=texture2D(uMask,gu);
        gFarMix=smoothstep(uShadowFar*.72,uShadowFar,distance(P,uFocus.xy));gBaked=mk.g*mix(1.,mk.b,gFarMix);
        vec3 n1=nm(uIceN,P/8.),n2=nm(uSnowN,P/19.);vec2 nd=n1.xy*.10+n2.xy*.07;
        vec3 N=normalize(vec3(nd.x,1.,nd.y));normal=normalize((viewMatrix*vec4(N,0.)).xyz);
        vec4 rr=texture2D(uIceR,P/8.);
        float rough=clamp(rr.r*.8,.03,.7);roughnessFactor=max(rough,.09);
        // parallax: crack sheets hang at several depths inside the ice
        vec2 par=V.xz/max(V.y,.12);vec3 deep=mix(vec3(.012,.075,.105),vec3(.05,.22,.27),rr.b);
        float cr=0.;for(int i=0;i<5;i++){float z=float(i)*.16;vec2 q=P-par*z;float hh=texture2D(uIceR,q/8.+float(i)*.23).g;float w=smoothstep(.46,.26,hh);cr+=w*exp(-z*1.7);}
        vec2 bq=(P-par*.35)*2.4;float bub=smoothstep(.16,.10,length(fract(bq)-.5-.3*(h22(floor(bq))-.5)))*step(.86,h21(floor(bq)+3.));
        vec3 albedo=deep+vec3(.42,.66,.74)*min(cr*.42,.8)+bub*vec3(.25,.33,.36);
        float drift=smoothstep(.54,.66,.62*texture2D(uSnowR,vec2(P.x*.83-P.y*.56,P.x*.56+P.y*.83)/53.).b+.38*texture2D(uSnowR,vec2(P.x*.42+P.y*.91,P.y*.42-P.x*.91)/83.+.37).b+.35*texture2D(uSnowR,P/7.).b-.17);
        float ice=(1.-drift)*smoothstep(1.02,.90,vEdge+.10*(texture2D(uSnowR,P/9.).b-.5));
        diffuseColor.rgb=albedo;diffuseColor.a=ice;
        gScatter=vec3(.15,.5,.6);gThin=vec3(.10,.42,.50);`)
      .replace('#include <lights_fragment_end>', /* glsl */ `#include <lights_fragment_end>
        {vec2 ru=vRef.xy/vRef.w;ru+=nd*.10*vec2(1.,.6);
         float F=.025+.975*pow(1.-saturate(dot(N,V)),5.);F=mix(F,min(F,.55),rough);
         float l=rough*7.;vec3 rf=textureLod(uRefl,ru,l).rgb*.5+textureLod(uRefl,ru+vec2(0.,.012*rough),l+.6).rgb*.5;
         vec3 spec=mix(reflectedLight.indirectSpecular,rf*F,uReflOn);
         reflectedLight.indirectSpecular=spec;reflectedLight.indirectDiffuse*=(1.-F);reflectedLight.directDiffuse*=(1.-F);}`);
  };
  return m;
}

// Snow-laden conifer foliage and trunks (instanced). Needles transmit light when backlit.
export function treeMaterial(U, tex, opts = {}) {
  const m = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85, side: THREE.DoubleSide, alphaTest: opts.alphaTest ?? 0.42, vertexColors: true });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp;varying vec3 vWn2;varying float vSn;uniform float uTime,uWind;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        #ifdef USE_INSTANCING
        {vec3 ip=instanceMatrix[3].xyz;float b=length(position.xz)*.5+position.y*position.y*.004;
         transformed.x+=sin(uTime*1.3+ip.x*.3+position.y*.35)*.05*b*(.5+uWind);transformed.z+=cos(uTime*1.7+ip.z*.4+position.x*.6)*.04*b*(.5+uWind);}
        #endif`)
      .replace('#include <project_vertex>', `#include <project_vertex>
        {vec4 w=vec4(transformed,1.);vec3 on=normal;
        #ifdef USE_INSTANCING
          w=instanceMatrix*w;on=mat3(instanceMatrix)*on;
        #endif
        w=modelMatrix*w;vWp=w.xyz;vWn2=normalize(on);}`);
    patchLights(sh);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWn2;\n' + SNOW_COMMON)
      .replace('#include <normal_fragment_maps>', /* glsl */ `
        vec3 N=normalize(vWn2);
        vec2 gu=(vec2(vWp.x,-vWp.z)-uGrid.xy+.5)*uGrid.zw;gFarMix=smoothstep(uShadowFar*.72,uShadowFar,distance(vWp.xz,uFocus.xy));
        gBaked=texture2D(uMask,gu).g;
        float lum=dot(diffuseColor.rgb,vec3(.333));float isSnow=smoothstep(.30,.55,lum);
        N=normalize(N+(vec3(h21(floor(vWp.xy*9.)),.5,h21(floor(vWp.zy*9.)))-.5)*.25);
        normal=normalize((viewMatrix*vec4(N,0.)).xyz);
        gScatter=mix(vec3(.22,.26,.12),vec3(.2,.3,.46),isSnow);
        gThin=mix(vec3(.55,.75,.18),vec3(.35,.55,.8),isSnow)*.9;`);
  };
  m.customProgramCacheKey = () => 'tree';
  return m;
}

// Far trees: one upright card each, shaded as if it were a cone.
export function impostorMaterial(U, tex) {
  const m = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9, alphaTest: 0.38 });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp;varying vec3 vR;varying vec3 vF;varying float vS;attribute vec4 inst;attribute vec2 kind;')
      .replace('#include <uv_vertex>', '#include <uv_vertex>\nvMapUv=vec2((uv.x+kind.x)/3.,uv.y);vS=uv.x*2.-1.;')
      .replace('#include <begin_vertex>', `vec3 toC=cameraPosition-inst.xyz;toC.y=0.;toC=normalize(toC);vec3 rt=vec3(toC.z,0.,-toC.x);
        vec3 transformed=inst.xyz+rt*position.x*inst.w*kind.y+vec3(0.,position.y*inst.w,0.);vWp=transformed;vR=rt;vF=toC;`);
    patchLights(sh);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vR;varying vec3 vF;varying float vS;\n' + SNOW_COMMON)
      .replace('#include <normal_fragment_maps>', /* glsl */ `
        vec3 N=normalize(vR*vS*1.1+vF*sqrt(max(0.,1.-vS*vS*.8))+vec3(0.,.55,0.));normal=normalize((viewMatrix*vec4(N,0.)).xyz);
        vec2 gu=(vec2(vWp.x,-vWp.z)-uGrid.xy+.5)*uGrid.zw;gFarMix=1.;vec4 mk=texture2D(uMask,gu);gBaked=mk.g*mix(1.,mk.b,.45);
        gScatter=vec3(.2,.25,.2);gThin=vec3(.4,.55,.25)*.6;`);
  };
  return m;
}

// Boulders and other props with snow caught on upward faces.
export function rockMaterial(U, bark) {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.85 });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp;varying vec3 vWn2;')
      .replace('#include <project_vertex>', `#include <project_vertex>
        {vec4 w=vec4(transformed,1.);vec3 on=normal;
        #ifdef USE_INSTANCING
        w=instanceMatrix*w;on=mat3(instanceMatrix)*on;
        #endif
        vWp=(modelMatrix*w).xyz;vWn2=normalize(on);}`);
    patchLights(sh);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWn2;\n' + SNOW_COMMON)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=roughness;')
      .replace('#include <normal_fragment_maps>', /* glsl */ `
        vec3 N=normalize(vWn2);vec3 bw=pow(abs(N),vec3(4.));bw/=bw.x+bw.y+bw.z;vec3 q=vWp/${bark ? '1.1' : '2.6'};
        vec3 nx=nm(uRockN,q.zy),ny=nm(uRockN,q.xz),nz=nm(uRockN,q.xy);
        vec3 rr=texture2D(uRockR,q.zy).rgb*bw.x+texture2D(uRockR,q.xz).rgb*bw.y+texture2D(uRockR,q.xy).rgb*bw.z;
        vec3 Nd=normalize(N+(vec3(0.,nx.y,nx.x)*bw.x+vec3(ny.x,0.,ny.y)*bw.y+vec3(nz.x,nz.y,0.)*bw.z)*.9);
        float sn=smoothstep(.40,.62,N.y+.35*(rr.g-.4)+.12*Nd.y);
        vec3 sN=normalize(N+vec3(nm(uSnowN,vWp.xz/2.).x,0.,nm(uSnowN,vWp.xz/2.).y)*.4);
        N=normalize(mix(Nd,sN,sn));normal=normalize((viewMatrix*vec4(N,0.)).xyz);
        vec2 gu=(vec2(vWp.x,-vWp.z)-uGrid.xy+.5)*uGrid.zw;gFarMix=smoothstep(uShadowFar*.72,uShadowFar,distance(vWp.xz,uFocus.xy));gBaked=texture2D(uMask,gu).g;
        diffuseColor.rgb=mix(${bark ? 'mix(vec3(.045,.030,.020),vec3(.23,.155,.10),rr.b*rr.g*1.6)' : 'mix(vec3(.10,.095,.092),vec3(.30,.27,.245),rr.b*rr.g*1.5)'},vec3(.92,.94,.96),sn);
        roughnessFactor=mix(.5+.4*rr.r,.7,sn);
        gScatter=vec3(.16,.26,.42)*sn;gThin=vec3(.3,.55,.9)*sn*.3;`);
  };
  m.customProgramCacheKey = () => 'rock' + !!bark;
  return m;
}

// Rider outerwear and gear. "paint" is GLSL that colours the bind pose, so panels and seams stay
// crisp and travel with the skinned mesh. Alpha 0 marks the rider for the motion-blur pass.
export function gearMaterial(U, cloth, paint, o = {}) {
  const m = new THREE.MeshPhysicalMaterial({ roughness: o.roughness ?? 0.7, metalness: o.metalness ?? 0, clearcoat: o.clearcoat ?? 0, clearcoatRoughness: 0.12, sheen: o.sheen ?? 0, sheenRoughness: 0.5, sheenColor: new THREE.Color(o.sheenColor ?? 0xffffff), envMapIntensity: o.env ?? 1 });
  m.userData.hide = { value: 0 };
  const u = { uClothN: { value: cloth.normal }, uClothR: { value: cloth.rough }, uHide: m.userData.hide, uFlap: U.uWind };
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u, { uTime: U.uTime });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vB;varying vec3 vBn;uniform float uTime,uFlap;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vB=position;vBn=normal;
        ${o.flap ? `{float f=${o.flap.toFixed(3)}*uFlap;transformed+=normal*f*(sin(position.y*23.+uTime*31.+position.x*9.)*.5+sin(position.y*41.-uTime*47.+position.z*17.)*.35+sin(position.x*33.+uTime*39.)*.3);}` : ''}`);
    patchLights(sh);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vB;varying vec3 vBn;uniform sampler2D uClothN,uClothR;uniform float uHide;\n' + NOISE)
      .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif(uHide>.5)discard;')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=roughness;')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=metalness;')
      .replace('#include <normal_fragment_maps>', /* glsl */ `
        {vec3 p=vB;vec3 bw=pow(abs(normalize(vBn)),vec3(4.));bw/=bw.x+bw.y+bw.z;vec3 col=vec3(.5);float rg=roughnessFactor,bump=${(o.bump ?? 0.5).toFixed(2)},met=metalnessFactor,seam=0.;vec3 emi=vec3(0.);
        {${paint}}
        // weave normal map projected along each axis of the bind pose
        float sc=${(o.scale ?? 7).toFixed(1)};vec2 t=(texture2D(uClothN,p.zy*sc).xy*2.-1.)*bw.x+(texture2D(uClothN,p.xz*sc).xy*2.-1.)*bw.y+(texture2D(uClothN,p.xy*sc).xy*2.-1.)*bw.z;
        float rr=texture2D(uClothR,p.xy*sc*.4+p.z).r;
        vec3 q0=dFdx(-vViewPosition),q1=dFdy(-vViewPosition);vec3 tx=normalize(q0-normal*dot(q0,normal)),ty=cross(normal,tx);
        // broad folds from 3D noise, finite differenced on the surface
        ${o.folds ? `float e=.012;vec3 fp=p*vec3(9.,14.,9.);float f0=fbm3(fp,3);vec3 fg=vec3(fbm3(fp+vec3(e*9.,0.,0.),3),fbm3(fp+vec3(0.,e*14.,0.),3),fbm3(fp+vec3(0.,0.,e*9.),3))-f0;
        vec3 db=fg/e*${o.folds.toFixed(3)};vec3 px=dFdx(vB),py=dFdy(vB);float hx=dot(db,px),hy=dot(db,py);
        vec3 r1=cross(q1,normal),r2=cross(normal,q0);float dt=dot(q0,r1);normal=normalize(abs(dt)*normal-sign(dt)*(hx*r1+hy*r2));` : ''}
        normal=normalize(normal+(tx*t.x+ty*t.y)*bump*.35);
        col*=1.-seam*.45;diffuseColor.rgb=col;roughnessFactor=clamp(rg*mix(.85,1.15,rr),.04,1.);metalnessFactor=met;totalEmissiveRadiance+=emi;
        gScatter=vec3(${(o.sss ?? [0.06, 0.05, 0.05]).join(',')});gThin=diffuseColor.rgb*${(o.thin ?? 0.12).toFixed(2)};}`)
      .replace('#include <dithering_fragment>', 'gl_FragColor.a=0.;');
  };
  m.customProgramCacheKey = () => 'gear' + paint + JSON.stringify(o);
  return m;
}
