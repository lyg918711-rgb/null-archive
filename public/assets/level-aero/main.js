import { createPosture } from '../player-posture.js';
import { createEmbeddedSession } from '../embedded-session.js';
import * as THREE from 'three';
import { meadowButterfly, shoalFish, seaGull } from './wildlife.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';

const $ = id => document.getElementById(id);
const isTouch = matchMedia('(pointer:coarse)').matches;
const store = { get(k){ try{ return localStorage.getItem(k); }catch(e){ return null; } }, set(k,v){ try{ localStorage.setItem(k,v); }catch(e){} } };
let Q = store.get('aero-q') || (isTouch ? 'low' : 'high');
const HI = () => Q === 'high';

const clamp=(x,a,b)=>x<a?a:x>b?b:x;
const mix=(a,b,t)=>a+(b-a)*t;
const sstep=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};
let seed=20061130;
const rnd=()=>{seed=(seed*16807)%2147483647;return (seed-1)/2147483646;};
const rr=(a,b)=>a+(b-a)*rnd();
const C=h=>new THREE.Color(h);

// ---------- noise ----------
const PERM=new Uint8Array(512);
{const p=[...Array(256).keys()];for(let i=255;i>0;i--){const j=Math.floor(rnd()*(i+1));[p[i],p[j]]=[p[j],p[i]];}for(let i=0;i<512;i++)PERM[i]=p[i&255];}
function grad(h,x,y){switch(h&7){case 0:return x+y;case 1:return -x+y;case 2:return x-y;case 3:return -x-y;case 4:return x;case 5:return -x;case 6:return y;default:return -y;}}
function noise(x,y){const fx=Math.floor(x),fy=Math.floor(y);const X=fx&255,Y=fy&255;x-=fx;y-=fy;const u=x*x*x*(x*(x*6-15)+10),v=y*y*y*(y*(y*6-15)+10);const a=PERM[X]+Y,b=PERM[X+1]+Y;return mix(mix(grad(PERM[a],x,y),grad(PERM[b],x-1,y),u),mix(grad(PERM[a+1],x,y-1),grad(PERM[b+1],x-1,y-1),u),v);}
function fbm(x,y){return noise(x,y)*0.6+noise(x*2.1+5.3,y*2.1-1.7)*0.28+noise(x*4.3-2.2,y*4.3+9.1)*0.12;}

// ---------- terrain ----------
const ZONES=[{x:0,z:0,r:30,f:16,h:2},{x:0,z:-40,r:17,f:10,h:2},{x:-105,z:5,r:22,f:14,h:3},{x:0,z:104,r:15,f:14,h:2.5},{x:-62,z:58,r:34,f:14,h:2.4}];
const LAG={x:100,z:8,a:52,b:42};
const POOL={x:121,z:-37,lv:19.4};
function smax(a,b,k){const h=clamp(0.5+0.5*(b-a)/k,0,1);return mix(a,b,h)+k*h*(1-h);}
function terrainH(x,z){
  const r=Math.hypot(x,z);
  let h=2.6+fbm(x*0.011,z*0.011)*4.2;
  const north=sstep(-45,-95,z);
  if(north>0)h+=north*(fbm(x*0.018+7.7,z*0.018-3.1)*0.55+0.5)*12;
  for(const Z of ZONES){const d=Math.hypot(x-Z.x,z-Z.z);const m=1-sstep(Z.r,Z.r+Z.f,d);if(m>0)h=mix(h,Z.h,m);}
  const e=Math.hypot((x-LAG.x)/LAG.a,(z-LAG.z)/LAG.b);
  const lm=1-sstep(0.72,1.04,e);
  if(lm>0){const bottom=-3.4+fbm(x*0.05,z*0.05)*0.8+sstep(0.45,0.92,e)*2.0;h=mix(h,bottom,lm);}
  const di=Math.hypot(x-100,z-12);const isl=1-sstep(6,13,di);if(isl>0)h=mix(h,1.45+(1-sstep(0,6,di))*0.35,isl);
  // mesa with waterfall cliff on its south face
  const c=1-sstep(-2,4,z+22), sN=sstep(-88,-38,z), mX=sstep(92,108,x)*(1-sstep(150,166,x));
  const m=c*sN*mX;
  if(m>0.001){h=smax(h,-4+(24+fbm(x*0.07,z*0.07)*0.7)*m,1.2);
    const pm=1-sstep(7,10,Math.hypot(x-POOL.x,z-POOL.z));
    const ch=(1-sstep(3,4.6,Math.abs(x-POOL.x)))*sstep(-38,-35,z)*(1-sstep(-24.2,-23.2,z));
    const carve=Math.max(pm,ch)*sstep(0.85,0.97,m);
    if(carve>0)h=mix(h,18.5,carve);}
  h=mix(h,-13,sstep(178,232,r));
  return h;
}
function terrainN(x,z,out){const e=0.8;out.set(terrainH(x-e,z)-terrainH(x+e,z),2*e,terrainH(x,z-e)-terrainH(x,z+e)).normalize();return out;}
function inPool(x,z){return x>110&&x<132&&z>-47&&z<-23.2;}
function waterLevelAt(x,z){return inPool(x,z)&&terrainH(x,z)<POOL.lv+0.2?POOL.lv:0;}

// ---------- renderer / scene ----------
const canvas=$('c');
const renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
renderer.setSize(innerWidth,innerHeight);
renderer.toneMapping=THREE.NeutralToneMapping;
renderer.toneMappingExposure=1.0;
renderer.shadowMap.type=THREE.PCFSoftShadowMap;
const scene=new THREE.Scene();
const camera=new THREE.PerspectiveCamera(70,innerWidth/innerHeight,0.1,4200);
camera.rotation.order='YXZ';
const SUN=new THREE.Vector3(0.52,0.5,0.69).normalize();
const FOG_COL=C('#cdeeff');
scene.fog=new THREE.Fog(FOG_COL.clone(),220,1500);
const U={time:{value:0}};

// ---------- sky ----------
const SKY_GLSL=`
uniform vec3 uTop,uMid,uHor,uLow,uSunCol,uSunDir;
vec3 skyCol(vec3 d){
  float y=d.y;
  vec3 c=mix(uHor,uMid,smoothstep(0.0,0.2,y));
  c=mix(c,uTop,smoothstep(0.2,0.85,y));
  c=mix(c,uLow,1.0-smoothstep(-0.3,0.0,y));
  float s=max(dot(d,uSunDir),0.0);
  c+=uSunCol*(pow(s,1200.0)*18.0+pow(s,90.0)*0.5+pow(s,7.0)*0.16);
  return c;
}`;
const skyU={uTop:{value:C('#1764d6')},uMid:{value:C('#4aa8f4')},uHor:{value:C('#d9f4ff')},uLow:{value:C('#bfe6f7')},uSunCol:{value:C('#fff3d6')},uSunDir:{value:SUN}};
function skyMat(withTone){return new THREE.ShaderMaterial({uniforms:skyU,side:THREE.BackSide,depthWrite:false,fog:false,
  vertexShader:`varying vec3 vD;void main(){vD=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
  fragmentShader:SKY_GLSL+`varying vec3 vD;void main(){gl_FragColor=vec4(skyCol(normalize(vD)),1.0);\n${withTone?'#include <tonemapping_fragment>\n#include <colorspace_fragment>':''}}`});}
const sky=new THREE.Mesh(new THREE.SphereGeometry(2600,48,24),skyMat(true));
sky.renderOrder=-10;sky.frustumCulled=false;scene.add(sky);

// environment map from sky + green ground, so chrome and glass reflect blue sky and grass
{
  const pm=new THREE.PMREMGenerator(renderer);
  const es=new THREE.Scene();
  es.add(new THREE.Mesh(new THREE.SphereGeometry(400,32,16),skyMat(false)));
  const g=new THREE.Mesh(new THREE.CircleGeometry(380,32).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:C('#4fae3c')}));g.position.y=-40;es.add(g);
  const cl=new THREE.MeshBasicMaterial({color:new THREE.Color(1.6,1.6,1.65)});
  for(let i=0;i<9;i++){const a=i/9*Math.PI*2+0.3;const s=new THREE.Mesh(new THREE.SphereGeometry(rr(30,55),16,8),cl);s.scale.y=0.45;s.position.set(Math.cos(a)*330,rr(60,140),Math.sin(a)*330);es.add(s);}
  scene.environment=pm.fromScene(es,0.015).texture;scene.environmentIntensity=0.85;
  pm.dispose();
}

// ---------- clouds ----------
function cloudTex(){
  const cv=document.createElement('canvas');cv.width=512;cv.height=256;const g=cv.getContext('2d');
  const n=26+Math.floor(rnd()*14);
  for(let i=0;i<n;i++){
    const x=256+(rnd()+rnd()-1)*190, base=176, y=base-Math.pow(rnd(),0.8)*(110-Math.abs(x-256)*0.35), r=26+rnd()*46*(1-Math.abs(x-256)/330);
    const gr=g.createRadialGradient(x,y,r*0.1,x,y,r);gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(0.55,'rgba(255,255,255,0.92)');gr.addColorStop(1,'rgba(255,255,255,0)');
    g.fillStyle=gr;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill();
  }
  g.globalCompositeOperation='source-atop';
  const sh=g.createLinearGradient(0,60,0,210);sh.addColorStop(0,'rgba(255,255,255,0)');sh.addColorStop(1,'rgba(140,185,225,0.55)');g.fillStyle=sh;g.fillRect(0,0,512,256);
  const t=new THREE.CanvasTexture(cv);t.colorSpace=THREE.SRGBColorSpace;return t;
}
const clouds=[];
{
  const texs=[0,1,2,3,4].map(cloudTex);
  for(let i=0;i<54;i++){
    const m=new THREE.SpriteMaterial({map:texs[i%5],transparent:true,depthWrite:false,fog:false,opacity:rr(0.85,1)});
    const s=new THREE.Sprite(m);
    const a=rnd()*Math.PI*2,d=rr(420,1300),sc=rr(160,380);
    s.position.set(Math.cos(a)*d,rr(90,330)*(0.6+d/1600),Math.sin(a)*d);
    s.scale.set(sc,sc*0.5,1);s.renderOrder=-5;scene.add(s);clouds.push(s);
  }
  // a few low clouds drifting near the sky islands
  for(let i=0;i<7;i++){const s=new THREE.Sprite(new THREE.SpriteMaterial({map:texs[i%5],transparent:true,depthWrite:false,fog:false,opacity:0.9}));
    s.position.set(rr(-90,90),rr(22,60),rr(170,300));const sc=rr(40,80);s.scale.set(sc,sc*0.5,1);scene.add(s);clouds.push(s);}
}

// ---------- lights ----------
const hemi=new THREE.HemisphereLight(C('#cdeeff'),C('#5fb04a'),0.55);scene.add(hemi);
const sunL=new THREE.DirectionalLight(C('#fff6e4'),2.4);
sunL.shadow.mapSize.set(2048,2048);
const sc=sunL.shadow.camera;sc.left=-70;sc.right=70;sc.top=70;sc.bottom=-70;sc.near=1;sc.far=400;
sunL.shadow.bias=-0.0004;sunL.shadow.normalBias=0.04;
scene.add(sunL);scene.add(sunL.target);

// ---------- shared materials ----------
const M={
  chrome:new THREE.MeshStandardMaterial({color:C('#ffffff'),metalness:1,roughness:0.08}),
  white:new THREE.MeshPhysicalMaterial({color:C('#f6fbff'),roughness:0.28,clearcoat:1,clearcoatRoughness:0.08}),
  glass:new THREE.MeshPhysicalMaterial({color:C('#bff3ff'),metalness:0.1,roughness:0.04,transparent:true,opacity:0.26,clearcoat:1,side:THREE.DoubleSide,depthWrite:false,envMapIntensity:1.6}),
  glassDeck:new THREE.MeshPhysicalMaterial({color:C('#8fe6ff'),metalness:0.05,roughness:0.06,transparent:true,opacity:0.58,clearcoat:1,envMapIntensity:1.4}),
  aqua:new THREE.MeshPhysicalMaterial({color:C('#22c3f0'),roughness:0.15,clearcoat:1,emissive:C('#0a6f9a'),emissiveIntensity:0.25}),
  grassTop:new THREE.MeshPhysicalMaterial({color:C('#ffffff'),vertexColors:true,roughness:0.55,clearcoat:0.35}),
};

// ---------- collision registries ----------
const colliders=[];   // meshes walked on from above
const circles=[];     // {x,z,r,y0,y1}
const walls=[];       // segments {ax,az,bx,bz,y0,y1}
function addWall(ax,az,bx,bz,y0=-50,y1=500){walls.push({ax,az,bx,bz,y0,y1,cx:(ax+bx)/2,cz:(az+bz)/2,ext:Math.hypot(bx-ax,bz-az)/2+0.5});}
function addRing(x,z,r,y0,y1,gapA=null,gapW=0,n=48){for(let i=0;i<n;i++){const a0=i/n*Math.PI*2,a1=(i+1)/n*Math.PI*2;const am=(a0+a1)/2;if(gapA!==null){let d=Math.atan2(Math.sin(am-gapA),Math.cos(am-gapA));if(Math.abs(d)<gapW)continue;}addWall(x+Math.cos(a0)*r,z+Math.sin(a0)*r,x+Math.cos(a1)*r,z+Math.sin(a1)*r,y0,y1);}}

// mask grid (1 m) of places kept clear of trees / grass (paths, plazas, buildings)
const MASK_N=520,MASK_O=260;const mask=new Uint8Array(MASK_N*MASK_N);
function maskDisc(x,z,r){const x0=Math.floor(x-r+MASK_O),x1=Math.ceil(x+r+MASK_O),z0=Math.floor(z-r+MASK_O),z1=Math.ceil(z+r+MASK_O);for(let j=Math.max(0,z0);j<=Math.min(MASK_N-1,z1);j++)for(let i=Math.max(0,x0);i<=Math.min(MASK_N-1,x1);i++){if((i-MASK_O-x)**2+(j-MASK_O-z)**2<=r*r)mask[j*MASK_N+i]=1;}}
function masked(x,z){const i=Math.floor(x+MASK_O),j=Math.floor(z+MASK_O);if(i<0||j<0||i>=MASK_N||j>=MASK_N)return true;return mask[j*MASK_N+i]===1;}

// ---------- terrain mesh ----------
const CAUSTIC_GLSL=`
float caustic(vec2 p,float t){vec2 i=p;float c=1.0;float inten=0.005;
 for(int n=0;n<4;n++){float tt=t*(1.0-(3.5/float(n+1)));i=p+vec2(cos(tt-i.x)+sin(tt+i.y),sin(tt-i.y)+cos(tt+i.x));c+=1.0/length(vec2(p.x/(sin(i.x+tt)/inten),p.y/(cos(i.y+tt)/inten)));}
 c/=4.0;c=1.17-pow(c,1.4);return clamp(pow(abs(c),8.0),0.0,2.0);}`;
let terrain;
{
  const N=240,S=520;
  const g=new THREE.PlaneGeometry(S,S,N,N).rotateX(-Math.PI/2);
  const p=g.attributes.position,col=new Float32Array(p.count*3);
  const gA=C('#4fbd34'),gB=C('#8ad845'),gM=C('#a6e35a'),sand=C('#f2e6bc'),wet=C('#d9ead0'),rock=C('#ded8c8'),rock2=C('#c9d7dc'),tmp=new THREE.Color(),nrm=new THREE.Vector3();
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),z=p.getZ(i),h=terrainH(x,z);p.setY(i,h);
    terrainN(x,z,nrm);
    tmp.copy(gA).lerp(gB,clamp(fbm(x*0.03,z*0.03)*0.9+0.5,0,1));
    tmp.lerp(gM,sstep(-50,-110,z)*0.5);
    const wl=inPool(x,z)?POOL.lv:0;
    tmp.lerp(sand,1-sstep(wl+0.7,wl+1.7,h));
    tmp.lerp(wet,1-sstep(wl-1.5,wl+0.2,h));
    tmp.lerp(h>wl+1?rock:rock2,1-sstep(0.62,0.8,nrm.y));
    col[i*3]=tmp.r;col[i*3+1]=tmp.g;col[i*3+2]=tmp.b;
  }
  g.setAttribute('color',new THREE.BufferAttribute(col,3));
  g.computeVertexNormals();
  const mat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:0.86,envMapIntensity:0.6});
  mat.onBeforeCompile=sh=>{
    sh.uniforms.uTime=U.time;
    sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vWP;').replace('#include <worldpos_vertex>','#include <worldpos_vertex>\nvWP=(modelMatrix*vec4(transformed,1.0)).xyz;');
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vWP;uniform float uTime;'+CAUSTIC_GLSL)
     .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
      float wl=(vWP.x>110.0&&vWP.x<132.0&&vWP.z>-47.0&&vWP.z<-23.2)?19.4:0.0;
      float dep=wl-vWP.y;
      if(dep>0.0){float ca=caustic(vWP.xz*0.3,uTime*0.55);
        diffuseColor.rgb*=mix(vec3(1.0),vec3(0.62,0.93,0.95),smoothstep(0.0,2.5,dep));
        totalEmissiveRadiance+=vec3(0.6,1.0,1.0)*ca*0.32*smoothstep(0.0,0.5,dep)*exp(-dep*0.18);}`);
  };
  terrain=new THREE.Mesh(g,mat);terrain.receiveShadow=true;scene.add(terrain);
}

// ---------- water ----------
const hTex=(()=>{const n=256,d=new Uint8Array(n*n);for(let j=0;j<n;j++)for(let i=0;i<n;i++){const x=-260+(i+0.5)/n*520,z=-260+(j+0.5)/n*520;d[j*n+i]=Math.round(clamp((terrainH(x,z)+16)/40,0,1)*255);}
  const t=new THREE.DataTexture(d,n,n,THREE.RedFormat,THREE.UnsignedByteType);t.magFilter=t.minFilter=THREE.LinearFilter;t.needsUpdate=true;return t;})();
function waterMat(level,fixDepth=0){
  return new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,fog:true,
    uniforms:THREE.UniformsUtils.merge([THREE.UniformsLib.fog,{uLevel:{value:level},uFix:{value:fixDepth},uH:{value:null},uShallow:{value:C('#62f2df')},uDeep:{value:C('#0ea0dc')},uOcean:{value:C('#0b62bd')}}]),
    vertexShader:`varying vec3 vWP;\n#include <fog_pars_vertex>\nvoid main(){vec4 wp=modelMatrix*vec4(position,1.0);vWP=wp.xyz;vec4 mvPosition=viewMatrix*wp;gl_Position=projectionMatrix*mvPosition;\n#include <fog_vertex>\n}`,
    fragmentShader:`uniform float uTime,uLevel,uFix;uniform sampler2D uH;uniform vec3 uShallow,uDeep,uOcean;varying vec3 vWP;
#include <fog_pars_fragment>
${SKY_GLSL}
vec2 wv(vec2 p,vec2 d,float k,float a,float w,float t){float ph=dot(d,p)*k+t*w;return d*(a*k*cos(ph));}
void main(){
  vec2 uv=(vWP.xz+260.0)/520.0;
  float th=(uv.x>0.0&&uv.x<1.0&&uv.y>0.0&&uv.y<1.0)?texture2D(uH,uv).r*40.0-16.0:-16.0;
  float depth=uFix>0.0?uFix:uLevel-th;
  vec3 V=normalize(cameraPosition-vWP);
  float dist=length(cameraPosition-vWP);
  float t=uTime;vec2 p=vWP.xz;
  vec2 g=wv(p,normalize(vec2(1.0,0.3)),0.35,0.06,1.1,t)+wv(p,normalize(vec2(-0.4,1.0)),0.52,0.045,1.4,t)+wv(p,normalize(vec2(0.7,-0.8)),0.9,0.025,1.9,t)
        +wv(p,normalize(vec2(-1.0,-0.2)),1.6,0.014,2.6,t)+wv(p,normalize(vec2(0.2,1.0)),2.7,0.008,3.4,t)+wv(p,normalize(vec2(0.9,0.5)),4.3,0.005,4.1,t);
  g*=exp(-dist*0.006)*0.9+0.1;
  vec3 N=normalize(vec3(-g.x,1.0,-g.y));
  if(!gl_FrontFacing)N=-N;
  float ndv=max(dot(N,V),0.0);
  float fres=0.03+0.97*pow(1.0-ndv,5.0);
  vec3 R=reflect(-V,N);R.y=abs(R.y);
  vec3 refl=skyCol(normalize(R));
  float dd=1.0-exp(-max(depth,0.0)*0.32);
  vec3 wc=mix(uShallow,uDeep,dd);wc=mix(wc,uOcean,smoothstep(5.0,15.0,depth));
  float spec=pow(max(dot(R,uSunDir),0.0),260.0)*7.0;
  vec3 col=mix(wc,refl,fres*0.85)+uSunCol*spec;
  float a=mix(0.3,0.93,smoothstep(0.0,3.8,depth));a=max(a,fres*0.95);a=clamp(a+spec,0.0,1.0);
  float f=(1.0-smoothstep(0.0,0.5,depth))*(0.55+0.45*sin(p.x*1.7+t*1.3)*sin(p.y*1.3-t*1.1));
  col=mix(col,vec3(1.0),f*0.8);a=max(a,f*0.85);
  if(!gl_FrontFacing){col=mix(vec3(0.55,0.92,0.95),refl,0.25);a=0.6;}
  gl_FragColor=vec4(col,a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <fog_fragment>
}`});
}
const waterMats=[];
function mkWater(geo,level,fix=0){const m=waterMat(level,fix);m.uniforms.uH.value=hTex;m.uniforms.uTime=U.time;Object.assign(m.uniforms,skyU);waterMats.push(m);const w=new THREE.Mesh(geo,m);w.renderOrder=2;scene.add(w);return w;}
const sea=mkWater(new THREE.PlaneGeometry(6000,6000,1,1).rotateX(-Math.PI/2),0);
mkWater(new THREE.PlaneGeometry(22,24).rotateX(-Math.PI/2).translate(121,POOL.lv,-35.2),POOL.lv);

