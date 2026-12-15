import { createPosture } from '../player-posture.js';
import { createEmbeddedSession } from '../embedded-session.js';
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';

const $ = id => document.getElementById(id);
const isTouch = matchMedia('(pointer:coarse)').matches;
const store = { get(k){ try{ return localStorage.getItem(k); }catch(e){ return null; } }, set(k,v){ try{ localStorage.setItem(k,v); }catch(e){} } };
let Q = store.get('l14-q') || (isTouch ? 'low' : 'high');
const HI = () => Q === 'high';

const clamp=(x,a,b)=>x<a?a:x>b?b:x;
const mix=(a,b,t)=>a+(b-a)*t;
const sstep=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};
function hash3(a,b,c){let h=Math.imul(a|0,0x27d4eb2d)^Math.imul((b|0)+0x3c6ef372,0x165667b1)^Math.imul((c|0)+0x5bd1e995,0x9e3779b1);h=Math.imul(h^(h>>>15),0x85ebca6b);h=Math.imul(h^(h>>>13),0xc2b2ae35);h^=h>>>16;return (h>>>0)/4294967296;}
function mkRnd(s){let x=(s>>>0)||1;return ()=>{x^=x<<13;x>>>=0;x^=x>>>17;x^=x<<5;x>>>=0;return x/4294967296;};}
let rnd=mkRnd(1414);
const rr=(a,b)=>a+(b-a)*rnd();
const C=h=>new THREE.Color(h);
const CL=(r,g,b)=>new THREE.Color().setRGB(r,g,b);

// ---------- noise ----------
const PERM=new Uint8Array(512);
{const p=[...Array(256).keys()];for(let i=255;i>0;i--){const j=Math.floor(rnd()*(i+1));[p[i],p[j]]=[p[j],p[i]];}for(let i=0;i<512;i++)PERM[i]=p[i&255];}
function grad(h,x,y){switch(h&7){case 0:return x+y;case 1:return -x+y;case 2:return x-y;case 3:return -x-y;case 4:return x;case 5:return -x;case 6:return y;default:return -y;}}
function noise(x,y){const fx=Math.floor(x),fy=Math.floor(y);const X=fx&255,Y=fy&255;x-=fx;y-=fy;const u=x*x*x*(x*(x*6-15)+10),v=y*y*y*(y*(y*6-15)+10);const a=PERM[X]+Y,b=PERM[X+1]+Y;return mix(mix(grad(PERM[a],x,y),grad(PERM[b],x-1,y),u),mix(grad(PERM[a+1],x,y-1),grad(PERM[b+1],x-1,y-1),u),v);}
function fbm(x,y){return noise(x,y)*0.6+noise(x*2.1+5.3,y*2.1-1.7)*0.28+noise(x*4.3-2.2,y*4.3+9.1)*0.12;}

// ---------- layout ----------
const PERIOD=60, PZ0=100, KP=2*Math.PI/PERIOD;   // the endless southern forest repeats every 60 m past z=100
const WRAP_Z=280;                                // walk past this and you are quietly moved back one period
const PLAT=26;                                   // plateau above the cliff
const POOL={x:4,z:-64,a:32,b:19,lv:0};
const LIPZ=-83.6, STREAM_WL=25.3;
const FALLS=[{x:-13,w:5.2},{x:4,w:8.5},{x:19,w:3.8}];
const MEAD={x:-4,z:-5,r:50};
const CLEAR={x:112,z:-4,r:22};
const RAMP={x:-60,z0:-36,z1:-108,hw:3.6};
const LOOK={x:36,z:-89};
const BOUND={x:196,z0:-208};
function cliffZ(x){const f=sstep(26,54,Math.abs(x-4));return -81+(4*Math.sin(x*0.045+1)+2.5*Math.sin(x*0.11))*f;}
function pathXPer(z){return 2.5*Math.sin(z*KP);}

// ---------- channels (streams and the river) ----------
function crPts(pts,sub){const out=[];for(let i=0;i<pts.length-1;i++){const p0=pts[Math.max(0,i-1)],p1=pts[i],p2=pts[i+1],p3=pts[Math.min(pts.length-1,i+2)];
  for(let k=0;k<sub;k++){const t=k/sub,t2=t*t,t3=t2*t;const f=(a,b,c,d)=>0.5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t2+(-a+3*b-3*c+d)*t3);out.push([f(p0[0],p1[0],p2[0],p3[0]),f(p0[1],p1[1],p2[1],p3[1])]);}}
  out.push(pts[pts.length-1].slice());return out;}
const CH=[];
function addChannel(name,pts,w0,w1,depth,wl0,wl1,speed){const P=crPts(pts,6);const L=[0];for(let i=1;i<P.length;i++)L.push(L[i-1]+Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]));const tot=L[L.length-1];
  const c={name,P,L,tot,depth,speed,w:P.map((_,i)=>mix(w0,w1,L[i]/tot)),wl:P.map((_,i)=>mix(wl0,wl1,L[i]/tot))};CH.push(c);return c;}
const MAIN=addChannel('main',[[8,-232],[1,-186],[11,-148],[6,-122],[4,-104]],6,6,1.1,STREAM_WL+0.2,STREAM_WL,1.2);
FALLS.forEach(f=>addChannel('lip',[[4,-104],[(4+f.x)/2,-96],[f.x,-89],[f.x,LIPZ]],f.w*0.8,f.w,1.0,STREAM_WL,STREAM_WL,2.6));
const RIVER=addChannel('river',[[22,-56],[34,-38],[35,-19],[27,-1],[29,17],[41,33],[62,43],[90,41],[120,53],[152,45],[196,57],[250,52]],7.5,8.5,1.0,0,-0.9,0.7);
const PATHS=[ [[-4,34],[-7,52],[-3,70],[1,86],[pathXPer(100),100]],
  [[RAMP.x,-30],[RAMP.x,-112],[-48,-114],[-24,-117],[4,-116],[24,-108],[33,-97],[LOOK.x,LOOK.z]] ].map(p=>crPts(p,6));

// bucket grid of channel segments for fast nearest lookups
const BK=8,BX0=-264,BZ0=-272,BNX=66,BNZ=52;
const buckets=Array.from({length:BNX*BNZ},()=>[]);
CH.forEach((c,ci)=>{for(let i=0;i<c.P.length-1;i++){const a=c.P[i],b=c.P[i+1],m=14+c.w[i]*0.5;
  const i0=Math.floor((Math.min(a[0],b[0])-m-BX0)/BK),i1=Math.floor((Math.max(a[0],b[0])+m-BX0)/BK),j0=Math.floor((Math.min(a[1],b[1])-m-BZ0)/BK),j1=Math.floor((Math.max(a[1],b[1])+m-BZ0)/BK);
  for(let j=Math.max(0,j0);j<=Math.min(BNZ-1,j1);j++)for(let k=Math.max(0,i0);k<=Math.min(BNX-1,i1);k++)buckets[j*BNX+k].push(ci*65536+i);}});
const _cn={d:1e9,hw:0,wl:0,c:null,i:0,t:0};
function chEach(x,z,fn){const i=Math.floor((x-BX0)/BK),j=Math.floor((z-BZ0)/BK);if(i<0||j<0||i>=BNX||j>=BNZ)return;
  for(const k of buckets[j*BNX+i]){const ci=Math.floor(k/65536),si=k%65536,c=CH[ci];const a=c.P[si],b=c.P[si+1];const vx=b[0]-a[0],vz=b[1]-a[1],L2=vx*vx+vz*vz||1;
    let t=((x-a[0])*vx+(z-a[1])*vz)/L2;t=clamp(t,0,1);const d=Math.hypot(x-a[0]-vx*t,z-a[1]-vz*t);fn(c,si,t,d,mix(c.w[si],c.w[si+1],t)*0.5,mix(c.wl[si],c.wl[si+1],t));}}
function chNear(x,z){_cn.d=1e9;_cn.c=null;let best=1e9;chEach(x,z,(c,i,t,d,hw,wl)=>{const r=d-hw;if(r<best){best=r;_cn.d=d;_cn.hw=hw;_cn.wl=wl;_cn.c=c;_cn.i=i;_cn.t=t;}});return _cn;}
function polyD(P,x,z){let best=1e9;for(let i=0;i<P.length-1;i++){const a=P[i],b=P[i+1];if(Math.abs(x-a[0])>40&&Math.abs(x-b[0])>40)continue;if(Math.abs(z-a[1])>40&&Math.abs(z-b[1])>40)continue;
  const vx=b[0]-a[0],vz=b[1]-a[1],L2=vx*vx+vz*vz||1;let t=((x-a[0])*vx+(z-a[1])*vz)/L2;t=clamp(t,0,1);const d=Math.hypot(x-a[0]-vx*t,z-a[1]-vz*t);if(d<best)best=d;}return best;}

// ---------- terrain ----------
function hPer(x,z){
  let h=2.5+1.2*Math.sin(z*KP+x*0.04)+0.7*Math.sin(2*z*KP-x*0.09+1.7)+0.45*Math.sin(3*z*KP+x*0.15+0.4)+noise(x*0.035,3.3)*2.4+noise(x*0.11,8.1)*0.5;
  const pd=Math.abs(x-pathXPer(z));const pm=1-sstep(2.2,6,pd);
  if(pm>0)h=mix(h,2.4+0.8*Math.sin(z*KP+0.6)+0.3*Math.sin(2*z*KP+2.1),pm);
  return h;}
function poolE(x,z){return Math.hypot((x-POOL.x)/POOL.a,(z-POOL.z)/POOL.b);}
function hBase(x,z){
  let h=2.2+fbm(x*0.012,z*0.012)*5.2+noise(x*0.05+3.1,z*0.05-1.2)*0.8;
  const md=Math.hypot(x-MEAD.x,z-MEAD.z),mm=1-sstep(MEAD.r-4,MEAD.r+22,md);
  if(mm>0)h=mix(h,1.3+fbm(x*0.022+1.7,z*0.022)*1.7,mm);
  const cd=Math.hypot(x-CLEAR.x,z-CLEAR.z),cm=1-sstep(CLEAR.r,CLEAR.r+14,cd);
  if(cm>0)h=mix(h,3.2+2.0*(1-sstep(0,CLEAR.r+6,cd)),cm);
  // the pool, then the cliff on top of it
  const e=poolE(x,z);const pm=1-sstep(0.86,1.06,e);
  if(pm>0)h=mix(h,-2.3+sstep(0.35,0.97,e)*2.0,pm);
  const cz=cliffZ(x),m=sstep(cz+2.5,cz-2.5,z);
  if(m>0){const top=PLAT+clamp(fbm(x*0.018+3.3,z*0.018+1.1)*3.6+1.2,0,4.5)*sstep(cz-9,cz-42,z);h=mix(h,top,m);}
  // ramp up the west side: an embankment below, a gorge through the cliff
  const rm=(1-sstep(RAMP.hw,RAMP.hw+4.5,Math.abs(x-RAMP.x)))*sstep(-28,-38,z)*(1-sstep(-112,-122,z));
  if(rm>0){const rh=mix(2.6,PLAT+0.2,sstep(RAMP.z0,RAMP.z1,z)*0.5+clamp((RAMP.z0-z)/(RAMP.z0-RAMP.z1),0,1)*0.5);h=mix(h,rh,rm);}
  if(z>80)h=mix(h,hPer(x,z),sstep(80,100,z));
  return h;}
