import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {DRACOLoader} from 'three/addons/loaders/DRACOLoader.js';
import {RGBELoader} from 'three/addons/loaders/RGBELoader.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';

const $=s=>document.querySelector(s),calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),sm=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)},mix=(a,b,t)=>a+(b-a)*t;
let seed=7;const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647};
const FONT='"Hanken Grotesk",system-ui,sans-serif',small=innerWidth<900||innerWidth<innerHeight,LO=small?'-lo':'';
const V=(x,y,z)=>new T.Vector3(x,y,z),FS='varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';

let R;
try{R=new T.WebGLRenderer({canvas:$('#gl'),antialias:false,powerPreference:'high-performance'})}catch(e){plain();throw e}
clearTimeout(window.plainTimer);window.plainTimer=setTimeout(()=>ready||plain(),45000);
R.autoClear=false;R.toneMapping=T.NoToneMapping;R.outputColorSpace=T.LinearSRGBColorSpace;R.setClearColor(0x000000,1);
document.documentElement.classList.add('live');

// ================= LOADING =================
let goal=.05,shown=0,ready=false,born=0,done=0;const JOBS=17;
const track=p=>p.then(x=>{done++;goal=Math.max(goal,.05+.85*done/JOBS);return x});
const base=new URL('./',import.meta.url).href,tl=new T.TextureLoader();
const tex=(n,srgb,flip=true)=>track(tl.loadAsync(base+n).then(t=>{t.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace;t.flipY=flip;t.anisotropy=R.capabilities.getMaxAnisotropy();return t}));
const canvasTex=(w,h,draw)=>{const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');draw&&draw(g,w,h);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.flipY=false;t.anisotropy=8;t.g=g;return t};

// ================= SPACE: a graded NASA Earth, sharpest over Pakistan =================
const space=new T.Scene(),sCam=new T.PerspectiveCamera(40,1,.002,60);space.add(sCam);
const geo=(lon,lat,r)=>{lon*=Math.PI/180;lat*=Math.PI/180;return V(Math.cos(lat)*Math.cos(lon),Math.sin(lat),-Math.cos(lat)*Math.sin(lon)).multiplyScalar(r)};
const eU={g:{value:null},r:{value:null},l:{value:null},time:{value:0},fade:{value:0}};
space.add(new T.Mesh(new T.SphereGeometry(1,256,160),new T.ShaderMaterial({uniforms:eU,
  vertexShader:`varying vec3 P,W;void main(){P=position;W=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(W,1.);}`,
  fragmentShader:`uniform sampler2D g,r,l;uniform float time,fade;varying vec3 P,W;
  float edge(vec2 u){vec2 e=min(u,1.-u);return smoothstep(0.,.13,min(e.x,e.y));}
  float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}
  void main(){vec3 n=normalize(P);float lon=degrees(atan(-n.z,n.x)),lat=degrees(asin(n.y));
  vec2 u=vec2(lon/360.+.5,lat/180.+.5);vec3 c=textureGrad(g,u,dFdx(vec2(degrees(atan(-n.z,-n.x))/360.,u.y)),dFdy(vec2(degrees(atan(-n.z,-n.x))/360.,u.y))).rgb;
  vec2 a=vec2((lon-52.)/40.,(lat-14.)/30.);c=mix(c,texture2D(r,clamp(a,0.,1.)).rgb,edge(a));
  vec2 b=vec2((lon-69.6)/7.,(lat-30.6)/5.2);c=mix(c,texture2D(l,clamp(b,0.,1.)).rgb,edge(b));
  float L=dot(c,vec3(.25,.5,.25)),li=smoothstep(.42,.95,L);
  float tw=.88+.12*sin(time*1.7+h(floor(vec2(lon,lat)*6.))*40.);
  vec3 col=pow(c,vec3(2.5,2.3,2.05))*vec3(.62,.8,1.)*.72+c*c*li*tw*vec3(1.5,1.75,2.1);
  vec3 v=normalize(cameraPosition-W);float f=1.-max(dot(n,v),0.);
  col*=mix(1.,.35,smoothstep(.55,1.,f));col+=vec3(.05,.2,.75)*pow(f,3.2)*.75+vec3(.25,.5,1.)*pow(f,9.)*.5;
  gl_FragColor=vec4(col*fade,1.);}`})));
space.add(new T.Mesh(new T.SphereGeometry(1.045,160,100),new T.ShaderMaterial({side:T.BackSide,transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:eU,
  vertexShader:`varying vec3 W;void main(){W=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(W,1.);}`,
  fragmentShader:`uniform float fade;varying vec3 W;void main(){vec3 d=normalize(W-cameraPosition);float t=-dot(cameraPosition,d);float q=length(cameraPosition+d*t);
  float a=exp(-max(q-1.,0.)*150.)*.8+exp(-max(q-1.,0.)*48.)*.28;a*=smoothstep(1.045,1.02,q);gl_FragColor=vec4(vec3(.07,.27,1.)*a*fade,1.);}`})));
{ const p=[],c=[],s=[];for(let i=0;i<5200;i++){const y=rnd()*2-1,a=rnd()*6.283,q=Math.sqrt(1-y*y),m=Math.pow(rnd(),5);p.push(Math.cos(a)*q*40,y*40,Math.sin(a)*q*40);const w=rnd();c.push(.7+.3*w,.82+.1*w,1.05-.25*w);s.push(.5+m*3.2)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.setAttribute('s',new T.Float32BufferAttribute(s,1));
  space.add(new T.Points(g,new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:eU,
    vertexShader:`attribute vec3 color;attribute float s;varying vec3 C;uniform float time,fade;void main(){C=color*(.35+.65*s/2.)*(.8+.2*sin(time*2.+position.x*9.))*fade;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_PointSize=1.+s;}`,
    fragmentShader:`varying vec3 C;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(C*smoothstep(.5,.1,d),1.);}`})));
}
// camera keys: longitude, latitude, altitude, then the point it looks at (longitude, latitude, radius)
const ORBIT=[[72.5,9,.34,73,27.5,1.0],[72.5,8,.33,73,36,1.24],[73.0,31.6,.035,73.05,33.75,.995]];
const orb=(a,b,t)=>a.map((x,i)=>i===2?Math.exp(mix(Math.log(x),Math.log(b[i]),t)):mix(x,b[i],t));

