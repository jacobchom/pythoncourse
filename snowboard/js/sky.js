// A true HDR environment, computed per map: physically based single scattering, ray-marched
// clouds and a snow-lit ground, baked to a half-float equirect. It is both the visible sky
// and (through PMREM) the image-based light on every surface.
import * as THREE from '../vendor/three.module.min.js';
import { NOISE, Pass, rt } from './gfx.js';

const ATMOS = /* glsl */ `
vec2 rsi(vec3 o,vec3 d,float r){float b=dot(o,d),c=dot(o,o)-r*r,h=b*b-c;if(h<0.)return vec2(1e9,-1e9);h=sqrt(h);return vec2(-b-h,-b+h);}
vec3 atmosphere(vec3 r,vec3 sun,float turb){
 const float RP=6371e3,RA=6471e3;vec3 o=vec3(0.,RP+2200.,0.);
 float tm=rsi(o,r,RA).y;vec2 g=rsi(o,r,RP);if(g.x>0.)tm=min(tm,g.x);
 float ds=tm/20.;vec3 kr=vec3(5.5e-6,13.0e-6,22.4e-6);float km=14e-6*turb;
 float mu=dot(r,sun),g1=.76,pr=.0596831*(1.+mu*mu),pm=.1193662*((1.-g1*g1)*(1.+mu*mu))/(pow(1.+g1*g1-2.*mu*g1,1.5)*(2.+g1*g1));
 float t=0.,oR=0.,oM=0.;vec3 R=vec3(0.),M=vec3(0.);
 for(int i=0;i<20;i++){vec3 p=o+r*(t+ds*.5);float h=length(p)-RP;float dR=exp(-h/8000.)*ds,dM=exp(-h/1200.)*ds;oR+=dR;oM+=dM;
  float jt=rsi(p,sun,RA).y/8.,q=0.,jR=0.,jM=0.;for(int j=0;j<8;j++){float hh=length(p+sun*(q+jt*.5))-RP;jR+=exp(-hh/8000.)*jt;jM+=exp(-hh/1200.)*jt;q+=jt;}
  vec3 a=exp(-(km*1.1*(oM+jM)+kr*(oR+jR)));R+=dR*a;M+=dM*a;t+=ds;}
 return 22.*(pr*kr*R+pm*km*M);}
`;

export class Sky {
  constructor(renderer, map, sunDir, width) {
    this.map = map; this.sunDir = sunDir; this.renderer = renderer;
    this.target = rt(width, width / 2, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, wrapS: THREE.RepeatWrapping });
    this.pass = new Pass(NOISE + ATMOS + /* glsl */ `
      uniform vec3 sun,sunCol,tint;uniform float turb,cloud,cirrus,gain,night,seed;
      float dens(vec3 p,int o){float h=(p.y-2.6)/1.5;float e=smoothstep(0.,.22,h)*smoothstep(1.,.45,h);
        float b=fbm3(vec3(p.x*.42+seed,p.y*.7,p.z*.42),o);return clamp((b-(1.-cloud)*.62-.12)*e*5.,0.,1.);}
      void main(){
        float ph=(vUv.x-.5)*6.2831853,th=(vUv.y-.5)*3.14159265;
        vec3 d=vec3(cos(th)*sin(ph),sin(th),-cos(th)*cos(ph));
        vec3 up=normalize(vec3(d.x,max(d.y,.004),d.z));
        vec3 sky=atmosphere(up,sun,turb)*tint*gain;
        if(night>.5)sky=sky*1.0+vec3(.0022,.0040,.0085)*(1.2-.7*up.y);
        float mu=dot(up,sun);
        float hg=mix(.25*(1.-.64)/pow(1.64-1.6*mu,1.5),.12,.35);
        vec3 amb=atmosphere(normalize(vec3(up.x*.3,1.,up.z*.3)),sun,turb)*tint*gain*1.5+(night>.5?vec3(.003,.005,.009):vec3(0.));
        // high cirrus streaks
        vec2 c=up.xz/(up.y+.12);
        float w=fbm3(vec3(c*vec2(.7,2.2)+seed,1.),5);w=smoothstep(.62-cirrus*.22,.95,w+.18*fbm3(vec3(c*6.,3.),4))*smoothstep(.0,.25,up.y);
        sky=mix(sky,(sunCol*(.10+hg*.42)+amb*.9),w*.62);
        // cumulus slab, marched front to back with self shadowing
        if(up.y>.012){float t0=2.6/up.y,t1=4.1/up.y;if(t0<60.){float st=(min(t1,t0+14.)-t0)/26.;float T=1.;vec3 L=vec3(0.);
          float t=t0+st*h21(gl_FragCoord.xy);
          for(int i=0;i<26;i++){vec3 p=up*t;float k=dens(p,5);
            if(k>.01){float s=0.;for(int j=1;j<=4;j++)s+=dens(p+sun*float(j)*.16,3);
              float sh=exp(-s*1.25)+.25*exp(-s*.3);float pw=1.-exp(-k*3.);
              vec3 lit=sunCol*sh*(hg*1.1+.10)*mix(.5,1.,pw)+amb*(.45+.55*(p.y-2.6)/1.5);
              float a=1.-exp(-k*st*7.);L+=T*a*lit;T*=1.-a;if(T<.02)break;}
            t+=st;}
          float far=exp(-t0*.045);sky=mix(sky,sky*T+L,far*smoothstep(.012,.07,up.y));}}
        // snowfields below the horizon bounce light back up
        vec3 snow=(sunCol*max(sun.y,.0)*.27+amb*.75);
        gl_FragColor=vec4(d.y<0.?mix(sky*.85,snow,smoothstep(0.,.10,-d.y)):sky,1.);
        gl_FragColor.rgb=clamp(gl_FragColor.rgb,0.,60.);
      }`, { sun: sunDir, sunCol: new THREE.Vector3(...map.sun.color).multiplyScalar(map.sun.power), tint: new THREE.Vector3(...map.sky.tint), turb: map.sky.turbidity, cloud: map.sky.cloud, cirrus: map.sky.cirrus, gain: map.sky.gain, night: map.sky.night, seed: map.seed * 1.37 });