function carve(x,z,h){
  chEach(x,z,(c,i,t,d,hw,wl)=>{
    if(d<hw){const u=d/hw;h=Math.min(h,wl-c.depth*(1-u*u));}
    else if(d<hw+14){const r=d-hw;h=Math.min(h,wl+r*0.6);if(h>wl-1.5&&poolE(x,z)>1.1)h=Math.max(h,wl+0.28*Math.min(1,r/1.6));}});
  return h;}
// 1 m grid for x[-240,240], z[-250,100]; analytic south of that
const GX0=-240,GZ0=-250,GNX=481,GNZ=351;
const HG=new Float32Array(GNX*GNZ),WG=new Float32Array(GNX*GNZ),PG=new Uint8Array(GNX*GNZ);
for(let j=0;j<GNZ;j++){const z=GZ0+j;for(let i=0;i<GNX;i++){const x=GX0+i,k=j*GNX+i;
  let h=carve(x,z,hBase(x,z));
  let wl=-999;
  const e=poolE(x,z);if(e<1.08&&h<POOL.lv+0.4&&z>-82)wl=POOL.lv;
  chEach(x,z,(c,si,t,d,hw,w)=>{if(d<hw+0.6)wl=Math.max(wl,w);});
  HG[k]=h;WG[k]=wl;
  let pd=1e9;for(const P of PATHS)pd=Math.min(pd,polyD(P,x,z));
  PG[k]=Math.round(255*(1-sstep(0.9,2.0,pd)));}}
function gridS(A,x,z){let fx=clamp(x-GX0,0,GNX-1.001),fz=clamp(z-GZ0,0,GNZ-1.001);const i=Math.floor(fx),j=Math.floor(fz);fx-=i;fz-=j;const k=j*GNX+i;
  return mix(mix(A[k],A[k+1],fx),mix(A[k+GNX],A[k+GNX+1],fx),fz);}
function terrainH(x,z){if(z>=PZ0)return hPer(x,z);return gridS(HG,x,z);}
function waterAt(x,z){if(z>=PZ0-1)return -999;const fx=clamp(Math.round(x-GX0),0,GNX-1),fz=clamp(Math.round(z-GZ0),0,GNZ-1);return WG[fz*GNX+fx];}
function pathAt(x,z){if(z>=PZ0)return 1-sstep(0.9,2.0,Math.abs(x-pathXPer(z)));const fx=clamp(Math.round(x-GX0),0,GNX-1),fz=clamp(Math.round(z-GZ0),0,GNZ-1);return PG[fz*GNX+fx]/255;}
function terrainN(x,z,out){const e=0.9;out.set(terrainH(x-e,z)-terrainH(x+e,z),2*e,terrainH(x,z-e)-terrainH(x,z+e)).normalize();return out;}
function slopeAt(x,z){const e=1;return Math.hypot(terrainH(x+e,z)-terrainH(x-e,z),terrainH(x,z+e)-terrainH(x,z-e))/(2*e);}
// how much "forest" a spot is: 0 on the meadow, 1 deep in the trees
function forestF(x,z){
  let f=sstep(MEAD.r+2,MEAD.r+18,Math.hypot(x-MEAD.x,z-MEAD.z));
  f*=sstep(CLEAR.r-2,CLEAR.r+8,Math.hypot(x-CLEAR.x,z-CLEAR.z));
  f*=sstep(1.25,1.5,poolE(x,z));
  f*=sstep(10,20,Math.hypot(x-LOOK.x,z-LOOK.z));
  const cz=cliffZ(x);if(z<cz)f*=1-(1-sstep(cz-4,cz-14,z))*(1-sstep(36,60,Math.abs(x-4)));   // open brink near the falls
  return f;}

// ---------- renderer / scene ----------
const canvas=$('c');
const renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
renderer.setSize(innerWidth,innerHeight);
renderer.toneMapping=THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure=1.55;
renderer.shadowMap.type=THREE.PCFSoftShadowMap;
const scene=new THREE.Scene();
const camera=new THREE.PerspectiveCamera(70,innerWidth/innerHeight,0.1,1300);
camera.rotation.order='YXZ';
const FOG_COL=CL(0.028,0.047,0.104);
scene.fog=new THREE.FogExp2(FOG_COL.clone(),0.0075);
scene.background=FOG_COL.clone();
const U={time:{value:0}};
const MOON=new THREE.Vector3(0.3,0.5,-0.81).normalize();

const moonL=new THREE.DirectionalLight(C('#c7d3ff'),3.2);
moonL.position.copy(MOON).multiplyScalar(150);scene.add(moonL);scene.add(moonL.target);
moonL.shadow.mapSize.set(2048,2048);
{const s=moonL.shadow.camera;s.left=-62;s.right=62;s.top=62;s.bottom=-62;s.near=10;s.far=360;}
moonL.shadow.bias=-0.0006;moonL.shadow.normalBias=0.35;
const hemi=new THREE.HemisphereLight(C('#5466a8'),C('#2a0a10'),1.6);scene.add(hemi);