// the name, in particles
const nU={form:{value:0},time:eU.time,mouse:{value:new T.Vector2(99,99)},dpr:{value:1},span:{value:1},out_:{value:0}};let nameMesh;
function buildName(){
  const w=1300,h=250,c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d',{willReadFrequently:true});
  g.font='800 230px '+FONT;try{g.letterSpacing='-8px'}catch(e){}g.textAlign='center';g.textBaseline='middle';g.fillStyle='#fff';
  g.setTransform(Math.min(1,w*.97/g.measureText('WALEED.').width),0,0,1,w/2,h/2+8);g.fillText('WALEED.',0,0);
  const d=g.getImageData(0,0,w,h).data,p=[],r=[],st=small?2:1.35;
  for(let y=0;y<h;y+=st)for(let x=0;x<w;x+=st)if(d[(Math.floor(y)*w+Math.floor(x))*4+3]>128&&rnd()<mix(1.2,.42,sm(.4,.95,y/h))){p.push((x+rnd()*st-w/2)/w,(h/2-y-rnd()*st)/w,0);r.push(rnd()-.5,rnd()-.5,rnd()-.5)}
  const G=new T.BufferGeometry();G.setAttribute('position',new T.Float32BufferAttribute(p,3));G.setAttribute('r',new T.Float32BufferAttribute(r,3));
  nameMesh=new T.Points(G,new T.ShaderMaterial({transparent:true,depthWrite:false,depthTest:false,uniforms:nU,
    vertexShader:`attribute vec3 r;uniform float form,time,dpr,span,out_;uniform vec2 mouse;varying float a;
    void main(){vec3 p=position*span;float e=clamp(form*1.7-(position.x+.5)*.7,0.,1.);e=1.-pow(1.-e,3.);
    vec3 far=p+r*vec3(9.,7.,5.)+vec3(0.,sin(r.x*20.)*1.2,0.);p=mix(far,p,e);
    p+=vec3(sin(time*.9+r.x*40.),cos(time*.8+r.y*40.),0.)*.008;
    vec2 m=p.xy-mouse;float d=length(m);p.xy+=normalize(m+1e-4)*smoothstep(1.,0.,d)*.5*(.6+r.z);
    p+=(r*vec3(14.,9.,8.)+vec3(0.,2.,3.))*out_*out_;
    a=(.3+.7*e)*(1.-smoothstep(.35,1.,out_))*(.75+.5*r.y);vec4 q=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*q;gl_PointSize=dpr*(1.65+r.z*.8)*10./max(-q.z,.5)*(span/11.*.5+.6);}`,
    fragmentShader:`varying float a;void main(){float d=length(gl_PointCoord-.5);if(d>.5)discard;gl_FragColor=vec4(vec3(1.02,1.,.97),a);}`}));
  nameMesh.frustumCulled=false;nameMesh.position.z=-10;nameMesh.renderOrder=9;sCam.add(nameMesh);
}

// ================= VOLUMETRIC CLOUDS =================
const noise3=(()=>{ // tiling fractal noise volume
  const n=64,out=new Uint8Array(n**3);const lat=[4,8,16,32].map(f=>{const a=new Float32Array(f**3);for(let i=0;i<a.length;i++)a[i]=rnd();return a}),amp=[.5,.27,.15,.08];
  for(let o=0;o<4;o++){const f=[4,8,16,32][o],A=lat[o],k=f/n,s=new Float32Array(n),i0=new Int32Array(n),i1=new Int32Array(n);for(let i=0;i<n;i++){const x=i*k,q=Math.floor(x),t=x-q;s[i]=t*t*(3-2*t);i0[i]=q;i1[i]=(q+1)%f}
    lat[o]=(x,y,z)=>{const X=s[x],Y=s[y],a=i0[x],b=i1[x],c=i0[y]*f,d=i1[y]*f,e=i0[z]*f*f,g=i1[z]*f*f,l=(p,q,t)=>p+(q-p)*t;return l(l(l(A[a+c+e],A[b+c+e],X),l(A[a+d+e],A[b+d+e],X),Y),l(l(A[a+c+g],A[b+c+g],X),l(A[a+d+g],A[b+d+g],X),Y),s[z])}}
  let i=0;for(let z=0;z<n;z++)for(let y=0;y<n;y++)for(let x=0;x<n;x++){let v=0;for(let o=0;o<4;o++)v+=amp[o]*lat[o](x,y,z);out[i++]=clamp((v-.22)*1.75)*255}
  const t=new T.Data3DTexture(out,n,n,n);t.format=T.RedFormat;t.minFilter=t.magFilter=T.LinearFilter;t.wrapS=t.wrapT=t.wrapR=T.RepeatWrapping;t.unpackAlignment=1;t.needsUpdate=true;return t})();
const quad=new T.Mesh(new T.PlaneGeometry(2,2)),oScene=new T.Scene(),oCam=new T.OrthographicCamera(-1,1,1,-1,0,1);quad.frustumCulled=false;oScene.add(quad);
const pass=(m,t)=>{quad.material=m;R.setRenderTarget(t);R.render(oScene,oCam)};
const cU={N:{value:noise3},map:eU.l,a:{value:0},t:{value:0},go:{value:0},asp:{value:1},bl:{value:0}};
const cloudM=new T.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:cU,defines:{STEPS:small?26:46},vertexShader:FS,fragmentShader:`precision highp sampler3D;varying vec2 v;uniform sampler3D N;uniform sampler2D map;uniform float a,t,go,asp;
  float den(vec3 p,float lo){vec3 q=p*vec3(.05,.085,.05)+vec3(t*.004,0.,t*.002);float d=texture(N,q).r;d+=(texture(N,q*3.1+.3).r-.5)*.42;if(lo<.5)d+=(texture(N,q*8.7).r-.5)*.17;
    float y=p.y;float band=smoothstep(0.,2.6,y)*smoothstep(9.5,4.5,y);return clamp((d-mix(.60,.52,go)-(1.-band)*.7)*2.9,0.,1.);}
  void main(){vec2 p=vec2((v.x-.5)*asp,v.y-.5)*.84;float alt=mix(17.,1.6,go);vec3 ro=vec3(3.,alt,go*-26.);
    float pit=mix(.80,.13,go);vec3 rd=normalize(vec3(p.x,p.y,-1.));rd=vec3(rd.x,rd.y*cos(pit)+rd.z*sin(pit),rd.z*cos(pit)-rd.y*sin(pit));
    vec3 L=normalize(vec3(-.45,.55,-.7));float hz=exp(-abs(rd.y)*5.);
    vec3 sky=mix(vec3(.012,.026,.105),vec3(.045,.075,.23),hz)+vec3(.95,.42,.12)*exp(-max(rd.y+.02,0.)*16.)*exp(-abs(rd.x+.12)*2.6)*.42;
    vec3 bg=sky;if(rd.y<-.004){float d=(alt+3.)/-rd.y;vec3 g=ro+rd*d;vec2 u=vec2(.495,.605)+vec2(g.x,-g.z-14.)*.0062;vec3 m=texture2D(map,u).rgb;float li=dot(m,vec3(.33));
      vec3 c=pow(m,vec3(2.3))*vec3(.4,.6,1.)*.55+mix(vec3(.6,.8,1.),vec3(1.,.62,.28),go)*pow(smoothstep(.35,1.,li),1.6)*1.5;bg=mix(sky,c,exp(-d*.012));}
    float n=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
    float t0=0.,t1=90.;if(abs(rd.y)>1e-4){float A=(0.-alt)/rd.y,B=(9.5-alt)/rd.y;t0=max(min(A,B),0.);t1=min(max(A,B),95.);}
    float T_=1.;vec3 S=vec3(0.);float g=dot(rd,L),ph=.55+.9*pow(max(g,0.),6.);
    if(t1>t0){float ds=(t1-t0)/float(STEPS),d=t0+ds*n;for(int i=0;i<STEPS;i++){vec3 q=ro+rd*d;float e=den(q,step(45.,d));
      if(e>.01){float s=den(q+L*.9,1.)+den(q+L*2.2,1.)*.8;float lit=exp(-s*2.7);float up=smoothstep(0.,8.,q.y);
        vec3 c=mix(vec3(.010,.020,.085),vec3(.05,.10,.31),up)+vec3(.62,.72,1.15)*lit*ph*.80*up+vec3(1.,.46,.15)*(1.-up)*.20*(.4+.6*go)+vec3(1.,.5,.2)*pow(max(g,0.),3.)*lit*.4;
        c=mix(c,sky,1.-exp(-d*.011));float k=1.-exp(-e*ds*1.15);S+=T_*k*c;T_*=1.-k;if(T_<.015)break;}
      d+=ds;}}
    vec3 col=bg*T_+S;float al=a>.995?1.:clamp(a*2.1-T_*1.1,0.,1.);gl_FragColor=vec4(col,al);}`});