    // The visible dome samples the HDRI and adds what needs full screen resolution.
    this.mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16), new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, toneMapped: false,
      uniforms: { t: { value: this.target.texture }, sun: { value: sunDir }, sunCol: { value: this.pass.u.sunCol.value }, night: { value: map.sky.night }, time: { value: 0 } },
      vertexShader: 'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);gl_Position=p.xyww;}',
      fragmentShader: NOISE + /* glsl */ `
        varying vec3 d;uniform sampler2D t;uniform vec3 sun,sunCol;uniform float night,time;
        float curtain(vec2 p){p.x+=sin(p.y*.55+time*.06)*.9+.35*sin(p.y*1.7-time*.09);float r=abs(p.x+.7*(fbm3(vec3(p*.45,time*.035),3)-.5)*3.);return exp(-r*3.2)+.35*exp(-abs(r-1.7)*2.6);}
        void main(){vec3 v=normalize(d);vec2 uv=vec2(atan(v.x,-v.z)/6.2831853+.5,asin(clamp(v.y,-1.,1.))/3.14159265+.5);
          vec3 c=textureLod(t,uv,0.).rgb;float m=dot(v,sun);
          float vis=smoothstep(-.01,.02,v.y);
          float lum=dot(c,vec3(.3333));
          if(night<.5){c+=sunCol*(smoothstep(.99994,.99998,m)*60.+.9*pow(max(m,0.),2200.)+.10*pow(max(m,0.),220.))*vis;}
          else{
            float disc=smoothstep(.99985,.99989,m);float cr=.75+.35*fbm3(v*140.,3);
            c=mix(c,vec3(.95,.97,1.)*2.6*cr,disc);c+=sunCol*.10*pow(max(m,0.),900.);
            vec3 s=v*230.;vec3 i=floor(s);float h=h31(i);vec3 o=fract(s)-.5-(vec3(h31(i+3.),h31(i+5.),h31(i+9.))-.5)*.6;
            float tw=.75+.25*sin(time*(2.+h*5.)+h*90.);float st=smoothstep(.985,1.,h)*smoothstep(.22,0.,length(o))*tw;
            c+=mix(vec3(.7,.82,1.),vec3(1.,.86,.7),h31(i+1.))*st*(.35+2.2*pow(h31(i+7.),8.))*smoothstep(.0,.2,v.y)*smoothstep(.09,.02,lum);
            if(v.y>.03){vec3 a=vec3(0.);float jit=h21(gl_FragCoord.xy);
              for(int k=0;k<18;k++){float hh=1.+(float(k)+jit)*.085;vec2 p=v.xz*hh/(v.y+.16)*1.35;float f=curtain(p+vec2(.4,1.));
                float y=float(k)/18.;a+=f*mix(vec3(.10,1.,.45),vec3(.5,.16,.95),smoothstep(.12,.85,y))*exp(-y*2.6)*(1.-y);}
              c+=a*.030*smoothstep(.03,.22,v.y)*(.65+.6*fbm3(vec3(v.xz*5.,time*.12),3));}
          }
          gl_FragColor=vec4(c,1.);}`,
    }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 10; // after opaque geometry, at the far plane
  }

  // Rendered in tiles so a slow GPU never stalls on one huge draw.
  *bake() {
    const T = 6, { width: w, height: h } = this.target;
    this.target.scissorTest = true;
    for (let i = 0; i < T * T; i++) {
      const x = i % T, y = (i / T) | 0;
      this.target.scissor.set(Math.floor(x * w / T), Math.floor(y * h / T), Math.ceil(w / T) + 1, Math.ceil(h / T) + 1);
      this.target.texture.generateMipmaps = i === T * T - 1;
      this.pass.render(this.renderer, this.target);
      if (i % 4 === 3) yield i / (T * T);
    }
    this.target.scissorTest = false;
    const pm = new THREE.PMREMGenerator(this.renderer);
    this.target.texture.mapping = THREE.EquirectangularReflectionMapping;
    this.env = pm.fromEquirectangular(this.target.texture);
    pm.dispose();
  }

  dispose() { this.target.dispose(); this.env?.dispose(); this.pass.dispose(); this.mesh.geometry.dispose(); this.mesh.material.dispose(); }
}