function canvasTex(w,h,draw,srgb=true){const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');draw(g,w,h);const t=new THREE.CanvasTexture(c);if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t;}

// ---------- shared GLSL ----------
const GLSL_NOISE=`
float h13(vec3 p){p=fract(p*0.3183099+0.1);p*=17.0;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float vn3(vec3 x){vec3 i=floor(x);vec3 f=fract(x);f=f*f*(3.0-2.0*f);
  return mix(mix(mix(h13(i),h13(i+vec3(1.0,0.0,0.0)),f.x),mix(h13(i+vec3(0.0,1.0,0.0)),h13(i+vec3(1.0,1.0,0.0)),f.x),f.y),
             mix(mix(h13(i+vec3(0.0,0.0,1.0)),h13(i+vec3(1.0,0.0,1.0)),f.x),mix(h13(i+vec3(0.0,1.0,1.0)),h13(i+vec3(1.0,1.0,1.0)),f.x),f.y),f.z);}
float vn2(vec2 p){return vn3(vec3(p,0.5));}
`;
const GLSL_SKY=`
uniform vec3 uMoon;
uniform float uTime;
float starL(vec3 d,float sc,float th,float rad){vec3 p=d*sc;vec3 i=floor(p);vec3 f=fract(p);float h=h13(i);if(h<th)return 0.0;
  vec3 c=vec3(h13(i+11.3),h13(i+27.1),h13(i+5.7))*0.6+0.2;float dd=length(f-c);
  float tw=0.65+0.35*sin(uTime*(1.3+h*3.0)+h*70.0);return (1.0-smoothstep(0.0,rad,dd))*(0.35+0.65*(h-th)/(1.0-th))*tw;}
vec3 skyCol(vec3 d,float moonDisc){
  float y=d.y;
  vec3 hor=vec3(0.032,0.054,0.118),zen=vec3(0.004,0.008,0.03);
  vec3 c=mix(hor,zen,pow(clamp(y,0.0,1.0),0.42));
  float up=smoothstep(-0.03,0.1,y);
  vec3 mwN=normalize(vec3(0.62,0.22,0.75));
  float b=dot(d,mwN);float band=exp(-b*b*26.0);
  float n=vn3(d*6.0)*0.6+vn3(d*14.0)*0.4;
  float dust=smoothstep(0.4,0.78,vn3(d*9.0+3.1));
  c+=vec3(0.05,0.055,0.085)*band*(0.35+n)*(1.0-0.75*dust)*up;
  float s=starL(d,170.0,0.955,0.24)*2.2+starL(d,300.0,0.93,0.26)*1.0+starL(d,520.0,0.9,0.3)*0.45*(0.3+band*2.5);
  c+=vec3(0.9,0.93,1.0)*s*up;
  float md=clamp(dot(d,uMoon),-1.0,1.0);
  float ang=acos(md);
  c+=vec3(0.32,0.4,0.62)*(exp(-ang*7.0)*0.07+exp(-ang*30.0)*0.16)*up;
  if(moonDisc>0.0&&ang<0.04){
    vec3 t1=normalize(cross(uMoon,vec3(0.0,1.0,0.0)));vec3 t2=cross(t1,uMoon);
    vec2 mp=vec2(dot(d,t1),dot(d,t2))/0.034;
    float sh=0.84+0.16*vn3(vec3(mp*3.2,1.0))-0.17*smoothstep(0.45,0.7,vn3(vec3(mp*1.7,5.0)));
    sh*=1.0-0.22*dot(mp,mp);
    c=mix(c,vec3(3.1,3.15,2.95)*sh,(1.0-smoothstep(0.0325,0.0345,ang))*moonDisc);}
  return c;}
`;
const fogU=()=>THREE.UniformsUtils.clone(THREE.UniformsLib.fog);

// ---------- sky ----------
const skyMat=new THREE.ShaderMaterial({uniforms:{uMoon:{value:MOON},uTime:U.time},depthWrite:false,side:THREE.BackSide,fog:false,
  vertexShader:`varying vec3 vD;void main(){vD=normalize(position);vec4 p=projectionMatrix*modelViewMatrix*vec4(position,1.0);gl_Position=p.xyww;}`,
  fragmentShader:GLSL_NOISE+GLSL_SKY+`varying vec3 vD;void main(){vec3 d=normalize(vD);gl_FragColor=vec4(skyCol(d,1.0),1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`});
const sky=new THREE.Mesh(new THREE.SphereGeometry(1000,64,32),skyMat);sky.renderOrder=-10;sky.frustumCulled=false;scene.add(sky);

// ---------- terrain mesh ----------
const TX0=-240,TX1=240,TZ0=-250,TZ1=500,TS=1.5;
const terrain=(()=>{
  const nx=Math.round((TX1-TX0)/TS)+1,nz=Math.round((TZ1-TZ0)/TS)+1;
  const pos=new Float32Array(nx*nz*3),nor=new Float32Array(nx*nz*3),col=new Float32Array(nx*nz*3);
  const n=new THREE.Vector3(),c=new THREE.Color();
  const cGrassA=CL(0.17,0.008,0.016),cGrassB=CL(0.27,0.012,0.02),cWine=CL(0.13,0.006,0.03),cFloor=CL(0.075,0.018,0.016),
    cRock=CL(0.05,0.05,0.062),cMud=CL(0.032,0.022,0.018),cBed=CL(0.02,0.018,0.016),cPath=CL(0.085,0.055,0.038);
  for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const k=j*nx+i,x=TX0+i*TS,z=TZ0+j*TS,h=terrainH(x,z);
    pos[k*3]=x;pos[k*3+1]=h;pos[k*3+2]=z;terrainN(x,z,n);nor[k*3]=n.x;nor[k*3+1]=n.y;nor[k*3+2]=n.z;
    const v=noise(x*0.09,z*0.09)*0.5+0.5,v2=noise(x*0.4+7.0,z*0.4)*0.5+0.5;
    c.copy(cGrassA).lerp(cGrassB,v).lerp(cWine,sstep(0.55,0.85,noise(x*0.03-4,z*0.03+2)*0.5+0.5)*0.7);
    c.multiplyScalar(0.8+v2*0.4);
    const f=forestF(x,z);c.lerp(cFloor,f*0.62);
    const pm=pathAt(x,z);if(pm>0)c.lerp(cPath,pm*0.85);
    const wl=waterAt(x,z);
    if(wl>-900){c.lerp(h<wl-0.15?cBed:cMud,sstep(wl+0.5,wl-0.2,h));}
    else{const cn=chNear(x,z);if(cn.c&&cn.d<cn.hw+1.6)c.lerp(cMud,0.6*(1-sstep(cn.hw,cn.hw+1.6,cn.d)));}
    const sl=1-n.y;c.lerp(cRock,sstep(0.3,0.55,sl));
    col[k*3]=c.r;col[k*3+1]=c.g;col[k*3+2]=c.b;}
  const idx=new Uint32Array((nx-1)*(nz-1)*6);let p=0;
  for(let j=0;j<nz-1;j++)for(let i=0;i<nx-1;i++){const a=j*nx+i,b=a+1,d=a+nx,e=d+1;idx[p++]=a;idx[p++]=d;idx[p++]=b;idx[p++]=b;idx[p++]=d;idx[p++]=e;}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('normal',new THREE.BufferAttribute(nor,3));g.setAttribute('color',new THREE.BufferAttribute(col,3));g.setIndex(new THREE.BufferAttribute(idx,1));
  g.computeBoundingSphere();
  const m=new THREE.MeshLambertMaterial({vertexColors:true});
  m.onBeforeCompile=s=>{s.vertexShader='varying vec3 vWp;\n'+s.vertexShader.replace('#include <worldpos_vertex>','#include <worldpos_vertex>\nvWp=(modelMatrix*vec4(transformed,1.0)).xyz;');
    s.fragmentShader='varying vec3 vWp;\n'+GLSL_NOISE+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      float tn=vn2(vWp.xz*1.7)*0.55+vn2(vWp.xz*5.3)*0.45;diffuseColor.rgb*=0.72+0.56*tn;`);};
  m.customProgramCacheKey=()=>'terrain';
  const mesh=new THREE.Mesh(g,m);mesh.receiveShadow=true;scene.add(mesh);return mesh;})();

// ---------- water ----------
const waterMat=new THREE.ShaderMaterial({uniforms:Object.assign(fogU(),{uMoon:{value:MOON},uTime:U.time,uFalls:{value:FALLS.map(f=>new THREE.Vector3(f.x,-79.2,f.w))}}),
  transparent:true,fog:true,depthWrite:false,
  vertexShader:`attribute vec2 aFlow;attribute float aEdge;varying vec3 vW;varying vec2 vFlow;varying float vEdge;
    #include <fog_pars_vertex>
    void main(){vec4 w=modelMatrix*vec4(position,1.0);vW=w.xyz;vFlow=aFlow;vEdge=aEdge;vec4 mvPosition=viewMatrix*w;gl_Position=projectionMatrix*mvPosition;
    #include <fog_vertex>
    }`,
  fragmentShader:GLSL_NOISE+GLSL_SKY+`uniform vec3 uFalls[3];varying vec3 vW;varying vec2 vFlow;varying float vEdge;
    #include <fog_pars_fragment>
    float wh(vec2 p){return vn2(p)*0.6+vn2(p*2.3+7.1)*0.4;}
    void main(){
      vec2 p=vW.xz;vec2 o=vFlow*uTime;
      float e=0.12;
      vec2 q1=p*0.55-o*0.55, q2=p*1.6-o*1.6+vec2(uTime*0.07,-uTime*0.05);
      float h0=wh(q1)+wh(q2)*0.5;
      float gx=(wh(q1+vec2(e,0.0))+wh(q2+vec2(e,0.0))*0.5-h0)/e;
      float gz=(wh(q1+vec2(0.0,e))+wh(q2+vec2(0.0,e))*0.5-h0)/e;
      float fall=0.0;
      for(int i=0;i<3;i++){float d=length(p-uFalls[i].xy);fall+=(1.0-smoothstep(0.0,uFalls[i].z*1.6+3.0,d));}
      fall=clamp(fall,0.0,1.0);
      float rough=0.1+0.25*clamp(length(vFlow),0.0,2.0)+fall*0.5;
      vec3 n=normalize(vec3(-gx*rough,1.0,-gz*rough));
      vec3 V=normalize(vW-cameraPosition);
      vec3 R=reflect(V,n);R.y=abs(R.y)+0.02;R=normalize(R);
      vec3 refl=skyCol(R,0.0);
      float fres=0.03+0.97*pow(1.0-clamp(dot(-V,n),0.0,1.0),5.0);
      vec3 col=mix(vec3(0.003,0.007,0.016),refl,clamp(fres*1.15+0.06,0.0,1.0));
      float mr=max(dot(R,uMoon),0.0);
      col+=vec3(1.0,1.02,1.08)*(pow(mr,900.0)*9.0+pow(mr,90.0)*0.35+pow(mr,12.0)*0.02);
      float foam=fall*smoothstep(0.35,0.75,vn2(p*1.3-vec2(0.0,uTime*1.8))*0.6+vn2(p*3.1+vec2(uTime,0.0))*0.4+fall*0.35);
      float fl=length(vFlow);
      foam+=smoothstep(1.6,3.0,fl)*smoothstep(0.55,0.8,vn2(vec2(p.x*2.0,p.y*2.0)-o*2.0));
      col+=vec3(0.3,0.34,0.42)*clamp(foam,0.0,1.0);
      float a=mix(0.94,0.25,smoothstep(0.6,1.0,vEdge));
      gl_FragColor=vec4(col,a);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      #include <fog_fragment>
    }`});
const waterMeshes=[];
// pool disc
{const R=40,S=72,pos=[],flow=[],edge=[],idx=[];pos.push(POOL.x,POOL.lv,POOL.z);flow.push(0,0);edge.push(0);
  for(let r=1;r<=8;r++){const f=r/8*1.07;for(let s=0;s<S;s++){const a=s/S*Math.PI*2;pos.push(POOL.x+Math.cos(a)*POOL.a*f,POOL.lv,POOL.z+Math.sin(a)*POOL.b*f);
    // gentle drift toward the outlet
    flow.push(0.06,0.05);edge.push(clamp((f-0.85)/0.22,0,1));}}
  for(let s=0;s<S;s++)idx.push(0,1+(s+1)%S,1+s);
  for(let r=0;r<7;r++)for(let s=0;s<S;s++){const a=1+r*S+s,b=1+r*S+(s+1)%S,c=a+S,d=b+S;idx.push(a,b,c,b,d,c);}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('aFlow',new THREE.Float32BufferAttribute(flow,2));g.setAttribute('aEdge',new THREE.Float32BufferAttribute(edge,1));g.setIndex(idx);g.computeBoundingSphere();
  const m=new THREE.Mesh(g,waterMat);m.renderOrder=2;scene.add(m);waterMeshes.push(m);}
// channel strips
for(const c of CH){const pos=[],flow=[],edge=[],idx=[];const N=c.P.length,X=6;
  for(let i=0;i<N;i++){const a=c.P[Math.max(0,i-1)],b=c.P[Math.min(N-1,i+1)];let tx=b[0]-a[0],tz=b[1]-a[1];const tl=Math.hypot(tx,tz)||1;tx/=tl;tz/=tl;
    const hw=c.w[i]*0.5+0.9;
    for(let k=0;k<=X;k++){const u=k/X*2-1;pos.push(c.P[i][0]-tz*u*hw,c.wl[i],c.P[i][1]+tx*u*hw);flow.push(tx*c.speed,tz*c.speed);edge.push(Math.abs(u));}}
  for(let i=0;i<N-1;i++)for(let k=0;k<X;k++){const a=i*(X+1)+k,b=a+1,d=a+X+1,e=d+1;idx.push(a,d,b,b,d,e);}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('aFlow',new THREE.Float32BufferAttribute(flow,2));g.setAttribute('aEdge',new THREE.Float32BufferAttribute(edge,1));g.setIndex(idx);g.computeBoundingSphere();
  const m=new THREE.Mesh(g,waterMat);m.renderOrder=2;scene.add(m);waterMeshes.push(m);}

// ---------- waterfalls ----------
const fallMat=new THREE.ShaderMaterial({uniforms:Object.assign(fogU(),{uTime:U.time}),transparent:true,depthWrite:false,side:THREE.DoubleSide,fog:true,
  vertexShader:`attribute float aW;varying vec2 vUv;varying float vW;varying float vSh;
    #include <fog_pars_vertex>
    void main(){vUv=uv;vW=aW;vSh=position.x;vec4 mvPosition=modelViewMatrix*vec4(position,1.0);gl_Position=projectionMatrix*mvPosition;
    #include <fog_vertex>
    }`,
  fragmentShader:GLSL_NOISE+`uniform float uTime;varying vec2 vUv;varying float vW;varying float vSh;
    #include <fog_pars_fragment>
    void main(){
      float x=vUv.x*vW;float v=vUv.y;
      float s1=vn2(vec2(x*1.3+vSh*0.0,v*9.0-uTime*3.2));
      float s2=vn2(vec2(x*3.4+11.0,v*22.0-uTime*6.5));
      float s3=vn2(vec2(x*0.5+4.0,v*4.0-uTime*1.7));
      float st=s1*0.45+s2*0.35+s3*0.2;
      float edge=smoothstep(0.0,0.16,vUv.x)*(1.0-smoothstep(0.84,1.0,vUv.x));
      float a=edge*(0.22+0.78*smoothstep(0.32,0.72,st))*smoothstep(0.0,0.03,v);
      a*=mix(1.0,0.7,smoothstep(0.85,1.0,v));
      vec3 col=mix(vec3(0.2,0.27,0.38),vec3(1.05,1.12,1.25),smoothstep(0.35,0.85,st));
      col*=0.75+0.45*v;
      gl_FragColor=vec4(col,a*0.92);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      #include <fog_fragment>
    }`});
const FALL_MESHES=[];
for(const f of FALLS){for(let layer=0;layer<2;layer++){const W=8,H=48,pos=[],uv=[],aw=[],idx=[];
    const top=STREAM_WL-0.05,drop=top-POOL.lv+0.4;
    for(let j=0;j<=H;j++){const v=j/H;const y=top-drop*v;const z=LIPZ+0.3+4.2*Math.sqrt(v)+layer*0.35+v*0.6;const w=f.w*(0.95+0.45*v)+layer*0.5;
      for(let i=0;i<=W;i++){const u=i/W;const wob=Math.sin(u*9.0+f.x)*0.25*v;pos.push(f.x+(u-0.5)*w,y,z+wob);uv.push(u,v);aw.push(w);}}
    for(let j=0;j<H;j++)for(let i=0;i<W;i++){const a=j*(W+1)+i,b=a+1,c=a+W+1,d=c+1;idx.push(a,c,b,b,c,d);}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setAttribute('aW',new THREE.Float32BufferAttribute(aw,1));g.setIndex(idx);g.computeBoundingSphere();
    const m=new THREE.Mesh(g,fallMat);m.renderOrder=3;scene.add(m);FALL_MESHES.push(m);}}

// ---------- mist and spray (points) ----------
const ptScale={value:innerHeight/(2*Math.tan(35*Math.PI/180))};
const mistMat=new THREE.ShaderMaterial({uniforms:Object.assign(fogU(),{uTime:U.time,uScale:ptScale}),transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,fog:true,
  vertexShader:`attribute vec4 aM;attribute vec3 aV;uniform float uTime;uniform float uScale;varying float vA;
    #include <fog_pars_vertex>
    void main(){float t=fract(uTime*aV.z+aM.w);vec3 p=position+vec3(aV.x*t,aM.y*t,aV.y*t);
      vec4 mvPosition=modelViewMatrix*vec4(p,1.0);gl_Position=projectionMatrix*mvPosition;
      float sz=aM.x*(0.5+t);gl_PointSize=min(uScale*sz/max(-mvPosition.z,0.5),220.0);
      vA=sin(t*3.14159)*aM.z;
      #include <fog_vertex>
    }`,
  fragmentShader:`varying float vA;
    #include <fog_pars_fragment>
    void main(){vec2 c=gl_PointCoord-0.5;float r=dot(c,c)*4.0;float a=(1.0-r)*(1.0-r);if(r>1.0)discard;
      float ff=0.0;
      #ifdef USE_FOG
      #ifdef FOG_EXP2
      ff=1.0-exp(-fogDensity*fogDensity*vFogDepth*vFogDepth);
      #endif
      #endif
      gl_FragColor=vec4(vec3(0.55,0.62,0.78)*a*vA*(1.0-ff),1.0);
    }`});
const mist=(()=>{const N=FALLS.length*170+90,pos=new Float32Array(N*3),am=new Float32Array(N*4),av=new Float32Array(N*3);let k=0;
  for(const f of FALLS)for(let i=0;i<170;i++,k++){const a=rnd()*Math.PI*2,r=Math.sqrt(rnd())*(f.w*0.8+3);
    pos.set([f.x+Math.cos(a)*r,0.2+rnd()*1.5,-78.2+Math.abs(Math.sin(a))*r*0.9],k*3);
    am.set([rr(2.5,6),rr(3,11),rr(0.05,0.11),rnd()],k*4);av.set([rr(-2,2),rr(0.5,5),rr(0.06,0.16)],k*3);}
  for(;k<N;k++){const f=FALLS[k%3];pos.set([f.x+rr(-f.w*0.5,f.w*0.5),STREAM_WL-0.2,LIPZ+0.6],k*3);am.set([rr(0.8,1.6),rr(-3,-6),rr(0.04,0.08),rnd()],k*4);av.set([rr(-0.5,0.5),rr(1,2.5),rr(0.25,0.45)],k*3);}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('aM',new THREE.BufferAttribute(am,4));g.setAttribute('aV',new THREE.BufferAttribute(av,3));
  g.boundingSphere=new THREE.Sphere(new THREE.Vector3(4,8,-72),50);
  const p=new THREE.Points(g,mistMat);p.renderOrder=4;scene.add(p);return p;})();

// ---------- colliders ----------
const CELL=8,cgrid=new Map();
const ckey=(i,j)=>i*131072+j;
function addCircle(c){const m=c.r+0.6;const i0=Math.floor((c.x-m)/CELL),i1=Math.floor((c.x+m)/CELL),j0=Math.floor((c.z-m)/CELL),j1=Math.floor((c.z+m)/CELL);
  for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++){const k=ckey(i,j);let a=cgrid.get(k);if(!a){a=[];cgrid.set(k,a);}a.push(c);}}
const NOC=[];
function circlesAt(x,z){return cgrid.get(ckey(Math.floor(x/CELL),Math.floor(z/CELL)))||NOC;}
const LOGS=[];
function colliderTop(x,z,maxY){let top=-1e9;
  for(const c of circlesAt(x,z)){if(c.top>=1e8)continue;const d=Math.hypot(x-c.x,z-c.z);if(d<c.r*0.92){const t=c.top-(c.dome?c.dome*(d/c.r)*(d/c.r):0);if(t<=maxY&&t>top)top=t;}}
  for(const L of LOGS){const vx=L.bx-L.ax,vz=L.bz-L.az,l2=vx*vx+vz*vz;let t=((x-L.ax)*vx+(z-L.az)*vz)/l2;if(t<0||t>1)continue;const d=Math.hypot(x-L.ax-vx*t,z-L.az-vz*t);
    if(d<L.r*0.95){const y=mix(L.ay,L.by,t)+Math.sqrt(L.r*L.r-d*d);if(y<=maxY&&y>top)top=y;}}
  return top;}

// ---------- leaf atlas ----------
const leafTex=canvasTex(512,256,(g)=>{
  g.clearRect(0,0,512,256);
  const R=mkRnd(77);
  // left: a cluster of small dark leaves
  for(let i=0;i<70;i++){const a=R()*Math.PI*2,r=Math.sqrt(R())*92,x=128+Math.cos(a)*r,y=128+Math.sin(a)*r*0.9;
    g.save();g.translate(x,y);g.rotate(a+R()*0.8-0.4+Math.PI/2);const l=14+R()*14;
    const v=30+R()*40;g.fillStyle=`rgb(${18+R()*14},${v},${28+R()*22})`;g.beginPath();g.ellipse(0,0,l*0.38,l,0,0,Math.PI*2);g.fill();
    g.strokeStyle='rgba(0,0,0,0.35)';g.lineWidth=1;g.beginPath();g.moveTo(0,-l);g.lineTo(0,l);g.stroke();g.restore();}
  g.strokeStyle='#1c1410';g.lineWidth=3;for(let i=0;i<5;i++){const a=R()*Math.PI*2;g.beginPath();g.moveTo(128,128);g.lineTo(128+Math.cos(a)*70,128+Math.sin(a)*70);g.stroke();}
  // right: a pine spray, growing from the bottom edge upward
  g.strokeStyle='#22170f';g.lineWidth=4;g.beginPath();g.moveTo(384,256);g.quadraticCurveTo(390,130,384,6);g.stroke();
  for(let i=0;i<220;i++){const t=R(),y=256-t*246,x=384+Math.sin(t*3)*4,side=R()<0.5?-1:1,len=(1-t*0.55)*(30+R()*26);
    const v=40+R()*35;g.strokeStyle=`rgb(${16+R()*10},${v},${30+R()*18})`;g.lineWidth=1.6+R();g.beginPath();g.moveTo(x,y);g.lineTo(x+side*len,y-len*0.45-R()*8);g.stroke();}
});

// ---------- tree builder ----------
const V3=THREE.Vector3,UP=new V3(0,1,0);
function GeoAcc(){return {p:[],n:[],c:[],s:[],u:[],i:[]};}
function accGeo(A,withUv){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(A.p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(A.n,3));
  g.setAttribute('color',new THREE.Float32BufferAttribute(A.c,3));g.setAttribute('aSway',new THREE.Float32BufferAttribute(A.s,1));if(withUv)g.setAttribute('uv',new THREE.Float32BufferAttribute(A.u,2));g.setIndex(A.i);g.computeBoundingSphere();return g;}
const swayOf=(y,H,out)=>clamp(y/H,0,1.2)**2+out*0.04;
function tube(A,pts,radii,R,H,col){
  const base=A.p.length/3;let N=new V3(1,0,0);const T=new V3(),B=new V3(),d=new V3();
  for(let i=0;i<pts.length;i++){const a=pts[Math.max(0,i-1)],b=pts[Math.min(pts.length-1,i+1)];T.subVectors(b,a).normalize();
    if(i===0){N.set(T.y,-T.x,0);if(N.lengthSq()<1e-4)N.set(0,T.z,-T.y);N.normalize();}
    N.addScaledVector(T,-N.dot(T)).normalize();B.crossVectors(T,N);
    const out=Math.hypot(pts[i].x,pts[i].z);
    for(let k=0;k<R;k++){const an=k/R*Math.PI*2;d.copy(N).multiplyScalar(Math.cos(an)).addScaledVector(B,Math.sin(an));
      A.p.push(pts[i].x+d.x*radii[i],pts[i].y+d.y*radii[i],pts[i].z+d.z*radii[i]);A.n.push(d.x,d.y,d.z);
      const sh=0.75+0.25*Math.sin(an*3+i);A.c.push(col.r*sh,col.g*sh,col.b*sh);A.s.push(swayOf(pts[i].y,H,out));}}
  for(let i=0;i<pts.length-1;i++)for(let k=0;k<R;k++){const a=base+i*R+k,b=base+i*R+(k+1)%R,c=a+R,e=b+R;A.i.push(a,b,c,b,e,c);}}
// one quad: origin o, along axis ax (length len), across axis sx (width w); uv rect [u0,u1]
function card(A,o,ax,sx,len,w,nrm,u0,u1,H,col,centered){
  const base=A.p.length/3;const cs=[[-0.5,0],[0.5,0],[-0.5,1],[0.5,1]];
  for(const [a,b] of cs){const bb=centered?b-0.5:b;const x=o.x+sx.x*a*w+ax.x*bb*len,y=o.y+sx.y*a*w+ax.y*bb*len,z=o.z+sx.z*a*w+ax.z*bb*len;
    A.p.push(x,y,z);A.n.push(nrm.x,nrm.y,nrm.z);A.u.push(mix(u0,u1,a+0.5),b);A.c.push(col.r,col.g,col.b);A.s.push(swayOf(y,H,Math.hypot(x,z))+0.15);}
  A.i.push(base,base+1,base+2,base+1,base+3,base+2);}
function leafBlob(A,c,size,R,H,col,tc){ // two crossed cards around point c
  const ax=new V3(R()-0.5,R()-0.5,R()-0.5).normalize();const sx=new V3().crossVectors(ax,UP).normalize();if(sx.lengthSq()<0.01)sx.set(1,0,0);
  const sy=new V3().crossVectors(ax,sx).normalize();
  const nrm=new V3(c.x-tc.x,(c.y-tc.y)*0.5+size,c.z-tc.z).normalize();
  const tint=0.75+R()*0.5,cc={r:col.r*tint,g:col.g*tint,b:col.b*tint};
  card(A,c,sy,sx,size,size,nrm,0,0.5,H,cc,true);card(A,c,ax,sx,size,size,nrm,0,0.5,H,cc,true);}
const BARK=CL(0.042,0.032,0.03),BARK2=CL(0.03,0.028,0.03),LEAF=CL(1,1,1),LEAFB=CL(0.85,0.95,0.9);
function buildA(seed,lo,giant){
  const R=mkRnd(seed),r=(a,b)=>a+(b-a)*R();
  const H=giant?34:r(11,16),r0=giant?1.6:r(0.28,0.42);const bark=GeoAcc(),leaf=GeoAcc();
  const segs=lo?4:8,lx=r(-0.05,0.05),lz=r(-0.05,0.05);const tp=[],tr=[];
  const trunkAt=t=>new V3(lx*H*t+Math.sin(t*3+seed)*0.3*(giant?2:1),H*t,lz*H*t+Math.cos(t*2.3+seed)*0.3*(giant?2:1));
  for(let i=0;i<=segs;i++){const t=i/segs;tp.push(trunkAt(t));tr.push(r0*(1-0.75*t)*(i===0?1.4:1));}
  tube(bark,tp,tr,lo?4:(giant?10:7),H,BARK);
  const np=giant?12:(lo?5:Math.floor(r(5,8.99)));const center=new V3(0,H*0.7,0);
  for(let b=0;b<np;b++){
    const t=giant?r(0.22,0.9):r(0.32,0.88);const base=trunkAt(t);const az=b/np*Math.PI*2+r(-0.4,0.4);const tilt=(mix(50,20,t)+r(-7,7))*Math.PI/180;
    const L=(giant?r(10,16):r(3.6,6.6))*(1.15-0.5*t);
    let dir=new V3(Math.sin(tilt)*Math.cos(az),Math.cos(tilt),Math.sin(tilt)*Math.sin(az));
    const n=lo?3:5,pts=[base.clone()],rad=[];const rb=r0*(1-0.75*t)*0.58;let p=base.clone();const dirs=[dir.clone()];
    for(let k=1;k<=n;k++){p=p.clone().addScaledVector(dir,L/n);pts.push(p);dir=dir.clone().addScaledVector(UP,0.2).add(new V3(r(-0.12,0.12),0,r(-0.12,0.12))).normalize();dirs.push(dir.clone());}
    for(let k=0;k<=n;k++)rad.push(mix(rb,giant?0.12:0.035,k/n));
    tube(bark,pts,rad,lo?3:(giant?7:5),H,BARK);
    if(lo){leafBlob(leaf,pts[n],r(2.4,3.2),R,H,LEAF,center);leafBlob(leaf,pts[n-1],r(1.8,2.4),R,H,LEAF,center);continue;}
    const ns=giant?4:Math.floor(r(2,3.99));
    for(let s=0;s<ns;s++){const k=Math.min(n-1,2+Math.floor(R()*(n-2)));const d2=dirs[k].clone().addScaledVector(UP,0.7).add(new V3(r(-0.6,0.6),0,r(-0.6,0.6))).normalize();
      const L2=L*r(0.35,0.55),q=[pts[k].clone()],qr=[];let qq=pts[k].clone(),dd=d2.clone();
      for(let m=1;m<=3;m++){qq=qq.clone().addScaledVector(dd,L2/3);q.push(qq);dd=dd.addScaledVector(UP,0.25).normalize();}
      for(let m=0;m<=3;m++)qr.push(mix(rad[k]*0.6,giant?0.06:0.02,m/3));
      tube(bark,q,qr,3,H,BARK2);
      const ls=giant?r(2.6,3.6):r(1.1,1.7);leafBlob(leaf,q[3],ls,R,H,LEAF,center);if(R()<0.5)leafBlob(leaf,q[2],ls*0.8,R,H,LEAF,center);}
    leafBlob(leaf,pts[n],giant?3.5:r(1.3,1.8),R,H,LEAF,center);}
  leafBlob(leaf,tp[segs],giant?3:1.4,R,H,LEAF,center);
  return {bark:accGeo(bark,false),leaf:accGeo(leaf,true),H,r0};}
function buildB(seed,lo){
  const R=mkRnd(seed),r=(a,b)=>a+(b-a)*R();
  const H=r(17,24),r0=r(0.3,0.45);const bark=GeoAcc(),leaf=GeoAcc();
  const segs=lo?3:6,lx=r(-0.03,0.03),lz=r(-0.03,0.03);const tp=[],tr=[];
  for(let i=0;i<=segs;i++){const t=i/segs;tp.push(new V3(lx*H*t,H*t,lz*H*t));tr.push(r0*(1-0.85*t)*(i===0?1.3:1));}
  tube(bark,tp,tr,lo?4:6,H,BARK);
  const y0=H*r(0.42,0.52),step=lo?2.3:1.25;let w=0;
  for(let y=y0;y<H-0.4;y+=step*r(0.85,1.15),w++){const f=(y-y0)/(H-y0);const len=(1-f)*3.3+0.6;const n=lo?3:4;const c=new V3(lx*y,y,lz*y);
    for(let k=0;k<n;k++){const az=(k/n+w*0.37)*Math.PI*2+r(-0.3,0.3);const up=r(0.05,0.35);
      const ax=new V3(Math.cos(az)*Math.cos(up),Math.sin(up),Math.sin(az)*Math.cos(up));const side=new V3(-Math.sin(az),0,Math.cos(az));
      const roll=r(-0.5,0.5);side.applyAxisAngle(ax,roll);
      const nrm=new V3(ax.x*0.6,0.8,ax.z*0.6).normalize();const tint=0.8+R()*0.4;
      card(leaf,c,ax,side,len,len*0.62,nrm,0.5,1,H,{r:LEAFB.r*tint,g:LEAFB.g*tint,b:LEAFB.b*tint},false);}}
  const top=new V3(lx*H,H-1.2,lz*H);card(leaf,top,UP,new V3(1,0,0),1.8,1.0,UP,0.5,1,H,LEAFB,false);card(leaf,top,UP,new V3(0,0,1),1.8,1.0,UP,0.5,1,H,LEAFB,false);
  return {bark:accGeo(bark,false),leaf:accGeo(leaf,true),H,r0};}

function swayPatch(mat,amp,key){mat.onBeforeCompile=s=>{s.uniforms.uTime=U.time;
  s.vertexShader='attribute float aSway;\nuniform float uTime;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
    #ifdef USE_INSTANCING
    vec3 ip=vec3(instanceMatrix[3][0],instanceMatrix[3][1],instanceMatrix[3][2]);
    #else
    vec3 ip=vec3(7.0,0.0,3.0);
    #endif
    float ph=ip.x*0.13+ip.z*0.17;
    float sw=aSway*${amp.toFixed(3)};
    transformed.x+=(sin(uTime*1.05+ph)+0.3*sin(uTime*2.6+ph*2.0+position.y*0.4))*sw;
    transformed.z+=(cos(uTime*0.85+ph*1.3)+0.25*sin(uTime*3.1+position.x))*sw*0.7;`);
  if(key==='leaf')s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\nnormal=normalize(vNormal);');};
  mat.customProgramCacheKey=()=>key;}
const barkMat=new THREE.MeshLambertMaterial({vertexColors:true});swayPatch(barkMat,0.22,'bark');
const leafMat=new THREE.MeshLambertMaterial({vertexColors:true,map:leafTex,alphaTest:0.42,side:THREE.DoubleSide});swayPatch(leafMat,0.3,'leaf');
leafMat.color=CL(0.55,0.7,0.62);
const leafDepth=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,map:leafTex,alphaTest:0.42});