// ================= THE STUDY: path-traced light baked for night and day =================
const room=new T.Scene(),cam=new T.PerspectiveCamera(40,1,.03,200);
const rU={day:{value:0},envB:{value:null},refl:{value:null},rm:{value:new T.Matrix4()},plane:{value:0},ron:{value:0},key:{value:V(0,1,0)},pool:{value:V(0,1.7,.5)},poolA:{value:0},time:eU.time,px:{value:new T.Vector2(1,1)}};
const N={},spin={},screenBits=[];let paperM,strips=[];
const envChunk=T.ShaderChunk.envmap_physical_pars_fragment.replace('vec4 envMapColor = textureCubeUV( envMap, reflectVec, roughness );','vec4 envMapColor = mix( textureCubeUV( envMap, reflectVec, roughness ), textureCubeUV( envB, reflectVec, roughness ), day );');
function patch(m,lm,o={}){
  if(lm){m.lightMap=lm.n;m.lightMapIntensity=1}
  m.envMapIntensity=1;
  m.onBeforeCompile=s=>{
    Object.assign(s.uniforms,rU,{lmD:{value:lm?lm.d:null}});
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vWP;').replace('#include <project_vertex>','#include <project_vertex>\nvWP=(modelMatrix*vec4(transformed,1.)).xyz;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
      varying vec3 vWP;uniform float day,plane,ron;uniform sampler2D envB,lmD,refl;uniform mat4 rm;uniform vec3 key,pool;uniform float poolA;`)
      .replace('#include <envmap_physical_pars_fragment>',envChunk)
      .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n'+(o.polish?`roughnessFactor*=${o.polish.toFixed(2)};`:''))
      .replace('#include <lights_fragment_maps>',`
      float occ=1.;
      #ifdef USE_LIGHTMAP
        vec3 a_=texture2D(lightMap,vLightMapUv).rgb,b_=texture2D(lmD,vLightMapUv).rgb;
        a_=a_*a_*a_;b_=b_*b_*b_;vec3 lm_=mix(a_*vec3(1.2,1.4,1.25)+b_*vec3(.055,.056,.066),b_,day)*12.;${o.flat?'lm_=mix(vec3(.13,.10,.08),vec3(.62,.58,.52),day);':''}
        float g_=dot(lm_,vec3(.3,.55,.15));lm_=mix(vec3(g_),lm_,mix(.68,.95,day));
        {vec3 l_=pool-vWP;float d2=dot(l_,l_);vec3 n_=inverseTransformDirection(geometryNormal,viewMatrix);lm_+=poolA*vec3(1.,.66,.38)*.34*max(dot(n_,normalize(l_)),0.)*exp(-dot(l_.xz,l_.xz)*3.2)*(g_/(g_+.012));}
        occ=clamp(dot(lm_,vec3(.33))*mix(7.,1.6,day)+.10,0.,1.);
        #ifdef USE_NORMALMAP_TANGENTSPACE
          vec3 k_=normalize((viewMatrix*vec4(key,0.)).xyz);float q_=(max(dot(geometryNormal,k_),0.)+.4)/(max(dot(nonPerturbedNormal,k_),0.)+.4);lm_*=mix(1.,q_,.75);
        #endif
        irradiance+=lm_*PI;
      #endif
      vec3 env_=getIBLRadiance(geometryViewDir,geometryNormal,material.roughness)*occ;
      ${o.mirror?`
        vec3 wn=inverseTransformDirection(geometryNormal,viewMatrix);
        float up=ron*smoothstep(.75,.95,wn.y)*smoothstep(.02,.004,abs(vWP.y-plane));
        if(up>0.){vec4 c_=rm*vec4(vWP,1.);vec2 u_=c_.xy/c_.w+wn.xz*.05;float lod=clamp(material.roughness*7.,1.6,5.);
          vec3 r_=vec3(0.);float j_=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))))*6.28;for(int i=0;i<6;i++){float t=float(i)*2.4+j_;r_+=textureLod(refl,u_+vec2(cos(t),sin(t))*.0035*(float(i)*.5+.5)*(1.+lod),lod*.75).rgb;}
          env_=mix(env_,min(r_/6.,vec3(2.2)),up);}`:''}
      radiance+=env_;
      `);
  };
  m.customProgramCacheKey=()=>'r'+(lm?1:0)+(o.polish||0)+(o.mirror?1:0)+(o.flat?'f':'');
  return m;
}
const rr=(g,x,y,w,h,r,c)=>{g.fillStyle=c;g.beginPath();g.roundRect(x,y,w,h,r);g.fill()};
const txt=(g,s,x,y,size,c,w=700,al='left')=>{g.fillStyle=c;g.font=`${w} ${size}px ${FONT}`;g.textAlign=al;g.fillText(s,x,y)};
const SCREENS=[
  g=>{rr(g,0,0,SW,SH,0,'#ffc62e');rr(g,60,50,1160,96,48,'#fff');txt(g,'summer sneakers, bright, outdoors',110,112,38,'#10142e',500);rr(g,1084,62,122,72,36,'#d92f26');txt(g,'Find',1145,110,34,'#fff',700,'center');
    const c=['#1f3fc4','#ff8a2b','#fffdf8','#d92f26','#10142e','#dcebfa'];for(let i=0;i<6;i++){const x=60+(i%3)*397,y=186+Math.floor(i/3)*292;rr(g,x,y,366,264,22,c[i]);g.save();g.translate(x+183,y+130);g.scale(1.25,1.25);g.rotate(-.12+i*.05);g.fillStyle=['#ffc62e','#fff','#1f3fc4','#ffe3b0','#ff8a2b','#d92f26'][i];
      g.beginPath();g.moveTo(-90,30);g.lineTo(-86,-34);g.quadraticCurveTo(-60,-18,-36,-38);g.quadraticCurveTo(-4,4,60,8);g.quadraticCurveTo(94,12,92,34);g.closePath();g.fill();g.fillStyle=['#fff','#10142e','#ff8a2b','#fff','#fff','#10142e'][i];g.beginPath();g.roundRect(-94,30,190,17,8);g.fill();g.restore()}},
  g=>{rr(g,0,0,SW,SH,0,'#1f3fc4');rr(g,70,60,520,700,18,'#fffdf8');rr(g,112,106,300,30,6,'#10142e');for(let i=0;i<14;i++){const hit=i===4||i===5||i===9;if(hit)rr(g,100,168+i*40,458,34,6,'#ffd257');rr(g,112,176+i*40,[430,390,436,300][i%4],16,5,hit?'#10142e':'#c5cadb')}
    rr(g,650,60,560,120,26,'#fff');txt(g,'What does the contract cover?',684,132,33,'#10142e',600);rr(g,650,216,560,390,26,'#0b1138');txt(g,'Answer',690,282,40,'#ffd257');for(let i=0;i<5;i++)rr(g,690,322+i*40,[470,440,476,410,260][i],16,6,'#aebbf0');['p. 4','p. 5','p. 9'].forEach((s,i)=>{rr(g,690+i*136,528,118,50,25,'#ffd257');txt(g,s,749+i*136,563,28,'#10142e',700,'center')});txt(g,'Grounded in retrieved context',650,680,31,'#fff',500)},
  g=>{rr(g,0,0,SW,SH,0,'#10142e');txt(g,'Market structure',60,106,56,'#fff');txt(g,'Illustration',1220,100,28,'#9aa6dd',500,'right');g.strokeStyle='#2b3468';g.lineWidth=2;for(let i=0;i<6;i++){g.beginPath();g.moveTo(60,190+i*88);g.lineTo(1220,190+i*88);g.stroke()}
    let s=5,p=520;const q=()=>{s=(s*16807)%2147483647;return s/2147483647};for(let i=0;i<34;i++){const o=p;p=clamp(p+(q()-.56)*84,200,620);const x=74+i*34,c=p<o?'#ffc62e':'#ff5a4c';g.fillStyle=c;g.fillRect(x+9,Math.min(o,p)-q()*34,4,Math.abs(o-p)+q()*30+34);rr(g,x,Math.min(o,p),22,Math.max(8,Math.abs(o-p)),4,c);g.globalAlpha=.4;g.fillRect(x,760-q()*80,22,90);g.globalAlpha=1}rr(g,0,756,SW,60,0,'#10142e')},
  g=>{rr(g,0,0,SW,SH,0,'#fbe7da');const c=['#d92f26','#1f3fc4','#ffb52e','#10142e','#ff8a2b','#7c1f3c','#4f79d8','#e9a13b'],b=['#ffd9c7','#dcebfa','#fff3c9','#e8dfe9','#fff','#ffd257','#ffe3b0','#dcd9f2'];
    for(let i=0;i<8;i++){const x=40+(i%4)*304,y=40+Math.floor(i/4)*366;rr(g,x,y,286,346,18,b[i]);g.save();g.translate(x+143,y+170);g.fillStyle=c[i];g.beginPath();
      if(i%3===0){g.moveTo(-34,-110);g.lineTo(34,-110);g.lineTo(46,-20);g.lineTo(96,120);g.lineTo(-96,120);g.lineTo(-46,-20)}else if(i%3===1){g.moveTo(-40,-100);g.quadraticCurveTo(0,-72,40,-100);g.lineTo(108,-56);g.lineTo(84,0);g.lineTo(60,-14);g.lineTo(60,110);g.lineTo(-60,110);g.lineTo(-60,-14);g.lineTo(-84,0);g.lineTo(-108,-56)}else{g.moveTo(-54,-110);g.lineTo(54,-110);g.lineTo(74,126);g.lineTo(18,126);g.lineTo(0,-24);g.lineTo(-18,126);g.lineTo(-74,126)}
      g.closePath();g.fill();g.restore()}},
  g=>{rr(g,0,0,SW,SH,0,'#ff8a2b');rr(g,70,60,700,110,36,'#fff');txt(g,'Hi, my order has not arrived.',112,130,38,'#10142e',500);rr(g,430,200,780,170,36,'#10142e');txt(g,'I can check that for you.',474,272,38,'#fff',500);txt(g,'What is the order number?',474,326,38,'#fff',500);
    rr(g,70,430,1140,310,30,'#fffdf8');txt(g,'Incoming alerts',114,498,38,'#10142e');[['Severe','#d92f26','Flood warning, river rising',1060],['Moderate','#ffb52e','High winds expected',760],['Minor','#4f79d8','Road closure notice',520]].forEach((r,i)=>{rr(g,114,528+i*66,190,50,25,r[1]);txt(g,r[0],209,563+i*66,28,i===1?'#10142e':'#fff',700,'center');txt(g,r[2],336,564+i*66,31,'#10142e',500)})}];
const SW=1280,SH=800;let proj=-1,wipe=1;
// every project screen is uploaded once; the slide between two of them happens in the shader
const shots=SCREENS.map(d=>canvasTex(SW,SH,g=>d(g))),scU={a:{value:shots[0]},b:{value:shots[0]},e:{value:1},k:{value:1}};
const screenM=new T.ShaderMaterial({uniforms:scU,vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'varying vec2 v;uniform sampler2D a,b;uniform float e,k;void main(){vec3 A=texture2D(a,vec2(v.x+e*.3,v.y)).rgb,B=texture2D(b,vec2(v.x-1.+e,v.y)).rgb;gl_FragColor=vec4((v.x>1.-e?B:A)*k,1.);}'});
function showProject(i){if(i===proj)return;scU.a.value=shots[Math.max(proj,0)];scU.b.value=shots[i];proj=i;wipe=0;setProject(i)}
function stepWipe(dt){if(wipe<1)wipe=calm?1:Math.min(1,wipe+dt*1.9);scU.e.value=1-Math.pow(1-wipe,3)}
const paperT=canvasTex(840,1020);let kick=0;const keys=[];
function typePaper(){
  const g=paperT.g,v=$('#msg').value;g.fillStyle='#f6efdd';g.fillRect(0,0,840,1020);g.fillStyle='#23253a';g.font='600 43px "Courier New",monospace';g.textAlign='left';
  const out=['Dear Waleed,',''];
  v.split('\n').forEach(par=>{let l='';par.split(' ').forEach(w=>{while(w.length>26){if(l){out.push(l);l=''}out.push(w.slice(0,26));w=w.slice(26)}if((l+' '+w).trim().length>26){out.push(l);l=w}else l=l?l+' '+w:w});out.push(l)});
  const view=out.slice(-15);view.forEach((l,i)=>g.fillText(l+(i===view.length-1?'_':''),84,120+i*56));paperT.needsUpdate=true;
}
$('#msg').addEventListener('input',()=>{typePaper();kick=1;const k=keys[Math.floor(Math.random()*keys.length)];if(k)k.position.y=k.userData.y-.007});
const pageT=()=>canvasTex(896,1280,(c,w,h)=>{c.fillStyle='#f3e8cf';c.fillRect(0,0,w,h);txt(c,'Toolkit',84,190,122,'#8c1230');['LLMs, agentic AI','RAG, retrieval','ML, multimodal','Languages, backend','Databases, infra','Data, integrations'].forEach((s,i)=>{c.fillStyle='#cdb98f';c.fillRect(84,270+i*156,w-168,3);txt(c,s,84,366+i*156,62,'#22243a',600)})});
const emblemT=()=>canvasTex(512,512,(c,w)=>{c.fillStyle='#7a1220';c.fillRect(0,0,w,w);c.strokeStyle='#ecc677';c.lineWidth=7;c.beginPath();c.arc(256,256,236,0,7);c.stroke();c.lineWidth=1.6;for(let i=0;i<18;i++){c.beginPath();c.ellipse(256,256,222,150,i*Math.PI/18,0,7);c.stroke()}c.fillStyle='#7a1220';c.beginPath();c.arc(256,256,146,0,7);c.fill();c.lineWidth=5;c.stroke();txt(c,'W.',256,322,190,'#ecc677',800,'center')});
const posterT=()=>canvasTex(780,1040,(g,w,h)=>{const s=g.createLinearGradient(0,0,0,h);s.addColorStop(0,'#070b2a');s.addColorStop(.55,'#1c3a94');s.addColorStop(.86,'#f08a3c');s.addColorStop(1,'#ffc872');g.fillStyle=s;g.fillRect(0,0,w,h);
  for(let i=0;i<420;i++){g.fillStyle='#fff';g.globalAlpha=rnd()*.9;const q=rnd()<.08?3:1.6;g.fillRect(rnd()*w,rnd()*h*.72,q,q)}g.globalAlpha=1;
  g.fillStyle='#0b1236';g.beginPath();g.moveTo(0,h);let y=h*.83;for(let x=0;x<=w;x+=6){y=h*.83-Math.sin(x*.008+1)*42-Math.sin(x*.021)*17-Math.sin(x*.07)*5;g.lineTo(x,y)}g.lineTo(w,h);g.fill();
  const p=[[120,270],[255,620],[390,390],[525,620],[660,270]];g.strokeStyle='#ffe9a8';g.lineWidth=5;g.beginPath();p.forEach(q=>g.lineTo(...q));g.stroke();p.forEach(q=>{const r=g.createRadialGradient(...q,2,...q,60);r.addColorStop(0,'#fff');r.addColorStop(.25,'rgba(255,232,170,.95)');r.addColorStop(1,'rgba(255,210,120,0)');g.fillStyle=r;g.fillRect(q[0]-60,q[1]-60,120,120)});txt(g,'Waleed Hassan Khan',w/2,h-54,44,'#ffe9c4',700,'center')});

const gltf=new GLTFLoader(),dr=new DRACOLoader();dr.setDecoderPath('https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/libs/draco/gltf/');gltf.setDRACOLoader(dr);
function furnish(scene,L){
  const cache={};room.add(scene);scene.updateMatrixWorld(true);
  scene.traverse(o=>{N[o.name]=o});
  scene.traverse(o=>{if(!o.isMesh)return;
    let g='props';for(let p=o;p;p=p.parent){if(p.name.startsWith('ST_')){g=p.name.slice(3).split('_')[0];break}if(p.name.startsWith('wall_clock')){g='far';break}}
    const m=o.material,n=m.name;o.castShadow=o.receiveShadow=false;
    if(n==='glass'){o.material=patch(new T.MeshStandardMaterial({color:'#9fb4d8',roughness:.04,metalness:1,transparent:true,opacity:.16,depthWrite:false}),null);o.renderOrder=3;return}
    if(m.transmission>0){o.material=patch(new T.MeshStandardMaterial({color:'#aab8d4',roughness:.05,metalness:1,transparent:true,opacity:.1,depthWrite:false}),null);return}
    if(n==='SCREEN'){o.material=screenM;return}
    if(!cache[g+n]){const c=cache[g+n]=m.clone();
      const mir=g==='desk'&&/walnut|leather/.test(n)&&n!=='darkwalnut'||n==='floor';
      if(n==='PAPER'){c.map=paperT;c.color.set('#fff');paperM=c}if(n==='PAGE'){c.map=pageT();c.color.set('#fff')}
      if(n==='EMBLEM'){c.map=emblemT();c.color.set('#fff');c.metalness=0;c.roughness=.45}if(n==='poster'){c.map=posterT();c.color.set('#fff')}
      if(n==='strip'){strips.push(c)}
      if(/walnut/.test(n))c.color.multiply(new T.Color(.96,1.16,1.12));
      patch(c,g==='far'&&o.geometry.attributes.uv1===undefined?null:L[g],{mirror:mir&&!small,flat:n==='PAGE'||n==='inner'||n==='EMBLEM',polish:n==='floor'?.62:n==='walnut'&&g==='desk'?.58:0});if(m.name==='curtain')c.side=T.DoubleSide}
    o.material=cache[g+n]});
  scene.traverse(o=>{if(/^KEY_/.test(o.name)){o.userData.y=o.position.y;keys.push(o)}});
  // clock hands: read each hand's drawn angle, then turn it to the visitor's real time
  for(const [k,f] of [['hours',d=>(d.getHours()%12+d.getMinutes()/60)/12],['minute',d=>(d.getMinutes()+d.getSeconds()/60)/60],['second',d=>d.getSeconds()/60]]){const o=N['wall_clock_'+(k==='hours'?'hours':k)+'_hand'];if(!o)continue;const p=o.geometry.attributes.position;let far=0,a=0;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),d=x*x+y*y;if(d>far){far=d;a=Math.atan2(x,y)}}spin[k]={o,a,f}}
}
// ---- the city outside, projected on a sphere around the window
const WIN=V(2.75,1.625,.825),cityU={n:{value:null},d:{value:null},day:rU.day};
const city=new T.Mesh(new T.SphereGeometry(60,64,40),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:cityU,
  vertexShader:`varying vec3 D;void main(){D=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`uniform sampler2D n,d;uniform float day;varying vec3 D;void main(){vec3 q=normalize(D);vec2 u=vec2(.5+degrees(atan(q.z,q.x))/160.,(degrees(asin(q.y))+50.)/90.);u=clamp(u,.001,.999);
  vec3 a=pow(texture2D(n,u).rgb,vec3(2.2)),b=pow(texture2D(d,u).rgb,vec3(2.2));float l=max(a.r,a.g);a=a*.85+a*smoothstep(.45,1.,l)*vec3(3.4,2.5,1.6);gl_FragColor=vec4(mix(a,b*1.25,day),1.);}`}));