// ---------- paths ----------
const pathTex=(()=>{const cv=document.createElement('canvas');cv.width=128;cv.height=256;const g=cv.getContext('2d');
  g.fillStyle='#f8fcff';g.fillRect(0,0,128,256);
  g.fillStyle='#e3eef5';for(let y=0;y<256;y+=64){g.fillRect(14,y,100,2);} g.fillRect(63,0,2,256);
  const e=g.createLinearGradient(0,0,14,0);e.addColorStop(0,'#1aa6e0');e.addColorStop(0.6,'#6fd6ff');e.addColorStop(1,'#ffffff');g.fillStyle=e;g.fillRect(0,0,14,256);
  const e2=g.createLinearGradient(128,0,114,0);e2.addColorStop(0,'#1aa6e0');e2.addColorStop(0.6,'#6fd6ff');e2.addColorStop(1,'#ffffff');g.fillStyle=e2;g.fillRect(114,0,14,256);
  const t=new THREE.CanvasTexture(cv);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;return t;})();
const pathMat=new THREE.MeshStandardMaterial({map:pathTex,roughness:0.32,envMapIntensity:0.9,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4});
const PATHS=[
  [[22,4],[34,5],[46,6]],
  [[0,-21],[0,-29]],
  [[-17,-17],[-26,-45],[-22,-78],[5,-100],[45,-96],[85,-90],[112,-82],[126,-64],[127,-50],[126,-46]],
  [[5,-100],[-6,-132],[-40,-160]],
  [[-22,3],[-50,9],[-78,6],[-90,5]],
  [[2,22],[5,50],[0,78],[0,93]],
  [[16,17],[38,32],[56,44]],
  [[-17,15],[-32,30],[-45,42]],
];
for(const pts of PATHS){
  const curve=new THREE.CatmullRomCurve3(pts.map(p=>new THREE.Vector3(p[0],0,p[1])));
  const L=curve.getLength(),n=Math.max(2,Math.ceil(L/0.8)),w=3.2;
  const pos=[],uv=[],idx=[];
  for(let i=0;i<=n;i++){const t=i/n,c=curve.getPointAt(t),tg=curve.getTangentAt(t);const nx=-tg.z,nz=tg.x;
    for(const s of[-1,1]){const x=c.x+nx*s*w/2,z=c.z+nz*s*w/2;pos.push(x,Math.max(terrainH(x,z),terrainH(c.x,c.z))+0.06,z);uv.push(s<0?0:1,t*L/4);}
    maskDisc(c.x,c.z,w/2+1.2);
    if(i<n)idx.push(i*2,i*2+1,i*2+2,i*2+1,i*2+3,i*2+2);}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();
  const m=new THREE.Mesh(g,pathMat);m.receiveShadow=true;scene.add(m);
}

// ---------- helpers ----------
function mergeGeos(list){
  let n=0;const gs=list.map(g=>{const q=g.index?g.toNonIndexed():g;if(!q.attributes.normal)q.computeVertexNormals();n+=q.attributes.position.count;return q;});
  const pos=new Float32Array(n*3),nor=new Float32Array(n*3),col=new Float32Array(n*3);let o=0;
  for(const g of gs){const p=g.attributes.position,nm=g.attributes.normal,c=g.attributes.color;
    for(let i=0;i<p.count;i++){pos[(o+i)*3]=p.getX(i);pos[(o+i)*3+1]=p.getY(i);pos[(o+i)*3+2]=p.getZ(i);nor[(o+i)*3]=nm.getX(i);nor[(o+i)*3+1]=nm.getY(i);nor[(o+i)*3+2]=nm.getZ(i);
      if(c){col[(o+i)*3]=c.getX(i);col[(o+i)*3+1]=c.getY(i);col[(o+i)*3+2]=c.getZ(i);}else{col[(o+i)*3]=col[(o+i)*3+1]=col[(o+i)*3+2]=1;}}
    o+=p.count;}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('normal',new THREE.BufferAttribute(nor,3));g.setAttribute('color',new THREE.BufferAttribute(col,3));return g;
}
function paint(g,fn){const p=g.attributes.position,c=new Float32Array(p.count*3),t=new THREE.Color();for(let i=0;i<p.count;i++){fn(p.getX(i),p.getY(i),p.getZ(i),t);c[i*3]=t.r;c[i*3+1]=t.g;c[i*3+2]=t.b;}g.setAttribute('color',new THREE.BufferAttribute(c,3));return g;}
function add(geo,mat,x=0,y=0,z=0,o={}){const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);if(o.cast)m.castShadow=true;if(o.recv!==false)m.receiveShadow=true;if(o.parent)o.parent.add(m);else scene.add(m);if(o.collide)colliders.push(m);return m;}
function canvasTex(w,h,fn,rep){const cv=document.createElement('canvas');cv.width=w;cv.height=h;fn(cv.getContext('2d'),w,h);const t=new THREE.CanvasTexture(cv);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;if(rep){t.wrapS=t.wrapT=THREE.RepeatWrapping;}return t;}
const glowTex=canvasTex(128,128,(g)=>{const r=g.createRadialGradient(64,64,0,64,64,64);r.addColorStop(0,'rgba(255,255,255,1)');r.addColorStop(0.25,'rgba(200,255,255,0.55)');r.addColorStop(1,'rgba(120,220,255,0)');g.fillStyle=r;g.fillRect(0,0,128,128);});

// glowing aqua orb
const orbMat=new THREE.ShaderMaterial({uniforms:{uTime:U.time,uIn:{value:C('#c8fff6')},uRim:{value:C('#0b9fe8')},uGlow:{value:1.7}},
  vertexShader:`varying vec3 vN,vV,vP;void main(){vec4 mv=modelViewMatrix*vec4(position,1.0);vN=normalize(normalMatrix*normal);vV=-mv.xyz;vP=position;gl_Position=projectionMatrix*mv;}`,
  fragmentShader:`uniform float uTime,uGlow;uniform vec3 uIn,uRim;varying vec3 vN,vV,vP;void main(){vec3 n=normalize(vN),v=normalize(vV);float f=pow(1.0-max(dot(n,v),0.0),1.6);
    float sw=0.5+0.5*sin(vP.y*6.0+uTime*2.0+atan(vP.z,vP.x)*3.0);
    vec3 c=mix(uIn,uRim,f)*(uGlow*(0.85+0.15*sw));
    float s=pow(max(dot(reflect(-v,n),normalize(vec3(-0.4,0.7,0.6))),0.0),40.0);c+=vec3(2.0)*s;
    gl_FragColor=vec4(c,1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`});
function makeOrb(r,x,y,z,halo=2.6,parent){const g=new THREE.Group();g.position.set(x,y,z);
  g.add(new THREE.Mesh(new THREE.SphereGeometry(r,32,20),orbMat));
  const s=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex,color:C('#9ff4ff'),transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,opacity:0.8}));s.scale.setScalar(r*halo*2);g.add(s);
  (parent||scene).add(g);return g;}

// particle fountains: positions computed on the GPU from origin, velocity and phase
const ptUniScale={value:1};
function particles(n,fn,{size=0.18,color='#eafcff',opacity=0.85,grav=-9.8,additive=false}={}){
  const o=new Float32Array(n*3),v=new Float32Array(n*3),ph=new Float32Array(n),lf=new Float32Array(n);
  for(let i=0;i<n;i++){const r=fn(i);o.set(r.o,i*3);v.set(r.v,i*3);ph[i]=rnd();lf[i]=r.l;}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(o,3));g.setAttribute('aVel',new THREE.BufferAttribute(v,3));g.setAttribute('aPh',new THREE.BufferAttribute(ph,1));g.setAttribute('aLife',new THREE.BufferAttribute(lf,1));
  const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:additive?THREE.AdditiveBlending:THREE.NormalBlending,
    uniforms:{uTime:U.time,uG:{value:grav},uSize:{value:size},uScale:ptUniScale,uCol:{value:C(color)},uOp:{value:opacity}},
    vertexShader:`attribute vec3 aVel;attribute float aPh,aLife;uniform float uTime,uG,uSize,uScale;varying float vA;void main(){float k=fract(uTime/aLife+aPh);float t=k*aLife;vec3 p=position+aVel*t+vec3(0.0,0.5*uG*t*t,0.0);vA=smoothstep(0.0,0.06,k)*(1.0-smoothstep(0.75,1.0,k));vec4 mv=modelViewMatrix*vec4(p,1.0);gl_PointSize=max(1.5,uSize*uScale/-mv.z);gl_Position=projectionMatrix*mv;}`,
    fragmentShader:`uniform vec3 uCol;uniform float uOp;varying float vA;void main(){float d=length(gl_PointCoord-0.5);float a=(1.0-smoothstep(0.12,0.5,d))*vA*uOp;gl_FragColor=vec4(uCol,a);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    }`});
  const p=new THREE.Points(g,m);p.frustumCulled=false;p.renderOrder=4;scene.add(p);return p;
}

// ---------- glass plaza ----------
const plazaTex=canvasTex(1024,1024,(g)=>{
  g.fillStyle='#f9fdff';g.fillRect(0,0,1024,1024);g.translate(512,512);
  for(let r=150;r<500;r+=42){for(let a=0;a<64;a++){if((a+Math.floor(r/42))%2)continue;g.fillStyle='#eaf6fc';g.beginPath();g.arc(0,0,r+42,a/64*Math.PI*2,(a+1)/64*Math.PI*2);g.arc(0,0,r,(a+1)/64*Math.PI*2,a/64*Math.PI*2,true);g.fill();}}
  g.strokeStyle='#dbe9f1';g.lineWidth=2;for(let r=150;r<500;r+=42){g.beginPath();g.arc(0,0,r,0,7);g.stroke();}
  for(let a=0;a<64;a++){g.beginPath();g.moveTo(Math.cos(a/64*6.283)*150,Math.sin(a/64*6.283)*150);g.lineTo(Math.cos(a/64*6.283)*490,Math.sin(a/64*6.283)*490);g.stroke();}
  const ring=(r,w)=>{const gr=g.createRadialGradient(0,0,r-w,0,0,r+w);gr.addColorStop(0,'rgba(40,180,240,0)');gr.addColorStop(0.5,'rgba(40,180,240,1)');gr.addColorStop(1,'rgba(40,180,240,0)');g.strokeStyle=gr;g.lineWidth=w*2;g.beginPath();g.arc(0,0,r,0,7);g.stroke();};
  ring(160,8);ring(318,6);ring(488,14);
  for(let a=0;a<8;a++){g.save();g.rotate(a/8*Math.PI*2);g.fillStyle='rgba(60,200,120,0.85)';g.beginPath();g.moveTo(330,0);g.lineTo(380,-14);g.lineTo(440,0);g.lineTo(380,14);g.closePath();g.fill();g.restore();}
});
add(new THREE.CircleGeometry(24,128).rotateX(-Math.PI/2),new THREE.MeshPhysicalMaterial({map:plazaTex,roughness:0.16,clearcoat:1,clearcoatRoughness:0.05,envMapIntensity:0.9}),0,2.04,0);
add(new THREE.TorusGeometry(24,0.16,10,160).rotateX(Math.PI/2),M.chrome,0,2.08,0);
maskDisc(0,0,27);
// fountain
{
  const lp=(pts)=>pts.map(p=>new THREE.Vector2(p[0],p[1]));
  add(new THREE.LatheGeometry(lp([[6.15,0],[6.7,0],[6.85,0.72],[6.7,0.86],[6.35,0.84],[6.22,0.3]]),96),M.white,0,2.0,0,{cast:true});
  add(new THREE.CircleGeometry(6.25,64).rotateX(-Math.PI/2),new THREE.MeshStandardMaterial({color:C('#bdeefa'),roughness:0.3}),0,2.1,0);
  mkWater(new THREE.CircleGeometry(6.25,64).rotateX(-Math.PI/2).translate(0,2.62,0),2.62,0.9);
  add(new THREE.CylinderGeometry(0.3,0.45,5.6,24),M.chrome,0,4.8,0,{cast:true});
  const bowlMat=new THREE.MeshPhysicalMaterial({color:C('#9fe9ff'),roughness:0.05,metalness:0.1,transparent:true,opacity:0.55,clearcoat:1,side:THREE.DoubleSide,envMapIntensity:1.5});
  const bowl=lp([[0.3,0],[1.2,0.06],[2.8,0.5],[3.4,1.02],[3.3,1.08],[2.7,0.62],[1.2,0.2],[0.3,0.16]]);
  add(new THREE.LatheGeometry(bowl,64),bowlMat,0,4.2,0).renderOrder=3;
  mkWater(new THREE.CircleGeometry(3.05,48).rotateX(-Math.PI/2).translate(0,5.12,0),5.12,0.4);
  const b2=new THREE.LatheGeometry(bowl,48);b2.scale(0.55,0.55,0.55);add(b2,bowlMat,0,6.3,0).renderOrder=3;
  mkWater(new THREE.CircleGeometry(1.68,32).rotateX(-Math.PI/2).translate(0,6.82,0),6.82,0.3);
  makeOrb(0.62,0,7.85,0,2.8);
  circles.push({x:0,z:0,r:6.85,y0:-5,y1:20});
  const nJ=HI()?1600:700;
  particles(nJ,i=>{const k=i%4;
    if(k===0){const a=(i*0.618)%1*Math.PI*2;return {o:[Math.cos(a)*0.35,8.25,Math.sin(a)*0.35],v:[Math.cos(a)*1.55,3.3,Math.sin(a)*1.55],l:1.15};}
    if(k===1){const a=Math.floor(rnd()*12)/12*Math.PI*2+rr(-0.03,0.03);return {o:[Math.cos(a)*6.0,2.8,Math.sin(a)*6.0],v:[-Math.cos(a)*2.6,4.6+rr(-0.2,0.2),-Math.sin(a)*2.6],l:0.95};}
    const a=rnd()*Math.PI*2,top=k===2;const r=top?3.35:1.85,y=top?5.2:6.85;return {o:[Math.cos(a)*r,y,Math.sin(a)*r],v:[Math.cos(a)*0.5,0.15,Math.sin(a)*0.5],l:top?0.75:0.5};
  },{size:0.13});
}
// lamp posts with glowing orbs
for(let i=0;i<8;i++){const a=i/8*Math.PI*2+Math.PI/8,x=Math.cos(a)*20.5,z=Math.sin(a)*20.5;
  add(new THREE.CylinderGeometry(0.09,0.15,4.4,12),M.chrome,x,4.2,z,{cast:true});
  add(new THREE.TorusGeometry(0.42,0.04,8,32).rotateX(Math.PI/2),M.chrome,x,6.35,z);
  makeOrb(0.34,x,6.7,z,3);circles.push({x,z,r:0.25,y0:-5,y1:20});}

// ---------- dome garden ----------
const DOME={x:0,z:-40,r:13,y:2};
{
  const th1=Math.acos(5.6/13),gap=0.34;
  const gm=new THREE.MeshPhysicalMaterial({color:C('#c4f4ff'),metalness:0.05,roughness:0.03,transparent:true,opacity:0.2,clearcoat:1,side:THREE.DoubleSide,depthWrite:false,envMapIntensity:1.8});
  const cap=add(new THREE.SphereGeometry(13,64,20,0,Math.PI*2,0,th1),gm,DOME.x,DOME.y,DOME.z,{recv:false});cap.renderOrder=3;
  const band=add(new THREE.SphereGeometry(13,64,10,Math.PI/2+gap,Math.PI*2-gap*2,th1,Math.PI/2-th1),gm,DOME.x,DOME.y,DOME.z,{recv:false});band.renderOrder=3;
  for(let k=0;k<16;k++){const phi=k/16*Math.PI*2;const inDoor=Math.abs(Math.atan2(Math.sin(phi-Math.PI/2),Math.cos(phi-Math.PI/2)))<gap+0.05;
    const tEnd=inDoor?th1:Math.PI/2;const pts=[];for(let j=0;j<=20;j++){const t=j/20*tEnd;pts.push(new THREE.Vector3(-Math.cos(phi)*Math.sin(t)*13,Math.cos(t)*13,Math.sin(phi)*Math.sin(t)*13));}
    add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),24,0.07,6),M.chrome,DOME.x,DOME.y,DOME.z,{cast:true});}
  for(const [y,full] of [[5.6,true],[0.05,true],[10.2,true]]){const r=Math.sqrt(169-y*y);add(new THREE.TorusGeometry(r,0.08,8,96).rotateX(Math.PI/2),M.chrome,DOME.x,DOME.y+y,DOME.z);}
  add(new THREE.CircleGeometry(12.95,64).rotateX(-Math.PI/2),new THREE.MeshPhysicalMaterial({color:C('#f4fbff'),roughness:0.2,clearcoat:1}),DOME.x,DOME.y+0.05,DOME.z);
  add(new THREE.RingGeometry(3.2,9,64).rotateX(-Math.PI/2),new THREE.MeshPhysicalMaterial({color:C('#69cf43'),roughness:0.6,clearcoat:0.4}),DOME.x,DOME.y+0.08,DOME.z);
  add(new THREE.CylinderGeometry(0.8,1.1,1.2,32),M.chrome,DOME.x,DOME.y+0.6,DOME.z,{cast:true});
  const o=makeOrb(1.3,DOME.x,DOME.y+4.6,DOME.z,2.4);
  for(let i=0;i<2;i++){const t=add(new THREE.TorusGeometry(2.1+i*0.45,0.05,8,96),M.chrome,0,0,0,{parent:o});t.userData.spin=0.4+i*0.3;t.rotation.x=1.2+i*0.6;}
  addRing(DOME.x,DOME.z,12.95,-5,30,Math.PI/2,gap,64);
  circles.push({x:DOME.x,z:DOME.z,r:1.25,y0:-5,y1:30});
  maskDisc(DOME.x,DOME.z,15);
  particles(HI()?300:120,i=>{const a=rnd()*Math.PI*2,r=rr(3.4,8.6);return {o:[DOME.x+Math.cos(a)*r,DOME.y+0.2,DOME.z+Math.sin(a)*r],v:[0,rr(0.3,0.8),0],l:rr(3,6)};},{size:0.12,color:'#fff7b8',grav:0.05,additive:true,opacity:0.7});
}