const VARS=[];
for(let v=0;v<4;v++)VARS.push({sp:'A',hi:buildA(100+v*17,false),lo:buildA(100+v*17,true)});
for(let v=0;v<3;v++)VARS.push({sp:'B',hi:buildB(300+v*23,false),lo:buildB(300+v*23,true)});

// ---------- tree placement ----------
const TREES=[];
const PER_COPIES=7;
function treeSpot(x,z){
  if(Math.abs(x)>238||z<-248)return 0;
  if(waterAt(x,z)>-900)return 0;
  const cn=chNear(x,z);if(cn.c&&cn.d<cn.hw+2.8)return 0;
  if(pathAt(x,z)>0.02||pathAt(x+1.6,z)>0.2||pathAt(x-1.6,z)>0.2||pathAt(x,z+1.6)>0.2||pathAt(x,z-1.6)>0.2)return 0;
  if(Math.abs(x-RAMP.x)<9&&z<-26&&z>-120)return 0;
  if(slopeAt(x,z)>0.7)return 0;
  let d=forestF(x,z)*(0.6+0.4*sstep(-0.35,0.35,noise(x*0.021+4,z*0.021)));
  if(Math.abs(x)>BOUND.x-4||z<BOUND.z0+4)d=Math.max(d,0.95);
  return d;}