city.position.copy(WIN);room.add(city);
// ---- light you can see: lamp cone, morning shafts, dust
const vU={time:eU.time,day:rU.day,N:{value:noise3}};
const LAMP=V(-.80,1.325,-.07),LT=V(-.66,.77,.02);
{ const dir=LT.clone().sub(LAMP),h=.62,g=new T.CylinderGeometry(.045,.56,h,64,1,true);g.translate(0,-h/2,0);
  const m=new T.Mesh(g,new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,uniforms:vU,
    vertexShader:`varying vec3 W,Nn;varying float y;void main(){y=-position.y/${h.toFixed(2)};vec4 w=modelMatrix*vec4(position,1.);W=w.xyz;Nn=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader:`precision highp sampler3D;uniform sampler3D N;uniform float time,day;varying vec3 W,Nn;varying float y;void main(){float f=abs(dot(normalize(cameraPosition-W),Nn));float n=texture(N,W*1.3+vec3(0.,-time*.012,time*.008)).r;
    float a=pow(f,1.8)*pow(max(1.-y,0.),1.7)*smoothstep(0.,.03,y)*(.55+.9*n);gl_FragColor=vec4(vec3(1.,.56,.22)*a*.26*(1.-day*.95),1.);}`}));
  m.position.copy(LAMP);m.quaternion.setFromUnitVectors(V(0,-1,0),dir.normalize());m.layers.set(1);m.renderOrder=5;room.add(m);
  const b=new T.Mesh(new T.SphereGeometry(.026,24,16),new T.MeshBasicMaterial({color:new T.Color(9,5.2,2.2)}));b.position.copy(LAMP);room.add(b);N.bulb=b;
}
{ const d=V(-2.95,-1.58,-1.05).normalize(),p=[],k=[],e=[],id=[];const y0=.86,y1=2.42,zs=[[-.31,.45],[.49,1.24],[1.28,1.98]];
  zs.forEach(([a,b])=>{for(let s=0;s<9;s++){const z=mix(a,b,(s+.5)/9),o=p.length/3;for(const [yy,t] of [[y0,0],[y1,0],[y1,1],[y0,1]]){p.push(2.72+d.x*t*3.7,yy+d.y*t*3.7,z+d.z*t*3.7);k.push(t);e.push((yy-y0)/(y1-y0))}id.push(o,o+1,o+2,o,o+2,o+3)}});
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('k',new T.Float32BufferAttribute(k,1));g.setAttribute('e',new T.Float32BufferAttribute(e,1));g.setIndex(id);
  const m=new T.Mesh(g,new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,uniforms:vU,
    vertexShader:`attribute float k,e;varying float K,E;varying vec3 W;void main(){K=k;E=e;W=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
    fragmentShader:`precision highp sampler3D;uniform sampler3D N;uniform float time,day;varying float K,E;varying vec3 W;void main(){float n=texture(N,W*.55+vec3(time*.01,-time*.006,0.)).r;float a=smoothstep(0.,.06,E)*smoothstep(1.,.94,E)*smoothstep(0.,.05,K)*pow(max(1.-K,0.),1.35)*(.35+1.1*n)*smoothstep(.12,.5,length(cameraPosition-W));gl_FragColor=vec4(vec3(1.,.82,.58)*a*.0105*day,1.);}`}));
  m.layers.set(1);m.renderOrder=5;m.frustumCulled=false;room.add(m);N.shafts=m;
}
{ const p=[],r=[];for(let i=0;i<(small?220:520);i++){p.push(mix(-1.9,2.5,rnd()),mix(.5,2.4,rnd()),mix(-1,2.6,rnd()));r.push(rnd())}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('r',new T.Float32BufferAttribute(r,1));
  const m=new T.Points(g,new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{...vU,dpr:nU.dpr},
    vertexShader:`attribute float r;uniform float time,day,dpr;varying vec3 C;void main(){vec3 p=position+vec3(sin(time*.11+r*50.),sin(time*.07+r*90.),cos(time*.09+r*70.))*.16;
      float lamp=exp(-pow(length((p-vec3(-.72,1.05,-.02))*vec3(1.4,1.,1.4)),2.)*7.);C=mix(vec3(1.,.6,.28)*(lamp*1.5+.02),vec3(1.,.86,.66)*.34,day)*(.4+.6*sin(time*.8+r*40.));vec4 q=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*q;gl_PointSize=min(dpr*(1.+r*1.5)*1.5/-q.z,dpr*6.);}`,
    fragmentShader:`varying vec3 C;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(C*smoothstep(.5,0.,d),1.);}`}));
  m.layers.set(1);m.frustumCulled=false;m.renderOrder=6;room.add(m);
}
cam.layers.enable(1);

