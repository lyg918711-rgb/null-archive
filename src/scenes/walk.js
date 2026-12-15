import * as T from 'three';
import { createJump, createPosture } from '../../public/assets/player-posture.js';
import { createRoute } from './routes.js';
import { propLoader } from './props.js';

export function createWalk(root, build, level, finish) {
  const renderer = new T.WebGLRenderer({antialias:true});
  const canvas = renderer.domElement;
  canvas.tabIndex=0;
  root.innerHTML='<div class="walk-help">WASD 移动　Shift 奔跑　空格跳跃　C 蹲下　拖动观察</div><div class="walk-pad"><i></i></div>';
  root.prepend(canvas);
  const pad=root.querySelector('.walk-pad'), help=root.querySelector('.walk-help');
  const scene=new T.Scene(), camera=new T.PerspectiveCamera(72,1,.045,210);
  const V=(...a)=>new T.Vector3(...a);
  let seed=1399;
  const r=()=> (seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296;
  const pick=a=>a[Math.floor(r()*a.length)];
  const blocks=[], batches=new Map(), textures=new Map(), animations=[];
  const cube=new T.BoxGeometry(), round=new T.CylinderGeometry(.5,.5,1,14);
  const ball=new T.IcosahedronGeometry(.5,1), cone=new T.ConeGeometry(.5,1,10);
  const standard=new T.MeshLambertMaterial(), bright=new T.MeshBasicMaterial();
  const surfaces=[standard];
  const transform=new T.Object3D();
  function shape(geo,x,y,z,w,h,d,color,ry=0,rz=0,rx=0,mat=standard) {
    const key=geo.uuid+mat.uuid;
    if(!batches.has(key)) batches.set(key,{geo,mat,parts:[]});
    transform.position.set(x,y,z);
    transform.scale.set(w,h,d);
    transform.rotation.set(rx,ry,rz,'YXZ');
    transform.updateMatrix();
    batches.get(key).parts.push([transform.matrix.clone(),new T.Color(color)]);
  }
  const box=(...a)=>shape(cube,...a);
  const lit=(x,y,z,w,h,d,c,ry=0,rz=0,rx=0)=>shape(cube,x,y,z,w,h,d,c,ry,rz,rx,bright);
  const tube=(x,y,z,w,h,c,rz=0,rx=0)=>shape(round,x,y,z,w,h,w,c,0,rz,rx);
  const orb=(...a)=>shape(ball,...a);
  const block=(x,z,w,d,minHeight=0)=>blocks.push([x-w/2-.24,x+w/2+.24,z-d/2-.24,z+d/2+.24,minHeight]);
  function solid(x,y,z,w,h,d,c) {box(x,y,z,w,h,d,c);block(x,z,w,d);}
  function texture(id,paint,w=512,h=512) {
    if(!textures.has(id)){
      const sheet=document.createElement('canvas');
      sheet.width=w;sheet.height=h;
      paint(sheet.getContext('2d'),w,h);
      const map=new T.CanvasTexture(sheet);
      map.colorSpace=T.SRGBColorSpace;
      map.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());
      textures.set(id,map);
    }
    return textures.get(id);
  }
  function plane(x,y,z,w,h,mat,ry=0,rx=0) {
    const mesh=new T.Mesh(new T.PlaneGeometry(w,h),mat);
    mesh.position.set(x,y,z);mesh.rotation.set(rx,ry,0,'YXZ');
    scene.add(mesh);return mesh;
  }
  function sign(x,y,z,w,h,text,bg,fg,ry=0) {
    const map=texture([text,bg,fg,w,h].join(),(ctx,W,H)=>{
      ctx.fillStyle=bg;ctx.fillRect(0,0,W,H);
      ctx.fillStyle=fg;ctx.strokeStyle=fg;ctx.lineWidth=2;
      ctx.strokeRect(7,7,W-14,H-14);
      ctx.font='bold '+Math.round(H*.56)+'px monospace';
      ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,W/2,H*.52,W*.9);
    },512,Math.max(52,Math.round(512*h/w)));
    return plane(x,y,z,w,h,new T.MeshBasicMaterial({map}),ry);
  }
  const radial=texture('radial',(ctx,w)=>{
    const g=ctx.createRadialGradient(64,64,0,64,64,64);
    for(const [offset,alpha] of [[0,1],[.18,.53],[.52,.14],[1,0]]) g.addColorStop(offset,'rgba(255,255,255,'+alpha+')');
    ctx.fillStyle=g;ctx.fillRect(0,0,w,w);
  },128,128);
  function pool(x,y,z,w,d,color,opacity=.6) {
    return plane(x,y,z,w,d,new T.MeshBasicMaterial({map:radial,color,transparent:true,opacity,depthWrite:false,
      blending:color===0?T.NormalBlending:T.AdditiveBlending}),0,-Math.PI/2);
  }
  function glow(x,y,z,size,color,opacity=.65) {
    const sprite=new T.Sprite(new T.SpriteMaterial({map:radial,color,transparent:true,depthWrite:false,opacity,blending:T.AdditiveBlending}));
    sprite.scale.setScalar(size);sprite.position.set(x,y,z);scene.add(sprite);return sprite;
  }
  function floor(w,d,base,repeat,paint,y=0,x=0,z=0) {
    const map=texture('ground'+textures.size,(ctx,W)=>{
      ctx.fillStyle=base;ctx.fillRect(0,0,W,W);
      ctx.save();
      paint?.(ctx,W);
      ctx.restore();
      for(let i=0;i<48000;i++) {
        ctx.fillStyle=r()<.5?'#00000019':'#ffffff13';
        ctx.fillRect(r()*W,r()*W,1+r()*2,1+r()*2);
      }
    });
    map.wrapS=map.wrapT=T.RepeatWrapping;map.repeat.set(w/repeat,d/repeat);
    const material=new T.MeshLambertMaterial({map});
    surfaces.push(material);
    return plane(x,y,z,w,d,material,0,-Math.PI/2);
  }
  function light(fog,density,sky,ground,intensity,sun,power) {
    scene.background=new T.Color(fog);scene.fog=new T.FogExp2(fog,density);
    const key=new T.DirectionalLight(sun,power);key.position.set(-12,19,8);
    scene.add(new T.HemisphereLight(sky,ground,intensity),key);return key;
  }
  function sky(top,horizon) {
    const savedSeed=seed;
    const map=texture('sky',(ctx,w,h)=>{
      const g=ctx.createLinearGradient(0,0,0,h*.53);
      g.addColorStop(0,top);g.addColorStop(.65,top);g.addColorStop(1,horizon);
      ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
      // Periodic, layered noise wraps all the way around the horizon.
      const cloud=document.createElement('canvas');
      cloud.width=w;cloud.height=h;
      const c=cloud.getContext('2d');
      const tile=document.createElement('canvas');
      const t=tile.getContext('2d');
      for(let n=16;n<=512;n*=2){
        tile.width=n+1;tile.height=n;
        for(let j=0;j<n;j++)for(let i=0;i<n;i++){
          t.fillStyle='hsl(0 0% '+(r()*100)+'%)';
          t.fillRect(i,j,1,1);
          if(!i)t.fillRect(n,j,1,1);
        }
        c.globalAlpha=Math.pow(16/n,1.22);
        c.drawImage(tile,-w/(2*n),0,w+w/n,h);
      }
      const pixels=c.getImageData(0,0,w,h),p=pixels.data;
      for(let i=0;i<p.length;i+=4){
        const y=Math.floor(i/4/w)/h, v=p[i];
        p[i]=255;p[i+1]=246;p[i+2]=226;
        p[i+3]=Math.min(200,Math.max(0,(v-120)*3))*
          Math.max(0,1-Math.abs(y-.401)*10)*(top==='#04091d' ? .14 : 1);
      }
      c.putImageData(pixels,0,0);ctx.drawImage(cloud,0,0);
    },2048,768);
    seed=savedSeed;
    const dome=new T.Mesh(new T.SphereGeometry(143,48,32),new T.MeshBasicMaterial({map,side:T.BackSide,fog:false}));
    scene.add(dome);animations.push(()=>dome.position.copy(camera.position));
  }
  function dust(n,w,h,d,color,size,speed) {
    const points=[];
    for(let i=0;i<n;i++) points.push((r()-.5)*w,r()*h,(r()-.5)*d);
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(points,3));
    const cloud=new T.Points(geo,new T.PointsMaterial({size:size*1.65,map:radial,color,transparent:true,opacity:.78,depthWrite:false}));
    scene.add(cloud);animations.push(t=>{cloud.position.x=Math.sin(t*speed)*1.3;cloud.position.y=.2*Math.sin(t*.45);});
  }
  const props=propLoader(scene);
  const layout=build({scene,camera,V,r,pick,box,lit,solid,block,tube,orb,cone,shape,bright,plane,texture,sign,glow,pool,floor,light,sky,dust,animations,load:props.load});
  // Bake footprints once. A single lookup grounds furniture even on overlapping floors.
  const shade=texture('footprints',(ctx,w)=>{
    ctx.fillStyle='#fff';ctx.fillRect(0,0,w,w);
    const scale=w/128;
    ctx.translate(w/2,w/2);
    for(const blur of [1,.24]){
      ctx.filter='blur('+blur*scale+'px)';
      ctx.fillStyle='#0008';
      ctx.beginPath();
      for(const [l,h,f,b,minHeight] of blocks) {
        if(minHeight>0||l>64||h< -64||f>64||b< -64)continue;
        ctx.rect((l+.15)*scale,(f+.15)*scale,(h-l-.3)*scale,(b-f-.3)*scale);
      }
      ctx.fill();
    }
  },1536,1536);
  shade.colorSpace=T.NoColorSpace;
  const grain=texture('grain',(ctx,w)=>{
    const img=ctx.createImageData(w,w);
    for(let i=0;i<img.data.length;i+=4) {
      img.data[i]=img.data[i+1]=img.data[i+2]=r()*255;img.data[i+3]=255;
    }
    ctx.putImageData(img,0,0);
  },256,256);
  grain.colorSpace=T.NoColorSpace;
  grain.wrapS=grain.wrapT=T.RepeatWrapping;
  for(const surface of surfaces)surface.onBeforeCompile=shader=>{
    shader.uniforms.contact={value:shade};
    shader.uniforms.grain={value:grain};
    shader.vertexShader='varying vec3 roomPos;\n'+shader.vertexShader.replace('#include <project_vertex>',`
      #include <project_vertex>
      roomPos=(vec4(mvPosition.xyz,1.)*viewMatrix).xyz + cameraPosition;
    `);
    shader.fragmentShader='varying vec3 roomPos; uniform sampler2D contact, grain;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec2 p=roomPos.xz+roomPos.y*vec2(.42,.89);
      float fleck=texture2D(grain,p*.27).r;
      float wear=texture2D(grain,p*.029).r;
      float ao=texture2D(contact,roomPos.xz*vec2(1.,-1.)/128.+.5).r;
      diffuseColor.rgb*=(.79+.24*fleck+.15*wear)*mix(.33+.67*ao,1.,smoothstep(.0,.82,roomPos.y));
    `);
  };
  // Keep large repeated sets (books, furniture, houses) culled by neighborhood.
  for(const {geo,mat,parts} of batches.values()) {
    const cells=new Map();
    for(const part of parts) {
      const m=part[0].elements;
      const cell=parts.length<1400 ? 'all' : Math.floor(m[12]/14)+','+Math.floor(m[14]/14);
      if(!cells.has(cell))cells.set(cell,[]);
      cells.get(cell).push(part);
    }
    for(const group of cells.values()){
      const mesh=new T.InstancedMesh(geo,mat,group.length);
      group.forEach(([matrix,color],i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,color);});
      scene.add(mesh);
    }
  }
  batches.clear();
  const {start=[0,10],bounds,wrap=[]}=layout;
  let [x,z,yaw=0,pitch=0]=start;
  let paused=false,last=performance.now(),time=0,step=0,look,stick,dx=0,dz=0;
  const keys=new Set(), abort=new AbortController();
  const on=(el,type,fn)=>el.addEventListener(type,fn,{signal:abort.signal});
  const reset=()=>{keys.clear();look=stick=null;dx=dz=0;pad.firstChild.style.transform='';};
  on(window,'blur',reset);
  on(window,'keydown',e=>{if(!paused&&!e.repeat) keys.add(e.code);});
  on(window,'keyup',e=>keys.delete(e.code));
  on(canvas,'pointerdown',e=>{
    if(paused||look)return;
    look={id:e.pointerId,x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId);
  });
  on(canvas,'pointermove',e=>{
    if(e.pointerId!==look?.id)return;
    const scale=2/Math.max(370,root.clientHeight);
    yaw-=(e.clientX-look.x)*scale;
    pitch=T.MathUtils.clamp(pitch-(e.clientY-look.y)*scale,-1.4,1.4);
    look.x=e.clientX;look.y=e.clientY;
  });
  function steer(e) {
    if(e.pointerId!==stick)return;
    const rect=pad.getBoundingClientRect();
    const a=e.clientX-rect.left-rect.width/2,b=e.clientY-rect.top-rect.height/2,m=Math.max(36,Math.hypot(a,b));
    dx=a/m;dz=b/m;pad.firstChild.style.transform='translate('+dx*36+'px,'+dz*36+'px)';
  }
  on(pad,'pointerdown',e=>{if(!paused){stick=e.pointerId;pad.setPointerCapture(stick);steer(e);}});
  on(pad,'pointermove',steer);
  for(const type of ['lostpointercapture','pointerup','pointercancel']) {
    on(canvas,type,e=>{if(look?.id===e.pointerId)look=null;});
    on(pad,type,e=>{if(stick===e.pointerId){stick=null;dx=dz=0;pad.firstChild.style.transform='';}});
  }
  const resize=new ResizeObserver(()=>{
    const w=root.clientWidth,h=root.clientHeight;if(!w||!h)return;
    camera.aspect=w/h;camera.fov=w<h?84:70;camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(devicePixelRatio,1.5,Math.sqrt(2100000/(w*h))));
    renderer.setSize(w,h,false);
  });
  resize.observe(root);
  let elevation=0;
  const route=createRoute({root,level,finish,scene,layout,sign,texture,reset,
    jump(a,b,h=0,angle=0){x=a;z=b;elevation=h;yaw=angle;pitch=0;reset();}});
  on(window,'keydown',e=>{
    if(e.code==='KeyE'&&!e.repeat&&!paused)route.use();
  });
  const jump = createJump();
  const posture = createPosture({root, active:() => !paused && !route.locked(), jump:() => jump.request()});
  function move(a,b) {
    if(wrap[0]&&Math.abs(a)>bounds[0])a-=Math.sign(a)*2*bounds[0];
    if(wrap[1]&&Math.abs(b)>bounds[1])b-=Math.sign(b)*2*bounds[1];
    if(Math.abs(a)>bounds[0]||Math.abs(b)>bounds[1])return;
    if(blocks.some(([l,r,f,k,minHeight])=>elevation>=minHeight&&a>l&&a<r&&b>f&&b<k))return;
    const next=layout.height?.(a,b,elevation)??0;
    if(!Number.isFinite(next)||Math.abs(next-elevation)>.32)return;
    elevation=next;x=a;z=b;
  }
  renderer.setAnimationLoop(now=>{
    const dt=Math.min(.05,Math.max(0,(now-last)/1000));last=now;
    if(paused)return;
    time+=dt;
    const previousZ=z;
    const a=dx+keys.has('KeyD')-keys.has('KeyA'),b=dz+keys.has('KeyS')-keys.has('KeyW');
    yaw+=(keys.has('ArrowLeft')-keys.has('ArrowRight'))*dt*1.8;
    const length=Math.hypot(a,b);
    if(length>.06 && !route.locked()) {
      const speed=dt*(keys.has('ShiftLeft')||stick!=null?6:3.55)*posture.speed/Math.max(1,length);
      move(x+(a*Math.cos(yaw)+b*Math.sin(yaw))*speed,z);
      move(x,z+(b*Math.cos(yaw)-a*Math.sin(yaw))*speed);
      step+=speed*length;
      help.hidden=true;
    }
    for(const animate of animations)animate(time,dt);
    route.tick({x,z,y:elevation,previousZ,time,dt});
    camera.position.set(x,elevation+1.62+jump.step(dt)-posture.update(dt)+.024*Math.sin(step*2.7),z);
    camera.rotation.set(pitch,yaw,0,'YXZ');
    renderer.render(scene,camera);
  });
  return {
    setPaused(value){paused=value;route.pause(value);if(value)posture.hide();reset();},
    dispose(){
      posture.dispose();route.dispose();renderer.setAnimationLoop(null);resize.disconnect();abort.abort();
      // Includes shader-only textures, such as the contact shadows.
      props.dispose(textures.values());
      renderer.dispose();root.replaceChildren();
    }
  };
}