function pushTree(x,z,h1,h2,sp,ty){
  const vi=sp==='A'?Math.floor(h1*4):4+Math.floor(h1*3);const V=VARS[vi];const s=0.8+h2*0.45;
  const y=terrainH(x,z)-0.15;const m=new THREE.Matrix4().compose(new V3(x,y,z),new THREE.Quaternion().setFromAxisAngle(UP,h2*40),new V3(s,s*(0.9+h1*0.2),s));
  const t={x,z,y,vi,s,m};TREES.push(t);
  addCircle({x,z,r:V.hi.r0*s*1.2+0.08,top:1e9});return t;}
{const CS=6.5;
  for(let gx=-238;gx<238;gx+=CS)for(let gz=-248;gz<PZ0;gz+=CS){const i=Math.round(gx*10),j=Math.round(gz*10);
    const x=gx+hash3(i,j,1)*CS,z=gz+hash3(i,j,2)*CS;if(z>=PZ0)continue;
    const d=treeSpot(x,z);if(d<=0||hash3(i,j,3)>d*0.85)continue;
    const fA=forestF(x,z)<0.7?0.85:0.55;pushTree(x,z,hash3(i,j,4),hash3(i,j,5),hash3(i,j,6)<fA?'A':'B');}
  // the repeating southern forest: one 60 m strip, copied south
  const CP=6;
  for(let gx=-238;gx<238;gx+=CS)for(let r=0;r<PERIOD/CP;r++){const i=Math.round(gx*10);
    const x=gx+hash3(i,r,11)*CS,zz=PZ0+r*CP+hash3(i,r,12)*CP;
    const pd=Math.abs(x-pathXPer(zz));if(pd<3.6)continue;
    let d=0.75+0.25*sstep(-0.3,0.3,noise(x*0.03,r*0.5));if(pd<7)d*=0.5;
    if(hash3(i,r,13)>d*0.85)continue;
    const h1=hash3(i,r,14),h2=hash3(i,r,15),sp=hash3(i,r,16)<0.5?'A':'B';
    for(let k=0;k<PER_COPIES;k++)pushTree(x,zz+k*PERIOD,h1,h2,sp);}
  for(const [x,z,s] of [[-27,3,1.15],[15,-23,1.0],[-35,-27,1.2],[9,12,0.95],[-14,-36,1.05]])pushTree(x,z,s*0.6,0.5+s*0.2,'A');}

// per-variant instanced meshes, near (full) and far (light)
const TM=VARS.map((V,vi)=>{const cnt=Math.max(1,TREES.filter(t=>t.vi===vi).length);
  const mk=(geo,mat,sh)=>{const m=new THREE.InstancedMesh(geo,mat,cnt);m.count=0;m.frustumCulled=false;m.castShadow=sh;m.receiveShadow=false;if(mat===leafMat)m.customDepthMaterial=leafDepth;scene.add(m);return m;};
  return {hiB:mk(V.hi.bark,barkMat,true),hiL:mk(V.hi.leaf,leafMat,true),loB:mk(V.lo.bark,barkMat,false),loL:mk(V.lo.leaf,leafMat,false)};});
let treeAt={x:1e9,z:1e9};
function updTrees(px,pz,force){
  if(!force&&Math.hypot(px-treeAt.x,pz-treeAt.z)<6)return;treeAt={x:px,z:pz};
  const hr=HI()?74:46,lr=HI()?210:160,hr2=hr*hr,lr2=lr*lr;const n=TM.map(()=>[0,0]);
  for(const t of TREES){const dx=t.x-px,dz=t.z-pz,d2=dx*dx+dz*dz;if(d2>lr2)continue;const M=TM[t.vi];
    if(d2<hr2){const k=n[t.vi][0]++;M.hiB.setMatrixAt(k,t.m);M.hiL.setMatrixAt(k,t.m);}
    else{const k=n[t.vi][1]++;M.loB.setMatrixAt(k,t.m);M.loL.setMatrixAt(k,t.m);}}
  TM.forEach((M,i)=>{M.hiB.count=M.hiL.count=n[i][0];M.loB.count=M.loL.count=n[i][1];for(const m of [M.hiB,M.hiL,M.loB,M.loL])m.instanceMatrix.needsUpdate=true;});}