// ================= FRAME TARGETS, MIRROR, BLOOM, GRADE =================
const HF={type:T.HalfFloatType,minFilter:T.LinearFilter,magFilter:T.LinearFilter};
const rtA=new T.WebGLRenderTarget(4,4,{...HF,samples:2}),rtB=new T.WebGLRenderTarget(4,4,HF),rtC=new T.WebGLRenderTarget(4,4,HF),rtR=new T.WebGLRenderTarget(1024,1024,{...HF,minFilter:T.LinearMipmapLinearFilter,generateMipmaps:true});
const bloom=new UnrealBloomPass(new T.Vector2(4,4),.4,.7,1);bloom.renderToScreen=false;
const copyM=new T.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{s:{value:null}},vertexShader:FS,fragmentShader:'varying vec2 v;uniform sampler2D s;void main(){vec3 c=texture2D(s,v).rgb;c=mix(vec3(0.),c,vec3(greaterThanEqual(c,vec3(0.))));gl_FragColor=vec4(min(c,vec3(30.)),1.);}'});
const fU={s:{value:null},c:{value:rtC.texture},ca:{value:0},tm:{value:0},t:eU.time,day:rU.day,ex:{value:1},asp:cU.asp,fade:{value:1}};
const finalM=new T.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:fU,vertexShader:FS,fragmentShader:`varying vec2 v;uniform sampler2D s,c;uniform float ca,tm,t,day,ex,asp;
  vec3 agxC(vec3 x){vec3 a=x*x,b=a*a;return 15.5*b*a-40.14*b*x+31.96*b-6.868*a*x+.4298*a+.1191*x-.00232;}
  vec3 agx(vec3 x){x=mat3(.842479,.0423282,.0423756,.0784336,.878469,.0784336,.0792237,.0791661,.879143)*x;x=clamp((log2(max(x,1e-10))+12.47393)/16.5,0.,1.);x=agxC(x);
    float l=dot(x,vec3(.2126,.7152,.0722));x=pow(max(x,0.),vec3(1.12));x=l+(x-l)*1.1;return mat3(1.19688,-.0528969,-.0529716,-.0980209,1.1519,-.0980434,-.0990297,-.0989612,1.15107)*x;}
  void main(){vec2 q=v-.5;float r2=dot(q*vec2(1.,.8),q*vec2(1.,.8));vec2 o=q*r2*.006;vec3 x=vec3(texture2D(s,v+o).r,texture2D(s,v).g,texture2D(s,v-o).b);
    vec3 a=agx(x*ex);vec3 b=pow(max(x,0.),vec3(1./2.2));b=b/(1.+max(b-.85,0.));vec3 k=mix(b,a,tm);
    if(ca>0.){vec4 z=texture2D(c,v);vec3 y=pow(max(z.rgb,0.)*1.12,vec3(1./1.6));y=y/(1.+max(y-.85,0.));k=mix(k,y,z.a);}
    float l=dot(k,vec3(.3,.59,.11));vec3 sh=mix(vec3(-.006,.0,.028),vec3(.004,.004,.016),day),hi=mix(vec3(1.03,1.,.95),vec3(1.025,1.005,.97),day);
    k+=sh*(1.-smoothstep(0.,.5,l));k*=mix(vec3(1.),hi,smoothstep(.3,1.,l));k=mix(vec3(l),k,1.06);
    k*=1.-smoothstep(.12,.52,r2)*mix(.55,.32,day*tm);
    float n=fract(sin(dot(gl_FragCoord.xy+fract(t)*91.7,vec2(12.9898,78.233)))*43758.5453)-.5;k+=n*.022*(1.-l*.6);gl_FragColor=vec4(clamp(k,0.,1.),1.);}`});

