import * as T from '../level37-experience/three.module.min.js';

const {sin,cos,abs,hypot,PI}=Math, TAU=2*PI;
const V=(...args)=>new T.Vector3(...args);
const smooth=(x,a,b)=>T.MathUtils.smoothstep(x,a,b);
const mix=T.MathUtils.lerp;
const pool=(x,z)=>hypot((x-7)/12,(z-139)/14);
const track=z=>z<72?2.3*sin(z*.116)*sin((72-z)*.065):z<105?0:-27*smooth(z,106,153);
function width(z){
  return 3.6+43*(1-smooth(z,48,72))+47*smooth(z,103,126);
}
export function floorY(z,x=0){
  const base=-13*smooth(z,71,104);
  const h=sin(x*.24+sin(z*.14))*cos(z*.22)+.36*sin(x*.56-z*.49)+.15*cos(x*1.33+z*.83);
  const bank=smooth(abs(x-track(z)),1.4,10);
  const camp=1-smooth(hypot(x+27,z-160),12,19);
  return base+(1-camp)*((.085+bank*1.25)*h+bank*.5-1.7*(1-smooth(pool(x,z),.68,1.16)));
}

export function buildGarden(scene,camera,renderer){
  let seed=23947;
  const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  const range=(a,b)=>mix(a,b,random());
  const pick=arr=>arr[Math.floor(random()*arr.length)];
  const mobile=matchMedia('(hover:none)').matches;
  const color=c=>new T.Color(c);
  const obstacles=[];
  const block=(x,z,r)=>obstacles.push({x,z,r});
  const canMove=(x,z)=>z>-45&&z<199&&abs(x)<width(z)-.48&&pool(x,z)>.94&&
    !obstacles.some(t=>abs(t.z-z)<t.r&&(x-t.x)**2+(z-t.z)**2<t.r*t.r);
  const hemi=new T.HemisphereLight(0x8fa9df,0x344453,.55);
  const moon=new T.DirectionalLight(0x92baff,.85);
  moon.position.set(12,24,22);
  const lamp=new T.PointLight(0x9bc9df,3,10);
  scene.add(hemi,moon,lamp);
  const forestFog=color(0x16283a),caveFog=color(0x0a222d);
  scene.fog=new T.FogExp2(forestFog,.061);
  scene.background=forestFog.clone();
  camera.near=.045;camera.far=175;camera.updateProjectionMatrix();

  function texture(size,paint){
    const canvas=document.createElement('canvas');
    canvas.width=canvas.height=size;
    paint(canvas.getContext('2d'),size);
    const map=new T.CanvasTexture(canvas);
    map.colorSpace=T.SRGBColorSpace;
    map.wrapS=map.wrapT=T.RepeatWrapping;
    map.anisotropy=4;
    return map;
  }
  // Tileable layers of value noise, with long grain for the mineralised bark.
  function grain(bark){
    return texture(512,(ctx,n)=>{
      const img=ctx.createImageData(n,n),height=new Float32Array(n*n);
      for(let octave=0;octave<7;octave++){
        const w=(bark?24:4)<<octave,h=(bark?2:4)<<octave;
        const grid=Float32Array.from({length:w*h},random);
        const at=(i,j)=>grid[(j%h)*w+i%w];
        for(let y=0;y<n;y++)for(let x=0;x<n;x++){
          const u=x*w/n,v=y*h/n,i=Math.floor(u),j=Math.floor(v);
          height[y*n+x]+=(mix(mix(at(i,j),at(i+1,j),u-i),mix(at(i,j+1),at(i+1,j+1),u-i),v-j)-.5)*(.78**octave);
        }
      }
      for(let i=0;i<height.length;i++){
        const value=198+height[i]*75+range(-18,18);
        img.data.set([value,value,value,255].map(c=>Math.min(255,Math.max(0,c))),i*4);
      }
      ctx.putImageData(img,0,0);
    });
  }
  const rockMap=grain(false),barkMap=grain(true);
  const material=options=>new T.MeshStandardMaterial({roughness:.93,...options});
  const bark=material({map:barkMap,bumpMap:barkMap,bumpScale:.19});
  const stone=material({map:rockMap,bumpMap:rockMap,bumpScale:.12});
  const enamel=material({roughness:.52,metalness:.23});
  const bright=new T.MeshBasicMaterial({toneMapped:false,side:T.DoubleSide});
  const mesh=(geo,mat,x=0,y=0,z=0)=>{
    const obj=new T.Mesh(geo,mat);obj.position.set(x,y,z);scene.add(obj);return obj;
  };
  const batches=new Map(),temp=new T.Object3D(),up=V(0,1,0);
  const cube=new T.BoxGeometry(),rock=new T.IcosahedronGeometry(1,1);
  const spike=new T.ConeGeometry(1,1,9,3);
  const cylinder=new T.CylinderGeometry(1,1,1,14),taper=new T.CylinderGeometry(.54,1,1,9);
  const plane=new T.PlaneGeometry();
  function instance(geo,mat,tint,x,y,z,w,h,d,rx=0,ry=0,rz=0){
    const key=[geo.id,mat.id,Math.floor(z/24),Math.floor((x+16)/32)].join('/');
    if(!batches.has(key))batches.set(key,{geo,mat,items:[]});
    temp.position.set(x,y,z);temp.scale.set(w,h,d);
    if(rx?.isQuaternion)temp.quaternion.copy(rx);
    else temp.rotation.set(rx,ry,rz,'YXZ');
    temp.updateMatrix();
    batches.get(key).items.push([temp.matrix.clone(),color(tint)]);
  }
  const box=(c,x,y,z,w,h,d,rot=0,m=enamel)=>instance(cube,m,c,x,y,z,w,h,d,0,rot);
  function rod(a,b,r,c,m=bark,g=taper){
    const dir=b.clone().sub(a),len=dir.length(),p=a.clone().lerp(b,.5);
    instance(g,m,c,p.x,p.y,p.z,r,len,r,new T.Quaternion().setFromUnitVectors(up,dir.normalize()));
  }
  function radial(alpha){
    return texture(128,ctx=>{
      const grad=ctx.createRadialGradient(64,64,0,64,64,64);
      for(const [t,a] of alpha)grad.addColorStop(t,'rgba(255,255,255,'+a+')');
      ctx.fillStyle=grad;ctx.fillRect(0,0,128,128);
    });
  }
  const shadow=new T.MeshBasicMaterial({map:radial([[0,1],[.46,.65],[1,0]]),transparent:true,depthWrite:false,opacity:.8});
  const halo=radial([[0,1],[.09,.62],[.32,.19],[1,0]]);
  const haze=new T.MeshBasicMaterial({map:halo,blending:T.AdditiveBlending,transparent:true,depthWrite:false,side:T.DoubleSide});
  function glow(x,y,z,size,c){
    instance(plane,haze,c,x,y,z,size,size,1);
    instance(plane,haze,c,x,y,z,size,size,1,0,PI/2);
  }
  function shade(x,z,r){
    instance(plane,shadow,0x07131b,x,floorY(z,x)+.035,z,r*3.7,r*3.7,1,-PI/2);
  }
  // Displaced surfaces use a shared, indexed grid.
  function grid(cols,rows,fn,mat){
    const pos=[],uv=[],rgb=[],indices=[];
    for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
      const k=pos.length/3,l=k+cols+1;
      const [x,y,z,u,v,c]=fn(i/cols,j/rows);
      pos.push(x,y,z);uv.push(u,v);rgb.push(c.r,c.g,c.b);
      if(i<cols&&j<rows)indices.push(k,l,k+1,k+1,l,l+1);
    }
    const g=new T.BufferGeometry();
    for(const [name,values,n] of [['position',pos,3],['color',rgb,3],['uv',uv,2]])g.setAttribute(name,new T.Float32BufferAttribute(values,n));
    g.setIndex(indices);g.computeVertexNormals();return mesh(g,mat);
  }
  const soil=stone.clone();soil.vertexColors=true;soil.side=T.DoubleSide;
  for(let offset=-64;offset<224;offset+=32){
    grid(176,64,(u,v)=>{
      const x=u*110-55,z=offset+32*v,y=floorY(z,x);
      const trail=1-smooth(abs(x-track(z))+.22*sin(z*2+x*4),.76,2.6);
      const c=color(z<75?0x475334:0x294543).lerp(color(z<75?0x947756:0x627267),trail);
      const flecks=.47+.45*Math.max(0,sin(z*.53+x)*cos(z*.91-x*.34)+.2)+random()*.09;
      return [x,y,z,x/4,z/4,c.multiplyScalar(flecks)];
    },soil);
  }
  // Close the far end of the grotto with a fractured rock face.
  grid(90,28,(u,v)=>{
    const x=u*108-54,y=-17+v*39,z=205+2*sin(x*.42+y*.3)+sin(x*1.42-y);
    return [x,y,z,x/4,y/4,color(0x304f54).multiplyScalar(.65+.3*sin(x+y))];
  },soil);
  // Elliptical ravine sides close overhead along the slope.
  for(const side of [-1,1]){
    grid(26,310,(u,v)=>{
      const z=40+v*174,a=u*1.61,base=-13*smooth(z,71,104);
      const height=8+22*smooth(z,103,132)+12*(1-smooth(z,52,72));
      const relief=(sin(z*.76+a*4)+sin(z*2.1-a*15)*.4+sin(z*4+a*31)*.15)*(.28+smooth(z,104,130)*2);
      const x=side*(width(z)+1.4+relief)*cos(a);
      const y=base-2.5+(height+relief)*sin(a);
      return [x,y,z,u*height/4,z/4,color(z<85?0x76654c:0x345055).multiplyScalar(range(.48,1))];
    },soil);
  }
  function boulder(x,z,r,c=0x635f52,solid=true){
    const y=floorY(z,x);
    instance(rock,stone,c,x,y+r*.24,z,r,r*range(.58,1.25),r*.83,random(),random()*5,random());
    if(solid){block(x,z,r+.18);shade(x,z,r);}
  }
  for(let i=0;i<380;i++){
    const z=range(-48,207),x=pick([-1,1])*(width(z)+range(.7,4));
    const r=z>65&&z<109?range(.4,1.45):range(2,6);
    boulder(x,z,r,z<80?0x667050:0x35505a,false);
  }
  for(let i=0;i<2600;i++){
    const z=range(-14,188),x=track(z)+range(-3.8,3.8);
    boulder(x,z,range(.025,.14),pick([0x8b8167,0x64543e,0x444940]),false);
  }

  // Leaf sprays with individual lanceolate blades and midribs.
  const leafMap=texture(512,ctx=>{
    for(let i=0;i<40;i++){
      const angle=range(0,TAU),radius=range(20,193);
      ctx.save();ctx.translate(256+cos(angle)*radius,256+sin(angle)*radius);ctx.rotate(angle+range(-.65,.65));
      ctx.scale(range(.6,1.2),range(.7,1.1));
      ctx.beginPath();ctx.moveTo(-48,0);ctx.quadraticCurveTo(4,-34,55,0);ctx.quadraticCurveTo(5,35,-48,0);
      const gr=ctx.createLinearGradient(0,-16,0,16);
      gr.addColorStop(0,'#8e9471');gr.addColorStop(.52,'#d6debc');gr.addColorStop(1,'#a5b588');
      ctx.fillStyle=gr;ctx.fill();ctx.fillStyle='#f0f0d1';ctx.fillRect(-46,0,94,1.5);ctx.restore();
    }
  });
  const leaves=new T.MeshLambertMaterial({map:leafMap,side:T.DoubleSide,alphaTest:.42});
  const trunkGeo=new T.CylinderGeometry(.55,1,1,16,9);
  const tp=trunkGeo.attributes.position;
  for(let i=0;i<tp.count;i++){
    const y=tp.getY(i)+.5,a=Math.atan2(tp.getZ(i),tp.getX(i));
    const r=1+.12*cos(a*7+y*3)+.48*(1-y)**8;
    tp.setXYZ(i,tp.getX(i)*r+.24*sin(y*5),y-.5,tp.getZ(i)*r);
    trunkGeo.attributes.uv.setY(i,y*4);
  }
  trunkGeo.computeVertexNormals();
  const fernGeo=(()=>{
    const positions=[],indices=[];
    function blade(a,b,w){
      const k=positions.length/3,mid=a.clone().lerp(b,.46);
      positions.push(...a.toArray(),mid.x,mid.y+.04,mid.z+w,...b.toArray(),mid.x,mid.y,mid.z-w);
      indices.push(k,k+1,k+2,k,k+2,k+3);
    }
    const point=t=>V(t,.58*sin(t*2.6)+t*.15,0);
    blade(point(0),point(.6),.014);blade(point(.6),point(1),.008);
    for(let i=1;i<17;i++){
      const t=i/18;
      for(const s of [-1,1]){
        const a=point(t),b=point(t+.1);b.z=s*.19*sin(t*PI)**.6;
        blade(a,b,.048);
      }
    }
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setIndex(indices);g.computeVertexNormals();return g;
  })();
  const green=new T.MeshLambertMaterial({side:T.DoubleSide});
  function fern(x,z,size){
    const y=floorY(z,x);
    for(let k=0;k<8;k++){
      const r=size*range(.55,1.18);
      instance(fernGeo,green,pick(z<75?[0x638639,0x8a984c,0x456632]:[0x257b67,0x4b9983]),x,y,z,r,r,r,0,k*2.4,range(-.24,.54));
    }
  }
  function tree(x,z,h,r,fossil=false){
    const y=floorY(z,x),tint=fossil?0xb4ac94:pick([0x544537,0x433a2c,0x625343,0x484336]);
    const foot=V(x,y,z);
    block(x,z,r*1.18+.23);shade(x,z,r*1.6);
    instance(trunkGeo,bark,tint,x,y+h*.49,z,r,h,r,0,range(0,6));
    for(let j=0;j<7;j++){
      const a=j*2.4,len=r*range(1.7,3.5),end=V(x+len*cos(a),0,z+len*sin(a));
      if(abs(end.x-track(end.z))<1.65||pool(end.x,end.z)<1.08)continue;
      if(z>168&&z<175&&abs(x+27)<4&&abs(end.x+27)<2.5)continue;
      end.y=floorY(end.z,end.x)-r*.34;
      if(z>110&&r>2){
        const points=[foot.clone().add(V(0,r*1.34,0))];
        for(const t of [.29,.57,.82,1]){
          const p=foot.clone().lerp(end,t);
          p.x+=sin(t*PI)*r*.29;
          p.y=floorY(p.z,p.x)+r*(.9-t*1.38);
          points.push(p);
        }
        curve(points,r*.32,tint);
        continue;
      }
      const mid=foot.clone().lerp(end,.46);mid.y+=r*.57;
      rod(V(x,y+r*1.9,z),mid,r*.55,tint);rod(mid,end,r*.31,tint);
    }
    for(let j=0;j<7;j++){
      const a=2.4*j+x,start=V(x,y+h*range(.36,.86),z);
      const elbow=start.clone().add(V(cos(a)*h*.16,h*.12,sin(a)*h*.16));
      rod(start,elbow,r*.54,tint);
      for(const s of [-1,1]){
        const tip=elbow.clone().add(V(cos(a+s*.67)*h*.14,h*range(.04,.19),sin(a+s*.67)*h*.14));
        rod(elbow,tip,r*.28,tint);
        if(!fossil){
          const scale=h*.29;
          for(let k=0;k<3;k++)instance(plane,leaves,pick([0x4c702b,0x8c9e42,0x466138,0x6f8037]),tip.x,tip.y,tip.z,scale,scale,1,range(.35,1.65),k*2.1,a);
        }
      }
      if(!fossil&&j%2===0){
        const bottom=elbow.clone();bottom.y-=range(2,6);
        rod(elbow,bottom,.048,0x454923);
        for(let k=0;k<7;k++){
          const p=elbow.clone().lerp(bottom,k/7);
          instance(plane,leaves,0x698439,p.x,p.y,p.z,.64,1.3,1,0,k*2.1,.18);
        }
      }
    }
  }
  for(let z=-53;z<71;z+=5.6)for(let x=-48;x<50;x+=5.6){
    const a=x+range(-2,2),b=z+range(-2,2);
    if(abs(a-track(b))<4.3||abs(a)>width(b)-2||hypot(a,b+18)<5)continue;
    tree(a,b,range(14,30),range(.48,1.42),random()<.21);
  }
  for(const [z,side] of [[1,1],[6,-1],[21,1],[37,-1],[54,1],[62,-1]]){
    tree(track(z)+side*4.9,z,26,1.72,true);
  }
  for(let i=0;i<950;i++){
    const z=range(-26,68),x=track(z)+pick([-1,1])*range(1.9,16);
    if(abs(x)>width(z))continue;
    if(i%6===0&&abs(x-track(z))>3.6)boulder(x,z,range(.3,1.2));
    else fern(x,z,range(.32,1.42));
  }
  // Sculpted root arches with hanging vines.
  function curve(points,r,c,mat=bark){
    const path=new T.CatmullRomCurve3(points);
    const geo=new T.TubeGeometry(path,26,r,10,false);
    const uv=geo.attributes.uv;
    for(let i=0;i<uv.count;i++)uv.setX(i,uv.getX(i)*4);
    const surface=mat.clone();surface.color.set(c);
    return mesh(geo,surface);
  }
  function arch(x,z,w,h,r,c){
    const y=floorY(z,x);
    curve([-1,-.9,-.58,0,.52,.91,1].map((s,i)=>V(x+s*w,y+h*[0,.55,.9,1,.92,.58,0][i]-.22,z+.46*sin(i*1.8))),r,c);
    for(let thread=0;thread<3;thread++){
      const points=[];
      for(let k=0;k<=24;k++){
        const a=PI*k/24,t=a*5+thread*2.09;
        points.push(V(x+(w+r*.96*cos(t))*cos(a),y+(h+r*.9*cos(t))*sin(a)-.26,z+r*sin(t)));
      }
      curve(points,r*(thread===0?.29:.145),thread===0?0x423524:0x7d6a4b);
    }
    for(let i=0;i<27;i++){
      const f=range(-.85,.85),top=V(x+w*f,y+h*Math.sqrt(1-f*f)-.25,z+.25);
      const end=top.clone();end.y-=range(.3,h*.48);
      rod(top,end,.035,0x394832);
      instance(plane,leaves,0x638637,end.x,end.y,end.z,.64,1.7,1,0,range(-1,1));
    }
  }
  for(const [z,w,h,r] of [[10,5,6.8,.82],[32,6,7.8,.95],[57,5,6,.65],[70,4.8,5.9,1],[74,4.6,5.4,.56],[82,4.5,5,.58],[93,4.4,5.3,.45],[103,4.5,5.2,.55]]){
    arch(track(z),z,w,h,r,z<70?0x70604c:0x53443b);
    for(const s of [-1,1])block(track(z)+s*w,z,r+.2);
  }
  for(let z=72;z<105;z+=.68)for(const s of [-1,1]){
    const x=s*range(3.6,4.6);
    boulder(x,z,range(.6,1.25),0x45504b);
    const y=floorY(z,x);
    instance(spike,stone,0x475754,x*.82,y+4.4,z,.32,range(.6,2.7),.32,PI);
  }
  for(let i=0;i<190;i++){
    const z=range(121,204),x=range(-46,46);
    instance(spike,stone,0x334e50,x,10-abs(x)*.13,z,range(.5,2),range(7,20),1.35,PI,random());
  }
  for(const [x,z,r] of [[17,160,5],[27,140,3.6],[-29,136,2.6],[-6,172,3.7],[-39,148,2.1],[30,182,4.4]]){
    tree(x,z,26,r,true);
    for(let j=0;j<130;j++){
      const a=random()*TAU,s=range(.25,1.1);
      instance(plane,leaves,0x489878,x+.85*r*cos(a),range(-11,7),z+.85*r*sin(a),s*1.45,s*2,1,0,-a+PI/2);
    }
  }

  const capMaterial=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
  const cap=new T.LatheGeometry([[0,0],[.42,-.065],[.6,0],[.51,.12],[.27,.32],[0,.37]].map(p=>new T.Vector2(...p)),24);
  const capColors=[];
  for(let i=0;i<cap.attributes.position.count;i++){
    const y=cap.attributes.position.getY(i);
    const glow=.35+.6*Math.exp(-Math.abs(y)*8)+.25*smooth(y,.2,.38);
    capColors.push(glow*.74,glow,glow*.95);
  }
  cap.setAttribute('color',new T.Float32BufferAttribute(capColors,3));
  const sphere=new T.SphereGeometry(1,7,5);
  function cluster(x,z,size){
    const tint=pick(z<76?[0xb7fdb2,0xdbffa2]:[0x73eff9,0x90fcd1,0xadc2ff]);
    for(let i=0;i<6;i++){
      const r=range(.19,.9)*size,a=x+range(-.55,.55)*size,b=z+range(-.45,.45)*size,y=floorY(b,a);
      rod(V(a,y-.09,b),V(a,y+r,b),r*.105,0xaddfc5,stone);
      instance(cap,capMaterial,tint,a,y+r,b,r*.65,r*.76,r*.65,range(-.18,.18),0,range(-.16,.16));
      for(let j=0;j<5;j++)instance(sphere,bright,0xffffff,a+cos(j*1.26)*r*.228,y+r*1.135,b+sin(j*1.26)*r*.228,.023*r,.023*r,.023*r);
    }
    glow(x,floorY(z,x)+size*.58,z,size*3.4,tint);
  }
  for(let z=-4;z<154;z+=range(2.3,4.8)){
    const x=track(z)+pick([-1,1])*range(1.42,2.15);
    cluster(x,z,range(.42,.87));
  }
  for(let i=0;i<160;i++){
    const x=range(-43,39),z=range(114,195);
    if(pool(x,z)<1.15||hypot(x+27,z-160)<13||abs(x)>width(z)-2||abs(x-track(z))<3)continue;
    cluster(x,z,range(.6,2.25));fern(x,z,1.8);
    if(i%2)boulder(x,z,range(.5,1.75),0x436669);
  }
  const waterMat=material({color:0x126975,roughness:.13,metalness:.36,emissive:0x06505b,transparent:true,opacity:.86});
  waterMat.bumpMap=rockMap;waterMat.bumpScale=.1;
  const waterTime={value:0};
  waterMat.onBeforeCompile=shader=>{
    shader.uniforms.waterTime=waterTime;
    shader.fragmentShader='uniform float waterTime;\n'+shader.fragmentShader.replace('#include <emissivemap_fragment>',`
      vec2 p=vBumpMapUv*78.;
      float glints=sin(p.y*4.+waterTime+sin(p.x*2.2+waterTime*.9))*sin(p.x*2.+p.y*3.-waterTime*.6);
      totalEmissiveRadiance+=vec3(.027,.094,.1)*smoothstep(.84,1.,glints);
    `);
  };
  const water=mesh(new T.CircleGeometry(1,96),waterMat,7,-13.38,139);
  water.scale.set(12.6,14.7,1);water.rotation.x=-PI/2;
  const waves=[];
  for(let i=0;i<48;i++){
    const a=TAU*random(),r=Math.sqrt(random())*.8;
    const x=7+cos(a)*r*12,z=139+sin(a)*r*14;
    const lily=range(.22,.7);
    instance(cylinder,stone,0x368b6d,x,-13.35,z,lily,.04,lily);
    if(i%3===0){
      for(let j=0;j<9;j++)instance(sphere,bright,0xffcbe8,x+.12*cos(j*.7),-13.22,z+.12*sin(j*.7),.055,.14,.055,.6,j*.7);
      glow(x,-13.18,z,1.5,0xff9bdd);
      const ring=mesh(new T.RingGeometry(.97,1,48),new T.MeshBasicMaterial({color:0x8bfff4,transparent:true,depthWrite:false}),x,-13.33,z);
      ring.rotation.x=-PI/2;waves.push(ring);
    }
  }

  // A shattered armillary shrine and fluted limestone colonnade.
  for(let i=0;i<12;i++){
    if([3,7,8].includes(i))continue;
    const a=i*PI/6,x=10+cos(a)*10,z=165+sin(a)*10,y=floorY(z,x),h=range(3,8);
    block(x,z,1.05);
    for(const [dy,r] of [[.2,1],[.55,.85],[h,.88],[h+.32,1]])instance(cylinder,stone,0x85897a,x,y+dy,z,r,.33,r);
    instance(cylinder,stone,0x827967,x,y+h/2,z,.67,h,.67);
    for(let j=0;j<14;j++)instance(cylinder,stone,0xa7a390,x+.66*cos(j*TAU/14),y+h/2,z+.66*sin(j*TAU/14),.067,h,.067);
  }
  for(let i=0;i<4;i++){
    const ring=mesh(new T.TorusGeometry(5+i*.3,.13,10,80,5.55),stone,10,-6,165);
    ring.rotation.set(.4+i*.66,.35+i*.65,i);
  }
  instance(rock,stone,0x95aa90,10,-6,165,3,3,3);
  for(let i=0;i<3;i++){
    const ring=mesh(new T.TorusGeometry(3.1,.045,6,80),bright,10,-6,165);
    ring.rotation.set(i*1.2,i*.5,0);
  }
  glow(10,-6,165,13,0x49dac7);
  block(10,165,3.2);

  function sign(text,x,y,z,w,h){
    const map=texture(512,ctx=>{
      ctx.fillStyle='#122d2c';ctx.fillRect(0,0,512,512);
      ctx.strokeStyle='#d4cdb1';ctx.lineWidth=7;ctx.strokeRect(10,22,492,468);
      ctx.scale(1,w/h);ctx.textAlign='center';ctx.textBaseline='middle';
      ctx.fillStyle='#ffe9b4';ctx.font='bold 65px sans-serif';ctx.fillText(text,256,256*h/w,465);
    });
    const face=mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map}),x,y,z);
    face.rotation.y=PI;
  }
  for(const z of [4,49,68,109,125,142]){
    const x=track(z)-2.1,y=floorY(z,x);
    box(0x493e32,x,y+.86,z,.12,1.85,.14,0,bark);
    sign(z<75?'↓   光 穴': '基 苗   →',x,y+1.48,z-.09,1.6,.49);
    block(x,z,.32);
  }
  // Canvas field shelters, seams, external frames and anchored guy ropes.
  for(const x of [-34,-20]){
    const z=157;
    block(x,z,3.9);
    box(0x594532,x,-12.89,z,6,.28,7,0,bark);
    for(const side of [-1,1]){
      box(0x736b44,x+side*2.55,-11.67,z,.13,2.4,6.6,0,stone);
      instance(cube,stone,0x8c794f,x+side*1.44,-9.84,z,3.55,.15,7.6,0,0,-side*.58);
      box(0x8c794f,x+side*1.83,-11.61,z-3.27,1.56,2.54,.1,0,stone);
      for(const dz of [-3.45,0,3.45]){
        const eave=V(x+side*2.76,-10.56,z+dz);
        rod(V(x,-8.8,z+dz),eave,.062,0x998f75,enamel,cylinder);
        rod(eave,V(eave.x,-13,eave.z),.071,0x998f75,enamel,cylinder);
        rod(eave,V(x+side*3.9,-13,z+dz+.5),.02,0xc8ae7e,enamel,cylinder);
      }
    }
    box(0x807452,x,-11.5,z+3.25,5.2,3,.15);
    for(let i=0;i<4;i++){
      const cx=x-1.9+(i%2)*1.04,cy=-12.42+Math.floor(i/2)*.78,cz=z-4.32;
      box(0x846646,cx,cy,cz,.98,.75,.87,0,bark);
      for(const dx of [-.32,.32])box(0x383b33,cx+dx,cy,cz,.08,.78,.9);
    }
    for(let i=0;i<3;i++){
      const cx=x+1.25+i*.88;
      instance(cylinder,enamel,0x426160,cx,-12.4,z-4,.39,1.2,.39);
      for(const y of [-12.86,-12.37,-11.9])instance(cylinder,enamel,0x99a495,cx,y,z-4,.408,.055,.408);
    }
  }
  for(let i=0;i<36;i++){
    const z=151+i*.53;
    box(pick([0x6d5139,0x755c48,0x81664f]),-27,-12.95,z,3.55,.14,.5,range(-.018,.018),bark);
    for(const s of [-1,1])instance(cylinder,enamel,0x3b3935,-27+s*1.47,-12.87,z,.033,.02,.033);
  }
  for(const x of [-29.4,-24.6]){
    box(0x504b41,x,-10.37,151,.21,5.3,.21);
    block(x,151,.46);
    for(const z of [151,159,166]){
      box(0x645443,x,-11.78,z,.13,2.6,.13);
      box(0xffbe6e,x,-10.34,z,.31,.53,.31,0,bright);
      for(const y of [-10.64,-10.04])box(0x3b3931,x,y,z,.42,.09,.42);
      glow(x,-10.35,z,5,0xff9b46);
    }
  }
  box(0x54432c,-27,-8.94,151,5.6,1.3,.24);
  sign('M.E.G.   /   基 苗',-27,-8.94,150.86,5.3,1.1);
  for(let i=0;i<15;i++){
    const t=i/14,x=-34+14*t,y=-8.6-1.42*sin(t*PI);
    if(i>0)rod(V(x-1,-8.6-1.42*sin((i-1)/14*PI),156),V(x,y,156),.028,0x352f28,enamel,cylinder);
    instance(sphere,bright,0xffc777,x,y-.12,156,.09,.15,.09);
    glow(x,y-.13,156,1.7,0xffb059);
  }
  for(const [x,z,glowColor] of [[0,-18,0x9dffbe],[-27,171,0xff614a]]){
    const y=floorY(z,x);
    for(let j=0;j<3;j++)arch(x,z+j*.72,2.35+j*.25,4.7+j*.46,.73,0x594b38);
    for(const s of [-1,1])tree(x+s*3.3,z+2,24,1.51);
    const disc=mesh(new T.CircleGeometry(1,48),new T.MeshBasicMaterial({color:glowColor,side:T.DoubleSide}),x,y+1.8,z+1);
    disc.scale.set(2.15,2.9,1);
    glow(x,y+1.7,z-.2,9,glowColor);
    block(x,z+2.7,2.4);
  }

  // Low shore ledges and rushes follow the waterline.
  for(let i=0;i<156;i++){
    const a=i*TAU/156,x=7+12.4*cos(a),z=139+14.36*sin(a);
    const r=range(.35,.96);
    instance(rock,stone,pick([0x466263,0x587775,0x273e40]),x,-13.45,z,r,.36*r+.13,r*.84,.1,a,.18);
    if(i%4)continue;
    for(let j=0;j<10;j++){
      const p=V(x+range(-.3,.3),-13.4,z+range(-.3,.3));
      rod(p,p.clone().add(V(range(-.16,.16),range(.38,.96),range(-.18,.18))),.019,0x65ae8a,green);
    }
  }
  // Fossilised shelf fungi on the close trees.
  for(const [z,side] of [[1,1],[6,-1],[21,1],[37,-1],[54,1],[62,-1]]){
    const x=track(z)+side*4.9;
    for(let i=0;i<26;i++){
      const angle=range(-1.05,1.05),y=range(.7,5.6);
      const a=x-side*1.64*cos(angle),b=z+1.65*sin(angle),size=range(.14,.58);
      instance(sphere,stone,0xb58e55,a,floorY(z,x)+y,b,size,.09,size*.92,.08,angle,.08);
      instance(sphere,stone,0xecc598,a,floorY(z,x)+y-.036,b,size*1.02,.058,size*.95,.08,angle,.08);
    }
  }
  const chunks=[];
  for(const {geo,mat,items} of batches.values()){
    const group=new T.InstancedMesh(geo,mat,items.length);
    items.forEach(([matrix,c],i)=>{group.setMatrixAt(i,matrix);group.setColorAt(i,c);});
    group.computeBoundingBox();group.computeBoundingSphere();
    chunks.push(group);scene.add(group);
  }
  batches.clear();
  const lamps=[
    [0,2,74,0xb1ee7e,38],[0,-3,87,0x76fdda,56],[0,-10,101,0x57d4ff,64],
    [6,-7,139,0x65ecfb,220],[-27,-9,153,0xffb363,130],[-27,-10,168,0xff6642,85],
    [10,-7,165,0x69ffe0,150]
  ].map(([x,y,z,tint,power])=>({p:V(x,y,z),tint,power}));
  const lights=[0,1,2].map(()=>{const light=new T.PointLight(0xffffff,1,24);scene.add(light);return light;});
  const star=new T.Sprite(new T.SpriteMaterial({map:halo,color:0xb2d6ff,blending:T.AdditiveBlending,transparent:true,depthWrite:false,fog:false}));
  star.scale.set(29,29,1);scene.add(star);
  for(let z=-5;z<65;z+=8){
    const x=track(z)+range(-6,4);
    const beam=mesh(new T.CylinderGeometry(.55,2.5,23,16,1,true),new T.MeshBasicMaterial({
      color:0x759cc8,transparent:true,opacity:.025,depthWrite:false,blending:T.AdditiveBlending
    }),x+3,9,z+3);
    beam.rotation.z=-.42;beam.rotation.x=.32;
  }
  const motes=new T.BufferGeometry(),positions=[];
  for(let i=0;i<2700;i++){
    const z=range(-30,196),x=track(z)+range(-18,18);
    positions.push(x,floorY(z,x)+range(.18,10),z);
  }
  motes.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  const dust=new T.Points(motes,new T.PointsMaterial({map:halo,color:0xfffcca,size:.25,depthWrite:false,transparent:true,blending:T.AdditiveBlending}));
  scene.add(dust);
  // Resolve a few close motes into fireflies. Compact visible parts into four
  // instance buffers and keep the distant forest on the points pass.
  const clearings=[-5,12,34,58,75,92,109,123,150,167];
  const firefly=new T.Object3D(),bead=new T.SphereGeometry(1,10,6);
  const swarm=[];
  function flightBatch(geo,mat,parts){
    const group=new T.InstancedMesh(geo,mat,clearings.length*3*parts);
    group.frustumCulled=false;
    group.instanceMatrix.setUsage(T.DynamicDrawUsage);
    scene.add(group);swarm.push(group);
    return group;
  }
  const shells=flightBatch(bead,enamel,10),lanterns=flightBatch(bead,bright,1);
  const wings=flightBatch(bead,new T.MeshBasicMaterial({
    transparent:true,opacity:.46,depthWrite:false,blending:T.AdditiveBlending
  }),2);
  const auras=flightBatch(plane,haze,1),tint=new T.Color();
  function part(batch,c,x,y,z,w,h,d,ry=0,rz=0,rx=0){
    temp.position.set(x,y,z);temp.scale.set(w,h,d);
    temp.rotation.set(rx,ry,rz,'YXZ');temp.updateMatrix();
    temp.matrix.premultiply(firefly.matrix);
    batch.setColorAt(batch.count,tint.set(c));
    batch.setMatrixAt(batch.count++,temp.matrix);
  }
  function fireflies(time,p){
    for(const group of swarm)group.count=0;
    for(const z of clearings){
      const x=track(z);
      if(hypot(p.x-x,p.z-z)>16)continue;
      for(let j=0;j<3;j++){
        const t=time*(.85+.14*j)+j*2.1+z;
        const a=x+1.24*sin(t),b=z+.81*cos(t*1.45);
        const k=1-smooth(hypot(p.x-a,p.z-b),9,14);
        if(k===0)continue;
        firefly.position.set(a,floorY(b,a)+1.52+.37*cos(t*1.8),b);
        firefly.rotation.set(.15*sin(t*3),Math.atan2(1.24*cos(t),-1.175*sin(t*1.45)),.16*sin(t));
        firefly.scale.setScalar(k);firefly.updateMatrix();
        const light=z<72?0xd4ff76:0x62ffe3;
        const pulse=.38+.62*(.5+.5*sin(time*3.2+z+j*1.62));
        part(shells,0x1a3640,0,0,.018,.034,.029,.051);
        part(shells,0xa16a32,0,0,-.028,.033,.028,.015);
        part(lanterns,light,0,0,-.059,.03,.027,.037);
        for(const s of [-1,1]){
          part(shells,0x061018,s*.016,.006,.051,.015,.016,.016);
          part(shells,0x88bad0,s*.027,.024,.076,.002,.002,.033,s*.34,0,-.54);
          part(shells,0x1e947d,s*.033,.018,-.024,.018,.01,.05,-s*.43);
          part(shells,0xf8cca3,s*.036,.027,-.031,.006,.003,.006);
          const flap=.45+.68*sin(time*34+t);
          part(wings,0x9cffff,s*(.018+.066*cos(flap)),.015+.066*sin(flap),-.005,.077,.003,.033,s*.19,s*flap);
        }
        temp.position.set(0,0,-.061).applyMatrix4(firefly.matrix);
        temp.quaternion.copy(camera.quaternion);
        temp.scale.setScalar(k*pulse*.59);temp.updateMatrix();
        auras.setColorAt(auras.count,tint.set(light).multiplyScalar(pulse));
        auras.setMatrixAt(auras.count++,temp.matrix);
      }
    }
    for(const group of swarm){
      group.visible=group.count>0;
      if(group.visible)group.instanceMatrix.needsUpdate=group.instanceColor.needsUpdate=true;
    }
  }
  const caveSky=color(0x669aa9),forestSky=color(0x8fa9df);
  function update(time){
    waterTime.value=time;
    const p=camera.position,depth=smooth(p.z,66,104);
    scene.background.copy(forestFog).lerp(caveFog,depth);scene.fog.color.copy(scene.background);
    scene.fog.density=mix(.061,.044,depth)+.046*sin(PI*depth);
    hemi.color.copy(forestSky).lerp(caveSky,depth);
    hemi.intensity=mix(.55,.72,depth);
    moon.intensity=mix(.85,.42,depth);
    lamp.position.copy(p);lamp.intensity=3+depth*6;
    star.material.opacity=.55*(1-smooth(p.z,48,66));
    star.position.set(p.x+14,p.y+18,p.z+52);
    dust.position.set(sin(time*.34),sin(time*.53)*.36,cos(time*.23));
    dust.material.color.set(depth>.55?0x82fffc:0x9cd7cd);
    fireflies(time,p);
    waves.forEach((wave,i)=>{
      const t=(time*.36+i*.61)%1;
      wave.scale.setScalar(.08+t*1.4);wave.material.opacity=(1-t)*.5;
    });
    lamps.sort((a,b)=>a.p.distanceToSquared(p)-b.p.distanceToSquared(p));
    lights.forEach((l,i)=>{
      const {p:pos,tint,power}=lamps[i];
      l.position.copy(pos);l.color.set(tint);l.intensity=power*(1+.04*sin(time*3+i));
    });
    for(const chunk of chunks)chunk.visible=chunk.boundingBox.distanceToPoint(p)<(mobile?43:62);
  }
  return {update,canMove};
}