// the old tree in the clearing, every branch reaching for the sky
const GIANT=(()=>{const G=buildA(4242,false,true);const g=new THREE.Group();g.position.set(CLEAR.x,terrainH(CLEAR.x,CLEAR.z)-0.3,CLEAR.z);
  const b=new THREE.Mesh(G.bark,barkMat),l=new THREE.Mesh(G.leaf,leafMat);l.customDepthMaterial=leafDepth;b.castShadow=l.castShadow=true;g.add(b,l);scene.add(g);
  addCircle({x:CLEAR.x,z:CLEAR.z,r:G.r0*1.25+0.2,top:1e9});return g;})();

// ---------- rocks, stones and logs ----------
function rockGeo(seed){const R=mkRnd(seed);const g=new THREE.IcosahedronGeometry(1,2);const p=g.attributes.position;const v=new V3();const cols=[];
  const o=[R()*10,R()*10,R()*10];
  for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);const n=noise(v.x*1.3+o[0],v.z*1.3+v.y*0.7+o[1])*0.28+noise(v.x*3+o[2],v.y*3)*0.08;v.multiplyScalar(1+n);v.y*=0.62;if(v.y<-0.25)v.y=-0.25+(v.y+0.25)*0.3;p.setXYZ(i,v.x,v.y,v.z);
    const k=0.75+R()*0.3,moss=clamp(v.y*1.5,0,1)*0.5;cols.push(mix(0.05,0.075,moss)*k,mix(0.05,0.012,moss)*k,mix(0.058,0.016,moss)*k);}
  g.setAttribute('color',new THREE.Float32BufferAttribute(cols,3));g.computeVertexNormals();return g;}
const rockMat=new THREE.MeshLambertMaterial({vertexColors:true});
const ROCKS=[];
function addRock(x,z,s,sink=0.3,stand=true){const y=terrainH(x,z)-s*sink;ROCKS.push({x,z,y,s,ry:rnd()*6.28,v:ROCKS.length%2});
  addCircle({x,z,r:s*0.86,top:stand?y+s*0.6:1e9,dome:stand?s*0.25:0});}
rnd=mkRnd(909);
for(let x=-150;x<150;x+=rr(3,6)){const z=cliffZ(x)+rr(2.8,6);if(Math.abs(x-RAMP.x)<8)continue;if(poolE(x,z)<0.8)continue;addRock(x,z,rr(0.8,2.4));}
for(const f of FALLS)for(let i=0;i<5;i++)addRock(f.x+rr(-f.w,f.w),-79.5+rr(0,4),rr(1.0,2.2),0.6);
for(let i=0;i<70;i++){const c=CH[Math.floor(rnd()*CH.length)];const k=Math.floor(rnd()*(c.P.length-1));const a=c.P[k],b=c.P[k+1];let tx=b[0]-a[0],tz=b[1]-a[1];const l=Math.hypot(tx,tz)||1;tx/=l;tz/=l;
  const side=rnd()<0.5?-1:1,off=c.w[k]*0.5+rr(-0.3,1.6);const x=a[0]-tz*off*side,z=a[1]+tx*off*side;if(pathAt(x,z)>0.05)continue;addRock(x,z,rr(0.5,1.3),0.35);}
for(let i=0;i<190;i++){const x=rr(-230,230),z=rr(-240,PZ0-2);if(forestF(x,z)<0.5||pathAt(x,z)>0)continue;if(waterAt(x,z)>-900)continue;if(Math.abs(x-RAMP.x)<9&&z<-26&&z>-120)continue;if(slopeAt(x,z)>0.8)continue;addRock(x,z,rr(0.5,1.8));}
const ROCK_IM=[rockGeo(5),rockGeo(11)].map((g,v)=>{const list=ROCKS.filter(r=>r.v===v);const m=new THREE.InstancedMesh(g,rockMat,list.length);const M=new THREE.Matrix4();
  list.forEach((r,i)=>{M.compose(new V3(r.x,r.y,r.z),new THREE.Quaternion().setFromAxisAngle(UP,r.ry),new V3(r.s,r.s,r.s*(0.8+(i%5)*0.08)));m.setMatrixAt(i,M);});
  m.castShadow=true;m.receiveShadow=true;scene.add(m);return m;});
// stepping stones across the river
const STONES=[];
{const c=RIVER;let bi=0,bd=1e9;c.P.forEach((p,i)=>{const d=Math.hypot(p[0]-34,p[1]+27);if(d<bd){bd=d;bi=i;}});
  const a=c.P[bi-1],b=c.P[bi+1];let tx=b[0]-a[0],tz=b[1]-a[1];const l=Math.hypot(tx,tz);tx/=l;tz/=l;const hw=c.w[bi]*0.5,wl=c.wl[bi];
  const g=rockGeo(23);const n=6,m=new THREE.InstancedMesh(g,rockMat,n);const M=new THREE.Matrix4();
  for(let k=0;k<n;k++){const u=-hw-0.4+k*(2*hw+0.8)/(n-1);const x=c.P[bi][0]-tz*u+rr(-0.25,0.25),z=c.P[bi][1]+tx*u+rr(-0.25,0.25);
    const top=Math.max(wl+0.24,terrainH(x,z)+0.06);const s=0.78;
    M.compose(new V3(x,top-0.31,z),new THREE.Quaternion().setFromAxisAngle(UP,rnd()*6),new V3(s,0.5,s*0.9));m.setMatrixAt(k,M);
    STONES.push([x,top,z]);addCircle({x,z,r:s*0.9,top,dome:0.04});}
  m.castShadow=m.receiveShadow=true;scene.add(m);}
// fallen logs as bridges
const logMat=new THREE.MeshLambertMaterial({color:CL(0.05,0.035,0.028)});
function addLog(c,nx,nz){let bi=0,bd=1e9;c.P.forEach((p,i)=>{const d=Math.hypot(p[0]-nx,p[1]-nz);if(d<bd){bd=d;bi=i;}});
  const a=c.P[bi-1],b=c.P[bi+1];let tx=b[0]-a[0],tz=b[1]-a[1];const l=Math.hypot(tx,tz);tx/=l;tz/=l;const hw=c.w[bi]*0.5+2.6;
  const ax=c.P[bi][0]-tz*hw,az=c.P[bi][1]+tx*hw,bx=c.P[bi][0]+tz*hw,bz=c.P[bi][1]-tx*hw;const r=0.42;
  const ay=terrainH(ax,az)+0.06,by=terrainH(bx,bz)+0.06;
  const A=new V3(ax,ay,az),B=new V3(bx,by,bz),len=A.distanceTo(B)+1.2;
  const g=new THREE.CylinderGeometry(r,r*1.08,len,12,1);const m=new THREE.Mesh(g,logMat);m.position.copy(A).lerp(B,0.5);m.quaternion.setFromUnitVectors(UP,B.clone().sub(A).normalize());m.castShadow=m.receiveShadow=true;scene.add(m);
  // a couple of stubs so it reads as a tree that fell
  const st=new THREE.Mesh(new THREE.CylinderGeometry(0.06,0.14,1.4,5),logMat);st.position.copy(A).lerp(B,0.3).add(new V3(0,0.7,0));st.rotation.z=0.5;m.parent.add(st);
  LOGS.push({ax,az,ay,bx,bz,by,r});return {x:(ax+bx)/2,z:(az+bz)/2,ax,az,bx,bz};}
const LOG1=addLog(RIVER,62,43),LOG2=addLog(MAIN,5,-116);

// ---------- crimson grass (instanced blades in 10 m chunks around the player) ----------
const bladeBase=(()=>{const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute([-0.5,0,0,0.5,0,0,-0.4,0.35,0,0.4,0.35,0,-0.24,0.7,0,0.24,0.7,0,0,1,0],3));
  g.setAttribute('normal',new THREE.Float32BufferAttribute([0,0,1,0,0,1,0,0,1,0,0,1,0,0,1,0,0,1,0,0,1],3));
  g.setIndex([0,1,2,1,3,2,2,3,4,3,5,4,4,5,6]);return g;})();