const mCam=new T.PerspectiveCamera(),bias=new T.Matrix4().set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1),clipP=new T.Plane(),clip4=new T.Vector4(),qv=new T.Vector4();
function mirror(y,hide){ // render the room from below the surface, clipped at it
  const p=cam.position,f=V(0,0,-1).applyQuaternion(cam.quaternion).add(p);
  mCam.position.set(p.x,2*y-p.y,p.z);mCam.up.set(0,-1,0);mCam.lookAt(f.x,2*y-f.y,f.z);mCam.near=cam.near;mCam.far=cam.far;mCam.updateMatrixWorld();mCam.projectionMatrix.copy(cam.projectionMatrix);
  rU.rm.value.copy(bias).multiply(mCam.projectionMatrix).multiply(mCam.matrixWorldInverse);
  clipP.setFromNormalAndCoplanarPoint(V(0,1,0),V(0,y+.001,0)).applyMatrix4(mCam.matrixWorldInverse);clip4.set(clipP.normal.x,clipP.normal.y,clipP.normal.z,clipP.constant);
  const P=mCam.projectionMatrix.elements;qv.set((Math.sign(clip4.x)+P[8])/P[0],(Math.sign(clip4.y)+P[9])/P[5],-1,(1+P[10])/P[14]);clip4.multiplyScalar(2/clip4.dot(qv));P[2]=clip4.x;P[6]=clip4.y;P[10]=clip4.z+1;P[14]=clip4.w;mCam.projectionMatrixInverse.copy(mCam.projectionMatrix).invert();
  hide.forEach(o=>o.visible=false);rU.ron.value=0;const keep=rU.refl.value;rU.refl.value=null;R.setRenderTarget(rtR);R.clear();R.render(room,mCam);rU.refl.value=rtR.texture;hide.forEach(o=>o.visible=true);rU.plane.value=y;rU.ron.value=1;
}