// ---------- lagoon: islet gazebo, glass bridges, waterfall ----------
{
  const gx=100,gz=12,gy=terrainH(100,12)+0.06;
  add(new THREE.CylinderGeometry(4.6,4.8,0.25,48),M.white,gx,gy-0.08,gz);
  for(let i=0;i<6;i++){const a=i/6*Math.PI*2,x=gx+Math.cos(a)*3.9,z=gz+Math.sin(a)*3.9;add(new THREE.CylinderGeometry(0.13,0.13,3.3,12),M.chrome,x,gy+1.65,z,{cast:true});circles.push({x,z,r:0.22,y0:-5,y1:20});}
  const roof=add(new THREE.SphereGeometry(4.4,40,12,0,Math.PI*2,0,Math.PI/2),M.glass,gx,gy+3.25,gz,{recv:false});roof.renderOrder=3;
  add(new THREE.TorusGeometry(4.4,0.09,8,64).rotateX(Math.PI/2),M.chrome,gx,gy+3.25,gz);
  maskDisc(gx,gz,6);
}
function bridge(pts,w=3){
  const curve=new THREE.CatmullRomCurve3(pts.map(p=>new THREE.Vector3(p[0],0,p[1])));
  const L=curve.getLength(),n=Math.ceil(L/0.5);
  const yAt=(x,z)=>Math.max(0.78,terrainH(x,z)+0.12);
  const top=[],side=[],left=[],right=[];const ti=[],si=[];
  for(let i=0;i<=n;i++){const t=i/n,c=curve.getPointAt(t),tg=curve.getTangentAt(t);const nx=-tg.z,nz=tg.x;const y=yAt(c.x,c.z);
    const l=[c.x-nx*w/2,y,c.z-nz*w/2],r=[c.x+nx*w/2,y,c.z+nz*w/2];left.push(new THREE.Vector3(...l));right.push(new THREE.Vector3(...r));
    top.push(...l,...r);side.push(...l,l[0],y-0.25,l[2],...r,r[0],y-0.25,r[2]);
    if(i<n){ti.push(i*2,i*2+1,i*2+2,i*2+1,i*2+3,i*2+2);const b=i*4;si.push(b,b+4,b+1,b+1,b+4,b+5,b+2,b+3,b+6,b+3,b+7,b+6);}
    if(i%12===0&&y<1.2){const s=add(new THREE.CylinderGeometry(0.16,0.16,y+4,10),M.chrome,c.x,y/2-2,c.z);}
    maskDisc(c.x,c.z,2.4);}
  const tg=new THREE.BufferGeometry();tg.setAttribute('position',new THREE.Float32BufferAttribute(top,3));tg.setIndex(ti);tg.computeVertexNormals();
  const deck=add(tg,M.glassDeck,0,0,0,{collide:true});deck.renderOrder=3;
  const sg=new THREE.BufferGeometry();sg.setAttribute('position',new THREE.Float32BufferAttribute(side,3));sg.setIndex(si);sg.computeVertexNormals();
  add(sg,new THREE.MeshPhysicalMaterial({color:C('#1fb4ec'),roughness:0.1,clearcoat:1,side:THREE.DoubleSide}));
  for(const edge of [left,right]){
    const rail=edge.map(p=>p.clone().add(new THREE.Vector3(0,1.05,0)));
    add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rail),n,0.05,6),M.chrome,0,0,0,{cast:true});
    const pp=[],pi=[];edge.forEach((p,i)=>{pp.push(p.x,p.y,p.z,p.x,p.y+1.0,p.z);if(i<edge.length-1)pi.push(i*2,i*2+2,i*2+1,i*2+1,i*2+2,i*2+3);});
    const pg=new THREE.BufferGeometry();pg.setAttribute('position',new THREE.Float32BufferAttribute(pp,3));pg.setIndex(pi);pg.computeVertexNormals();
    add(pg,M.glass,0,0,0,{recv:false}).renderOrder=3;
    for(let i=0;i<edge.length;i+=5){const p=edge[i];add(new THREE.CylinderGeometry(0.04,0.04,1.05,6),M.chrome,p.x,p.y+0.52,p.z);}
    for(let i=0;i+2<edge.length;i+=2){const a=edge[i],b=edge[i+2];addWall(a.x,a.z,b.x,b.z,Math.min(a.y,b.y)-0.3,Math.max(a.y,b.y)+1.3);}
  }
}
bridge([[43,6],[60,8.5],[78,11],[92.5,13]]);
bridge([[107,8.5],[113,1.5],[118,-4],[120.5,-6.8]]);
{ // waterfall viewing deck
  const x=121,z=-10.5,y=0.85;
  const d=add(new THREE.CylinderGeometry(5,5,0.3,48),M.glassDeck,x,y-0.15,z,{collide:true});d.renderOrder=3;
  const gapA=Math.atan2(-6.8-z,120.5-x);
  const t=new THREE.TorusGeometry(4.9,0.05,6,80,Math.PI*2-0.8).rotateX(Math.PI/2).rotateY(-(gapA+0.4));
  add(t,M.chrome,x,y+1.05,z);
  addRing(x,z,4.9,y-0.3,y+1.4,gapA,0.4,40);
  maskDisc(x,z,6);
}
// waterfall sheet, splash and rainbow
const fallMat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,uniforms:{uTime:U.time},
  vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
  fragmentShader:`uniform float uTime;varying vec2 vUv;
  float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
  float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
  void main(){float y=1.0-vUv.y;float s=n(vec2(vUv.x*26.0,y*5.0-uTime*2.4))*0.6+n(vec2(vUv.x*60.0,y*11.0-uTime*3.6))*0.4;
   vec3 c=mix(vec3(0.55,0.92,1.0),vec3(1.0),smoothstep(0.35,0.8,s));
   float a=(0.5+0.45*s)*smoothstep(0.0,0.08,vUv.x)*(1.0-smoothstep(0.92,1.0,vUv.x))*smoothstep(0.0,0.03,y);
   gl_FragColor=vec4(c*1.15,a);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
  }`});
{
  const g=new THREE.PlaneGeometry(7.2,1,1,40);const p=g.attributes.position;
  for(let i=0;i<p.count;i++){const u=p.getX(i),v=0.5-p.getY(i);const zz=-23.4+6.5*(1-(1-v)*(1-v));p.setXYZ(i,121+u+Math.sin(v*3)*0.2,POOL.lv-v*19.7,zz);}
  g.computeVertexNormals();
  const f=add(g,fallMat,0,0,0,{recv:false});f.renderOrder=3;
  const f2g=g.clone();f2g.translate(0,0,0.35);const f2=add(f2g,fallMat,0,0,0,{recv:false});f2.scale.set(1,1,1);f2.renderOrder=3;
  particles(HI()?900:350,i=>{const x=rr(117.5,124.5);return {o:[x,0.1,-16.8+rr(-0.5,0.5)],v:[rr(-1.6,1.6),rr(2,5),rr(-0.3,2.4)],l:rr(0.6,1.1)};},{size:0.32,opacity:0.7});
  particles(HI()?160:70,i=>({o:[rr(116,126),0.5,rr(-17.5,-15)],v:[rr(-0.6,0.6),rr(0.8,1.6),rr(0.4,1.6)],l:rr(2.5,4)}),{size:2.6,opacity:0.22,grav:0.1});
  const rb=new THREE.Mesh(new THREE.RingGeometry(10,12.2,96,1,0.12,Math.PI-0.24),new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,
    vertexShader:`varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
    fragmentShader:`varying vec3 vP;void main(){float t=(length(vP.xy)-10.0)/2.2;vec3 c=0.5+0.5*cos(6.2831*(vec3(0.0,0.33,0.67)+t*0.85+0.6));float a=sin(3.1416*clamp(t,0.0,1.0))*0.22*smoothstep(0.0,3.0,vP.y);gl_FragColor=vec4(c*a,1.0);}`}));
  rb.position.set(121,-1.2,-15.5);rb.renderOrder=4;scene.add(rb);
  // cliff-top lookout balcony
  const bx=137,bz=-24.3,by=terrainH(137,-30)+0.05;
  const bal=add(new THREE.CylinderGeometry(3.4,3.4,0.3,40),M.glassDeck,bx,by-0.15,bz,{collide:true});bal.renderOrder=3;
  add(new THREE.TorusGeometry(3.3,0.05,6,80,Math.PI*1.4).rotateX(Math.PI/2).rotateY(-0.15),M.chrome,bx,by+1.05,bz);
  for(let i=0;i<40;i++){const a=i/40*Math.PI*2;if(Math.sin(a)<-0.45)continue;const a1=(i+1)/40*Math.PI*2;addWall(bx+Math.cos(a)*3.3,bz+Math.sin(a)*3.3,bx+Math.cos(a1)*3.3,bz+Math.sin(a1)*3.3,by-0.3,by+1.4);}
}

// ---------- crystal tower ----------
const TW={x:-105,z:5,y0:3.05,top:47.5,turns:3.5,ri:6.2,ro:10.4};
const twY=a=>TW.y0+a/(TW.turns*Math.PI*2)*(TW.top-TW.y0);
{
  add(new THREE.CylinderGeometry(14,14.3,0.3,64),M.white,TW.x,TW.y0-0.14,TW.z);
  add(new THREE.TorusGeometry(13.6,0.1,8,128).rotateX(Math.PI/2),M.aqua,TW.x,TW.y0+0.03,TW.z);
  maskDisc(TW.x,TW.z,16);
  const H=TW.top-TW.y0;
  const core=add(new THREE.CylinderGeometry(5.8,5.8,H-0.5,48,1,true),M.glass,TW.x,TW.y0+(H-0.5)/2,TW.z,{recv:false});core.renderOrder=3;
  const beam=new THREE.Mesh(new THREE.CylinderGeometry(1.25,1.25,H,24,1,true),new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{uTime:U.time},
    vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
    fragmentShader:`uniform float uTime;varying vec2 vUv;void main(){float s=0.55+0.45*sin(vUv.y*40.0-uTime*3.0);gl_FragColor=vec4(vec3(0.3,1.1,1.3)*s*0.9,1.0);}`}));
  beam.position.set(TW.x,TW.y0+H/2,TW.z);scene.add(beam);
  for(let y=TW.y0+5;y<TW.top-1;y+=5.5)add(new THREE.TorusGeometry(5.85,0.07,8,96).rotateX(Math.PI/2),M.chrome,TW.x,y,TW.z);
  circles.push({x:TW.x,z:TW.z,r:6.05,y0:-5,y1:TW.top-0.7});
  // ramp: visual (2 deg steps) and simplified collider (6 deg steps)
  const A=TW.turns*Math.PI*2;
  const ramp=(step,full)=>{const n=Math.ceil(A/step),pos=[],idx=[];
    for(let i=0;i<=n;i++){const a=i/n*A,y=twY(a),c=Math.cos(a),s=Math.sin(a);
      pos.push(TW.x+c*TW.ri,y,TW.z+s*TW.ri,TW.x+c*TW.ro,y,TW.z+s*TW.ro);
      if(full)pos.push(TW.x+c*TW.ri,y-0.35,TW.z+s*TW.ri,TW.x+c*TW.ro,y-0.35,TW.z+s*TW.ro);}
    const k=full?4:2;
    for(let i=0;i<n;i++){const b=i*k,d=b+k;idx.push(b,d,b+1,b+1,d,d+1);
      if(full){idx.push(b+2,b+3,d+2,b+3,d+3,d+2, b+1,d+1,b+3,b+3,d+1,d+3, b,b+2,d,b+2,d+2,d);}}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();return g;};
  add(ramp(Math.PI/90,true),M.white,0,0,0,{cast:true});
  const rc=new THREE.Mesh(ramp(Math.PI/30,false),new THREE.MeshBasicMaterial());rc.visible=false;scene.add(rc);colliders.push(rc);
  // outer edge trim, rail and glass panels
  class Helix extends THREE.Curve{constructor(r,dy,a0,a1){super();this.r=r;this.dy=dy;this.a0=a0;this.a1=a1;}getPoint(t,o=new THREE.Vector3()){const a=this.a0+(this.a1-this.a0)*t;return o.set(TW.x+Math.cos(a)*this.r,twY(a)+this.dy,TW.z+Math.sin(a)*this.r);}}
  add(new THREE.TubeGeometry(new Helix(TW.ro,-0.17,0,A),800,0.2,6),M.aqua,0,0,0);
  add(new THREE.TubeGeometry(new Helix(TW.ro-0.1,1.05,0.15,A),800,0.055,6),M.chrome,0,0,0,{cast:true});
  {const pos=[],idx=[],n=600;for(let i=0;i<=n;i++){const a=0.15+i/n*(A-0.15),y=twY(a);const x=TW.x+Math.cos(a)*(TW.ro-0.1),z=TW.z+Math.sin(a)*(TW.ro-0.1);pos.push(x,y,z,x,y+1.03,z);if(i<n)idx.push(i*2,i*2+2,i*2+1,i*2+1,i*2+2,i*2+3);}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();add(g,M.glass,0,0,0,{recv:false}).renderOrder=3;}
  for(let a=0.15;a<A;a+=Math.PI/12){add(new THREE.CylinderGeometry(0.045,0.045,1.05,6),M.chrome,TW.x+Math.cos(a)*(TW.ro-0.1),twY(a)+0.52,TW.z+Math.sin(a)*(TW.ro-0.1));}
  for(let a=0.15;a<A;a+=Math.PI/30){const b=Math.min(A,a+Math.PI/30);addWall(TW.x+Math.cos(a)*(TW.ro-0.1),TW.z+Math.sin(a)*(TW.ro-0.1),TW.x+Math.cos(b)*(TW.ro-0.1),TW.z+Math.sin(b)*(TW.ro-0.1),twY(a)-0.4,twY(b)+1.4);}
  // top deck with a hole where the ramp arrives
  {const aEnd=A%(Math.PI*2),h0=aEnd-1.25,R=[0,5.9,8.3,10.75,13];const segs=120,pos=[],idx=[];
    const inHole=(a)=>{let d=a-h0;d=((d%(Math.PI*2))+Math.PI*2)%(Math.PI*2);return d<1.25;};
    let v=0;const quad=(a0,a1,r0,r1,y,up)=>{const p=[[r0,a0],[r1,a0],[r1,a1],[r0,a1]].map(([r,a])=>[TW.x+Math.cos(a)*r,y,TW.z+Math.sin(a)*r]);pos.push(...p.flat());if(up)idx.push(v,v+3,v+1,v+1,v+3,v+2);else idx.push(v,v+1,v+3,v+1,v+2,v+3);v+=4;};
    for(let i=0;i<segs;i++){const a0=i/segs*Math.PI*2,a1=(i+1)/segs*Math.PI*2;for(let k=0;k<4;k++){if(k>=1&&k<=2&&inHole((a0+a1)/2))continue;quad(a0,a1,R[k],R[k+1],TW.top,true);quad(a0,a1,R[k],R[k+1],TW.top-0.45,false);}}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();
    add(g,M.white,0,0,0,{collide:true,cast:true});
    add(new THREE.CylinderGeometry(13,13,0.45,96,1,true),M.aqua,TW.x,TW.top-0.22,TW.z);
    add(new THREE.TorusGeometry(12.8,0.06,8,128).rotateX(Math.PI/2),M.chrome,TW.x,TW.top+1.05,TW.z);
    const rg=add(new THREE.CylinderGeometry(12.8,12.8,1.03,96,1,true),M.glass,TW.x,TW.top+0.52,TW.z,{recv:false});rg.renderOrder=3;
    addRing(TW.x,TW.z,12.8,TW.top-0.3,TW.top+2.5,null,0,64);
  }
  const to=makeOrb(3,TW.x,TW.top+6,TW.z,2.2);
  for(let i=0;i<3;i++){const t=add(new THREE.TorusGeometry(4.2+i*0.5,0.07,8,128),M.chrome,0,0,0,{parent:to});t.userData.spin=0.25+i*0.15;t.rotation.x=0.9+i*0.7;}
}

// ---------- sky gate (lift station) ----------
add(new THREE.CylinderGeometry(10,10.3,0.3,64),M.white,0,2.42,104);
add(new THREE.TorusGeometry(9.7,0.1,8,96).rotateX(Math.PI/2),M.aqua,0,2.6,104);
maskDisc(0,104,12);
{const arch=add(new THREE.TorusGeometry(5.6,0.24,16,96,Math.PI),M.chrome,0,2.55,104,{cast:true});
 add(new THREE.TorusGeometry(5.6,0.1,8,96,Math.PI),new THREE.MeshBasicMaterial({color:new THREE.Color(0.4,1.6,1.9)}),0,2.55,104.0).position.z=103.8;
 circles.push({x:-5.6,z:104,r:0.35,y0:-5,y1:12},{x:5.6,z:104,r:0.35,y0:-5,y1:12});}

// ---------- sky islands ----------
const ISL=[{x:0,y:30,z:160,R:14,s:1},{x:-40,y:47,z:198,R:11,s:2},{x:40,y:35.5,z:192,R:10,s:3},{x:0,y:66,z:240,R:17,s:4}];
function islandTop(I,x,z){const dx=x-I.x,dz=z-I.z,f=Math.hypot(dx,dz)/I.R;return I.y+0.5*fbm(x*0.12+I.s,z*0.12)*(1-f*f)+0.25*(1-f*f);}
for(const I of ISL){
  const seg=56,rings=[];const edge=a=>I.R*(1+0.13*noise(Math.cos(a)*1.4+I.s*3,Math.sin(a)*1.4));
  const pos=[],col=[],idx=[];const gT=C('#7fd84a'),gE=C('#55be35'),s1=C('#f4e2b8'),s2=C('#d4b585'),s3=C('#b89a74'),t=new THREE.Color();
  pos.push(I.x,islandTop(I,I.x,I.z),I.z);t.copy(gT);col.push(t.r,t.g,t.b);
  const ringF=[0.2,0.4,0.6,0.78,0.9,0.97,1.0,1.03,0.98,0.85,0.68,0.5,0.32,0.15,0.04];
  const ringY=(k,f,x,z)=>k<6?islandTop(I,x,z):[ -0.25,-0.75,-1.8,-I.R*0.42,-I.R*0.68,-I.R*0.9,-I.R*1.08,-I.R*1.22,-I.R*1.32][k-6]+I.y;
  for(let k=0;k<ringF.length;k++){for(let j=0;j<seg;j++){const a=j/seg*Math.PI*2,r=edge(a)*ringF[k]*(k>8?(1+0.12*noise(a*2+k,I.s)):1);const x=I.x+Math.cos(a)*r,z=I.z+Math.sin(a)*r;
      pos.push(x,ringY(k,ringF[k],x,z)+(k>8?noise(x*0.3,z*0.3)*0.8:0),z);
      if(k<6)t.copy(gT).lerp(gE,k/6);else if(k<8)t.copy(gE).lerp(s1,(k-6)/2);else t.copy(s1).lerp(s2,(k-8)/4).lerp(s3,Math.max(0,(k-12)/3));
      col.push(t.r,t.g,t.b);}}
  for(let j=0;j<seg;j++){const j1=(j+1)%seg;idx.push(0,1+j1,1+j);}
  for(let k=0;k<ringF.length-1;k++)for(let j=0;j<seg;j++){const j1=(j+1)%seg,a=1+k*seg+j,b=1+k*seg+j1,c=1+(k+1)*seg+j,d=1+(k+1)*seg+j1;idx.push(a,b,c,b,d,c);}
  const tip=pos.length/3;pos.push(I.x,I.y-I.R*1.5,I.z);t.copy(s3);col.push(t.r,t.g,t.b);
  const last=1+(ringF.length-1)*seg;for(let j=0;j<seg;j++){const j1=(j+1)%seg;idx.push(last+j,last+j1,tip);}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));g.setIndex(idx);g.computeVertexNormals();
  I.mesh=add(g,M.grassTop,0,0,0,{collide:true,cast:true});
}
// falls off island 2
particles(HI()?700:260,i=>{const a=rr(2.4,2.9),r=11.2;return {o:[ISL[1].x+Math.cos(a)*r,ISL[1].y-0.1,ISL[1].z+Math.sin(a)*r],v:[Math.cos(a)*1.2,rr(-0.2,0.3),Math.sin(a)*1.2],l:rr(2.2,3.2)};},{size:0.35,opacity:0.75});
// glass stepping stones between island 1 and island 3
const STONES=[];
{const I1=ISL[0],I3=ISL[2];const dx=I3.x-I1.x,dz=I3.z-I1.z,d=Math.hypot(dx,dz),ux=dx/d,uz=dz/d;
 const sx=I1.x+ux*(I1.R+1.2),sz=I1.z+uz*(I1.R+1.2),ex=I3.x-ux*(I3.R+1.0),ez=I3.z-uz*(I3.R+1.0);
 const n=Math.round(Math.hypot(ex-sx,ez-sz)/2.5);
 for(let i=0;i<=n;i++){const t=i/n,x=mix(sx,ex,t)+Math.sin(i*1.3)*0.6,z=mix(sz,ez,t),y=mix(I1.y+0.35,I3.y+0.2,t);
   const s=add(new THREE.CylinderGeometry(1.0,0.85,0.3,6),M.glassDeck,x,y-0.15,z,{collide:true});s.renderOrder=3;s.rotation.y=i*0.4;
   add(new THREE.TorusGeometry(0.97,0.045,6,6).rotateX(Math.PI/2),M.chrome,x,y,z).rotation.y=i*0.4+Math.PI/6;
   STONES.push([x,y,z]);}}
// sky garden orb on the top island
{const I4=ISL[3];const o=makeOrb(4.5,I4.x,I4.y+9,I4.z+3,2.1);for(let i=0;i<3;i++){const t=add(new THREE.TorusGeometry(6.2+i*0.7,0.09,8,160),M.chrome,0,0,0,{parent:o});t.userData.spin=0.2+i*0.12;t.rotation.x=0.6+i*0.8;}
 for(let i=0;i<6;i++){const a=i/6*Math.PI*2,x=I4.x+Math.cos(a)*8,z=I4.z+3+Math.sin(a)*8,y=islandTop(I4,x,z);add(new THREE.CylinderGeometry(0.12,0.16,2.2,10),M.chrome,x,y+1.1,z,{cast:true});makeOrb(0.32,x,y+2.5,z,3);circles.push({x,z,r:0.25,y0:y-2,y1:y+5});}}

// ---------- bubble lifts ----------
const LIFTS=[
  {a:[0,104],b:[0,152],name:'一号浮岛'},
  {a:[-6,166],b:[-39,194],name:'二号浮岛'},
  {a:[-44,201],b:[-6,232],name:'天空花园'},
  {a:[42,195],b:[6,232],name:'天空花园'},
  {a:[0,248],b:[0,16],name:'玻璃广场'},
];
const liftBeamMat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,uniforms:{uTime:U.time},
  vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
  fragmentShader:`uniform float uTime;varying vec2 vUv;void main(){float s=0.6+0.4*sin(vUv.y*24.0-uTime*4.0);float a=(1.0-vUv.y)*(1.0-vUv.y)*0.55*s;gl_FragColor=vec4(vec3(0.35,1.0,1.2)*a,1.0);}`});
function surfaceY(x,z,from=200){return Math.max(terrainH(x,z),colliderTop(x,z,from,400));}
const DOWN=new THREE.Vector3(0,-1,0),ray=new THREE.Raycaster(),_rv=new THREE.Vector3();
function colliderTop(x,z,fromY,far){_rv.set(x,fromY,z);ray.set(_rv,DOWN);ray.far=far;const h=ray.intersectObjects(colliders,false);return h.length?h[0].point.y:-Infinity;}
scene.updateMatrixWorld(true);
for(const L of LIFTS){
  const y=surfaceY(L.a[0],L.a[1]);L.ay=y;L.by=surfaceY(L.b[0],L.b[1]);
  add(new THREE.CylinderGeometry(1.6,1.75,0.16,40),M.white,L.a[0],y+0.06,L.a[1]);
  add(new THREE.TorusGeometry(1.42,0.07,8,64).rotateX(Math.PI/2),new THREE.MeshBasicMaterial({color:new THREE.Color(0.4,1.7,2.0)}),L.a[0],y+0.16,L.a[1]);
  const b=new THREE.Mesh(new THREE.CylinderGeometry(1.35,1.35,7,32,1,true),liftBeamMat);b.position.set(L.a[0],y+3.6,L.a[1]);b.renderOrder=4;scene.add(b);
}

// ---------- instancing helper ----------
const _m4=new THREE.Matrix4(),_q=new THREE.Quaternion(),_s=new THREE.Vector3(),_p=new THREE.Vector3(),_e=new THREE.Euler(),_c=new THREE.Color();
function setInst(mesh,i,x,y,z,ry,sx,sy=sx,sz=sx,rx=0,rz=0){_e.set(rx,ry,rz);_q.setFromEuler(_e);_p.set(x,y,z);_s.set(sx,sy,sz);_m4.compose(_p,_q,_s);mesh.setMatrixAt(i,_m4);}

// ---------- leafy trees: branching trunks with leaf-cluster cards ----------
const leafTex=canvasTex(512,512,(g,w,h)=>{
  g.clearRect(0,0,w,h);
  const twigs=[];g.strokeStyle='#7a6440';g.lineCap='round';
  for(let i=0;i<7;i++){const a=i/7*Math.PI*2+rr(-0.3,0.3);twigs.push(a);g.lineWidth=4;g.beginPath();g.moveTo(256,256);g.quadraticCurveTo(256+Math.cos(a+0.3)*90,256+Math.sin(a+0.3)*90,256+Math.cos(a)*185,256+Math.sin(a)*185);g.stroke();}
  for(let i=0;i<290;i++){const a=twigs[i%7]+rr(-0.4,0.4),d=rr(16,190);const x=256+Math.cos(a)*d,y=256+Math.sin(a)*d;const l=rr(36,60)*(1-d/520);
    g.save();g.translate(x,y);g.rotate(a-Math.PI/2+rr(-1.1,1.1));g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(l*0.36,l*0.42,0,l);g.quadraticCurveTo(-l*0.36,l*0.42,0,0);
    g.fillStyle=`hsl(${Math.round(rr(82,112))},${Math.round(rr(45,72))}%,${Math.round(rr(50,80))}%)`;g.fill();
    g.strokeStyle='rgba(255,255,255,0.28)';g.lineWidth=1.3;g.beginPath();g.moveTo(0,l*0.1);g.lineTo(0,l*0.88);g.stroke();g.restore();}
});
function taperTube(curve,segs,r0,r1,rad){const pos=[],idx=[];const fr=curve.computeFrenetFrames(segs,false);
  for(let i=0;i<=segs;i++){const t=i/segs,p=curve.getPointAt(t),N=fr.normals[i],Bn=fr.binormals[i],r=mix(r0,r1,t);
    for(let j=0;j<=rad;j++){const a=j/rad*Math.PI*2,c=Math.cos(a),s=Math.sin(a);pos.push(p.x+r*(c*N.x+s*Bn.x),p.y+r*(c*N.y+s*Bn.y),p.z+r*(c*N.z+s*Bn.z));}}
  for(let i=0;i<segs;i++)for(let j=0;j<rad;j++){const a=i*(rad+1)+j,b=a+rad+1;idx.push(a,a+1,b,b,a+1,b+1);}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();return g;}
const _V=(x,y,z)=>new THREE.Vector3(x,y,z);
function leafCards(list,cc,R,H,dark,light){ // list of [point, size]
  const pos=[],nor=[],uv=[],col=[],idx=[];const D=new THREE.Vector3(),N=new THREE.Vector3(),n=new THREE.Vector3(),T=new THREE.Vector3(),Bv=new THREE.Vector3(),cl=new THREE.Color();
  for(const [p,s] of list){
    D.set((p.x-cc.x)/R,(p.y-cc.y)/(H*0.5),(p.z-cc.z)/R);const depth=Math.min(1,D.length());
    N.copy(D).normalize();N.y+=0.35;N.normalize();
    const ht=clamp((p.y-(cc.y-H*0.5))/H,0,1);
    cl.set(dark).lerp(_c.set(light),clamp(0.1+ht*0.55+depth*0.4,0,1));cl.offsetHSL(rr(-0.025,0.02),0,rr(-0.05,0.04));
    n.set(rr(-1,1),rr(-1,1),rr(-1,1)).normalize();
    for(let q=0;q<2;q++){
      if(q===1){T.set(rr(-1,1),rr(-1,1),rr(-1,1));n.cross(T).normalize();}
      T.set(0,1,0);if(Math.abs(n.y)>0.9)T.set(1,0,0);T.cross(n).normalize();Bv.copy(n).cross(T);
      const b=pos.length/3;
      for(const [su,sv] of [[-1,-1],[1,-1],[1,1],[-1,1]]){pos.push(p.x+(T.x*su+Bv.x*sv)*s/2,p.y+(T.y*su+Bv.y*sv)*s/2,p.z+(T.z*su+Bv.z*sv)*s/2);nor.push(N.x,N.y,N.z);uv.push((su+1)/2,(sv+1)/2);col.push(cl.r,cl.g,cl.b);}
      idx.push(b,b+1,b+2,b,b+2,b+3);}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));g.setIndex(idx);return g;}
function buildTree(o){
  const bark=[];const lx=rr(-0.35,0.35),lz=rr(-0.35,0.35);
  const top=_V(lx,o.h,lz);
  const trunk=new THREE.CatmullRomCurve3([_V(0,-0.4,0),_V(lx*0.2+rr(-0.12,0.12),o.h*0.4,lz*0.2+rr(-0.12,0.12)),_V(lx*0.6,o.h*0.75,lz*0.6),top]);
  bark.push(taperTube(trunk,9,o.r,o.r*0.55,8));
  bark.push(new THREE.CylinderGeometry(o.r*1.05,o.r*1.7,0.7,8).translate(0,0.05,0));
  const cc=_V(top.x,o.h+o.H*0.42,top.z);const ends=[];
  for(let k=0;k<o.nb;k++){const a=k/o.nb*Math.PI*2+rr(-0.4,0.4);const s=trunk.getPointAt(rr(0.62,0.95));
    const e=_V(cc.x+Math.cos(a)*o.R*rr(0.55,0.85),cc.y+o.H*rr(-0.12,0.32),cc.z+Math.sin(a)*o.R*rr(0.55,0.85));
    const m=s.clone().lerp(e,0.5);m.y+=o.H*0.12;
    const br=new THREE.QuadraticBezierCurve3(s,m,e);bark.push(taperTube(br,6,o.r*0.5,o.r*0.12,6));ends.push(e);
    for(let j=0;j<2;j++){const p=br.getPointAt(rr(0.45,0.8));const b=Math.atan2(e.z-s.z,e.x-s.x)+(j?1:-1)*rr(0.5,1.0);
      const e2=_V(p.x+Math.cos(b)*o.R*0.45,p.y+o.H*rr(0.05,0.3),p.z+Math.sin(b)*o.R*0.45);
      bark.push(taperTube(new THREE.LineCurve3(p,e2),2,o.r*0.17,o.r*0.05,5));ends.push(e2);}}
  const list=[];
  for(let i=0;i<o.nc;i++){let p;
    if(i<ends.length*2){const e=ends[i%ends.length];p=e.clone().add(_V(rr(-1,1),rr(-0.4,1),rr(-1,1)).multiplyScalar(o.card*0.55));}
    else{const u=rnd()*2-1,a=rnd()*Math.PI*2,rad=Math.pow(rnd(),0.3)*0.95,sq=Math.sqrt(1-u*u);
      p=_V(cc.x+Math.cos(a)*sq*o.R*rad,cc.y+u*o.H*0.5*rad,cc.z+Math.sin(a)*sq*o.R*rad);if(p.y<o.h*0.9)p.y=o.h*0.9+rnd()*0.6;}
    list.push([p,o.card*rr(0.8,1.25)]);}
  const barkG=mergeGeos(bark.map(g=>paint(g,(x,y,z,c)=>c.set('#6e5038').lerp(_c.set('#a58360'),clamp(y/(o.h+2),0,1)*0.8+rnd()*0.1))));
  return {bark:barkG,leaf:leafCards(list,cc,o.R,o.H,o.dark,o.light)};}
const SPECIES=[
  {h:3.0,r:0.3,R:3.3,H:4.4,nb:5,nc:88,card:1.7,dark:'#22701c',light:'#b8ec50'},
  {h:2.2,r:0.25,R:2.5,H:3.6,nb:4,nc:62,card:1.45,dark:'#1d6922',light:'#94de4c'},
  {h:4.2,r:0.22,R:1.85,H:6.4,nb:5,nc:68,card:1.3,dark:'#2a7a20',light:'#c8f05c'},
].map(buildTree);
const bushGeo=(()=>{const list=[];const cc=_V(0,0.55,0);for(let i=0;i<16;i++){const a=rnd()*Math.PI*2,r=Math.sqrt(rnd())*0.85;list.push([_V(Math.cos(a)*r,0.35+rnd()*0.65*(1-r*0.5),Math.sin(a)*r),rr(0.8,1.15)]);}
  return leafCards(list,cc,1.0,1.1,'#1f6a1e','#8fd84a');})();
const barkMat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:0.85,envMapIntensity:0.5});
const leafMat=new THREE.MeshStandardMaterial({map:leafTex,vertexColors:true,alphaTest:0.5,alphaToCoverage:true,side:THREE.DoubleSide,roughness:0.6,envMapIntensity:0.55});
leafMat.onBeforeCompile=sh=>{sh.uniforms.uTime=U.time;
  sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nuniform float uTime;').replace('#include <begin_vertex>',`#include <begin_vertex>
  #ifdef USE_INSTANCING
  vec4 io=instanceMatrix*vec4(0.0,0.0,0.0,1.0);
  #else
  vec4 io=vec4(0.0);
  #endif
  float wk=max(position.y-1.2,0.0)*0.025;
  transformed.x+=sin(uTime*1.3+io.x*0.21+position.y*0.5)*wk+sin(uTime*3.1+position.x*2.0+position.z*1.7)*0.035;
  transformed.z+=cos(uTime*1.1+io.z*0.17+position.y*0.4)*wk+cos(uTime*2.7+position.z*2.3+position.x)*0.035;`);
  sh.fragmentShader=sh.fragmentShader.replace('#include <normal_fragment_begin>','float faceDirection=1.0;\nvec3 normal=normalize(vNormal);\nvec3 nonPerturbedNormal=normal;')
    .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*0.14;');};
const EXTRA_TREES=[]; // [x,y,z,scale,species] planted by the new areas below

// ---------- merged static batches ----------
const BATCH=new Map();
function bat(mat,geo,cast=true){const k=mat.uuid+(cast?'c':'n');if(!BATCH.has(k))BATCH.set(k,{mat,cast,g:[]});BATCH.get(k).g.push(geo);}
function flushBatch(){for(const b of BATCH.values()){const m=new THREE.Mesh(mergeGeos(b.g),b.mat);m.castShadow=b.cast;m.receiveShadow=true;scene.add(m);}BATCH.clear();}

// ---------- cloud atrium: white and glass campus ----------
const CP={x:-62,z:58,y:2.4};
const gx=u=>CP.x+u,gz=v=>CP.z+v,gy=y=>CP.y+y;
function bxg(u0,u1,y0,y1,v0,v1){return new THREE.BoxGeometry(u1-u0,y1-y0,v1-v0).translate(gx((u0+u1)/2),gy((y0+y1)/2),gz((v0+v1)/2));}
function B(mat,u0,u1,y0,y1,v0,v1,cast=true){bat(mat,bxg(u0,u1,y0,y1,v0,v1),cast);}
function Bs(mat,u0,u1,y0,y1,v0,v1){const m=new THREE.Mesh(bxg(u0,u1,y0,y1,v0,v1),mat);m.receiveShadow=true;scene.add(m);return m;}
function W(u0,v0,u1,v1,y0,y1){addWall(gx(u0),gz(v0),gx(u1),gz(v1),gy(y0),gy(y1));}
function colMesh(geo){const m=new THREE.Mesh(geo,M.white);m.visible=false;scene.add(m);colliders.push(m);return m;}
// shape (u,v) helper: extruded upward, shape coords (u,-v)
function upExtrude(shape,depth,y){return new THREE.ExtrudeGeometry(shape,{depth,bevelEnabled:false,curveSegments:36}).rotateX(-Math.PI/2).translate(CP.x,gy(y),CP.z);}
function sector(r1,r2,a0,a1,cu,cv){const s=new THREE.Shape();const n=Math.max(2,Math.ceil(Math.abs(a1-a0)/0.12));
  for(let i=0;i<=n;i++){const a=mix(a0,a1,i/n);const x=cu+Math.cos(a)*r2,y=-(cv+Math.sin(a)*r2);i?s.lineTo(x,y):s.moveTo(x,y);}
  for(let i=n;i>=0;i--){const a=mix(a0,a1,i/n);s.lineTo(cu+Math.cos(a)*r1,-(cv+Math.sin(a)*r1));}return s;}
const MW=new THREE.MeshPhysicalMaterial({color:C('#f7fbff'),roughness:0.25,clearcoat:1,clearcoatRoughness:0.06,emissive:C('#ffffff'),emissiveIntensity:0.16});
const floorGloss=new THREE.MeshPhysicalMaterial({color:C('#eef6fb'),roughness:0.14,clearcoat:1,clearcoatRoughness:0.1,envMapIntensity:1.5,emissive:C('#dcecf7'),emissiveIntensity:0.14});
const fGlass=new THREE.MeshPhysicalMaterial({color:C('#79c6ff'),metalness:0.35,roughness:0.03,transparent:true,opacity:0.36,depthWrite:false,side:THREE.DoubleSide,envMapIntensity:2.2,clearcoat:1});
const fGlassSolid=new THREE.MeshPhysicalMaterial({color:C('#5aa6ec'),metalness:0.72,roughness:0.05,envMapIntensity:1.9,clearcoat:1,emissive:C('#1d5aa0'),emissiveIntensity:0.18});
const tealM=new THREE.MeshPhysicalMaterial({color:C('#52d6c6'),roughness:0.3,clearcoat:0.9,emissive:C('#1b8077'),emissiveIntensity:0.28});
const greenFloor=new THREE.MeshPhysicalMaterial({color:C('#63cf6e'),roughness:0.2,clearcoat:1,emissive:C('#2a7f30'),emissiveIntensity:0.2});
const coralM=new THREE.MeshPhysicalMaterial({color:C('#ec5b4a'),roughness:0.35,clearcoat:0.8,emissive:C('#7a1f15'),emissiveIntensity:0.2});
const stripM=new THREE.MeshBasicMaterial({color:new THREE.Color(2.2,2.6,2.8)});
const greenStrip=new THREE.MeshBasicMaterial({color:new THREE.Color(0.8,2.4,0.5)});
const circTex=canvasTex(256,256,(g)=>{g.fillStyle='rgba(255,255,255,0.72)';g.fillRect(0,0,256,256);for(let i=0;i<26;i++){const r=rr(10,46),x=rr(0,256),y=rr(0,256);
  for(const [ox,oy] of [[0,0],[256,0],[-256,0],[0,256],[0,-256]]){g.strokeStyle='rgba(255,255,255,1)';g.lineWidth=rr(2,4);g.beginPath();g.arc(x+ox,y+oy,r,0,Math.PI*2);g.stroke();g.fillStyle='rgba(255,255,255,0.14)';g.fill();}}},true);
const greenGlass=new THREE.MeshPhysicalMaterial({color:C('#a6ec46'),map:circTex,transparent:true,opacity:0.62,depthWrite:false,side:THREE.DoubleSide,roughness:0.08,clearcoat:1,emissive:C('#5cc21c'),emissiveIntensity:0.35});
// hex tile floor
const hexFloorTex=(()=>{const s=128/Math.sqrt(3),dy=1.5*s,H=Math.round(4*dy);const t=canvasTex(512,H,(g)=>{g.fillStyle='#a9bdcc';g.fillRect(0,0,512,H);
  for(let r=-1;r<=4;r++)for(let c=-1;c<=4;c++){const cx=c*128+((r&1)?64:0),cy=r*dy;const k=((((c%4)+4)%4)*7+(((r%4)+4)%4)*13)%9;
    const L=88+k*1.1;g.fillStyle=`hsl(204,${22+k}%,${L}%)`;g.beginPath();for(let i=0;i<6;i++){const a=Math.PI/6+i*Math.PI/3;g.lineTo(cx+Math.cos(a)*(s-3),cy+Math.sin(a)*(s-3));}g.closePath();g.fill();
    const gr=g.createLinearGradient(cx-s,cy-s,cx+s,cy+s);gr.addColorStop(0,'rgba(255,255,255,0.35)');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.fill();}},true);
  t.repeat.set(30/4.8,36/(4.8*H/512));return t;})();
const hexMat=new THREE.MeshPhysicalMaterial({map:hexFloorTex,roughness:0.2,clearcoat:0.8,clearcoatRoughness:0.12,envMapIntensity:1.1,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4});
{const m=new THREE.Mesh(new THREE.PlaneGeometry(30,36).rotateX(-Math.PI/2).translate(gx(-1),gy(0.04),gz(4)),hexMat);m.receiveShadow=true;scene.add(m);}
maskDisc(CP.x,CP.z,22);maskDisc(gx(-1),gz(15),14);

// main building: footprint u -12..8, v 8..22
const COL={u:-8,v:17};
// ground floor columns
for(const [u,v] of [[8,8],[8,22],[-12,8],[-12,22],[-2,8]]){bat(MW,new THREE.CylinderGeometry(0.3,0.3,5,20).translate(gx(u),gy(2.5),gz(v)));circles.push({x:gx(u),z:gz(v),r:0.32,y0:gy(-1),y1:gy(16)});}
// slabs with white edge bands
{const s=new THREE.Shape();s.moveTo(-12,-8);s.lineTo(8,-8);s.lineTo(8,-22);s.lineTo(-12,-22);s.lineTo(-12,-8);const hp=new THREE.Path();hp.absarc(COL.u,-COL.v,3.55,0,Math.PI*2,true);s.holes.push(hp);
  const slab=new THREE.Mesh(upExtrude(s,0.5,5.0),floorGloss);slab.receiveShadow=true;slab.castShadow=true;scene.add(slab);colliders.push(slab);}
B(MW,-12,8,10.5,11,8,22);B(MW,-12.4,8.4,15.5,16.3,7.6,22.4);
for(const y of [5.0,10.5]){B(MW,-12.25,8.25,y,y+0.55,7.75,8.0);B(MW,-12.25,8.25,y,y+0.55,22,22.25);B(MW,-12.25,-12,y,y+0.55,7.75,22.25);B(MW,8,8.25,y,y+0.55,7.75,22.25);}
// glowing corner strips and roof edge
for(const [u,v] of [[8.3,7.7],[8.3,22.3],[-12.3,7.7],[-12.3,22.3]])B(stripM,u-0.07,u+0.07,5.0,16.3,v-0.07,v+0.07,false);
B(stripM,-12.4,8.4,15.42,15.5,7.55,7.62,false);B(stripM,8.42,8.48,15.42,15.5,7.6,22.4,false);
// facades: glass pane + white mullions
function faceU(v,u0,u1,y0,y1,mat,step=2.5){B(mat,u0,u1,y0,y1,v-0.02,v+0.02,false);const n=Math.max(1,Math.round((u1-u0)/step));for(let i=0;i<=n;i++){const u=mix(u0,u1,i/n);B(MW,u-0.06,u+0.06,y0,y1,v-0.08,v+0.08);}B(MW,u0,u1,y0,y0+0.12,v-0.09,v+0.09);B(MW,u0,u1,y1-0.1,y1,v-0.09,v+0.09);}
function faceV(u,v0,v1,y0,y1,mat,step=2.5){B(mat,u-0.02,u+0.02,y0,y1,v0,v1,false);const n=Math.max(1,Math.round((v1-v0)/step));for(let i=0;i<=n;i++){const v=mix(v0,v1,i/n);B(MW,u-0.08,u+0.08,y0,y1,v-0.06,v+0.06);}B(MW,u-0.09,u+0.09,y0,y0+0.12,v0,v1);B(MW,u-0.09,u+0.09,y1-0.1,y1,v0,v1);}
// top floor (closed, reflective)
faceU(7.95,-12,8,11,15.5,fGlassSolid,2);faceU(22.05,-12,8,11,15.5,fGlassSolid,2);faceV(-12.05,8,22,11,15.5,fGlassSolid,2);faceV(8.05,8,22,11,15.5,fGlassSolid,2);
for(const u of [-6,2])B(stripM,u-0.05,u+0.05,11,15.5,7.84,7.88,false);
// ground floor: cafe glass box with doors, back wall, west glass
faceU(12,-12,-5,0,5,fGlass);faceU(12,-1,2,0,5,fGlass);B(fGlass,-5,-1,3.2,5,11.98,12.02,false);B(MW,-5,-1,3.1,3.25,11.9,12.1);
faceV(2,12,15.5,0,5,fGlass);faceV(2,18.5,22,0,5,fGlass);B(fGlass,1.98,2.02,3.2,5,15.5,18.5,false);B(MW,1.9,2.1,3.1,3.25,15.5,18.5);
B(MW,-12,8,0,5,21.8,22.1);B(fGlass,-12,8,1.2,3.6,22.1,22.14,false);
faceV(-12,8,22,0,5,fGlass);
W(-12,12,-5,12,-1,5);W(-1,12,2,12,-1,5);W(2,12,2,15.5,-1,5);W(2,18.5,2,22,-1,5);W(-12,22,8,22,-1,5);W(-12,8,-12,22,-1,5);
// downlights
for(let u=-10;u<=6;u+=4)for(let v=10;v<=20;v+=5)bat(stripM,new THREE.CircleGeometry(0.22,16).rotateX(Math.PI/2).translate(gx(u),gy(4.97),gz(v)),false);
for(let u=-10;u<=6;u+=4)for(let v=10;v<=20;v+=4)bat(stripM,new THREE.CircleGeometry(0.2,16).rotateX(Math.PI/2).translate(gx(u),gy(10.47),gz(v)),false);
// water column with rising bubbles
const waterColMat=new THREE.ShaderMaterial({uniforms:{uTime:U.time},
  vertexShader:`varying vec2 vUv;varying vec3 vN,vV;void main(){vUv=uv;vec4 mv=modelViewMatrix*vec4(position,1.0);vN=normalize(normalMatrix*normal);vV=-mv.xyz;gl_Position=projectionMatrix*mv;}`,
  fragmentShader:`uniform float uTime;varying vec2 vUv;varying vec3 vN,vV;
  float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
  float layer(vec2 uv,float sc,float sp,float seed){vec2 g=vec2(uv.x*sc,uv.y*sc*1.9-uTime*sp);vec2 id=floor(g),f=fract(g)-0.5;float h=hash(id+seed);
    vec2 off=(vec2(hash(id+seed+3.1),hash(id+seed+7.7))-0.5)*0.45;float r=0.1+0.2*h;float d=length(f-off);
    float ring=(1.0-smoothstep(0.0,0.05,abs(d-r)))*step(0.42,h);float hl=(1.0-smoothstep(0.0,r*0.4,length(f-off-vec2(-r,r)*0.4)))*step(0.42,h);return ring*0.8+hl*0.9;}
  void main(){vec3 n=normalize(vN),v=normalize(vV);float fr=pow(1.0-abs(dot(n,v)),2.0);
    vec3 c=mix(vec3(0.03,0.38,0.92),vec3(0.3,0.78,1.0),0.5+0.5*sin(vUv.y*9.0+vUv.x*6.2832+uTime*0.4));
    float b=layer(vUv,9.0,1.1,0.0)+layer(vUv+0.37,15.0,1.7,5.0)*0.7;
    c+=vec3(0.75,0.95,1.0)*b+fr*vec3(0.55,0.85,1.0);
    float s=0.5+0.5*sin(vUv.x*6.2832*3.0+vUv.y*20.0-uTime*0.8);c+=vec3(0.12,0.2,0.25)*pow(s,8.0);
    gl_FragColor=vec4(c*1.05,1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`});
{const m=new THREE.Mesh(new THREE.CylinderGeometry(1.3,1.3,15.5,40,1,true),waterColMat);m.position.set(gx(COL.u),gy(7.75),gz(COL.v));scene.add(m);
 bat(M.chrome,new THREE.CylinderGeometry(1.42,1.42,0.25,40).translate(gx(COL.u),gy(0.12),gz(COL.v)));
 circles.push({x:gx(COL.u),z:gz(COL.v),r:1.36,y0:gy(-1),y1:gy(16)});}
// floating spiral stair around the column: 22 steps of 15 degrees, then a landing flush with the upper floor
{const parts=[];const rise=5.5/22;
 for(let k=0;k<22;k++){const a0=k*15*Math.PI/180,a1=(k+1)*15*Math.PI/180+0.02,top=(k+1)*rise;parts.push(upExtrude(sector(1.48,3.0,a0,a1,COL.u,COL.v),0.14,top-0.14));}
 parts.push(upExtrude(sector(1.48,3.6,330*Math.PI/180,2*Math.PI+0.01,COL.u,COL.v),0.14,5.36));
 const st=new THREE.Mesh(mergeGeos(parts),MW);st.castShadow=true;st.receiveShadow=true;scene.add(st);colliders.push(st);
 // glass rail around the stair opening, open over the landing
 const gapA=-15*Math.PI/180,gapW=0.3;addRing(gx(COL.u),gz(COL.v),3.72,gy(5.6),gy(6.7),gapA,gapW,40);
 const aS=gapA+gapW,aE=gapA-gapW+Math.PI*2;
 const rail=new THREE.CylinderGeometry(3.72,3.72,1.0,48,1,true,Math.PI/2-aE,aE-aS).translate(gx(COL.u),gy(6.0),gz(COL.v));bat(fGlass,rail,false);
 for(let i=0;i<=16;i++){const a=mix(aS,aE,i/16);bat(M.chrome,new THREE.CylinderGeometry(0.03,0.03,1.05,6).translate(gx(COL.u+Math.cos(a)*3.72),gy(6.02),gz(COL.v+Math.sin(a)*3.72)));}
 const tr=new THREE.TorusGeometry(3.72,0.035,6,64,aE-aS).rotateX(Math.PI/2);tr.rotateY(-aS);bat(M.chrome,tr.translate(gx(COL.u),gy(6.52),gz(COL.v)));}
// upper floor walls: lobby (glass) and teal lounge
faceU(8,-12,0,5.5,10.5,fGlass);faceU(8,0,8,5.5,10.5,fGlass);faceV(-12,8,22,5.5,10.5,fGlass);faceU(22,-12,0,5.5,10.5,fGlass);
B(tealM,0,8,5.5,10.5,21.7,22.0);
W(-12,8,8,8,5.5,10.5);W(-12,8,-12,22,5.5,10.5);W(-12,22,8,22,5.5,10.5);W(8,8,8,22,5.5,10.5);
// partition with doorway
B(tealM,-0.15,0.15,5.5,10.5,8,13);B(tealM,-0.15,0.15,5.5,10.5,16,22);B(tealM,-0.15,0.15,8.6,10.5,13,16);W(0,8,0,13,5.5,10.5);W(0,16,0,22,5.5,10.5);
// east wall with a rounded window
{const s=new THREE.Shape();s.moveTo(8,5.5);s.lineTo(22,5.5);s.lineTo(22,10.5);s.lineTo(8,10.5);s.lineTo(8,5.5);
 const hp=new THREE.Path(),x0=11.8,x1=18.2,y0=6.5,y1=9.7,r=1.0;hp.moveTo(x0+r,y0);hp.lineTo(x1-r,y0);hp.absarc(x1-r,y0+r,r,-Math.PI/2,0,false);hp.lineTo(x1,y1-r);hp.absarc(x1-r,y1-r,r,0,Math.PI/2,false);hp.lineTo(x0+r,y1);hp.absarc(x0+r,y1-r,r,Math.PI/2,Math.PI,false);hp.lineTo(x0,y0+r);hp.absarc(x0+r,y0+r,r,Math.PI,Math.PI*1.5,false);s.holes.push(hp);
 const g=new THREE.ExtrudeGeometry(s,{depth:0.3,bevelEnabled:false,curveSegments:12}).rotateY(-Math.PI/2).translate(gx(8.15),CP.y,CP.z);bat(tealM,g);
 B(M.glass,7.98,8.02,6.5,9.7,11.8,18.2,false);
 B(greenFloor,7.1,7.85,5.5,6.25,11.4,18.6);}
// lounge floor, sofa, lobby floor detail
B(greenFloor,0.15,8,5.5,5.53,8,22,false);
B(coralM,3.6,7.6,5.5,5.95,9.0,10.1);B(coralM,6.6,7.6,5.5,5.95,10.1,13.2);B(greenFloor,3.7,7.5,5.95,6.05,9.1,10.0);B(greenFloor,6.7,7.5,5.95,6.05,10.1,13.1);
B(coralM,3.6,7.6,5.95,6.6,9.0,9.3);colMesh(bxg(3.6,7.6,5.5,5.95,9.0,10.1));colMesh(bxg(6.6,7.6,5.5,5.95,10.1,13.2));
// goldfish screen
const fishTex=canvasTex(512,256,(g)=>{g.clearRect(0,0,512,256);
  const tail=g.createLinearGradient(40,0,230,0);tail.addColorStop(0,'rgba(255,214,90,0.25)');tail.addColorStop(1,'rgba(255,170,40,0.9)');g.fillStyle=tail;
  g.beginPath();g.moveTo(230,128);g.bezierCurveTo(170,60,90,10,30,40);g.bezierCurveTo(80,90,90,110,70,128);g.bezierCurveTo(90,146,80,170,30,216);g.bezierCurveTo(90,246,170,196,230,128);g.fill();
  g.strokeStyle='rgba(255,240,180,0.5)';g.lineWidth=2;for(let i=0;i<9;i++){g.beginPath();g.moveTo(228,128);g.quadraticCurveTo(150,128+(i-4)*14,50,128+(i-4)*22);g.stroke();}
  const body=g.createRadialGradient(330,110,10,320,128,120);body.addColorStop(0,'#ffe27a');body.addColorStop(0.45,'#ffa21f');body.addColorStop(1,'#ec5a12');g.fillStyle=body;
  g.beginPath();g.moveTo(215,128);g.bezierCurveTo(250,70,380,55,450,105);g.bezierCurveTo(475,122,475,138,450,152);g.bezierCurveTo(380,200,250,186,215,128);g.fill();
  g.fillStyle='rgba(255,200,80,0.75)';g.beginPath();g.moveTo(300,80);g.bezierCurveTo(320,30,380,30,390,72);g.fill();g.beginPath();g.moveTo(330,165);g.bezierCurveTo(330,215,380,220,370,172);g.fill();
  g.strokeStyle='rgba(255,250,210,0.35)';g.lineWidth=1.5;for(let x=260;x<430;x+=16)for(let y=95;y<165;y+=14){g.beginPath();g.arc(x+((y/14)%2)*8,y,7,-0.9,0.9);g.stroke();}
  g.fillStyle='#1b1b1b';g.beginPath();g.arc(430,116,8,0,Math.PI*2);g.fill();g.fillStyle='#fff';g.beginPath();g.arc(433,113,3,0,Math.PI*2);g.fill();});
const screenMat=new THREE.ShaderMaterial({uniforms:{uTime:U.time,uFish:{value:fishTex}},
  vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
  fragmentShader:`uniform float uTime;uniform sampler2D uFish;varying vec2 vUv;
  vec4 fish(vec2 uv,float i){float t=uTime*0.045+i*0.53;vec2 p=vec2(fract(t)*1.7-0.35,0.52+0.18*sin(uTime*0.35+i*2.4));float sz=0.42-i*0.12;
    vec2 l=(uv-p)*vec2(1.666,1.0)/sz+0.5;l.y+=sin(l.x*7.0-uTime*6.0)*0.035*(1.0-l.x);
    if(l.x<0.0||l.x>1.0||l.y<0.0||l.y>1.0)return vec4(0.0);vec4 c=texture2D(uFish,l);c.rgb*=1.0-i*0.25;return c;}
  void main(){vec2 uv=vUv;vec3 c=mix(vec3(0.97,0.99,1.0),vec3(0.45,0.72,0.98),pow(clamp(1.0-uv.y,0.0,1.0),1.3));
    float k=sin(uv.x*23.0+uTime*0.9+sin(uv.y*13.0+uTime*0.6)*1.6)*sin(uv.y*19.0-uTime*0.7+sin(uv.x*11.0)*1.3);c+=vec3(0.25)*pow(abs(k),6.0);
    c=mix(c,vec3(0.55,0.85,0.4),(1.0-smoothstep(0.06,0.12,uv.y))*0.8);
    vec4 f=fish(uv,1.0);c=mix(c,f.rgb,f.a);f=fish(uv,0.0);c=mix(c,f.rgb,f.a);
    gl_FragColor=vec4(c*1.15,1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`});
{const m=new THREE.Mesh(new THREE.PlaneGeometry(6,3.6).rotateY(Math.PI),screenMat);m.position.set(gx(4),gy(7.75),gz(21.62));scene.add(m);B(new THREE.MeshStandardMaterial({color:C('#111418'),roughness:0.3}),0.85,7.15,5.8,9.7,21.64,21.7,false);}
// lobby: curved reception desk, green glass panel, ceiling ring, sofas
{const dc={u:-2.8,v:21.5};const a0=215*Math.PI/180,a1=325*Math.PI/180;
 const desk=new THREE.Mesh(upExtrude(sector(2.35,2.85,a0,a1,dc.u,dc.v),1.1,5.5),MW);desk.castShadow=true;desk.receiveShadow=true;scene.add(desk);
 bat(greenStrip,upExtrude(sector(2.86,2.9,a0,a1,dc.u,dc.v),0.08,6.3),false);
 for(let i=0;i<6;i++){const a=mix(a0,a1,i/6),b=mix(a0,a1,(i+1)/6);addWall(gx(dc.u+Math.cos(a)*2.85),gz(dc.v+Math.sin(a)*2.85),gx(dc.u+Math.cos(b)*2.85),gz(dc.v+Math.sin(b)*2.85),gy(5.5),gy(6.6));}
 W(dc.u+Math.cos(a0)*2.85,dc.v+Math.sin(a0)*2.85,-5.2,21.9,5.5,6.6);W(dc.u+Math.cos(a1)*2.85,dc.v+Math.sin(a1)*2.85,-0.4,21.9,5.5,6.6);
 for(const du of [-1.0,0.9]){const a=Math.PI*1.5+du*0.35;const u=dc.u+Math.cos(a)*2.6,v=dc.v+Math.sin(a)*2.6;B(new THREE.MeshStandardMaterial({color:C('#1a2a3a'),roughness:0.2,metalness:0.4,emissive:C('#2a6aa8'),emissiveIntensity:0.6}),u-0.3,u+0.3,6.65,7.05,v+0.05,v+0.09,false);B(M.chrome,u-0.03,u+0.03,6.6,6.75,v+0.05,v+0.12);}
 Bs(greenGlass,-5.2,-0.4,5.5,8.9,21.38,21.44);B(M.chrome,-5.25,-0.35,8.9,8.96,21.36,21.46);
 const ring=new THREE.TorusGeometry(2.8,0.42,12,64).scale(1,1,0.45).rotateX(Math.PI/2).translate(gx(-5.5),gy(10.05),gz(11.4));bat(MW,ring,false);
 bat(greenStrip,new THREE.TorusGeometry(2.8,0.05,6,64).rotateX(Math.PI/2).translate(gx(-5.5),gy(9.82),gz(11.4)),false);
 bat(greenStrip,new THREE.TorusGeometry(3.6,0.04,6,64).rotateX(Math.PI/2).translate(gx(-5.5),gy(10.4),gz(11.4)),false);
 for(const [u,v,r] of [[-10,9.6,0],[-6.5,9.4,0]]){bat(MW,new THREE.CapsuleGeometry(0.42,1.6,6,12).rotateZ(Math.PI/2).scale(1,0.85,1).translate(gx(u),gy(5.88),gz(v)));bat(MW,new THREE.BoxGeometry(2.4,0.7,0.25).translate(gx(u),gy(6.2),gz(v-0.42)));W(u-1.2,v-0.4,u+1.2,v-0.4,5.5,6.3);W(u-1.2,v+0.4,u+1.2,v+0.4,5.5,6.3);}
}
// potted plants (inside and out)
function pot(u,y,v,s,sp=1){bat(MW,new THREE.CylinderGeometry(0.42*s+0.1,0.3*s+0.1,0.7*s+0.2,20).translate(gx(u),gy(y+(0.7*s+0.2)/2),gz(v)));circles.push({x:gx(u),z:gz(v),r:0.42*s+0.1,y0:gy(y-0.5),y1:gy(y+2)});EXTRA_TREES.push([gx(u),gy(y+0.5*s),gz(v),0.3*s,sp,true]);}
pot(-11.2,5.5,8.8,1);pot(-0.9,5.5,8.8,1);pot(-11.2,5.5,21.2,1);pot(1.0,5.5,21.0,0.7);pot(-11.2,0,13,1);pot(1.2,0,12.8,0.8);pot(7.4,0,21.3,1);
B(new THREE.MeshStandardMaterial({color:C('#ffffff'),roughness:0.3}),7.3,7.7,6.25,6.6,12,12.4);EXTRA_TREES.push([gx(7.5),gy(6.6),gz(12.2),0.12,2,true]);
// coffee bar inside
B(MW,-3.6,1.4,0,1.05,20.4,21.4);Bs(greenGlass,-3.6,1.4,0.1,1.0,20.37,20.4);B(MW,-3.7,1.5,1.05,1.12,20.3,21.5);B(M.chrome,-2.4,-1.6,1.12,1.62,20.7,21.2);B(M.chrome,0.0,0.6,1.12,1.4,20.7,21.2);
W(-3.6,20.4,1.4,20.4,-1,1.1);
// cafe furniture: glass tables + teal shell chairs (instanced)
const chairShell=(()=>{const g=new THREE.PlaneGeometry(0.46,0.86,6,16);const p=g.attributes.position;
  for(let i=0;i<p.count;i++){const x=p.getX(i),s=p.getY(i)+0.43;let y,z;const xs=(x/0.23)**2;
    if(s<0.42){z=0.22-s;y=0.45+0.035*xs-0.02*Math.sin(s/0.42*Math.PI);}else{const b=s-0.42,ang=Math.min(1,b/0.12)*1.35;z=-0.2-Math.sin(ang)*Math.min(b,0.12)*0.6-Math.max(0,b-0.12)*0.2;y=0.45+0.035*xs+(1-Math.cos(ang))*0.04+Math.max(0,b-0.04)*0.98;z-=0.05*xs*Math.min(1,b/0.2);}
    p.setXYZ(i,x*(1+0.08*(s<0.42?0:1)),y,z);}
  g.computeVertexNormals();return g;})();
const chairLegs=(()=>{const parts=[];for(const [x,z] of [[0.18,0.16],[-0.18,0.16],[0.18,-0.16],[-0.18,-0.16]]){const c=new THREE.LineCurve3(_V(x*0.8,0.43,z*0.8),_V(x*1.25,0,z*1.25));parts.push(new THREE.TubeGeometry(c,1,0.012,5));}return mergeGeos(parts);})();
const tableTop=new THREE.CylinderGeometry(0.75,0.75,0.04,40).translate(0,0.74,0);
const tableLegs=(()=>{const parts=[];for(let k=0;k<4;k++){const a=k*Math.PI/2+Math.PI/4;const c=new THREE.QuadraticBezierCurve3(_V(Math.cos(a)*0.45,0.72,Math.sin(a)*0.45),_V(Math.cos(a)*0.85,0.42,Math.sin(a)*0.85),_V(Math.cos(a)*0.55,0,Math.sin(a)*0.55));parts.push(new THREE.TubeGeometry(c,10,0.018,6));}
  parts.push(new THREE.TorusGeometry(0.75,0.018,6,48).rotateX(Math.PI/2).translate(0,0.72,0));return mergeGeos(parts);})();
const TABLES=[[-1.2,14.2],[-1.6,18.0],[-9.6,10.0],[4.8,10.0],[5,15],[5,19.5],[2,2],[-5,0.5],[-11,3],[7,-3]];
{const N=TABLES.length;
 const tops=new THREE.InstancedMesh(tableTop,new THREE.MeshPhysicalMaterial({color:C('#a6f4ff'),transparent:true,opacity:0.72,roughness:0.04,clearcoat:1,emissive:C('#3fd2e6'),emissiveIntensity:0.45,envMapIntensity:1.6}),N);
 const legs=new THREE.InstancedMesh(tableLegs,M.chrome,N);legs.castShadow=true;
 const shells=new THREE.InstancedMesh(chairShell,new THREE.MeshPhysicalMaterial({color:C('#4fe0d6'),roughness:0.12,clearcoat:1,side:THREE.DoubleSide,emissive:C('#14857e'),emissiveIntensity:0.25,envMapIntensity:1.3}),N*3);
 const cl=new THREE.InstancedMesh(chairLegs,M.chrome,N*3);shells.castShadow=true;
 TABLES.forEach(([u,v],i)=>{setInst(tops,i,gx(u),CP.y,gz(v),0,1);setInst(legs,i,gx(u),CP.y,gz(v),i*0.4,1);circles.push({x:gx(u),z:gz(v),r:0.78,y0:gy(-1),y1:gy(0.9)});
   const a0=rnd()*6.28;for(let k=0;k<3;k++){const a=a0+k*Math.PI*2/3+rr(-0.2,0.2),d=rr(1.0,1.15);const x=gx(u)+Math.cos(a)*d,z=gz(v)+Math.sin(a)*d;const yaw=Math.atan2(gx(u)-x,gz(v)-z)+rr(-0.25,0.25);setInst(shells,i*3+k,x,CP.y,z,yaw,1);setInst(cl,i*3+k,x,CP.y,z,yaw,1);}});
 for(const m of [tops,legs,shells,cl]){m.receiveShadow=true;scene.add(m);}}

// curved glass building west of the courtyard (not enterable)
{const cu=0,cv=-2,r1=24,r2=31,A0=150*Math.PI/180,A1=230*Math.PI/180,H=13.5,ts=Math.PI/2-A1,tl=A1-A0;
 for(const r of [r1,r2])bat(fGlassSolid,new THREE.CylinderGeometry(r,r,H,64,1,true,ts,tl).translate(gx(cu),gy(H/2),gz(cv)));
 for(const y of [0,4.4,8.8,H-0.3]){for(const r of [r1-0.12,r2+0.12])bat(MW,new THREE.CylinderGeometry(r,r,0.5,64,1,true,ts,tl).translate(gx(cu),gy(y+0.25),gz(cv)));}
 bat(MW,new THREE.RingGeometry(r1-0.2,r2+0.2,64,1,-A1,tl).rotateX(-Math.PI/2).translate(gx(cu),gy(H+0.2),gz(cv)));
 bat(stripM,new THREE.CylinderGeometry(r1-0.2,r1-0.2,0.08,64,1,true,ts,tl).translate(gx(cu),gy(H+0.25),gz(cv)),false);
 for(let a=A0;a<=A1+1e-6;a+=tl/26){for(const r of [r1-0.06,r2+0.06]){const g=new THREE.BoxGeometry(0.14,H,0.14).rotateY(-a).translate(gx(cu+Math.cos(a)*r),gy(H/2),gz(cv+Math.sin(a)*r));bat(MW,g);}}
 for(const a of [A0,A1]){const g=new THREE.BoxGeometry(r2-r1+0.4,H+0.4,0.5).translate((r1+r2)/2,0,0).rotateY(-a).translate(gx(cu),gy(H/2),gz(cv));bat(MW,g);}
 for(let k=0;k<5;k++){const a=mix(A0,A1,(k+0.5)/5);bat(stripM,new THREE.BoxGeometry(0.08,H-1,0.08).translate(gx(cu+Math.cos(a)*(r1-0.2)),gy(H/2),gz(cv+Math.sin(a)*(r1-0.2))),false);}
 for(let i=0;i<24;i++){const a=mix(A0,A1,i/24),b=mix(A0,A1,(i+1)/24);for(const r of [r1,r2])addWall(gx(cu+Math.cos(a)*r),gz(cv+Math.sin(a)*r),gx(cu+Math.cos(b)*r),gz(cv+Math.sin(b)*r));}
 for(const a of [A0,A1])addWall(gx(cu+Math.cos(a)*r1),gz(cv+Math.sin(a)*r1),gx(cu+Math.cos(a)*r2),gz(cv+Math.sin(a)*r2));
 maskDisc(gx(-25),gz(-2),9);maskDisc(gx(-22),gz(12),7);maskDisc(gx(-20),gz(-18),7);}
// slim glass tower north of the courtyard
{const tu=-4,tv=-26,H=44;const sc=(g)=>g.scale(1,1,0.72);
 bat(fGlassSolid,sc(new THREE.CylinderGeometry(5,5,H,48,1,true)).translate(gx(tu),gy(H/2),gz(tv)));
 for(let y=0;y<=H;y+=3.6)bat(MW,sc(new THREE.CylinderGeometry(5.1,5.1,0.32,48,1,true)).translate(gx(tu),gy(y+0.16),gz(tv)));
 bat(MW,sc(new THREE.CylinderGeometry(5.2,5.2,0.6,48)).translate(gx(tu),gy(H+0.3),gz(tv)));
 bat(M.chrome,sc(new THREE.TorusGeometry(4.2,0.12,8,64)).rotateX(Math.PI/2).translate(gx(tu),gy(H+2.2),gz(tv)));
 bat(M.chrome,new THREE.CylinderGeometry(0.08,0.12,7,8).translate(gx(tu),gy(H+3.5),gz(tv)));
 for(let k=0;k<6;k++){const a=k/6*Math.PI*2+0.3;bat(stripM,new THREE.BoxGeometry(0.1,H,0.1).translate(gx(tu+Math.cos(a)*5.08),gy(H/2),gz(tv+Math.sin(a)*5.08*0.72)),false);}
 for(let k=0;k<32;k++){const a=k/32*Math.PI*2,b=(k+1)/32*Math.PI*2;addWall(gx(tu+Math.cos(a)*5.1),gz(tv+Math.sin(a)*3.7),gx(tu+Math.cos(b)*5.1),gz(tv+Math.sin(b)*3.7));}
 maskDisc(gx(tu),gz(tv),7);}
// courtyard planters with trees, and benches
const benchSeat=new THREE.CapsuleGeometry(0.22,1.5,6,14).rotateZ(Math.PI/2).scale(1,0.38,1.15).translate(0,0.45,0);
const benchLegs=(()=>{const parts=[];for(const x of [-0.65,0.65])parts.push(new THREE.TorusGeometry(0.22,0.035,6,16,Math.PI).rotateY(Math.PI/2).translate(x,0.21,0));return mergeGeos(parts);})();
const BENCHES=[]; // [x,y,z,yaw]
const grassDiscM=new THREE.MeshStandardMaterial({color:C('#5cbf3e'),roughness:0.7});
for(const [u,v,s,sp] of [[9,-9,1.0,0],[-9,-10,1.1,1],[12,3,1.0,1],[-4,-15,1.0,2],[-16,6,1.0,0],[-14,-15,0.9,1],[17,-4,1.1,2]]){
  bat(MW,new THREE.TorusGeometry(1.5,0.14,8,40).rotateX(Math.PI/2).translate(gx(u),gy(0.18),gz(v)));
  bat(grassDiscM,new THREE.CircleGeometry(1.45,32).rotateX(-Math.PI/2).translate(gx(u),gy(0.22),gz(v)),false);
  EXTRA_TREES.push([gx(u),gy(0.1),gz(v),s,sp]);
  BENCHES.push([gx(u)+2.4,gy(0),gz(v),Math.PI/2]);}
EXTRA_TREES.push([gx(19),gy(-0.1),gz(15),2.0,0]); // the big tree outside the lounge window
for(const [u,v,s,sp] of [[22,-8,1.2,1],[-6,30,1.3,0],[14,28,1.1,2],[-30,24,1.2,0],[24,6,1.0,2]])EXTRA_TREES.push([gx(u),terrainH(gx(u),gz(v))-0.15,gz(v),s,sp]);
maskDisc(gx(19),gz(15),4);

// ---------- benches and lamps along the paths ----------
const PATH_LAMPS=[];
{const nearCamp=(x,z)=>x>gx(-17)&&x<gx(15)&&z>gz(-15)&&z<gz(23);
 PATHS.forEach((pts,pi)=>{const curve=new THREE.CatmullRomCurve3(pts.map(p=>new THREE.Vector3(p[0],0,p[1])));const L=curve.getLength();
  for(let d=9,k=0;d<L-4;d+=13,k++){const t=d/L,c=curve.getPointAt(t),tg=curve.getTangentAt(t);const side=(k+pi)%2?1:-1;const nx=-tg.z*side,nz=tg.x*side;
    const x=c.x+nx*3.0,z=c.z+nz*3.0;const h=terrainH(x,z);if(h<1.0||Math.hypot(x,z)<27||nearCamp(x,z)||Math.hypot(x-DOME.x,z-DOME.z)<16||Math.hypot(x-TW.x,z-TW.z)<20)continue;
    if(k%3===2){PATH_LAMPS.push([x,h,z]);circles.push({x,z,r:0.15,y0:h-1,y1:h+4});}
    else{BENCHES.push([x,h,z,Math.atan2(-nx,-nz)]);circles.push({x:x+nx*0.0,z,r:0.5,y0:h-1,y1:h+0.6});}
    maskDisc(x,z,1.2);}});}
{const bs=new THREE.InstancedMesh(benchSeat,MW,BENCHES.length),bl=new THREE.InstancedMesh(benchLegs,M.chrome,BENCHES.length);
 BENCHES.forEach((b,i)=>{setInst(bs,i,b[0],b[1],b[2],b[3],1);setInst(bl,i,b[0],b[1],b[2],b[3],1);});
 for(const m of [bs,bl]){m.castShadow=true;m.receiveShadow=true;scene.add(m);}
 const lp=new THREE.InstancedMesh(new THREE.CylinderGeometry(0.06,0.1,3.2,10).translate(0,1.6,0),M.chrome,PATH_LAMPS.length);
 const lb=new THREE.InstancedMesh(new THREE.SphereGeometry(0.26,18,12).translate(0,3.4,0),new THREE.MeshBasicMaterial({color:new THREE.Color(1.5,2.3,2.6)}),PATH_LAMPS.length);
 const lr=new THREE.InstancedMesh(new THREE.TorusGeometry(0.34,0.03,6,24).rotateX(Math.PI/2).translate(0,3.4,0),M.chrome,PATH_LAMPS.length);
 PATH_LAMPS.forEach((p,i)=>{for(const m of [lp,lb,lr])setInst(m,i,p[0],p[1],p[2],0,1);});lp.castShadow=true;for(const m of [lp,lb,lr])scene.add(m);}

// ---------- hot-air balloons ----------
const BALLOONS=[];
{const prof=[[0.35,0],[0.55,0.35],[1.2,1.2],[2.0,2.2],[2.5,3.2],[2.66,4.0],[2.56,4.8],[2.16,5.5],[1.42,6.0],[0.62,6.26],[0.0,6.32]].map(([r,y])=>new THREE.Vector2(r,y));
 const env=new THREE.LatheGeometry(prof,32);
 const PAL=[['#e8452c','#ffb02e','#2a7fd6'],['#2fb8e8','#ffffff','#ff5a8a'],['#7ed321','#ffe14d','#ff7a1a'],['#ff6b3d','#ffd23f','#3ec1d3'],['#a54cff','#ffffff','#4cd964'],['#ffffff','#2f8cff','#ffcc22']];
 const texs=PAL.map(([a,b,c])=>canvasTex(512,256,(g)=>{for(let i=0;i<12;i++){g.fillStyle=i%2?a:b;g.fillRect(i*512/12,0,512/12+1,256);}
   g.fillStyle=c;g.beginPath();for(let i=0;i<=24;i++)g.lineTo(i*512/24,(i%2?96:120));for(let i=24;i>=0;i--)g.lineTo(i*512/24,(i%2?150:174));g.closePath();g.fill();
   g.fillStyle='rgba(255,255,255,0.85)';for(let i=0;i<=24;i++){g.fillRect(i*512/24-2,(i%2?96:120)-4,4,4);}
   g.fillStyle=a;g.fillRect(0,0,512,18);g.fillStyle='#7a3b1c';g.fillRect(0,240,512,16);}));
 const basket=new THREE.BoxGeometry(1.3,1.0,1.3).translate(0,-4.4,0);const basketM=new THREE.MeshStandardMaterial({color:C('#b07a48'),roughness:0.85});
 const ropeG=new THREE.BufferGeometry().setFromPoints([[0.62,0.62],[-0.62,0.62],[0.62,-0.62],[-0.62,-0.62]].flatMap(([x,z])=>[_V(x,-3.9,z),_V(x*1.25,0,z*1.25)]));
 const ropeM=new THREE.LineBasicMaterial({color:C('#5a4a3a')});
 const spots=[[70,-60,55],[-40,-120,72],[150,90,64],[-150,-30,88],[30,170,100],[260,-200,120],[-320,220,140],[420,60,165],[-120,-330,130],[200,320,150]];
 spots.forEach(([x,z,y],i)=>{const g=new THREE.Group();g.position.set(x,y,z);
   const e=new THREE.Mesh(env,new THREE.MeshPhysicalMaterial({map:texs[i%texs.length],roughness:0.35,clearcoat:0.7,side:THREE.DoubleSide}));e.scale.setScalar(2.6);e.castShadow=true;g.add(e);
   const bk=new THREE.Mesh(basket,basketM);bk.scale.setScalar(1.6);g.add(bk);
   const rp=new THREE.LineSegments(ropeG,ropeM);rp.scale.setScalar(1.6);g.add(rp);
   const fl=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex,color:C('#ffb347'),transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));fl.position.y=-4.6;fl.scale.setScalar(2.4);g.add(fl);
   g.rotation.y=rnd()*6.28;scene.add(g);BALLOONS.push({g,fl,cx:x,cz:z,y,r:rr(10,30),a:rnd()*6.28,sp:rr(0.012,0.03)*(rnd()<0.5?-1:1),ph:rnd()*6.28});});}
function updBalloons(dt){const t=U.time.value;for(const b of BALLOONS){b.a+=b.sp*dt;b.g.position.set(b.cx+Math.cos(b.a)*b.r,b.y+Math.sin(t*0.25+b.ph)*2.5,b.cz+Math.sin(b.a)*b.r);b.g.rotation.y+=0.03*dt;
  const f=Math.sin(t*0.6+b.ph)>0.55;b.fl.material.opacity=f?0.9:0.15;b.fl.scale.setScalar(f?2.6+Math.sin(t*20)*0.3:1.4);}}

// ---------- glass city across the sea, small islets, sailboats ----------
const skyMatCity=new THREE.MeshStandardMaterial({color:C('#ffffff'),metalness:0.55,roughness:0.12,envMapIntensity:1.6});
skyMatCity.onBeforeCompile=sh=>{
  sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vWP;').replace('#include <begin_vertex>',`#include <begin_vertex>
  #ifdef USE_INSTANCING
  vWP=(modelMatrix*instanceMatrix*vec4(transformed,1.0)).xyz;
  #else
  vWP=(modelMatrix*vec4(transformed,1.0)).xyz;
  #endif`);
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vWP;').replace('#include <color_fragment>',`#include <color_fragment>
  float fl=fract(vWP.y/4.2);float cl=fract((vWP.x+vWP.z)/3.4);
  float band=smoothstep(0.8,0.88,fl)*(1.0-smoothstep(0.96,1.0,fl));float vl=1.0-smoothstep(0.0,0.07,cl)+smoothstep(0.93,1.0,cl);
  float mm=clamp(band+vl*0.7,0.0,1.0);
  diffuseColor.rgb=mix(diffuseColor.rgb*(0.78+0.3*fract(vWP.y/37.0)),vec3(0.93,0.97,1.0),mm*0.75);`);};
{const CITY={x:-640,z:150};const d=new THREE.Vector2(CITY.x,CITY.z).normalize(),pv=new THREE.Vector2(-d.y,d.x);
 const land=new THREE.Mesh(new THREE.SphereGeometry(1,40,12),new THREE.MeshStandardMaterial({color:C('#62b94a'),roughness:0.9}));land.scale.set(170,12,470);land.position.set(CITY.x-d.x*40,-6,CITY.z-d.y*40);land.rotation.y=Math.atan2(pv.x,pv.y);scene.add(land);
 const sand=new THREE.Mesh(new THREE.SphereGeometry(1,40,10),new THREE.MeshStandardMaterial({color:C('#f2e3b6'),roughness:0.9}));sand.scale.set(178,4,480);sand.position.copy(land.position);sand.position.y=-2.2;sand.rotation.y=land.rotation.y;scene.add(sand);
 const bx=new THREE.BoxGeometry(1,1,1).translate(0,0.5,0),cy=new THREE.CylinderGeometry(0.5,0.5,1,28).translate(0,0.5,0);
 const list=[];for(let i=0;i<52;i++){const t=rr(-1,1),w=rr(-1,1);const h=(38+215*Math.exp(-((t*2.2)**2))*rr(0.45,1))*(w>0.3?0.7:1);const x=CITY.x+pv.x*t*230+d.x*w*55,z=CITY.z+pv.y*t*230+d.y*w*55;
   list.push({x,z,h,w:rr(16,34),dz:rr(16,34),cyl:rnd()<0.28});if(h>150&&rnd()<0.7)list.push({x,z,h:h+rr(18,40),w:rr(8,14),dz:rr(8,14),cyl:rnd()<0.5,top:true});}
 const TINT=['#7fb6e6','#9cc8ee','#6aa2dc','#b8d8f0','#dceaf4','#8ec4ea'].map(C);
 const boxes=list.filter(b=>!b.cyl),cyls=list.filter(b=>b.cyl);
 const mb=new THREE.InstancedMesh(bx,skyMatCity,boxes.length),mc=new THREE.InstancedMesh(cy,skyMatCity,cyls.length);
 boxes.forEach((b,i)=>{setInst(mb,i,b.x,b.top?b.h-40:2,b.z,Math.atan2(pv.x,pv.y),b.w,b.top?42:b.h-2,b.dz);mb.setColorAt(i,TINT[i%TINT.length]);});
 cyls.forEach((b,i)=>{setInst(mc,i,b.x,b.top?b.h-40:2,b.z,0,b.w,b.top?42:b.h-2,b.w);mc.setColorAt(i,TINT[(i+2)%TINT.length]);});
 scene.add(mb,mc);
 const tg=new THREE.IcosahedronGeometry(1,1);const tm=new THREE.InstancedMesh(tg,new THREE.MeshStandardMaterial({color:C('#3f9c36'),roughness:0.8}),170);
 for(let i=0;i<170;i++){const t=rr(-1,1),w=rr(-1.3,-0.75);const x=CITY.x+pv.x*t*440+d.x*w*110,z=CITY.z+pv.y*t*440+d.y*w*110;const s=rr(6,13);setInst(tm,i,x,rr(2,6),z,rnd()*6,s,s*rr(0.8,1.1),s);tm.setColorAt(i,_c.set('#3f9c36').offsetHSL(rr(-0.03,0.03),0,rr(-0.06,0.08)));}
 scene.add(tm);}
for(const [x,z,R] of [[250,-150,26],[-210,-250,34],[300,170,22],[150,330,30],[-250,-90,18]]){
  const s=new THREE.Mesh(new THREE.SphereGeometry(1,32,10),new THREE.MeshStandardMaterial({color:C('#f2e3b6'),roughness:0.9}));s.scale.set(R,2.2,R);s.position.set(x,-0.9,z);scene.add(s);
  const g=new THREE.Mesh(new THREE.SphereGeometry(1,32,12),new THREE.MeshStandardMaterial({color:C('#63c04a'),roughness:0.85}));g.scale.set(R*0.78,R*0.22,R*0.78);g.position.set(x,-1.2,z);scene.add(g);
  const n=Math.round(R/5);for(let i=0;i<n;i++){const a=rnd()*6.28,r=Math.sqrt(rnd())*R*0.5;const tx=x+Math.cos(a)*r,tz=z+Math.sin(a)*r;const k=r/(R*0.78);EXTRA_TREES.push([tx,-1.2+R*0.22*Math.sqrt(1-k*k)-0.3,tz,rr(1.1,1.8),Math.floor(rnd()*3)]);}}
const BOATS=[];
{const hull=new THREE.SphereGeometry(1,20,10,0,Math.PI*2,0,Math.PI/2).rotateX(Math.PI).scale(1.1,0.7,3.4);const sail=new THREE.BufferGeometry();sail.setAttribute('position',new THREE.Float32BufferAttribute([0,1.2,-0.4, 0,8.5,-0.3, 0,1.2,-2.8, 0,1.2,0.1, 0,7.6,0.1, 0,1.2,2.6],3));sail.computeVertexNormals();
 const sm=new THREE.MeshStandardMaterial({color:C('#ffffff'),roughness:0.5,side:THREE.DoubleSide,emissive:C('#ffffff'),emissiveIntensity:0.12});
 for(const [x,z,r] of [[290,40,50],[-60,-300,60],[60,270,45]]){const g=new THREE.Group();g.add(new THREE.Mesh(hull,M.white));g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.06,0.08,8.4,6).translate(0,4.6,0),M.chrome));g.add(new THREE.Mesh(sail,sm));
   g.position.set(x,0.15,z);scene.add(g);BOATS.push({g,cx:x,cz:z,r,a:rnd()*6.28,sp:rr(0.012,0.02)});}}
function updBoats(dt){const t=U.time.value;for(const b of BOATS){b.a+=b.sp*dt;b.g.position.set(b.cx+Math.cos(b.a)*b.r,0.12+Math.sin(t*1.2+b.a*9)*0.08,b.cz+Math.sin(b.a)*b.r);b.g.rotation.y=-b.a;b.g.rotation.z=Math.sin(t*0.9+b.cx)*0.05;}}

// ---------- butterflies ----------
const BFLY=[];
{const g=mergeGeos(meadowButterfly());
 const m=new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide});
 m.onBeforeCompile=sh=>{sh.uniforms.uTime=U.time;sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nuniform float uTime;').replace('#include <begin_vertex>',`#include <begin_vertex>
  float fa=sin(uTime*18.0+float(gl_InstanceID)*1.9)*1.04+0.29;
  float span=max(0.0,abs(position.x)-0.009);
  transformed.y+=span*sin(fa);transformed.x+=sign(position.x)*span*(cos(fa)-1.0);`);};
 const COLS=['#ffd23f','#ffffff','#ff8fc8','#7fd8ff','#ff9a3c','#c8a2ff'].map(C);
 for(let i=0;i<70;i++){let x,z,t=0;do{const k=rnd();if(k<0.3){x=rr(-40,40);z=rr(-40,40);}else if(k<0.5){x=gx(rr(-15,25));z=gz(rr(-20,25));}else{x=rr(-150,150);z=rr(-175,120);}t++;}while(terrainH(x,z)<1.5&&t<20);
   BFLY.push({x,z,y:terrainH(x,z),ph:rnd()*6.28,r:rr(1.5,4),sp:rr(0.3,0.7),c:COLS[i%COLS.length]});}
 var bflies=new THREE.InstancedMesh(g,m,BFLY.length);BFLY.forEach((b,i)=>bflies.setColorAt(i,b.c));bflies.frustumCulled=false;scene.add(bflies);}
function updBflies(){const t=U.time.value;BFLY.forEach((b,i)=>{const a=t*b.sp+b.ph;const x=b.x+Math.sin(a)*b.r+Math.sin(a*2.3)*0.6,z=b.z+Math.cos(a*0.8)*b.r;
  const y=Math.max(b.y,terrainH(x,z))+1.09+Math.sin(a*3.1)*0.32+Math.sin(a*0.7)*0.28;
  const yaw=Math.atan2(Math.cos(a)*b.r,-Math.sin(a*0.8)*0.8*b.r);setInst(bflies,i,x,y,z,yaw,1.4);});bflies.instanceMatrix.needsUpdate=true;}

flushBatch();
scene.updateMatrixWorld(true);

// ---------- trees ----------
const TREES=[]; // [x,y,z,scale,species,noCollide]
function okGround(x,z,minH=1.2){if(masked(x,z))return false;const h=terrainH(x,z);if(h<minH)return false;if(Math.hypot(x,z)>170)return false;const e=Math.hypot((x-LAG.x)/LAG.a,(z-LAG.z)/LAG.b);if(e<1.12)return false;if(inPool(x,z)&&h<POOL.lv+1)return false;_p.set(0,0,0);terrainN(x,z,_p);return _p.y>0.86;}
const pickSp=()=>{const r=rnd();return r<0.45?0:r<0.75?1:2;};
{let tries=0;while(TREES.length<235&&tries<12000){tries++;const x=rr(-175,175),z=rr(-175,175);const meadow=z<-50;if(!meadow&&rnd()<0.35)continue;if(!okGround(x,z))continue;
   if(TREES.some(t=>Math.hypot(t[0]-x,t[2]-z)<5.5))continue;TREES.push([x,terrainH(x,z)-0.15,z,rr(0.8,1.3),pickSp()]);}}
for(const [x,z,s] of [[7,-34,0.55],[-7,-45,0.6],[6,-47,0.5],[-6,-33,0.5]])TREES.push([DOME.x+x,DOME.y,z,s,1]);
for(const [i,dx,dz,s] of [[0,5,4,1],[0,-6,-2,0.9],[0,3,-7,0.8],[1,3,-3,0.9],[2,-3,2,0.85],[3,-9,5,1.1],[3,10,6,1],[3,-6,-8,0.9],[3,9,-6,1.05]]){const I=ISL[i];const x=I.x+dx,z=I.z+dz;TREES.push([x,islandTop(I,x,z)-0.1,z,s,pickSp()]);}
for(const t of EXTRA_TREES)TREES.push(t);
const treeMeshes=[];
SPECIES.forEach((S,k)=>{const L=TREES.filter(t=>t[4]===k);if(!L.length)return;
  const bark=new THREE.InstancedMesh(S.bark,barkMat,L.length),leaf=new THREE.InstancedMesh(S.leaf,leafMat,L.length);
  L.forEach((t,i)=>{const ry=rnd()*6.28,sy=t[3]*rr(0.9,1.12);setInst(bark,i,t[0],t[1],t[2],ry,t[3],sy,t[3]);setInst(leaf,i,t[0],t[1],t[2],ry,t[3],sy,t[3]);});
  for(const m of [bark,leaf]){m.castShadow=true;m.receiveShadow=true;scene.add(m);}treeMeshes.push(leaf);});
TREES.forEach(t=>{if(!t[5])circles.push({x:t[0],z:t[2],r:0.42*t[3],y0:t[1]-1,y1:t[1]+4});maskDisc(t[0],t[2],1.2);});
// shrubs
let shrubs;
{const N=520;shrubs=new THREE.InstancedMesh(bushGeo,leafMat,N);let n=0,tries=0;
 while(n<N&&tries<N*12){tries++;let x,z;if(rnd()<0.35&&TREES.length){const t=TREES[Math.floor(rnd()*TREES.length)];const a=rnd()*6.28,r=rr(2.2,4.5)*t[3];x=t[0]+Math.cos(a)*r;z=t[2]+Math.sin(a)*r;}else{x=rr(-172,172);z=rr(-175,172);}
   if(!okGround(x,z,1.0))continue;const s=rr(0.7,1.5);setInst(shrubs,n,x,terrainH(x,z)-0.1,z,rnd()*6.28,s,s*rr(0.7,1.0),s);n++;}
 shrubs.count=n;shrubs.castShadow=true;shrubs.receiveShadow=true;scene.add(shrubs);}
const SHRUB_N=shrubs.count;

// ---------- palms around the lagoon ----------
const palmGeo=(()=>{const parts=[];const tc=new THREE.CubicBezierCurve3(new THREE.Vector3(0,0,0),new THREE.Vector3(0.1,2.2,0),new THREE.Vector3(0.6,4.4,0),new THREE.Vector3(1.4,6.2,0));
  parts.push(paint(new THREE.TubeGeometry(tc,14,0.2,7),(x,y,z,c)=>c.set('#c8a46a').lerp(_c.set('#e4cc98'),(Math.sin(y*7)+1)*0.25)));
  const top=tc.getPoint(1);
  for(let k=0;k<9;k++){const a=k/9*Math.PI*2,pos=[],idx=[],n=8;
    for(let i=0;i<=n;i++){const t=i/n,len=3.6*t,w=0.55*Math.sin(Math.PI*Math.min(1,t*1.15))+0.04;const dy=0.9*t-2.3*t*t;
      for(const s of[-1,1]){const lx=len,lz=s*w;pos.push(top.x+Math.cos(a)*lx-Math.sin(a)*lz,top.y+dy+(s>0?0:0.05),top.z+Math.sin(a)*lx+Math.cos(a)*lz);}
      if(i<n)idx.push(i*2,i*2+1,i*2+2,i*2+1,i*2+3,i*2+2);}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();
    parts.push(paint(g,(x,y,z,c)=>c.set('#3fae32').lerp(_c.set('#8fdc50'),clamp((y-top.y+1.4)/1.8,0,1))));}
  return mergeGeos(parts);})();
const PALMS=[];
{let tries=0;while(PALMS.length<22&&tries<5000){tries++;const a=rnd()*Math.PI*2,e=rr(1.04,1.28);const x=LAG.x+Math.cos(a)*LAG.a*e,z=LAG.z+Math.sin(a)*LAG.b*e;const h=terrainH(x,z);
   if(h<0.6||h>3.2||masked(x,z)||(x>100&&z<-12))continue;if(PALMS.some(p=>Math.hypot(p[0]-x,p[2]-z)<6))continue;PALMS.push([x,h-0.1,z]);}
 for(const [dx,dz] of [[-6,-3],[5,5],[-4,6]])PALMS.push([100+dx,terrainH(100+dx,12+dz)-0.1,12+dz]);}
const palms=new THREE.InstancedMesh(palmGeo,new THREE.MeshPhysicalMaterial({vertexColors:true,roughness:0.45,clearcoat:0.5,side:THREE.DoubleSide}),PALMS.length);
palms.castShadow=true;palms.receiveShadow=true;
PALMS.forEach((p,i)=>{setInst(palms,i,p[0],p[1],p[2],rnd()*6.28,rr(0.85,1.15));circles.push({x:p[0],z:p[2],r:0.3,y0:p[1]-1,y1:p[1]+4});maskDisc(p[0],p[2],1);});
scene.add(palms);

// ---------- wind turbines ----------
const TURB=[];
{const bladeG=new THREE.BoxGeometry(0.7,13,0.14,1,6,1);const p=bladeG.attributes.position;for(let i=0;i<p.count;i++){const y=p.getY(i)+6.5;p.setX(i,p.getX(i)*(1-y/13*0.75)+ (y/13)*0.15);p.setY(i,y);}bladeG.computeVertexNormals();
 const yaw=-0.9;
 for(const [x,z] of [[-62,-112],[-28,-146],[22,-122],[52,-150],[-90,-148],[78,-118],[-48,-180],[10,-178]]){if(masked(x,z))continue;const y=terrainH(x,z);
  const g=new THREE.Group();g.position.set(x,y,z);g.rotation.y=yaw;scene.add(g);
  add(new THREE.CylinderGeometry(0.42,0.85,29,20).translate(0,14.5,0),M.white,0,0,0,{parent:g,cast:true});
  add(new THREE.CapsuleGeometry(0.62,2.2,6,14).rotateX(Math.PI/2),M.white,0,29.4,-0.4,{parent:g,cast:true});
  const hub=new THREE.Group();hub.position.set(0,29.4,1.05);g.add(hub);
  add(new THREE.SphereGeometry(0.55,20,12),M.chrome,0,0,0.1,{parent:hub});
  for(let k=0;k<3;k++){const b=add(bladeG,M.white,0,0,0,{parent:hub,cast:true});b.rotation.z=k/3*Math.PI*2;}
  hub.rotation.z=rnd()*6;TURB.push({hub,sp:rr(0.7,1.0)});
  circles.push({x,z,r:1.05,y0:y-2,y1:y+30});maskDisc(x,z,2);}}

// ---------- grass, flowers ----------
const grassGeo=(()=>{const g=new THREE.BufferGeometry();const w=0.06;
  g.setAttribute('position',new THREE.Float32BufferAttribute([-w,0,0, w,0,0, -w*0.75,0.45,0.02, w*0.75,0.45,0.02, 0,1,0.06],3));
  g.setAttribute('normal',new THREE.Float32BufferAttribute([0,1,0.3, 0,1,0.3, 0,1,0.3, 0,1,0.3, 0,1,0.3].map(v=>v),3));
  g.setAttribute('color',new THREE.Float32BufferAttribute([0.12,0.38,0.08, 0.12,0.38,0.08, 0.32,0.66,0.16, 0.32,0.66,0.16, 0.66,0.9,0.3],3));
  g.setIndex([0,1,2,1,3,2,2,3,4]);return g;})();
const swayMat=(base)=>{const m=base;m.onBeforeCompile=sh=>{sh.uniforms.uTime=U.time;sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nuniform float uTime;').replace('#include <begin_vertex>',`#include <begin_vertex>
  vec4 io=instanceMatrix*vec4(0.0,0.0,0.0,1.0);float k=position.y*position.y;
  transformed.x+=sin(uTime*1.7+io.x*0.13+io.z*0.09)*0.16*k;transformed.z+=cos(uTime*1.3+io.x*0.07-io.z*0.11)*0.12*k;`);};return m;};
const grassMat=swayMat(new THREE.MeshStandardMaterial({vertexColors:true,roughness:0.75,side:THREE.DoubleSide,envMapIntensity:0.5}));
let grass;
{const N=70000;grass=new THREE.InstancedMesh(grassGeo,grassMat,N);grass.receiveShadow=true;let n=0,tries=0;const tint=new THREE.Color();
 while(n<N&&tries<N*4){tries++;const x=rr(-178,178),z=rr(-178,178);if(!okGround(x,z,0.9))continue;
   const y=terrainH(x,z);const s=rr(0.35,0.75)*(z<-50?1.25:1);
   setInst(grass,n,x,y-0.02,z,rnd()*6.28,rr(0.8,1.3),s,1,rr(-0.25,0.25),rr(-0.25,0.25));
   tint.setHSL(0.27+rr(-0.03,0.04),rr(0.6,0.85),rr(0.42,0.6));grass.setColorAt(n,tint);n++;}
 grass.count=n;scene.add(grass);}
const flowerGeo=(()=>{const parts=[];for(let k=0;k<5;k++){const a=k/5*Math.PI*2;parts.push(paint(new THREE.CircleGeometry(0.07,5).scale(1.7,1,1).translate(0.09,0,0).rotateZ(a).rotateX(-Math.PI/2),(x,y,z,c)=>c.setRGB(1,1,1)));}
  parts.push(paint(new THREE.CircleGeometry(0.045,5).rotateX(-Math.PI/2).translate(0,0.005,0),(x,y,z,c)=>c.setRGB(1.0,0.62,0.0)));return mergeGeos(parts);})();
const FL_COL=['#ffffff','#ffffff','#fff3a0','#ffb6dc','#9fdcff','#d8b8ff'].map(C);
function flowers(n,fn){const m=new THREE.InstancedMesh(flowerGeo,new THREE.MeshStandardMaterial({vertexColors:true,roughness:0.5,side:THREE.DoubleSide}),n);let k=0,tries=0;
  while(k<n&&tries<n*6){tries++;const r=fn();if(!r)continue;setInst(m,k,r[0],r[1]+0.13,r[2],rnd()*6.28,rr(0.7,1.3),1,rr(0.7,1.3),rr(-0.2,0.2),rr(-0.2,0.2));m.setColorAt(k,FL_COL[Math.floor(rnd()*FL_COL.length)]);k++;}
  m.count=k;m.receiveShadow=true;scene.add(m);return m;}
const flowersA=flowers(2400,()=>{const x=rr(-170,170),z=rr(-178,-40);return okGround(x,z)?[x,terrainH(x,z),z]:null;});
const flowersB=flowers(3600,()=>{const x=rr(-170,170),z=rr(-178,170);if(z<-40&&rnd()<0.5)return null;return okGround(x,z)?[x,terrainH(x,z),z]:null;});
flowers(260,()=>{const a=rnd()*6.28,r=rr(3.5,8.7);return [DOME.x+Math.cos(a)*r,DOME.y+0.06,DOME.z+Math.sin(a)*r];});
flowers(700,()=>{const I=ISL[Math.floor(rnd()*4)];const a=rnd()*6.28,r=rnd()*I.R*0.8;const x=I.x+Math.cos(a)*r,z=I.z+Math.sin(a)*r;return [x,islandTop(I,x,z),z];});

// ---------- fish ----------
const FISH=[];
const fishGeo=mergeGeos(shoalFish());
const fishMat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:0.3,metalness:0.1,side:THREE.DoubleSide});
fishMat.onBeforeCompile=sh=>{sh.uniforms.uTime=U.time;sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nuniform float uTime;').replace('#include <begin_vertex>',`#include <begin_vertex>
  float w=max(-position.x-0.1,0.0);
  transformed.z+=sin(uTime*9.0+float(gl_InstanceID)*1.7-w*2.4)*w*w*0.64;`);};
{const cols=['#ff7a1a','#ffffff','#ffc21a','#ff5a3c','#3ab6ff','#ffe0b0'].map(C);let tries=0;
 while(FISH.length<40&&tries<4000){tries++;const x=rr(55,145),z=rr(-30,48);const h=terrainH(x,z);if(h>-2.2)continue;const r=rr(2,6);
   let ok=true;for(let k=0;k<8;k++){const a=k/8*6.28;if(terrainH(x+Math.cos(a)*r,z+Math.sin(a)*r)>-1.8){ok=false;break;}}if(!ok)continue;
   FISH.push({x,z,r,y:rr(-1.6,-0.8),a:rnd()*6.28,sp:rr(0.25,0.6)*(rnd()<0.5?-1:1),c:cols[Math.floor(rnd()*cols.length)],s:rr(0.7,1.3)});}}
const fish=new THREE.InstancedMesh(fishGeo,fishMat,FISH.length);FISH.forEach((f,i)=>fish.setColorAt(i,f.c));scene.add(fish);
function updFish(dt){FISH.forEach((f,i)=>{f.a+=f.sp*dt/f.r*3;const x=f.x+Math.cos(f.a)*f.r,z=f.z+Math.sin(f.a)*f.r;const yaw=-f.a-(f.sp>0?Math.PI/2:-Math.PI/2);setInst(fish,i,x,f.y+Math.sin(f.a*3)*0.15,z,yaw,f.s);});fish.instanceMatrix.needsUpdate=true;}

// ---------- gulls ----------
const GULLS=[];
const gullGeo=mergeGeos(seaGull());
const gullMat=new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide});
gullMat.onBeforeCompile=sh=>{sh.uniforms.uTime=U.time;sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nuniform float uTime;').replace('#include <begin_vertex>',`#include <begin_vertex>
  float cycle=uTime*7.0+float(gl_InstanceID)*2.3;
  float span=max(abs(position.x)-0.11,0.0);
  float flap=sin(cycle-0.86*span)*0.57*(0.56+0.44*cos(cycle*0.14));
  transformed.y+=span*sin(flap);transformed.x+=sign(position.x)*span*(cos(flap)-1.0);`);};
for(let i=0;i<14;i++)GULLS.push({x:i<8?rr(70,130):rr(-160,160),z:i<8?rr(-10,30):rr(120,200),r:rr(18,45),y:rr(16,34),a:rnd()*6.28,sp:rr(5,8)});
const gulls=new THREE.InstancedMesh(gullGeo,gullMat,GULLS.length);scene.add(gulls);
function updGulls(dt){GULLS.forEach((g,i)=>{g.a+=g.sp*dt/g.r;const x=g.x+Math.cos(g.a)*g.r,z=g.z+Math.sin(g.a)*g.r;setInst(gulls,i,x,g.y+Math.sin(g.a*2)*2,z,-g.a,1.3,1.3,1.3,0,-0.35);});gulls.instanceMatrix.needsUpdate=true;}

// ---------- bubbles ----------
const bubVS=`varying vec3 vN,vV,vP;void main(){mat4 m=modelMatrix;
  #ifdef USE_INSTANCING
  m=m*instanceMatrix;
  #endif
  vec4 wp=m*vec4(position,1.0);vN=normalize(mat3(m)*normal);vV=cameraPosition-wp.xyz;vP=position;gl_Position=projectionMatrix*viewMatrix*wp;}`;
const bubFS=`uniform float uTime;uniform vec3 uSunDir;varying vec3 vN,vV,vP;void main(){vec3 n=normalize(vN),v=normalize(vV);if(!gl_FrontFacing)n=-n;float ndv=abs(dot(n,v));float f=pow(1.0-ndv,2.0);
  float h=f*2.4+n.y*0.7+vP.x*0.9+uTime*0.12;vec3 iri=0.5+0.5*cos(6.2831*(vec3(0.0,0.33,0.67)+h));
  vec3 c=mix(vec3(0.85,1.0,1.0),iri,0.75)*(0.55+f*0.9);
  float s=pow(max(dot(reflect(-v,n),uSunDir),0.0),70.0)*2.5+pow(max(dot(reflect(-v,n),normalize(vec3(-0.5,0.4,-0.6))),0.0),30.0)*0.6;
  float a=clamp(f*0.8+0.05+s,0.0,1.0);gl_FragColor=vec4(c+vec3(s),a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
const bubMat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uTime:U.time,uSunDir:{value:SUN}},vertexShader:bubVS,fragmentShader:bubFS});
const NB=170;const BUB=[];
const bubbles=new THREE.InstancedMesh(new THREE.SphereGeometry(1,28,18),bubMat,NB);bubbles.renderOrder=5;bubbles.frustumCulled=false;scene.add(bubbles);
const shell=new THREE.Mesh(new THREE.SphereGeometry(1.6,32,20),new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.BackSide,uniforms:{uTime:U.time,uSunDir:{value:SUN}},vertexShader:bubVS,fragmentShader:bubFS}));
shell.visible=false;shell.renderOrder=6;scene.add(shell);
let player=null;
function spawnBubble(b,first){
  const k=rnd();let x,y,z;
  if(k<0.14){const a=rnd()*6.28,r=rr(0,5.5);x=Math.cos(a)*r;z=Math.sin(a)*r;y=rr(2.8,6);}
  else if(k<0.46){let t=0;do{x=rr(55,148);z=rr(-30,48);t++;}while(terrainH(x,z)>-0.6&&t<30);y=0.1;}
  else if(k<0.52){const a=rnd()*6.28,r=rr(2,10);x=DOME.x+Math.cos(a)*r;z=DOME.z+Math.sin(a)*r;y=DOME.y+0.5;}
  else if(k<0.64){const I=ISL[Math.floor(rnd()*4)];const a=rnd()*6.28,r=rr(0,I.R*1.4);x=I.x+Math.cos(a)*r;z=I.z+Math.sin(a)*r;y=I.y-rr(2,10);}
  else if(k<0.74){x=rr(-150,150);z=rr(-170,-50);y=terrainH(x,z)+rr(0.5,2);}
  else if(k<0.8){const a=rnd()*6.28;x=TW.x+Math.cos(a)*rr(7,13);z=TW.z+Math.sin(a)*rr(7,13);y=rr(3,40);}
  else{const c=player?{x:player.x,z:player.z}:{x:0,z:0};const a=rnd()*6.28,r=rr(5,26);x=c.x+Math.cos(a)*r;z=c.z+Math.sin(a)*r;y=Math.max(terrainH(x,z),waterLevelAt(x,z))+rr(0.3,2.5);}
  b.x=x;b.y=y;b.z=z;b.y0=y;b.top=y+rr(14,32);b.vy=rr(0.35,1.0);b.ph=rnd()*6.28;b.s=rnd()<0.08?rr(1.6,2.6):rr(0.22,1.1);b.age=first?rr(0,1):0;
  if(first)b.y+=rnd()*(b.top-b.y);
}
for(let i=0;i<NB;i++){const b={};spawnBubble(b,true);BUB.push(b);}
// pop rings
const popTex=canvasTex(128,128,(g)=>{const gr=g.createRadialGradient(64,64,30,64,64,62);gr.addColorStop(0,'rgba(255,255,255,0)');gr.addColorStop(0.6,'rgba(190,255,255,0.9)');gr.addColorStop(0.8,'rgba(255,220,255,0.8)');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.fillRect(0,0,128,128);});
const POPS=[];for(let i=0;i<10;i++){const s=new THREE.Sprite(new THREE.SpriteMaterial({map:popTex,transparent:true,depthWrite:false,opacity:0}));s.visible=false;scene.add(s);POPS.push({s,t:1,r:1});}
function popAt(x,y,z,r){const p=POPS.find(p=>p.t>=1)||POPS[0];p.s.position.set(x,y,z);p.t=0;p.r=r;p.s.visible=true;sfx.pop(r);}
function updBubbles(dt,cam){
  const n=bubbles.count;
  for(let i=0;i<n;i++){const b=BUB[i];b.age+=dt;b.y+=b.vy*dt;b.x+=(Math.sin(U.time.value*0.7+b.ph)*0.25+0.18)*dt;b.z+=Math.cos(U.time.value*0.6+b.ph*1.3)*0.25*dt;
    const grow=Math.min(1,b.age*1.2);const s=b.s*grow*(1+Math.sin(U.time.value*3+b.ph)*0.03);
    if(b.y>b.top){spawnBubble(b,false);}
    else if(cam&&Math.abs(b.x-cam.x)<3&&Math.abs(b.z-cam.z)<3){const d=Math.hypot(b.x-cam.x,b.y-cam.y,b.z-cam.z);if(d<s+0.55){popAt(b.x,b.y,b.z,s);spawnBubble(b,false);}}
    setInst(bubbles,i,b.x,b.y,b.z,0,s,s*(1+Math.sin(U.time.value*2.1+b.ph)*0.04),s);}
  bubbles.instanceMatrix.needsUpdate=true;
  for(const p of POPS){if(p.t>=1){p.s.visible=false;continue;}p.t+=dt*4;const k=Math.min(1,p.t);p.s.scale.setScalar(p.r*2*(1+k*0.9));p.s.material.opacity=(1-k)*0.9;}
}

// ---------- collectible light orbs ----------
const ORBS=[];
{const spots=[[16,-12],[-15,12],[3,-36,'dome'],[-8,-46,'dome'],[100,12,'g'],[70,18,'w'],[112,26,'w'],[121,-10.5,'deck'],[137,-24.3,'bal'],[128,-52],[-62,-108],[22,-120],[-30,-170],[60,-150],[TW.x+Math.cos(Math.PI*3.2)*8.3,TW.z+Math.sin(Math.PI*3.2)*8.3,'r'],[TW.x+6,TW.z+6,'top'],[TW.x-12,TW.z+14],[0,110],[-155,60,'beach'],[165,40,'beach'],[0,160,'s'],[-40,198,'s'],[40,192,'s'],[-6,244,'s'],[STONES[Math.floor(STONES.length/2)][0],STONES[Math.floor(STONES.length/2)][2],'s'],[CP.x-4,CP.z+15,'c1'],[CP.x+4,CP.z+18,'c2'],[CP.x+19,CP.z+10]];
 const got=new Set((store.get('aero-orbs')||'').split(',').filter(Boolean));
 spots.forEach((s,i)=>{let [x,z,t]=s;
   if(t==='beach'){for(let k=0;k<60;k++){const a=Math.atan2(z,x),r=150+k;const xx=Math.cos(a)*r,zz=Math.sin(a)*r;if(terrainH(xx,zz)<1.4){x=Math.cos(a)*(r-2);z=Math.sin(a)*(r-2);break;}}}
   let y;if(t==='w')y=terrainH(x,z)+1.0;else if(t==='r')y=twY(Math.PI*3.2)+1.1;else if(t==='top')y=TW.top+1.1;else if(t==='c1')y=surfaceY(x,z,CP.y+3)+1.1;else if(t==='c2')y=surfaceY(x,z,CP.y+8)+1.1;else y=surfaceY(x,z,t==='s'?120:(t==='deck'||t==='bal'?40:60))+1.1;
   const g=makeOrb(0.36,x,y,z,3.2);g.userData.y=y;const id='o'+i;if(got.has(id))g.visible=false;ORBS.push({g,id,x,y,z,got:got.has(id)});});}

// ---------- sound (tiny synth, starts on first tap) ----------
const sfx={ctx:null,
  init(){if(this.ctx)return;try{this.ctx=new (window.AudioContext||window.webkitAudioContext)();}catch(e){}},
  tone(f0,f1,dur,vol,type='sine',delay=0){const c=this.ctx;if(!c)return;const t=c.currentTime+delay;const o=c.createOscillator(),g=c.createGain();o.type=type;o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(f1,t+dur);g.gain.setValueAtTime(0.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+0.01);g.gain.exponentialRampToValueAtTime(0.0001,t+dur);o.connect(g).connect(c.destination);o.start(t);o.stop(t+dur+0.02);},
  pop(r){this.tone(1300/(0.6+r),380/(0.6+r),0.09,0.07);},
  chime(){[784,988,1319,1568].forEach((f,i)=>this.tone(f,f*1.002,0.5,0.06,'triangle',i*0.07));},
  lift(){[523,659,784].forEach((f,i)=>this.tone(f,f*1.5,0.6,0.035,'sine',i*0.09));}
};

// ---------- sun flare (screen space, own pass) ----------
const flareScene=new THREE.Scene(),flareCam=new THREE.OrthographicCamera(-1,1,1,-1,0,1);
const hexTex=canvasTex(128,128,(g)=>{g.translate(64,64);g.beginPath();for(let i=0;i<6;i++){const a=i/6*Math.PI*2;g.lineTo(Math.cos(a)*58,Math.sin(a)*58);}g.closePath();const gr=g.createRadialGradient(0,0,0,0,0,60);gr.addColorStop(0,'rgba(255,255,255,0.35)');gr.addColorStop(0.85,'rgba(255,255,255,0.6)');gr.addColorStop(1,'rgba(255,255,255,0.9)');g.fillStyle=gr;g.fill();});
const ringTex=canvasTex(128,128,(g)=>{const gr=g.createRadialGradient(64,64,40,64,64,63);gr.addColorStop(0,'rgba(255,255,255,0)');gr.addColorStop(0.7,'rgba(255,255,255,0.8)');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.fillRect(0,0,128,128);});
const FL=[[glowTex,0.55,0,'#fff2cc',0.9],[hexTex,0.06,0.28,'#9ff0ff',0.35],[ringTex,0.16,0.5,'#c8ffd8',0.25],[hexTex,0.1,0.7,'#7fd8ff',0.3],[glowTex,0.05,0.85,'#ffffff',0.4],[hexTex,0.035,1.05,'#bfffef',0.35],[ringTex,0.3,1.3,'#9fe8ff',0.16]].map(([t,s,d,c,o])=>{
  const m=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({map:t,color:C(c),transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthTest:false,depthWrite:false,toneMapped:false}));flareScene.add(m);return {m,s,d,o};});
let flareVis=0,flareTarget=0,flareN=0;const _sp=new THREE.Vector3(),_rd=new THREE.Vector3();
const occluders=[...colliders.filter(c=>c.visible!==false),...treeMeshes,palms];
function updFlare(dt){
  _sp.copy(camera.position).addScaledVector(SUN,1000).project(camera);
  const on=_sp.z<1&&Math.abs(_sp.x)<1.3&&Math.abs(_sp.y)<1.3;
  if(on&&(flareN++%5===0)){flareTarget=1;const o=camera.position;
    for(let d=2;d<500;d*=1.25){const x=o.x+SUN.x*d,y=o.y+SUN.y*d,z=o.z+SUN.z*d;if(terrainH(x,z)>y){flareTarget=0;break;}}
    if(flareTarget){ray.set(o,SUN);ray.far=600;if(ray.intersectObjects(occluders,false).length)flareTarget=0;}}
  if(!on)flareTarget=0;
  if(camera.position.y<waterLevelAt(camera.position.x,camera.position.z))flareTarget=0;
  flareVis+=(flareTarget-flareVis)*Math.min(1,dt*6);
  const asp=innerWidth/innerHeight,edge=1-clamp(Math.hypot(_sp.x,_sp.y)-0.6,0,0.7)/0.7;
  for(const f of FL){const k=1-f.d*2;f.m.position.set(_sp.x*(1-f.d*2),_sp.y*(1-f.d*2),0);f.m.scale.set(f.s*2/asp,f.s*2,1);f.m.material.opacity=f.o*flareVis*(f.d===0?1:edge);}
}

// ---------- post ----------
let composer=null,bloom=null;
function makeComposer(){const pr=renderer.getPixelRatio();const rt=new THREE.WebGLRenderTarget(innerWidth*pr,innerHeight*pr,{type:THREE.HalfFloatType,samples:4});
  composer=new EffectComposer(renderer,rt);composer.addPass(new RenderPass(scene,camera));
  // some mobile GPUs overflow half floats on sharp highlights; one bad pixel would spread through the bloom as a black block
  composer.addPass(new ShaderPass({uniforms:{tDiffuse:{value:null}},vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
    fragmentShader:`uniform sampler2D tDiffuse;varying vec2 vUv;void main(){vec4 c=texture2D(tDiffuse,vUv);vec3 r=c.rgb;if(any(isnan(r))||any(isinf(r)))r=vec3(0.0);r=clamp(r,vec3(0.0),vec3(48.0));gl_FragColor=vec4(r,1.0);}`}));
  bloom=new UnrealBloomPass(new THREE.Vector2(innerWidth,innerHeight),0.38,0.55,0.92);composer.addPass(bloom);composer.addPass(new OutputPass());}

// ---------- player ----------
const EYE=1.62,RAD=0.36,STEP=0.47;
player={x:6,z:22,feet:2.05,vy:0,grounded:true,yaw:0,pitch:-0.05,ride:null,padT:0,lastPad:-1,safe:[0,2.05,20]};
const keys={};let joy={id:null,x0:0,y0:0,dx:0,dy:0},look={id:null,x:0,y:0},mouseDrag=false,jumpQ=false,started=false;
function pushWalls(P){const y0=P.feet+0.15,y1=P.feet+1.6;
  for(const c of circles){if(c.y1<y0||c.y0>y1)continue;const dx=P.x-c.x,dz=P.z-c.z;if(Math.abs(dx)>c.r+RAD||Math.abs(dz)>c.r+RAD)continue;let d=Math.hypot(dx,dz);const m=c.r+RAD;if(d<m){if(d<1e-5){P.x+=m;continue;}P.x=c.x+dx/d*m;P.z=c.z+dz/d*m;}}
  for(const w of walls){if(w.y1<y0||w.y0>y1)continue;if(Math.abs(P.x-w.cx)>w.ext||Math.abs(P.z-w.cz)>w.ext)continue;
    const vx=w.bx-w.ax,vz=w.bz-w.az,L=vx*vx+vz*vz;let t=L>0?((P.x-w.ax)*vx+(P.z-w.az)*vz)/L:0;t=clamp(t,0,1);const qx=w.ax+vx*t,qz=w.az+vz*t;const dx=P.x-qx,dz=P.z-qz,d=Math.hypot(dx,dz);
    if(d<RAD&&d>1e-6){P.x=qx+dx/d*RAD;P.z=qz+dz/d*RAD;}}}
function canStand(P,nx,nz,dist){
  const t=terrainH(nx,nz),ct=colliderTop(nx,nz,P.feet+1.7,80);
  if(ct>P.feet+STEP)return false;
  if(t>=ct){if(t>P.feet+STEP)return false;if(P.grounded&&t-P.feet>0.1&&(t-P.feet)/Math.max(dist,0.01)>1.1)return false;if(t<-4.6&&P.feet<1)return false;}
  if(Math.hypot(nx,nz)>214&&P.feet<12)return false;
  return true;}
let tourLeg=0,tourDone=false,recovering=false;
function showTour(){
  $('tour').textContent=tourDone?'✓ 天空环游已完成':'天空环游 '+tourLeg+'/4 · '+['从浮岛之门搭乘电梯','前往二号浮岛','前往天空花园','搭电梯返回玻璃广场'][tourLeg];
}
function landTour(i){
  if(tourDone)return;
  if(i===0)tourLeg=1;
  else if([[0],[1],[2,3],[4]][tourLeg].includes(i))tourLeg++;
  else tourLeg=0;
  if(tourLeg===4){
    tourDone=true;sfx.chime();toast('天空环游完成','可继续探索，或返回实验室');
    parent.postMessage({source:'null-archive-aero',type:'tour-complete'},location.origin);
  }
  showTour();
}
addEventListener('message',e=>{
  if(e.source===parent&&e.origin===location.origin&&e.data?.source==='null-archive'&&e.data.type==='tour-state'){
    tourDone ||= e.data.done;showTour();
  }
});
parent.postMessage({source:'null-archive-aero',type:'tour-ready'},location.origin);
function fade(fn){const f=$('fade');f.style.opacity=1;session.after(460,()=>{fn();f.style.opacity=0;});}
function placeAt(x,z,yaw,from=200){player.x=x;player.z=z;player.feet=surfaceY(x,z,from);player.vy=0;player.grounded=true;if(yaw!==undefined)player.yaw=yaw;player.pitch=-0.05;player.ride=null;shell.visible=false;}
const posture = createPosture({active:() => started && !session.paused && !player.ride});
function updatePlayer(dt){
  const P=player;
  if(P.ride){const R=P.ride;R.t+=dt/R.dur;const t=Math.min(1,R.t),e=t*t*(3-2*t);const a=R.a,b=R.b,c=R.c;
    const u=1-e;P.x=u*u*a.x+2*u*e*c.x+e*e*b.x;P.feet=u*u*a.y+2*u*e*c.y+e*e*b.y;P.z=u*u*a.z+2*u*e*c.z+e*e*b.z;
    shell.visible=true;shell.position.set(P.x,P.feet+1.1,P.z);shell.scale.setScalar(1+Math.sin(U.time.value*3)*0.03);
    if(t>=1){P.ride=null;shell.visible=false;P.grounded=true;P.vy=0;P.feet=surfaceY(P.x,P.z,P.feet+3);popAt(P.x,P.feet+1.2,P.z,1.4);P.lastPad=R.i;landTour(R.i);}
  } else {
    let fx=0,fz=0;
    if(keys.KeyW||keys.ArrowUp)fz+=1;if(keys.KeyS||keys.ArrowDown)fz-=1;if(keys.KeyA||keys.ArrowLeft)fx-=1;if(keys.KeyD||keys.ArrowRight)fx+=1;
    if(joy.id!==null){fx+=joy.dx;fz-=joy.dy;}
    const len=Math.hypot(fx,fz);if(len>1){fx/=len;fz/=len;}
    const wl=waterLevelAt(P.x,P.z),inWater=P.feet<wl-0.5;
    const run=keys.ShiftLeft||keys.ShiftRight||(joy.id!==null&&Math.hypot(joy.dx,joy.dy)>0.95);
    const sp=(run?8.5:4.3)*(inWater?0.6:1)*posture.speed;
    const sy=Math.sin(P.yaw),cy=Math.cos(P.yaw);
    const mx=(-sy*fz+cy*fx)*sp*dt,mz=(-cy*fz-sy*fx)*sp*dt;
    if(mx||mz){const d=Math.hypot(mx,mz);const steps=Math.ceil(d/0.25);
      for(let s=0;s<steps;s++){const sx=mx/steps,sz=mz/steps;
        const q={x:P.x+sx,z:P.z+sz,feet:P.feet};pushWalls(q);
        if(canStand(P,q.x,q.z,d/steps)){P.x=q.x;P.z=q.z;}
        else{const qa={x:P.x+sx,z:P.z,feet:P.feet};pushWalls(qa);if(canStand(P,qa.x,qa.z,Math.abs(sx))){P.x=qa.x;P.z=qa.z;}else{const qb={x:P.x,z:P.z+sz,feet:P.feet};pushWalls(qb);if(canStand(P,qb.x,qb.z,Math.abs(sz))){P.x=qb.x;P.z=qb.z;}}}}}
    const fl=Math.max(terrainH(P.x,P.z),colliderTop(P.x,P.z,P.feet+STEP,200));
    if(jumpQ&&(P.grounded||inWater)){P.vy=inWater?3.2:5.6;P.grounded=false;}
    jumpQ=false;
    if(P.grounded&&P.vy<=0&&P.feet-fl<0.6){P.feet=fl;}
    else{P.grounded=false;const g=inWater?5:16;P.vy-=g*dt;if(inWater)P.vy*=Math.pow(0.3,dt);P.feet+=P.vy*dt;if(P.feet<=fl){P.feet=fl;P.vy=0;P.grounded=true;}}
    if(!recovering && ((P.grounded && P.feet < -4.6) || P.feet < -30)){
      recovering=true;
      fade(()=>{placeAt(0,100,Math.PI);recovering=false;tourLeg=0;showTour();});
    }
    // lift pads
    let onPad=-1;LIFTS.forEach((L,i)=>{if(Math.hypot(P.x-L.a[0],P.z-L.a[1])<1.4&&Math.abs(P.feet-L.ay)<0.6)onPad=i;});
    if(onPad<0){P.padT=0;P.lastPad=-1;tip(null);}
    else if(onPad!==P.lastPad){P.padT+=dt;tip('泡泡电梯 · 站稳就会升空，去往'+LIFTS[onPad].name);
      if(P.padT>0.8){const L=LIFTS[onPad];const a=new THREE.Vector3(P.x,P.feet,P.z),b=new THREE.Vector3(L.b[0],L.by,L.b[1]);const c=a.clone().lerp(b,0.5);c.y=Math.max(a.y,b.y)+(b.y<a.y?6:14);
        P.ride={a,b,c,t:0,dur:3+a.distanceTo(b)/12,i:onPad};P.padT=0;tip(null);sfx.lift();}}
  }
  camera.position.set(P.x,P.feet+EYE-posture.update(dt,!P.ride),P.z);camera.rotation.set(P.pitch,P.yaw,0);
}

// ---------- areas ----------
const AREAS={'云端中庭':'白色玻璃楼、气泡水柱、旋梯和金鱼屏','玻璃广场':'喷泉、铬灯柱和光滑的地砖','穹顶花园':'玻璃穹顶下的小花园','泡泡湖':'清水、玻璃桥和会冒泡的湖底','瀑布崖':'崖顶的水池一路落进泡泡湖','风车草坡':'起伏的草坡和慢慢转的风车','水晶塔':'绕着玻璃塔走上去','浮岛之门':'踩上泡泡电梯飞上天','天空浮岛':'漂在云边的几座小岛','晴空草地':'随便走走','海岸':'岛的边缘，外面是大海'};
function areaAt(x,z,y){
  if(y>18&&z>130)return '天空浮岛';
  if(Math.hypot(x-TW.x,z-TW.z)<26)return '水晶塔';
  if(Math.hypot(x-CP.x,z-CP.z)<36)return '云端中庭';
  if(Math.hypot(x-DOME.x,z-DOME.z)<14)return '穹顶花园';
  if(Math.hypot(x,z)<32)return '玻璃广场';
  if(Math.hypot(x,z-104)<18)return '浮岛之门';
  if(x>98&&x<168&&z<-17&&z>-92&&y>8)return '瀑布崖';
  if(Math.hypot((x-LAG.x)/LAG.a,(z-LAG.z)/LAG.b)<1.18||(Math.abs(x-121)<7&&z<-3&&z>-20))return '泡泡湖';
  if(z<-55)return '风车草坡';
  if(Math.hypot(x,z)>168)return '海岸';
  return '晴空草地';}
let curArea='',toastT=0;
function toast(t,s){const el=$('toast');el.querySelector('b').textContent=t;el.querySelector('span').textContent=s;el.style.opacity=1;toastT=2.6;}
function tip(t){const el=$('tip');if(!t){el.style.display='none';return;}el.textContent=t;el.style.display='block';}
function updOrbs(){const P=player;let n=0;for(const o of ORBS){if(o.got){n++;continue;}o.g.position.y=o.y+Math.sin(U.time.value*2+o.x)*0.15;
    if(started&&!P.ride&&Math.hypot(o.x-P.x,o.z-P.z)<1.3&&Math.abs(o.y-(P.feet+1.0))<1.4){o.got=true;o.g.visible=false;n++;sfx.chime();popAt(o.x,o.y,o.z,0.6);
      store.set('aero-orbs',ORBS.filter(q=>q.got).map(q=>q.id).join(','));toast('光球 '+ORBS.filter(q=>q.got).length+' / '+ORBS.length,ORBS.every(q=>q.got)?'全部集齐了！':'藏在岛上各处');}}
  $('orbN').textContent=n+' / '+ORBS.length;}

// ---------- quality ----------
let useComposer=false;
function applyQ(){
  renderer.setPixelRatio(HI()?Math.min(devicePixelRatio,1.75):Math.min(devicePixelRatio,1.25));
  const sh=HI();if(renderer.shadowMap.enabled!==sh){renderer.shadowMap.enabled=sh;scene.traverse(o=>{if(o.material)[].concat(o.material).forEach(m=>m.needsUpdate=true);});}
  sunL.castShadow=sh;grass.visible=HI();flowersB.visible=HI();bubbles.count=HI()?NB:Math.floor(NB*0.5);shrubs.count=HI()?SHRUB_N:Math.floor(SHRUB_N*0.55);
  useComposer=HI();if(useComposer&&!composer)makeComposer();
  $('qBtn').textContent=HI()?'精致':'流畅';$('qHigh').classList.toggle('on',HI());$('qLow').classList.toggle('on',!HI());
  resize();}
function setQ(q){Q=q;store.set('aero-q',q);applyQ();}
function resize(){renderer.setSize(innerWidth,innerHeight);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();
  if(composer){composer.setPixelRatio(renderer.getPixelRatio());composer.setSize(innerWidth,innerHeight);}
  ptUniScale.value=innerHeight*renderer.getPixelRatio()/(2*Math.tan(camera.fov*Math.PI/360));}
addEventListener('resize',resize);

// ---------- start screen ----------
const SPOTS=[
  ['玻璃广场','喷泉和光滑地砖',6,24,0,0],['穹顶花园','玻璃穹顶里的花园',0,-24,0,-40],['泡泡湖','走玻璃桥，下水看鱼',48,7,100,12],
  ['瀑布崖','瀑布正下方的观景台',121,-6,121,-24],['风车草坡','草坡、花和风车',4,-96,-28,-146],['水晶塔','螺旋坡道走到塔顶',-90,5,-105,5],['天空浮岛','从一号浮岛出发',0,151,0,240],['云端中庭','咖啡座、旋梯和金鱼屏',-47,43,-62,70]];
$('spots').innerHTML=SPOTS.map((s,i)=>`<button class="btn" data-i="${i}">${s[0]}<small>${s[1]}</small></button>`).join('');
$('helpText').innerHTML=isTouch?'<b>手机：</b>左半屏拖动走路（推到底就是跑），右半屏拖动转视角，右下角按钮跳。<br>踩上发光的圆台会坐泡泡电梯；碰到泡泡会把它戳破；岛上藏着光球可以收集。'
  :'<b>电脑：</b>WASD 或方向键走路，按住鼠标拖动转视角，Shift 跑，空格跳。<br>踩上发光的圆台会坐泡泡电梯；碰到泡泡会把它戳破；岛上藏着光球可以收集。';
function go(i){tourLeg=0;showTour();const s=SPOTS[i];sfx.init();if(sfx.ctx&&sfx.ctx.state==='suspended')sfx.ctx.resume();
  const yaw=Math.atan2(-(s[4]-s[2]),-(s[5]-s[3]));$('start').style.display='none';$('hud').style.display='block';if(isTouch)$('jump').style.display='block';
  placeAt(s[2],s[3],yaw);started=true;curArea='';canvas.focus();fpsWatch={t:0,n:0,done:false};}
$('spots').addEventListener('click',e=>{const b=e.target.closest('button');if(b)go(+b.dataset.i);});
$('qHigh').onclick=()=>setQ('high');$('qLow').onclick=()=>setQ('low');
$('qBtn').onclick=()=>setQ(HI()?'low':'high');
$('menuBtn').onclick=()=>{started=false;$('start').style.display='flex';$('hud').style.display='none';tip(null);};

// ---------- input ----------
addEventListener('keydown',e=>{if(e.code==='Space'){if(!e.repeat&&started&&e.target.tagName!=='BUTTON')jumpQ=true;e.preventDefault();return;}keys[e.code]=true;if(e.code.startsWith('Arrow'))e.preventDefault();});
addEventListener('keyup',e=>{keys[e.code]=false;});
addEventListener('blur',()=>{for(const k in keys)keys[k]=false;});
canvas.addEventListener('pointerdown',e=>{if(!started)return;
  if(e.pointerType==='mouse'){mouseDrag=true;look.x=e.clientX;look.y=e.clientY;canvas.setPointerCapture(e.pointerId);return;}
  if(e.clientX<innerWidth/2&&joy.id===null){joy.id=e.pointerId;joy.x0=e.clientX;joy.y0=e.clientY;joy.dx=joy.dy=0;const j=$('joy');j.style.display='block';j.style.left=e.clientX+'px';j.style.top=e.clientY+'px';j.firstChild.style.transform='';}
  else if(look.id===null){look.id=e.pointerId;look.x=e.clientX;look.y=e.clientY;}});
canvas.addEventListener('pointermove',e=>{
  if(e.pointerId===joy.id){let dx=(e.clientX-joy.x0)/50,dy=(e.clientY-joy.y0)/50;const l=Math.hypot(dx,dy);if(l>1){dx/=l;dy/=l;}joy.dx=dx;joy.dy=dy;$('joy').firstChild.style.transform=`translate(${dx*32}px,${dy*32}px)`;return;}
  if((e.pointerType==='mouse'&&mouseDrag)||e.pointerId===look.id){const k=e.pointerType==='mouse'?0.0033:0.0052;player.yaw-=(e.clientX-look.x)*k;player.pitch=clamp(player.pitch-(e.clientY-look.y)*k,-1.45,1.45);look.x=e.clientX;look.y=e.clientY;}});
const endP=e=>{if(e.pointerType==='mouse')mouseDrag=false;if(e.pointerId===joy.id){joy.id=null;joy.dx=joy.dy=0;$('joy').style.display='none';}if(e.pointerId===look.id)look.id=null;};
canvas.addEventListener('pointerup',endP);canvas.addEventListener('pointercancel',endP);
$('jump').addEventListener('pointerdown',e=>{e.preventDefault();if(started)jumpQ=true;});
canvas.addEventListener('contextmenu',e=>e.preventDefault());

// ---------- main loop ----------
let last=performance.now(),orbitA=0.6,fpsWatch={t:0,n:0,done:true};
const animated=[];scene.traverse(o=>{if(o.userData.spin)animated.push(o);});
const FOGN=scene.fog.near,FOGF=scene.fog.far,UWC=C('#27b4c9');
const session=createEmbeddedSession(()=>{
  for(const k in keys)keys[k]=false;
  joy.id=null;joy.dx=joy.dy=0;look.id=null;mouseDrag=false;jumpQ=false;
  $('joy').style.display='none';
},()=>sfx.ctx);
function frame(now){
  requestAnimationFrame(frame);
  if(session.paused)return;
  now=session.update(now);
  const dt=Math.min(0.05,(now-last)/1000);last=now;U.time.value+=dt;
  if(started)updatePlayer(dt);
  else{orbitA+=dt*0.04;camera.position.set(Math.cos(orbitA)*72,30,Math.sin(orbitA)*72+10);camera.lookAt(35,6,-5);}
  sky.position.copy(camera.position);
  for(const c of clouds){c.position.x+=dt*1.6;if(c.position.x>1400)c.position.x-=2800;}
  const P=started?player:{x:camera.position.x,z:camera.position.z,feet:camera.position.y};
  if(HI()){const sx=Math.round(P.x/4)*4,sz=Math.round(P.z/4)*4,sy=Math.round(P.feet/4)*4;sunL.position.set(sx+SUN.x*180,sy+SUN.y*180,sz+SUN.z*180);sunL.target.position.set(sx,sy,sz);}
  for(const o of animated)o.rotation.y+=o.userData.spin*dt;
  for(const t of TURB)t.hub.rotation.z+=t.sp*dt;
  updFish(dt);updGulls(dt);updBalloons(dt);updBoats(dt);updBflies();updBubbles(dt,started?camera.position:null);updOrbs();
  const cx=camera.position.x,cz=camera.position.z,wl=waterLevelAt(cx,cz);const under=camera.position.y<wl-0.06&&terrainH(cx,cz)<camera.position.y;
  if(under){scene.fog.color.copy(UWC);scene.fog.near=0.5;scene.fog.far=26;}else{scene.fog.color.copy(FOG_COL);scene.fog.near=FOGN;scene.fog.far=FOGF;}
  $('water').style.opacity=under?1:0;
  if(started){const a=areaAt(player.x,player.z,player.feet);if(a!==curArea){curArea=a;$('area').textContent=a;toast(a,AREAS[a]);}}
  if(toastT>0){toastT-=dt;if(toastT<=0)$('toast').style.opacity=0;}
  if(fpsWatch&&!fpsWatch.done&&started){fpsWatch.t+=dt;fpsWatch.n++;if(fpsWatch.t>5){fpsWatch.done=true;const fps=fpsWatch.n/fpsWatch.t;if(fps<26&&HI()){setQ('low');toast('已切到流畅画质','画面有点卡，右上角可以再换回来');}}}
  updFlare(dt);
  if(useComposer&&composer)composer.render();else renderer.render(scene,camera);
  if(flareVis>0.01){renderer.autoClear=false;renderer.render(flareScene,flareCam);renderer.autoClear=true;}

}
applyQ();
$('load').style.display='none';$('start').style.display='flex';
window.__aero={scene,camera,renderer,player,placeAt,go,setQ,terrainH,surfaceY,colliders,ORBS,LIFTS,STONES,ISL,areaAt,waterLevelAt,CP,COL,TREES};
requestAnimationFrame(frame);