const grassU={uCam:{value:new THREE.Vector3()},uRad:{value:40}};
const grassMat=new THREE.MeshLambertMaterial({side:THREE.DoubleSide});
grassMat.onBeforeCompile=s=>{s.uniforms.uTime=U.time;s.uniforms.uCam=grassU.uCam;s.uniforms.uRad=grassU.uRad;
  s.vertexShader='attribute vec4 aOff;\nattribute vec3 aP;\nuniform float uTime;\nuniform vec3 uCam;\nuniform float uRad;\nvarying float vH;\nvarying float vHash;\nvarying float vFade;\n'+s.vertexShader
    .replace('#include <beginnormal_vertex>',`float gc=cos(aOff.w);float gs=sin(aOff.w);
      vec3 objectNormal=normalize(vec3(gs*0.5,1.0,gc*0.5));
      #ifdef USE_TANGENT
      vec3 objectTangent=vec3(1.0,0.0,0.0);
      #endif`)
    .replace('#include <begin_vertex>',`float bh=position.y;vH=bh;vHash=aP.z;
      vec3 bp=vec3(position.x*aP.y,bh*aP.x,0.0);
      bp.z=(0.18+aP.z*0.4)*aP.x*bh*bh;
      vec3 w=aOff.xyz+vec3(gc*bp.x+gs*bp.z,bp.y,-gs*bp.x+gc*bp.z);
      float wv=sin(uTime*1.7+aOff.x*0.11+aOff.z*0.07)*0.55+sin(uTime*2.9+aOff.x*0.31-aOff.z*0.19)*0.25+sin(uTime*0.6+aOff.z*0.05)*0.35;
      float bend=bh*bh*aP.x*0.3;
      w.x+=wv*bend;w.z+=wv*bend*0.6;
      float fd=1.0-smoothstep(uRad*0.7,uRad,length(aOff.xz-uCam.xz));
      vFade=fd;
      w.y=aOff.y+(w.y-aOff.y)*fd;
      vec3 transformed=w;`);
  s.fragmentShader='uniform float uTime;\nvarying float vH;\nvarying float vHash;\nvarying float vFade;\n'+s.fragmentShader
    .replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\nnormal=normalize(vNormal);')
    .replace('#include <color_fragment>',`float hv=fract(vHash*7.31);
      vec3 cA=mix(vec3(0.06,0.004,0.008),vec3(0.045,0.003,0.014),hv);
      vec3 cB=mix(vec3(0.34,0.017,0.028),vec3(0.25,0.011,0.046),fract(vHash*3.7));
      diffuseColor.rgb=mix(cA,cB,smoothstep(0.0,1.0,vH));`)
    .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
      float spk=step(0.87,fract(vHash*91.7))*smoothstep(0.5,0.95,vH);
      float tw=pow(max(0.0,sin(uTime*2.2+vHash*130.0+dot(normalize(vViewPosition),vec3(11.0,17.0,13.0)))),24.0);
      float nearF=1.0-smoothstep(5.0,24.0,length(vViewPosition));
      totalEmissiveRadiance+=vec3(1.3,1.45,1.85)*spk*tw*nearF*vFade;
      totalEmissiveRadiance+=diffuseColor.rgb*0.1*vH;`);};
grassMat.customProgramCacheKey=()=>'grass';
const GC=10,PCH=PERIOD/GC,PJ0=PZ0/GC;
const grass={chunks:new Map()};
function grassChunk(ci,cj){
  const x0=ci*GC,z0=cj*GC;const cjk=cj>=PJ0?PJ0+(((cj-PJ0)%PCH)+PCH)%PCH:cj;
  const R=mkRnd(Math.floor(hash3(ci,cjk,555)*4294967295)+1);
  const N=Math.round(GC*GC*(HI()?13:6));const off=new Float32Array(N*4),pp=new Float32Array(N*3);let n=0,hs=0;
  for(let k=0;k<N;k++){const x=x0+R()*GC,z=z0+R()*GC,r1=R(),r2=R(),r3=R(),r4=R(),r5=R();
    if(Math.abs(x)>238)continue;
    const h=terrainH(x,z),wl=waterAt(x,z);if(wl>-900&&h<wl+0.04)continue;
    const pm=pathAt(x,z);if(pm>0.12&&r1<pm*0.97)continue;
    if(Math.abs(terrainH(x+0.7,z)-h)+Math.abs(terrainH(x,z+0.7)-h)>0.85)continue;
    const ff=z<PZ0?forestF(x,z):0.85;if(r2<ff*0.55)continue;
    const ht=mix(mix(0.5,0.95,r3),mix(0.26,0.52,r3),ff)*(1-pm*0.6);
    off[n*4]=x;off[n*4+1]=h-0.04;off[n*4+2]=z;off[n*4+3]=r4*6.283;pp[n*3]=ht;pp[n*3+1]=0.05+r5*0.045;pp[n*3+2]=R();n++;hs+=h;}
  const g=new THREE.InstancedBufferGeometry();g.index=bladeBase.index;g.setAttribute('position',bladeBase.attributes.position);g.setAttribute('normal',bladeBase.attributes.normal);
  g.setAttribute('aOff',new THREE.InstancedBufferAttribute(off,4));g.setAttribute('aP',new THREE.InstancedBufferAttribute(pp,3));g.instanceCount=n;
  g.boundingSphere=new THREE.Sphere(new THREE.Vector3(x0+GC/2,n?hs/n:0,z0+GC/2),GC*0.75+2);
  const m=new THREE.Mesh(g,grassMat);m.frustumCulled=true;m.matrixAutoUpdate=false;scene.add(m);return m;}
function updGrass(px,pz,budget){
  const rad=HI()?44:28;grassU.uRad.value=rad;
  const want=new Map();
  for(let i=Math.floor((px-rad)/GC);i<=Math.floor((px+rad)/GC);i++)for(let j=Math.floor((pz-rad)/GC);j<=Math.floor((pz+rad)/GC);j++){
    const dx=Math.max(i*GC-px,0,px-(i+1)*GC),dz=Math.max(j*GC-pz,0,pz-(j+1)*GC);const d=Math.hypot(dx,dz);if(d<rad)want.set(i+','+j,[i,j,d]);}
  for(const [k,m] of grass.chunks)if(!want.has(k)){scene.remove(m);m.geometry.dispose();grass.chunks.delete(k);}
  const miss=[...want].filter(([k])=>!grass.chunks.has(k)).sort((a,b)=>a[1][2]-b[1][2]);
  for(let q=0;q<Math.min(budget,miss.length);q++){const [k,[i,j]]=miss[q];grass.chunks.set(k,grassChunk(i,j));}
  return miss.length;}
function clearGrass(){for(const [,m] of grass.chunks){scene.remove(m);m.geometry.dispose();}grass.chunks.clear();}
// the south forest repeats, so a chunk 60 m further on holds exactly the same blades: shift them instead of rebuilding
function shiftGrass(dz){const next=new Map();
  for(const [k,m] of grass.chunks){const [i,j]=k.split(',').map(Number);const nj=j+dz/GC;
    if(j*GC<PZ0||nj*GC<PZ0){scene.remove(m);m.geometry.dispose();continue;}
    const a=m.geometry.attributes.aOff;for(let q=0;q<m.geometry.instanceCount;q++)a.array[q*4+2]+=dz;a.needsUpdate=true;m.geometry.boundingSphere.center.z+=dz;next.set(i+','+nj,m);}
  grass.chunks=next;}

// ---------- sound: falling water, the stream and the forest's whisper (all synthesized) ----------
const snd={ctx:null,on:store.get('l14-snd')!=='off',g:null,
  init(){if(this.ctx)return;try{this.ctx=new (window.AudioContext||window.webkitAudioContext)();}catch(e){return;}
    const c=this.ctx,len=c.sampleRate*4,buf=c.createBuffer(1,len,c.sampleRate),d=buf.getChannelData(0);let b0=0,b1=0,b2=0;
    for(let i=0;i<len;i++){const w=Math.random()*2-1;b0=0.997*b0+w*0.03;b1=0.985*b1+w*0.06;b2=0.95*b2+w*0.12;d[i]=(b0+b1+b2+w*0.2)*0.55;}
    const src=(off)=>{const s=c.createBufferSource();s.buffer=buf;s.loop=true;s.start(0,off);return s;};
    const master=c.createGain();master.gain.value=this.on?0.9:0;master.connect(c.destination);
    const mk=(off,type,f,q)=>{const s=src(off),fl=c.createBiquadFilter();fl.type=type;fl.frequency.value=f;fl.Q.value=q;const g=c.createGain();g.gain.value=0;s.connect(fl).connect(g).connect(master);return {g,fl};};
    this.g={master,falls:mk(0.1,'lowpass',650,0.5),hiss:mk(1.3,'bandpass',2400,0.6),river:mk(2.2,'bandpass',1100,1.4),wind:mk(3.1,'bandpass',900,2.2),wind2:mk(0.7,'bandpass',1700,3.0)};},
  set(on){this.on=on;store.set('l14-snd',on?'on':'off');if(this.g)this.g.master.gain.setTargetAtTime(on?0.9:0,this.ctx.currentTime,0.2);},
  update(P,t){if(!this.g)return;const c=this.ctx,now=c.currentTime,G=this.g;
    let df=1e9;for(const f of FALLS)df=Math.min(df,Math.hypot(P.x-f.x,P.z+79,(P.feet-8)*0.6));
    const fv=clamp(1-df/170,0,1)**2;G.falls.g.gain.setTargetAtTime(0.75*fv,now,0.25);G.hiss.g.gain.setTargetAtTime(0.16*fv*fv,now,0.25);
    const cn=chNear(P.x,P.z);const rd=cn.c?Math.max(0,cn.d-cn.hw):99;const rv=clamp(1-rd/34,0,1)**2;
    G.river.g.gain.setTargetAtTime(0.22*rv*(0.75+0.25*Math.sin(t*1.7)*Math.sin(t*0.63)),now,0.12);G.river.fl.frequency.setTargetAtTime(900+400*Math.sin(t*2.3)+300*Math.sin(t*0.9),now,0.1);
    const ff=P.z<PZ0?forestF(P.x,P.z):1;const sw=0.5+0.5*Math.sin(t*0.21)*Math.sin(t*0.13+1);
    G.wind.g.gain.setTargetAtTime((0.05+0.16*ff)*(0.35+0.65*sw),now,0.6);G.wind.fl.frequency.setTargetAtTime(650+500*sw+120*Math.sin(t*0.7),now,0.5);
    G.wind2.g.gain.setTargetAtTime(0.06*ff*Math.max(0,Math.sin(t*0.37)*Math.sin(t*0.11+2)),now,0.4);G.wind2.fl.frequency.setTargetAtTime(1500+500*Math.sin(t*0.29),now,0.4);}};

// ---------- post ----------
let composer=null,bloom=null;
function makeComposer(){const pr=renderer.getPixelRatio();const rt=new THREE.WebGLRenderTarget(innerWidth*pr,innerHeight*pr,{type:THREE.HalfFloatType,samples:4});
  composer=new EffectComposer(renderer,rt);composer.addPass(new RenderPass(scene,camera));
  // a single Inf/NaN pixel from a hot highlight would otherwise spread through the bloom as a black square on some phones
  composer.addPass(new ShaderPass({uniforms:{tDiffuse:{value:null}},vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
    fragmentShader:`uniform sampler2D tDiffuse;varying vec2 vUv;void main(){vec4 c=texture2D(tDiffuse,vUv);vec3 r=c.rgb;if(any(isnan(r))||any(isinf(r)))r=vec3(0.0);r=clamp(r,vec3(0.0),vec3(40.0));gl_FragColor=vec4(r,1.0);}`}));
  bloom=new UnrealBloomPass(new THREE.Vector2(innerWidth,innerHeight),0.55,0.6,0.9);composer.addPass(bloom);composer.addPass(new OutputPass());}

// ---------- player ----------
const EYE=1.62,RAD=0.36,STEP=0.55;
const player={x:-6,z:24,feet:2,vy:0,grounded:true,yaw:0,pitch:-0.04};
const keys={};let joy={id:null,x0:0,y0:0,dx:0,dy:0},look={id:null,x:0,y:0},mouseDrag=false,jumpQ=false,started=false;
function pushWalls(P){for(const c of circlesAt(P.x,P.z)){if(c.top<=P.feet+STEP)continue;const dx=P.x-c.x,dz=P.z-c.z,m=c.r+RAD;if(Math.abs(dx)>m||Math.abs(dz)>m)continue;
  const d=Math.hypot(dx,dz);if(d<m){if(d<1e-5){P.x+=m;continue;}P.x=c.x+dx/d*m;P.z=c.z+dz/d*m;}}}
function waterFloor(x,z){const wl=waterAt(x,z);return wl>-900?wl-1.25:-1e9;}
function canStand(P,nx,nz,dist){
  if(Math.abs(nx)>BOUND.x||nz<BOUND.z0)return false;
  const t=terrainH(nx,nz),ct=colliderTop(nx,nz,P.feet+STEP+0.05);
  if(ct>=t)return true;
  if(t>P.feet+STEP)return false;
  if(P.grounded&&t-P.feet>0.08&&(t-P.feet)/Math.max(dist,0.01)>1.15)return false;
  return true;}
function fade(fn){const f=$('fade');f.style.opacity=1;session.after(480,()=>{fn();f.style.opacity=0;});}
function placeAt(x,z,yaw){const P=player;P.x=x;P.z=z;P.feet=Math.max(terrainH(x,z),colliderTop(x,z,200),waterFloor(x,z));P.vy=0;P.grounded=true;if(yaw!==undefined)P.yaw=yaw;P.pitch=-0.04;
  for(let i=0;i<3;i++)pushWalls(P);updTrees(P.x,P.z,true);}
function wrapCheck(){const P=player;if(P.z>WRAP_Z){P.z-=PERIOD;shiftGrass(-PERIOD);updTrees(P.x,P.z,true);}}
const posture = createPosture({active:() => started && !session.paused});
function updatePlayer(dt){
  const P=player;let fx=0,fz=0;
  if(keys.KeyW||keys.ArrowUp)fz+=1;if(keys.KeyS||keys.ArrowDown)fz-=1;if(keys.KeyA||keys.ArrowLeft)fx-=1;if(keys.KeyD||keys.ArrowRight)fx+=1;
  if(joy.id!==null){fx+=joy.dx;fz-=joy.dy;}
  const len=Math.hypot(fx,fz);if(len>1){fx/=len;fz/=len;}
  const wl=waterAt(P.x,P.z),inWater=wl>-900&&P.feet<wl-0.25;
  const run=keys.ShiftLeft||keys.ShiftRight||(joy.id!==null&&Math.hypot(joy.dx,joy.dy)>0.95);
  const sp=(run?8.2:4.2)*(inWater?0.55:1)*posture.speed;
  const sy=Math.sin(P.yaw),cy=Math.cos(P.yaw);
  const mx=(-sy*fz+cy*fx)*sp*dt,mz=(-cy*fz-sy*fx)*sp*dt;
  if(mx||mz){const d=Math.hypot(mx,mz);const steps=Math.ceil(d/0.25);
    for(let s=0;s<steps;s++){const sx=mx/steps,sz=mz/steps;
      const q={x:P.x+sx,z:P.z+sz,feet:P.feet};pushWalls(q);
      if(canStand(P,q.x,q.z,d/steps)){P.x=q.x;P.z=q.z;}
      else{const qa={x:P.x+sx,z:P.z,feet:P.feet};pushWalls(qa);if(canStand(P,qa.x,qa.z,Math.abs(sx))){P.x=qa.x;P.z=qa.z;}
        else{const qb={x:P.x,z:P.z+sz,feet:P.feet};pushWalls(qb);if(canStand(P,qb.x,qb.z,Math.abs(sz))){P.x=qb.x;P.z=qb.z;}}}}}
  const fl=Math.max(terrainH(P.x,P.z),colliderTop(P.x,P.z,P.feet+STEP),waterFloor(P.x,P.z));
  if(jumpQ&&P.grounded){P.vy=inWater?3.0:5.4;P.grounded=false;}
  jumpQ=false;
  if(P.grounded&&P.vy<=0&&P.feet-fl<0.6&&P.feet-fl>-STEP-0.1){P.feet=fl;}
  else{P.grounded=false;P.vy-=16*dt;if(inWater)P.vy*=Math.pow(0.25,dt);P.feet+=P.vy*dt;if(P.feet<=fl){P.feet=fl;P.vy=0;P.grounded=true;}}
  wrapCheck();
  const bob=P.grounded&&len>0.1?Math.sin(performance.now()*0.0095*(run?1.35:1))*0.035:0;
  camera.position.set(P.x,P.feet+EYE+bob-posture.update(dt),P.z);camera.rotation.set(P.pitch,P.yaw,0);}

// ---------- areas ----------
const AREAS={'绯红草甸':'沾着露水的红草，一直铺到瀑布脚下','瀑布潭':'三道瀑布砸进深潭，水雾飘到岸边','瀑布崖顶':'站在水流落下去的地方往下看',
  '崖上森林':'崖顶的树更高，也更安静','崖边坡道':'顺着峡谷慢慢爬上崖顶','溪流':'潭水流出来，绕过草甸往东去','望天古树':'所有枝条都朝着星空伸过去',
  '低语森林':'树枝都向上伸，风一吹就像有人在小声说话','一直走下去':'小路没有尽头，只管往前走'};
function areaAt(x,z,y){
  if(z>=PZ0-6)return '一直走下去';
  if(Math.abs(x-RAMP.x)<9&&z<-30&&z>-112&&y<PLAT-1)return '崖边坡道';
  if(y>PLAT-3&&z<-78)return (Math.abs(x-4)<40&&z>-108)?'瀑布崖顶':'崖上森林';
  if(Math.hypot(x-CLEAR.x,z-CLEAR.z)<30)return '望天古树';
  if(poolE(x,z)<1.3)return '瀑布潭';
  const cn=chNear(x,z);if(cn.c===RIVER&&cn.d<cn.hw+7)return '溪流';
  if(Math.hypot(x-MEAD.x,z-MEAD.z)<MEAD.r+10)return '绯红草甸';
  return '低语森林';}
let curArea='',toastT=0;
function toast(t,s){const el=$('toast');el.querySelector('b').textContent=t;el.querySelector('span').textContent=s;el.style.opacity=1;toastT=2.8;}

// ---------- quality ----------
let useComposer=false;
function applyQ(){
  renderer.setPixelRatio(HI()?Math.min(devicePixelRatio,1.6):Math.min(devicePixelRatio,1.2));
  const sh=HI();if(renderer.shadowMap.enabled!==sh){renderer.shadowMap.enabled=sh;scene.traverse(o=>{if(o.material)[].concat(o.material).forEach(m=>m.needsUpdate=true);});}
  moonL.castShadow=sh;mist.visible=true;
  useComposer=HI();if(useComposer&&!composer)makeComposer();
  clearGrass();updTrees(player.x,player.z,true);
  $('qBtn').textContent=HI()?'精致':'流畅';$('qHigh').classList.toggle('on',HI());$('qLow').classList.toggle('on',!HI());
  resize();}
function setQ(q){Q=q;store.set('l14-q',q);applyQ();}
function resize(){renderer.setSize(innerWidth,innerHeight);camera.aspect=innerWidth/innerHeight;camera.fov=innerWidth<innerHeight?78:68;camera.updateProjectionMatrix();
  if(composer){composer.setPixelRatio(renderer.getPixelRatio());composer.setSize(innerWidth,innerHeight);}
  ptScale.value=innerHeight*renderer.getPixelRatio()/(2*Math.tan(camera.fov*Math.PI/360));}
addEventListener('resize',resize);

// ---------- start screen ----------
const lb=(()=>{const L=LOGS[0];const dx=L.ax-L.bx,dz=L.az-L.bz,l=Math.hypot(dx,dz);return [L.ax+dx/l*3,L.az+dz/l*3,L.bx,L.bz];})();
const SPOTS=[
  ['绯红草甸','沾着露水的红草，远处是瀑布',-6,24,4,-80],
  ['瀑布潭','站在潭边看三道瀑布',8,-42,4,-84],
  ['瀑布崖顶','从水流落下去的地方往下看',32,-85.6,-14,4,-0.3],
  ['溪边独木桥','踩着倒下的树过溪',lb[0],lb[1],lb[2],lb[3]],
  ['望天古树','空地中间那棵伸向星空的老树',CLEAR.x-5,CLEAR.z+19,CLEAR.x,CLEAR.z],
  ['低语森林','树枝向上伸，风在说悄悄话',-100,-6,-150,-22],
  ['一直走下去','没有尽头的林间小路',-5,42,-3,92]];
$('spots').innerHTML=SPOTS.map((s,i)=>`<button class="btn" data-i="${i}">${s[0]}<small>${s[1]}</small></button>`).join('');
$('helpText').innerHTML=isTouch?'<b>手机：</b>左半屏拖动走路（推到底就是跑），右半屏拖动转视角，右下角按钮跳。'
  :'<b>电脑：</b>WASD 或方向键走路，按住鼠标拖动转视角，Shift 跑，空格跳。';
function go(i){const s=SPOTS[i];snd.init();if(snd.ctx&&snd.ctx.state==='suspended')snd.ctx.resume();
  const yaw=Math.atan2(-(s[4]-s[2]),-(s[5]-s[3]));$('start').style.display='none';$('hud').style.display='block';if(isTouch)$('jump').style.display='block';
  placeAt(s[2],s[3],yaw);if(s[6]!==undefined)player.pitch=s[6];updGrass(player.x,player.z,999);started=true;curArea='';canvas.focus();fpsWatch={t:0,n:0,done:false};}
$('spots').addEventListener('click',e=>{const b=e.target.closest('button');if(b)go(+b.dataset.i);});
$('qHigh').onclick=()=>setQ('high');$('qLow').onclick=()=>setQ('low');
$('qBtn').onclick=()=>setQ(HI()?'low':'high');
const sndLabel=()=>{$('sndBtn').textContent=snd.on?'声音 开':'声音 关';};sndLabel();
$('sndBtn').onclick=()=>{snd.init();if(snd.ctx&&snd.ctx.state==='suspended')snd.ctx.resume();snd.set(!snd.on);sndLabel();};
$('menuBtn').onclick=()=>{started=false;$('start').style.display='flex';$('hud').style.display='none';};

// ---------- input ----------
addEventListener('keydown',e=>{keys[e.code]=true;if(e.code==='Space'){jumpQ=true;e.preventDefault();}if(e.code.startsWith('Arrow'))e.preventDefault();});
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
$('jump').addEventListener('pointerdown',e=>{e.preventDefault();jumpQ=true;});
canvas.addEventListener('contextmenu',e=>e.preventDefault());

// ---------- main loop ----------
let last=performance.now(),orbitA=0,fpsWatch={t:0,n:0,done:true};
const shadowSnap=new THREE.Vector3();
const session=createEmbeddedSession(()=>{
  for(const k in keys)keys[k]=false;
  joy.id=null;joy.dx=joy.dy=0;look.id=null;mouseDrag=false;jumpQ=false;
  $('joy').style.display='none';
},()=>snd.ctx);
function frame(now){
  requestAnimationFrame(frame);
  if(session.paused)return;
  now=session.update(now);
  const dt=Math.min(0.05,Math.max(0,(now-last)/1000));last=now;U.time.value+=dt;const t=U.time.value;
  if(started)updatePlayer(dt);
  else{orbitA+=dt*0.05;camera.position.set(-8+Math.sin(orbitA)*10,6.5+Math.sin(orbitA*0.7),46+Math.cos(orbitA)*4);camera.lookAt(4,13,-80);}
  const cp=camera.position,P=started?player:{x:cp.x,z:cp.z,feet:cp.y-EYE};
  sky.position.copy(cp);grassU.uCam.value.copy(cp);
  updTrees(P.x,P.z,false);updGrass(P.x,P.z,started?(HI()?6:4):3);
  if(HI()){shadowSnap.set(Math.round(P.x/4)*4,Math.round(P.feet/4)*4,Math.round(P.z/4)*4);moonL.target.position.copy(shadowSnap);moonL.position.copy(shadowSnap).addScaledVector(MOON,160);}
  const ff=P.z<PZ0?forestF(P.x,P.z):1;const fogT=(HI()?0.0072:0.0082)+0.0026*ff+(P.z>PZ0-20?0.003*sstep(PZ0-20,PZ0+30,P.z):0);
  scene.fog.density+=(fogT-scene.fog.density)*Math.min(1,dt*1.5);
  snd.update(P,t);
  if(started){const a=areaAt(player.x,player.z,player.feet);if(a!==curArea){curArea=a;$('area').textContent=a;toast(a,AREAS[a]);}}
  if(toastT>0){toastT-=dt;if(toastT<=0)$('toast').style.opacity=0;}
  if(fpsWatch&&!fpsWatch.done&&started){fpsWatch.t+=dt;fpsWatch.n++;if(fpsWatch.t>6){fpsWatch.done=true;const fps=fpsWatch.n/fpsWatch.t;if(fps<26&&HI()){setQ('low');toast('已切到流畅画质','画面有点卡，右上角可以再换回来');}}}
  if(useComposer&&composer)composer.render();else renderer.render(scene,camera);
}
applyQ();
for(let i=0;i<40&&updGrass(-6,46,40)>0;i++);
$('load').style.display='none';$('start').style.display='flex';
window.__l14={scene,camera,renderer,player,placeAt,go,setQ,terrainH,waterAt,colliderTop,areaAt,SPOTS,STONES,LOGS,TREES,CH,RIVER,MAIN,grass,cgrid,FALLS,LOG1,LOG2,TM,updGrass};
requestAnimationFrame(frame);