// ================= CAMERA + SCROLL =================
//            position            looking at          shift wide  shift narrow
const STOPS={2:[V(0,1.62,4.12),  V(0,1.05,-.4),      [0,0],      [0,0]],
             3:[V(0,1.52,3.95),  V(0,1.02,-.4),      [0,0],      [0,0]],
             4:[V(.24,1.13,.86), V(.10,.905,.06),    [-.19,0],   [0,.17]],
             5:[V(.93,1.42,.78), V(.90,.78,.13),     [-.2,0],    [0,.2]],
             6:[V(-.50,1.23,.92),V(-.585,.945,.03),  [-.19,0],   [0,.15]],
             7:[V(.95,1.56,.86), V(3,1.52,.84),      [0,0],      [0,0]]};
const secs=[...document.querySelectorAll('.ch')].map(el=>({el,stage:el.querySelector('.stage')}));
const spots=[...document.querySelectorAll('.spot')].map(el=>({el,p:V(...el.dataset.at.split(',').map(Number))}));
let W=1,H=1,narrow=false,endY=1,sy=scrollY,Q=1,force=null,dayNow=0;
const sunB=$('#sun');sunB.onclick=()=>{force=dayNow>.5?0:1};let lab='Day';
function measure(){
  W=document.documentElement.clientWidth;H=innerHeight;narrow=innerWidth<900||W<H;
  const pr=Math.min(devicePixelRatio,1.5)*Q;R.setPixelRatio(pr);R.setSize(W,H,false);nU.dpr.value=pr;
  const w=Math.round(W*pr),h=Math.round(H*pr);rtA.setSize(w,h);rtB.setSize(w,h);rtC.setSize(Math.round(W*(small?.42:.5)),Math.round(H*(small?.42:.5)));bloom.setSize(w,h);const m=Math.min(640,Math.round(h*.5));rtR.setSize(Math.round(m*Math.min(W/H,2)),m);
  const a=W/H;sCam.aspect=a;sCam.updateProjectionMatrix();cU.asp.value=a;cam.aspect=a;cam.fov=clamp(2*Math.atan(Math.tan(20*Math.PI/180)*1.15/a)*180/Math.PI,40,72);
  nU.span.value=Math.min(12.4,3.64*2*a*.9);secs.forEach(s=>{s.top=s.el.offsetTop;s.h=s.el.offsetHeight;s.vh=s.stage.offsetHeight});const l=secs.at(-1);endY=l.top+l.h;layPath(narrow);spots.forEach(s=>s.w=s.el.offsetWidth);
}
const mouse={x:0,y:0,sx:0,sy:0,on:false};addEventListener('pointermove',e=>{mouse.on=e.pointerType!=='touch';if(!mouse.on)return;mouse.x=e.clientX/W*2-1;mouse.y=1-e.clientY/H*2});
const pos=V(0,0,0),look=V(0,0,0),tmp=V(0,0,0);let last=performance.now(),clock=0,slow=0,frames=0;
let snap=false,tick=0,busy=0;
// full rate while anything moves; at rest only dust and steam drift, so half the frames are enough
const loop=t=>{requestAnimationFrame(loop);const gap=t-last;if(Math.abs(scrollY-sy)>.5||Math.abs(mouse.x-mouse.sx)+Math.abs(mouse.y-mouse.sy)>.01||wipe<1||kick>0||shown<1||clock-born<4)busy=t;if(gap<(t-busy<400?6.5:26))return;frame(t)};
function frame(now){
  if(document.documentElement.classList.contains('plain'))return;
  const raw=now-last,dt=Math.min(.05,raw/1000);last=now;clock+=calm?0:dt;
  if(!ready||shown<1){shown=Math.min(shown+dt*.8,ready?1:goal);const s=Math.round(shown*100);$('#count').textContent=String(s).padStart(3,'0');$('#ring').style.strokeDasharray=s+' 100';$('#bead').setAttribute('transform',`rotate(${shown*360} 100 100)`);if(ready&&shown>=1){$('#load').classList.add('gone');born=calm?-9:clock+1e-6}}
  if(!ready)return;
  sy=calm||snap?scrollY:mix(sy,scrollY,1-Math.exp(-dt*11));if(Math.abs(sy-scrollY)<.3)sy=scrollY;
  if(sy>endY+20)return;
  // lower the resolution a step if this device cannot keep up
  if(shown>=1&&raw<200){slow=mix(slow,raw,.03);if(++frames>70&&slow>21&&Q>.55){Q*=.85;frames=0;slow=16;measure()}}
  let i=secs.findLastIndex(s=>s.top<=sy);if(i<0)i=0;const S=secs[i],free=S.h-S.vh;
  const hold=clamp((sy-S.top)/free),tr=i<secs.length-1?clamp((sy-S.top-free)/S.vh):0,u=i+tr,holdOf=k=>k<i?1:k>i?0:hold;
  secs.forEach((s,k)=>{const o=k===i?1-sm(.05,.5,tr):k===i+1?sm(.55,.95,tr):0;if(o!==s.o){s.o=o;s.stage.style.opacity=o;s.stage.style.visibility=o<.01?'hidden':'visible'}});
  mouse.sx=mix(mouse.sx,mouse.x,.06);mouse.sy=mix(mouse.sy,mouse.y,.06);eU.time.value=clock;
  sunB.classList.toggle('on',u>=2.6);
  const inRoom=u>=2;let cloud=u<2?sm(1.5,1.96,u):1-sm(2.15,2.85,u);if(u>=2&&u<2.15)cloud=1;
  if(!inRoom){
    const age=calm?9:Math.max(0,clock-born),q=sm(0,1,u),d=sm(1.0,1.8,u);
    eU.fade.value=sm(1.2,3.6,age);nU.form.value=clamp(age/2.6);nU.out_.value=clamp(holdOf(0)*.12+u*1.5);
    const k=d>0?orb(ORBIT[1],ORBIT[2],d):orb(ORBIT[0],ORBIT[1],q);k[0]+=clock*.012+(1-sm(0,4,age))*-7+mouse.sx*.35;k[1]+=mouse.sy*.3+holdOf(1)*1.2;if(narrow)k[2]*=1.25;
    sCam.position.copy(geo(k[0],k[1],1+k[2]));sCam.up.copy(sCam.position).normalize();sCam.lookAt(geo(k[3],k[4],k[5]));
    const hw=3.64;nameMesh.position.y=narrow?.9:.5;nU.mouse.value.set(mouse.on?mouse.x*hw*W/H:99,mouse.y*hw-nameMesh.position.y);nameMesh.visible=nU.out_.value<1;
    R.setRenderTarget(rtA);R.clear();R.render(space,sCam);bloom.threshold=.8;bloom.strength=.2;bloom.radius=.5;fU.tm.value=0;fU.ex.value=1;
  }else{
    const k=Math.min(7,Math.floor(u)),f=k<7?sm(0,1,u-k):0,A=STOPS[k],B=STOPS[Math.min(7,k+1)],arc=Math.sin(f*Math.PI);
    pos.copy(A[0]).lerp(B[0],f);look.copy(A[1]).lerp(B[1],f);
    if(k===4||k===5){pos.z+=arc*.5;pos.y+=arc*.1}if(k===6){pos.z+=arc*.55;look.x=mix(-.585,3,f*f);look.z=mix(.03,.84,f)}
    if(narrow&&k<7){const z=(q)=>q===4?.22:q===5?.1:q===6?.12:0;pos.z+=mix(z(k),z(k+1),f)}
    const h3=holdOf(3),h7=holdOf(7);if(k===3)pos.z-=h3*.45*(1-f);if(k===7){pos.x+=sm(.1,1,h7)*2.35;look.x+=h7*3;look.y-=h7*.32}
    pos.x+=mouse.sx*(k<4?.07:.022);pos.y+=mouse.sy*(k<4?.045:.014);
    cam.position.copy(pos);cam.lookAt(look);const c=narrow?3:2;cam.setViewOffset(W,H,mix(A[c][0],B[c][0],f)*W,mix(A[c][1],B[c][1],f)*H,W,H);cam.updateMatrixWorld();
    const want=force===null?sm(4.75,5.0,u)*0+sm(6.2,6.95,u):force;dayNow=calm||snap?want:mix(dayNow,want,1-Math.exp(-dt*2.6));if(Math.abs(dayNow-want)<.002)dayNow=want;rU.day.value=dayNow;{const l=want>.5?'Night':'Day';if(l!==lab){lab=l;sunB.querySelector('span').textContent=l}}
    rU.key.value.copy(LAMP).sub(V(-.1,.8,.1)).lerp(V(2.95,1.58,1.05),dayNow).normalize();
    {const a=sm(3.4,4,u)*(1-sm(4.3,4.9,u)),b=sm(4.3,4.9,u)*(1-sm(5.4,6,u));rU.pool.value.set(mix(.35,1.02,b/(a+b+1e-4)),1.75,.55);rU.poolA.value=(a*.55+b)*(1-dayNow);N.shafts.visible=dayNow>.01}
    showProject(Math.min(4,Math.floor(holdOf(4)*5)));stepWipe(dt);
    N.COVER.rotation.z=mix(0,2.78,sm(4.55,5,u)*.3+sm(0,.4,holdOf(5))*.7)*(u>6?1-sm(6,6.8,u):1);
    kick=Math.max(0,kick-dt*7);N.PAPER.position.y=N.PAPER.userData.y+kick*.0022;keys.forEach(m=>m.position.y=mix(m.position.y,m.userData.y,1-Math.exp(-dt*16)));
    N.GLOBE.rotateOnAxis(V(0,1,0),calm?0:dt*.12);const t=new Date();for(const s of Object.values(spin))s.o.rotation.z=s.a-s.f(t)*Math.PI*2;
    scU.k.value=mix(.85,1.15,dayNow)*(1-sm(4.6,5,u)*.6);strips.forEach(m=>m.emissiveIntensity=mix(7,3.4,dayNow));N.bulb.material.color.setRGB(mix(11,2,dayNow),mix(6.2,1.8,dayNow),mix(2.6,1.4,dayNow));
    if(cloud>=1)rU.ron.value=0;else if(!small&&k<7){if(snap||(tick++&1)===0||!rU.ron.value){const near=u>3.45;mirror(near?.77:0,near?[N.ST_desk]:[])}}else rU.ron.value=0;
    R.setRenderTarget(rtA);if(cloud<1){R.clear();R.render(room,cam)}bloom.threshold=mix(.9,1.5,dayNow);bloom.strength=mix(.34,.2,dayNow);bloom.radius=.65;fU.tm.value=1;fU.ex.value=mix(1.9,1.35,dayNow);
    if(i===2||i===3)spots.forEach(s=>{tmp.copy(s.p).project(cam);const w=s.w;s.el.style.transform=`translate(${clamp((tmp.x*.5+.5)*W-w/2,12,W-w-12)}px,${(.5-tmp.y*.5)*H-22}px)`});
  }
  if(i<=1)drawPath(sm(0,.8,holdOf(1)));
  if(cloud<1){copyM.uniforms.s.value=rtA.texture;pass(copyM,rtB);bloom.render(R,null,rtB,dt,false)}
  fU.ca.value=cloud;if(cloud>0){cU.a.value=cloud;cU.t.value=clock;cU.go.value=sm(1.2,2.75,u)*.75+holdOf(2)*.25;pass(cloudM,rtC)}
  fU.s.value=rtB.texture;pass(finalM,null);
}

(async()=>{
  requestAnimationFrame(loop);const hdr=new RGBELoader(),L={},lm=(g,m)=>tex(`lm-${g}-${m}${LO}.webp`,false,false).then(t=>{t.channel=1;(L[g]??={})[m[0]]=t});
  const font=Promise.race([document.fonts.load('800 100px "Hanken Grotesk"'),new Promise(r=>setTimeout(r,4000))]);
  const [g,en,ed,,,eg,er,el]=await Promise.all([track(gltf.loadAsync(base+'room.glb')),track(hdr.loadAsync(base+'env-night.hdr')),track(hdr.loadAsync(base+'env-day.hdr')),
    tex(`city-night${LO}.webp`,false).then(t=>cityU.n.value=t),tex(`city-day${LO}.webp`,false).then(t=>cityU.d.value=t),tex('earth-globe.webp',false),tex('earth-region.webp',false),tex('earth-local.webp',false),
    ...['shell','desk','far','props'].flatMap(k=>[lm(k,'night'),lm(k,'day')]),font]);
  eU.g.value=eg;eU.r.value=er;eU.l.value=el;eg.wrapS=T.RepeatWrapping;cU.map=eU.l;cloudM.uniforms.map=eU.l;
  const pm=new T.PMREMGenerator(R);const E=t=>{t.mapping=T.EquirectangularReflectionMapping;return pm.fromEquirectangular(t).texture};room.environment=E(en);rU.envB.value=E(ed);
  furnish(g.scene,L);N.PAPER.userData.y=N.PAPER.position.y;
  buildName();typePaper();measure();sy=scrollY;showProject(0);goal=.97;await new Promise(r=>setTimeout(r));
  // behind the loader: visit every stop by night and day so shaders and textures are ready before the first scroll
  const breathe=()=>new Promise(r=>setTimeout(r)),gl=R.getContext(),px=new Uint8Array(4),sync=()=>{R.setRenderTarget(null);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px)};
  shots.forEach(t=>R.initTexture(t));room.traverse(o=>{o.wasCulled=o.frustumCulled;o.frustumCulled=false});
  R.setRenderTarget(rtA);R.render(space,sCam);pass(cloudM,rtC);sync();await breathe();
  for(const k of small?[3,7]:[3,5,7]){for(const d of [0,1]){rU.day.value=d;N.shafts.visible=d>0;cam.position.copy(STOPS[k][0]);cam.lookAt(STOPS[k][1]);cam.updateMatrixWorld();if(!small&&k<7)mirror(k>3?.77:0,[]);R.setRenderTarget(rtA);R.clear();R.render(room,cam);pass(copyM,rtB);bloom.render(R,null,rtB,.016,false);fU.s.value=rtB.texture;pass(finalM,null);sync();await breathe()}}
  room.traverse(o=>{o.frustumCulled=o.wasCulled});rU.day.value=0;
  // then time the study here and choose a resolution this device can hold, instead of dropping it mid-scroll
  cam.position.copy(STOPS[4][0]);cam.lookAt(STOPS[4][1]);cam.updateMatrixWorld();
  const cost=()=>{const a=[];for(let i=0;i<5;i++){sync();const t=performance.now();R.setRenderTarget(rtA);R.clear();R.render(room,cam);pass(copyM,rtB);bloom.render(R,null,rtB,.016,false);pass(finalM,null);sync();a.push(performance.now()-t)}return a.sort((x,y)=>x-y)[2]};
  for(let i=0;i<4;i++){const ms=cost();if(ms<11||Q<.6)break;Q=Math.max(.55,Q*clamp(Math.sqrt(10/ms),.7,.92));measure();await breathe()}
  let q;addEventListener('resize',()=>{clearTimeout(q);q=setTimeout(measure,80)});document.fonts.ready.then(measure);goal=1;ready=true;
})().catch(e=>{console.error(e);plain()});

