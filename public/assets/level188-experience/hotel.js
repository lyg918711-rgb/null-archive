import * as T from '../level37-experience/three.module.min.js';

export const STORY=4.6, ROOF_FLOOR=5, LIFT_FRONT=40.45, LIFT_CX=43.4;
export const exitDoor={x:0,z:54},breakerPosition={x:34,z:15};
export const floorElevation=floor=>floor*STORY;
const {PI,sin,cos,abs,hypot}=Math,turn=PI/2;
const V=(...args)=>new T.Vector3(...args);
const stone=0xb5aca0,jade=0x29433f,wood=0x603329,gold=0xd2a567,iron=0x253134;
const roof=STORY*ROOF_FLOOR;

export function buildHotel(scene,camera,renderer){
  let seed=188;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const choose=a=>a[Math.floor(a.length*rand())];
  const radios=[],doors=[],barriers=[],fixtures=[],liftLandingDoors=[],liftCarDoors=[];
  scene.background=new T.Color(0x14243b);
  scene.fog=new T.FogExp2(0x23354a,.019);
  const sky=new T.HemisphereLight(0xb1caff,0x756254,1);
  const moon=new T.DirectionalLight(0xb5d3ff,1.18);
  moon.position.set(-12,30,16);scene.add(sky,moon);
  const std=(options={})=>new T.MeshStandardMaterial({roughness:.82,...options});
  const basic=options=>new T.MeshBasicMaterial({toneMapped:false,...options});
  function texture(w,h,paint){
    const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
    paint(canvas.getContext('2d'),w,h);
    const tex=new T.CanvasTexture(canvas);
    tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
    tex.wrapS=tex.wrapT=T.RepeatWrapping;
    return tex;
  }
  function weather(c,w,h,n=28){
    const im=c.getImageData(0,0,w,h);
    for(let i=0;i<im.data.length;i+=4){
      const d=(rand()-.5)*n;
      for(let j=0;j<3;j++)im.data[i+j]+=d;
    }
    c.putImageData(im,0,0);
  }
  const plaster=texture(512,512,(c,w,h)=>{
    c.fillStyle='#e0ddd4';c.fillRect(0,0,w,h);
    for(let i=0;i<1100;i++){
      c.fillStyle='rgba(50,41,29,.034)';
      c.fillRect(rand()*w,rand()*h,rand()*5,rand()*145);
    }
    weather(c,w,h,39);
  });
  const tile=texture(512,512,(c,w,h)=>{
    for(let i=0;i<8;i++)for(let j=0;j<8;j++){
      const x=i*64,y=j*64;
      c.fillStyle='#424440';c.fillRect(x,y,64,64);
      c.fillStyle=choose(['#92908c','#ada99e','#898e8b','#a29b8b','#8d918a']);
      c.fillRect(x+1,y+1,63,63);c.strokeStyle='#c4bfb0';c.strokeRect(x+2,y+2,61,61);
    }
    weather(c,w,h,44);
  });
  const carpet=texture(512,512,(c,w,h)=>{
    c.fillStyle='#581b25';c.fillRect(0,0,w,h);
    for(let i=0;i<5;i++){
      c.strokeStyle=['#cb9e5f','#233d3c','#c0844c','#522422','#ac874a'][i];
      c.lineWidth=4;
      for(const x of [12+i*8,500-i*8])c.strokeRect(x,-8,3,528);
    }
    for(let i=-1;i<5;i++)for(let j=0;j<4;j++){
      c.save();c.translate(112+96*j,128*i+(j%2)*64);c.scale(.72,1);c.rotate(PI/4);
      for(const size of [32,22,10]){
        c.strokeStyle=size===10?'#c5a870':'#965441';
        c.lineWidth=3;c.strokeRect(-size,-size,size*2,size*2);
      }
      c.restore();
    }
    weather(c,w,h,55);
  });
  const wallpaper=texture(512,512,(c,w,h)=>{
    c.fillStyle='#547068';c.fillRect(0,0,w,h);
    for(let x=0;x<=512;x+=64)for(let y=0;y<=512;y+=64){
      c.strokeStyle='#a79c75';c.lineWidth=1.25;
      for(const side of [-1,1]){
        c.beginPath();c.moveTo(x,y);c.bezierCurveTo(x+side*12,y+32,x+side*41,y+26,x,y+64);c.stroke();
        c.beginPath();c.ellipse(x+side*5,y+36,4,12,side*.43,0,PI*2);c.stroke();
      }
    }
    weather(c,w,h,19);
  });
  const glowMap=texture(128,128,c=>{
    const g=c.createRadialGradient(64,64,0,64,64,64);
    for(const [p,a] of [[0,.92],[.14,.41],[.45,.1],[1,0]])g.addColorStop(p,'rgba(255,255,255,'+a+')');
    c.fillStyle=g;c.fillRect(0,0,128,128);
  });
  const base=std({map:plaster,bumpMap:plaster,bumpScale:.038});
  const brass=std({metalness:.46,roughness:.34});
  const luminous=basic(),halo=basic({map:glowMap,transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide});
  const paving=std({map:tile,bumpMap:tile,bumpScale:.085,roughness:.44});
  const paper=std({map:wallpaper}),rug=std({map:carpet});
  const cube=new T.BoxGeometry(),panel=new T.PlaneGeometry(),cylinder=new T.CylinderGeometry(1,1,1,16);
  const globe=new T.SphereGeometry(1,16,12),ring=new T.TorusGeometry(1,.045,5,24);
  
  const groups=new Map(),transform=new T.Object3D(),rotation=new T.Quaternion();
  let wing=0,section='outside';
  // Wing coordinates are measured along each wall and out from the central court.
  function point(u,y,v){
    return wing===0?V(u,y,-v):wing===1?V(v,y,u):wing===2?V(-u,y,v):V(-v,y,-u);
  }
  function put(geo,mat,tint,u,y,v,w,h,d,rx=0,ry=0,rz=0){
    const key=[section,wing,geo.id,mat.id].join('/');
    if(!groups.has(key))groups.set(key,{section,geo,mat,items:[]});
    transform.position.copy(point(u,y,v));transform.scale.set(w,h,d);
    transform.rotation.set(rx,ry,rz,'YXZ');
    transform.quaternion.premultiply(rotation.setFromAxisAngle(V(0,1,0),-wing*turn));
    transform.updateMatrix();
    groups.get(key).items.push([transform.matrix.clone(),new T.Color(tint)]);
  }
  const box=(u,y,v,w,h,d,c,m=base)=>put(cube,m,c,u,y,v,w,h,d);
  const cyl=(u,y,v,r,h,c,m=brass)=>put(cylinder,m,c,u,y,v,r,h,r);
  function object(geo,mat,u,y,v,parent=scene){
    const m=new T.Mesh(geo,mat);m.position.copy(point(u,y,v));m.rotation.y=-wing*turn;parent.add(m);return m;
  }
  function block(u,v,w,d,floor=0){
    const p=point(u,0,v);
    barriers.push({x:p.x,z:p.z,w:(wing%2?d:w)/2+.26,d:(wing%2?w:d)/2+.26,floor});
  }
  function label(text,u,y,v,w,h,angle=0,bg='#142421',fg='#ffe2a0'){
    const map=texture(512,Math.max(80,Math.round(512*h/w)),(c,a,b)=>{
      c.fillStyle=bg;c.fillRect(0,0,a,b);c.strokeStyle=fg;c.lineWidth=3;c.strokeRect(7,7,a-14,b-14);
      c.font='bold '+Math.round(b*.53)+'px Georgia, "Microsoft YaHei", serif';
      c.textAlign='center';c.textBaseline='middle';c.fillStyle=fg;c.fillText(text,a/2,b*.52,a-45);
    });
    const m=object(new T.PlaneGeometry(w,h),basic({map}),u,y,v);m.rotation.y+=angle;
    return m;
  }
  function light(u,y,v,power=14,tint=0xffbc75,backup=.16){
    fixtures.push({pos:point(u,y,v),tint,power,backup});
  }
  function glow(u,y,v,size,tint=0xffae57){
    put(panel,halo,tint,u,y,v,size,size,1);
    put(panel,halo,tint,u,y,v,size,size,1,0,turn);
  }
  function lantern(u,y,v,scale=1){
    cyl(u,y,v,.15*scale,.54*scale,0xffd797,luminous);
    for(const side of [-1,1])cyl(u,y+side*.29*scale,v,.19*scale,.065*scale,iron);
    for(let i=0;i<4;i++)cyl(u+.15*scale*cos(i*turn),y,v+.15*scale*sin(i*turn),.014*scale,.6*scale,gold);
    glow(u,y,v,scale*2.55);
  }
  function slab(u,y,v,w,d,mat=paving,tint=0xffffff,repeat=5){
    const geo=new T.PlaneGeometry(w,d);
    const uv=geo.attributes.uv;
    for(let i=0;i<4;i++)uv.setXY(i,uv.getX(i)*w/repeat,uv.getY(i)*d/repeat);
    const m=object(geo,mat,u,y,v);m.rotateX(-turn);m.material.color.set(tint);return m;
  }

  // Recessed window bays with linen drapes, timber muntins and inset rooms.
  const glass=[];
  for(let floor=0;floor<5;floor++){
    glass.push(Array.from({length:5},(_,variant)=>{
      const map=texture(256,384,(c,w,h)=>{
        const g=c.createRadialGradient(137,164,0,137,164,240);
        g.addColorStop(0,'#ffe7af');g.addColorStop(1,'#b3612a');c.fillStyle=g;c.fillRect(0,0,w,h);
        for(const side of [0,1]){
          c.save();if(side){c.translate(w,0);c.scale(-1,1);}
          const width=rangeWidth(variant,side);
          for(let x=0;x<width;x+=2){
            c.fillStyle='rgba(49,19,13,'+(.42+.22*sin(x*.31))+')';
            c.fillRect(x,0,2,h);
          }
          c.restore();
        }
        c.fillStyle='#493127';c.fillRect(0,0,w,7);
        for(let i=0;i<3;i++)c.fillRect(rand()*w,345-rand()*35,15+rand()*55,80);
        weather(c,w,h,8);
      });
      const mat=new T.MeshBasicMaterial({map});
      const level={value:0};
      mat.userData.level=level;
      mat.onBeforeCompile=shader=>{
        shader.uniforms.power=level;
        shader.fragmentShader='uniform float power;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
          vec3 drape=diffuseColor.rgb;
          #include <color_fragment>
          diffuseColor.rgb=mix(diffuseColor.rgb*.55,drape*(.014+vColor.g*.95+step(.021,vColor.r)*.6),power);
        `);
      };
      return mat;
    }));
  }
  function rangeWidth(variant,side){return [24,62,99,116,47][(variant+side*2)%5];}
  const shade=basic({map:glowMap,transparent:true,depthWrite:false,opacity:.92});
  const facadeRadius=15.4,bay=facadeRadius*2/7;
  // Continuous weathering across the individual masonry sections.
  const stucco=texture(512,512,(c,w,h)=>{
    c.fillStyle='#b5aca5';c.fillRect(0,0,w,h);
    for(let i=0;i<450;i++){
      c.fillStyle='rgba(46,32,27,.045)';
      c.fillRect(rand()*w,rand()*h,1+rand()*5,rand()*86);
    }
    weather(c,w,h,66);
  });
  const daylight={value:0};
  const wall=std({map:stucco});
  wall.onBeforeCompile=s=>{
    s.uniforms.daylight=daylight;
    s.vertexShader='varying vec3 coord;\n'+s.vertexShader.replace('#include <project_vertex>',`
      #include <project_vertex>
      coord=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;
    `);
    s.fragmentShader='varying vec3 coord; uniform float daylight;\n'+s.fragmentShader.replace('#include <map_fragment>',`
      vec2 uv=vec2(coord.x+coord.z,coord.y)/8.;
      vec3 paint=texture2D(map,uv).rgb;
      float edge=15.4-min(abs(coord.x),abs(coord.z));
      float occlusion=.22+.78*smoothstep(-.4,5.,edge);
      float top=clamp(coord.y/23.,0.,1.);
      float light=(.42+.58*top)*(.42+.58*smoothstep(-15.,13.,coord.z-coord.x*.36));
      diffuseColor.rgb*=paint*occlusion*light*mix(vec3(1.1,.93,.78),vec3(1.65,1.01,1.12),daylight);
    `);
  };
  const signs=['北   N','东   E   /   LIFT','南   S','西   W'];
  const frame=0x282428;
  for(wing=0;wing<4;wing++){
    for(let f=0;f<5;f++){
      const y=f*STORY;
      for(let i=-3;i<=3;i++){
        const x=i*bay;
        if(!f&&!i){
          box(0,3.8,facadeRadius,bay,1.6,.38,0xffffff,wall);
          for(const s of [-1,1]){
            box(s*1.88,1.5,facadeRadius,.64,3,.38,0xffffff,wall);
            box(s*1.52,1.5,facadeRadius,.08,3,.44,frame);
            box(s*1.66,1.53,18.95,.22,3.06,7.12,0x6c625f);
          }
          box(0,3.08,18.9,3.24,.16,7.2,0x565050);
          label(signs[wing],0,3.32,facadeRadius-.21,1.48,.37,0,'#272327','#c8b9aa');
          continue;
        }
        // Recessed square openings, dark aluminium frames and shallow sills.
        for(const side of [-1,1]){
          box(x+side*1.72,y+2.3,facadeRadius,.96,4.6,.38,0xffffff,wall);
          box(x,y+2.3+side*1.69-.17,facadeRadius,2.48,1.22+side*.34,.38,0xffffff,wall);
          box(x+side*1.193,y+1.96,facadeRadius, .094,2.16,.26,frame);
          box(x,y+1.96+side*1.04,facadeRadius,2.31,.08,.28,frame);
        }
        box(x,y+.865,facadeRadius-.11,2.53,.06,.32,0x554f50);
        if(rand()<.18)box(x-.39,y+1.96,facadeRadius,.043,2,.16,frame);
        const warm=wing===0 ? f===3&&i===-2 : rand()<.035;
        const tint=warm?0xffecbf:choose([0x0c0b11,0x171524,0x181d2a,0x232131,0x100e16,0x2b2331,0x12101a,0x111019]);
        put(panel,glass[f][Math.floor(rand()*5)],tint,x,y+1.96,facadeRadius+.055,2.31,2.02,1);
        if(warm)put(panel,halo,0x804523,x,y+2.3,facadeRadius-.24,5,4.2,1);
      }
      // Enclosed viewing corridors behind the windows, joined to the lift.
      if(f){
        box(0,y-.13,18.95,wing%2?30.8:45,.26,7.1,0x665f59);
        if(wing===1){
          for(const s of [-1,1])box(12.78*s,y+2.3,22.5,19.44,4.6,.28,0xffffff,paper);
        }else box(0,y+2.3,22.5,45,4.6,.28,0xffffff,paper);
        for(const s of [-1,1])lantern(s*10,y+2.5,22.11,.72);
      }
    }
    for(const y of [22.42,22.78])box(0,y,facadeRadius-.25,30.8,.09,.18,0x585055);
    for(const s of [-1,1])box(s*8.5,.21,facadeRadius-.2,13.8,.42,.09,0x494142);
    box(0,23.49,18.9,38,.99,.38,0x87857e);
    box(0,24.03,18.9,38,.12,.57,stone);
  }
  wing=0;
  const soffit=std({map:plaster,color:0x51494d,emissiveMap:plaster,emissive:0xa47896});
  box(0,23.16,0,45,.32,45,0xffffff,soffit);
  const pavingMix=std({map:stucco,color:0x6f6460});
  slab(0,-.012,0,45,45,pavingMix,0x746b68,7);
  const earth=texture(512,512,(c,w,h)=>{
    c.fillStyle='#352f24';c.fillRect(0,0,w,h);
    for(let i=0;i<23000;i++){
      c.fillStyle=choose(['#26241a','#454125','#393523','#56483a']);
      c.fillRect(rand()*w,rand()*h,rand()*6,rand()*4);
    }
    weather(c,w,h,36);
  });
  const soil=std({map:earth,bumpMap:earth,bumpScale:.12});
  for(const sx of [-1,1])for(const sz of [-1,1]){
    const x=sx*8,z=sz*8;
    slab(x,.002,z,11.4,11.4,soil);
    for(const s of [-1,1]){
      box(x+s*5.74,.002,z,.08,.047,11.56,0x574e45);
      box(x,.002,z+s*5.74,11.4,.047,.08,0x574e45);
    }
  }
  for(let i=-7;i<=7;i++){
    box(0,-.007,i*2,4.52,.003,.024,0x3b3633);
    if(abs(i)>1)box(i*2,-.007,0,.024,.003,4.52,0x3b3633);
  }
  // Round the seams of the upholstery and add shallow quilt stitching.
  function cushion(w,h,d,r,quilt=false){
    const geo=new T.BoxGeometry(w,h,d,quilt?64:16,6,quilt?64:16);
    const a=geo.attributes.position,limit=V(w/2-r,h/2-r,d/2-r);
    const lower=limit.clone().negate(),p=V(),q=V();
    for(let i=0;i<a.count;i++){
      p.fromBufferAttribute(a,i);
      q.copy(p).clamp(lower,limit);
      p.sub(q).setLength(r).add(q);
      if(quilt&&p.y>0){
        p.y+=.034*abs(sin(PI*8*p.x/w)*sin(PI*8*p.z/d))+.009*sin(21*p.x+sin(8*p.z));
      }
      a.setXYZ(i,p.x,p.y,p.z);
    }
    geo.computeVertexNormals();return geo;
  }
  const pillow=cushion(.86,.34,1.17,.16),duvet=cushion(2.84,.23,2.8,.108,true);
  const mattress=cushion(3.82,.37,2.62,.105);
  const pleats=new T.CylinderGeometry(.23,.36,.48,64,1,true);
  const vertices=pleats.attributes.position;
  for(let i=0;i<vertices.count;i++){
    const r=(i%65)%2?.93:1;
    vertices.setXYZ(i,vertices.getX(i)*r,vertices.getY(i),vertices.getZ(i)*r);
  }
  pleats.computeVertexNormals();
  const linen=std({color:0xffdfac,emissive:0xcf792b,emissiveIntensity:.39,side:T.DoubleSide});
  // Corridors are built in local coordinates, with real side rooms off the lobby.
  for(wing=0;wing<4;wing++){
    section='corridor';
    const length=wing===1?18:33,end=22.5+length;
    slab(0,0,22.5+length/2,6.4,length);
    for(let k=0;k<length/3;k++)slab(0,.014,24+k*3,3,3,rug);
    box(0,4.04,22.5+length/2,6.8,.34,length,0x857660);
    if(wing!==1)box(0,2,end,6.6,4,.35,jade);
    for(const s of [-1,1]){
      box(s*2.65,1.94,22.59,1.03,3.88,.28,jade);
      for(let i=0;i<length/3;i++){
        const z=24+i*3;
        const open=i===2&&s===1&&wing!==1;
        if(!open){
          box(s*3.18,2.44,z,.18,2.98,3,0xffffff,paper);
          box(s*3.12,.57,z,.26,1.14,3,jade);
          for(const dy of [.1,1.12,3.69])box(s*3,dy,z,.12,.085,3.01,gold,brass);
        }
        if(i%2===0){
          for(const j of [-1,1]){
            box(s*3.04,1.41,z+j*.84,.3,2.82,.14,wood);
            box(s*2.87,1.41,z+j*.84,.04,2.82,.026,gold,brass);
          }
          box(s*3,2.79,z,.26,.16,1.86,wood);
          if(open){
            for(const j of [-1,1])box(3.15,1.91,z+j*1.17,.22,3.82,.66,jade);
            box(3.15,3.32,z,.22,1.13,1.68,jade);
          }else{
            box(s*2.98,1.35,z,.21,2.7,1.54,wood);
            for(const y of [.57,1.91]){
              box(s*2.858,y,z,.04,1.04,1.23,0x412620);
              box(s*2.83,y,z,.028,.96,1.16,wood);
            }
            box(s*2.79,1.1,z+.59,.09,.32,.1,gold,brass);
            put(globe,brass,gold,s*2.69,1.11,z+.59,.085,.085,.085);
            const p=point(s*2.8,0,z);doors.push({x:p.x,z:p.z});
          }
          label(String(101+wing*20+i+(s>0?1:0)),s*2.8,2.99,z,.51,.23,-s*turn);
        }else{
          lantern(s*2.75,2.25,z,.75);
          box(s*2.97,2.25,z,.14,.76,.36,iron);
        }
      }
    }
    for(let z=25;z<end;z+=6){
      box(0,3.78,z,6.25,.23,.3,wood);
      cyl(0,3.5,z,.035,.61,gold);cyl(0,3.18,z,.58,.1,gold);
      cyl(0,3.07,z,.49,.16,0xffcf94,luminous);
      light(0,2.97,z,23,0xffba7d,.49);
      glow(0,3,z,2.75);
    }
    if(wing===1)continue;
    slab(7,0,30,8,6);
    for(const s of [-1,1])box(7,1.96,30+3*s,8,4,.14,0xffffff,paper);
    box(11,1.95,30,.16,4,6,jade);
    box(7,4,30,8,.23,6,stone);
    box(8,.29,30,3.75,.56,2.56,wood);
    slab(7.5,.003,30,5.35,4.2,rug,0xffffff,5.35);
    put(mattress,base,0xe5d8bb,8,.72,30,1,1,1);
    put(duvet,base,0x934637,7.34,.98,30,1,1,1);
    put(pillow,base,0xe8c999,8.61,1.09,30,.42,.58,2.3);
    box(9.98,1,30,.16,2,2.84,wood);
    for(let i=-5;i<=5;i++)box(9.88,1.52,30+i*.24,.08,.87,.216,0x713d2d);
    box(9.88,1.99,30,.14,.04,2.88,gold,brass);
    box(10.83,2.87,30,.075,1.32,2.4,gold,brass);
    box(10.77,2.87,30,.06,1.24,2.32,jade);
    for(let i=0;i<3;i++)put(ring,brass,gold,10.71,2.87,30,.22+.14*i,.22+.14*i,.38,0,turn);
    for(const s of [-1,1]){
      put(pillow,base,0xfff3d3,9.26,1.11,30+.64*s,1,1,1,0,s*.04,.23);
      box(9.4,.42,30+s*2,.91,.83,.86,wood);
      for(const y of [.25,.6]){
        box(8.93,y,30+s*2,.05,.32,.78,0x87533a);
        put(globe,brass,gold,8.86,y,30+s*2,.055,.04,.04);
      }
      cyl(9.4,.87,30+s*2,.23,.07,gold);
      cyl(9.4,1.2,30+s*2,.047,.84,gold);
      put(pleats,linen,0xffffff,9.4,1.61,30+s*2,1,1,1);
      cyl(9.4,1.37,30+s*2,.36,.02,gold);
      cyl(9.4,1.85,30+s*2,.23,.02,gold);
      glow(9.4,1.61,30+s*2,2.5);
      light(8.9,2,30+s*2,18,0xffad63,.7);
    }
    for(let i=0;i<3;i++){
      box(4.7+i*1.04,1.5,32.79,1,1.3,.09,gold);
      box(4.7+i*1.04,1.5,32.72,.87,1.18,.08,[jade,0x624347,0x354253][i]);
    }
    put(panel,shade,0x000000,8,.006,30,8,5.6,1,-turn);
    block(8.15,30,4,2.8);
    for(const s of [-1,1])block(9.4,30+s*2,.9,.9);
  }

  // Bakelite radios with tuning dials, brass grilles and an illuminated scale.
  for(const [side,v,title,recording] of [
    [0,47,'北翼','……前台呼叫。现在是凌晨三点十七分。请找东翼和西翼的值班台。'],
    [1,34,'东翼','……电梯通往天台。主电闸就在楼顶，合闸后可以看清整座庭院。'],
    [3,47,'西翼','……向南走。听完三段广播，尽头那扇紧急出口就能打开。']
  ]){
    wing=side;
    const p=point(0,0,v);
    box(0,.94,v,2.12,.11,1,wood);
    for(const a of [-1,1])for(const b of [-1,1])box(a*.92,.47,v+b*.39,.09,.94,.09,wood);
    box(0,1.36,v,1.34,.71,.52,0x703424);
    box(0,1.38,v-.275,1.25,.6,.045,iron);
    for(let j=0;j<15;j++)box(-.56+j*.042,1.37,v-.32,.014,.49,.026,gold,brass);
    const screenMat=std({emissive:0xff7c28,emissiveIntensity:1.9,color:0xfcb67c});
    object(new T.BoxGeometry(.48,.13,.04),screenMat,.32,1.53,v-.31);
    for(let j=0;j<13;j++)box(.1+j*.036,1.55,v-.335,.006,j%3?.04:.085,.009,iron);
    for(const j of [.19,.46])put(cylinder,brass,gold,j,1.23,v-.34,.092,.085,.092,turn);
    put(cylinder,brass,iron,-.51,2.01,v,.014,.92,.014,0,0,.28);
    const glow=new T.PointLight(0xff8f41,1.75,3.8);glow.position.copy(point(0,1.66,v-.51));scene.add(glow);
    radios.push({x:p.x,z:p.z,heard:false,label:title,recording,screenMat,glow});
    put(panel,shade,0x000000,0,.017,v,4.6,2.5,1,-turn);
    block(0,v,2.15,1);
  }
  wing=2;
  for(const s of [-1,1]){
    box(s*.87,1.56,55.16,1.71,3.12,.22,0x3c564e);
    box(s*.87,1.21,55,1.57,.135,.16,gold,brass);
    box(s*.87,2.19,55,.56,.78,.09,0x172727);
  }
  const exitSign=object(new T.BoxGeometry(2.9,.63,.13),std({emissive:0x922318}),0,3.46,55.14);
  label('安 全 出 口   /   EXIT',0,3.46,55.05,2.4,.43);
  const exitLight=new T.PointLight(0x75ffb2,0,6);exitLight.position.copy(point(0,2.3,53.6));scene.add(exitLight);

  // Flat roof surrounding the open lightwell, with service plant and copper pipe runs.
  section='roof';
  for(wing=0;wing<4;wing++){
    slab(0,roof,37.5,wing%2?38:112,37);
    box(0,roof+.6,55.65,112,1.2,.51,stone);
    for(const s of [-1,1]){
      for(let k=0;k<3;k++){
        if(wing===1&&s===1&&k<2)continue; // Keep the switch approach clear.
        const u=s*(10+k*5),v=34;
        box(u,roof+.92,v,4.3,1.84,3,0x626f74);
        for(let j=0;j<13;j++)box(u,roof+.25+j*.11,v-1.53,3.9,.044,.17,iron);
        for(const a of [-1,1]){
          cyl(u+a,roof+1.9,v,.83,.13,iron);
          for(let j=0;j<9;j++)put(cube,brass,0x535962,u+a,roof+1.98,v,1.58,.035,.042,0,j*PI/9);
        }
        block(u,v,4.3,3,5);
      }
      if(wing!==1||s<0)for(let j=0;j<3;j++)put(cylinder,brass,0x88613d,s*15,roof+.28,36+j*.42,.15,16,.15,0,0,turn);
    }
    for(let k=0;k<15;k++){
      const u=k*10-70,h=10+rand()*37,v=72+rand()*20;
      box(u,h/2,v,8+rand()*7,h,12,0x16202b);
      for(let j=0;j<28;j++)box(u+rand()*6-3,rand()*(h-2)+1,v-6.04,.82,1.07,.1,choose([0x96723b,0x516167]),luminous);
    }
  }
  wing=0;
  const bx=breakerPosition.x,bz=-breakerPosition.z;
  box(bx,roof+1.26,bz,1.7,2.5,.81,0x536165);
  box(bx,roof+.1,bz,1.91,.2,1.04,iron);
  box(bx,roof+2.57,bz,1.94,.12,1.03,iron);
  box(bx,roof+1.24,bz+.42,.79,.88,.07,iron);
  for(const s of [-1,1]){
    box(bx+s*.79,roof+1.33,bz+.42,.04,2.33,.05,gold,brass);
    for(let i=0;i<6;i++)box(bx+s*.39,roof+.34+i*.061,bz+.42,.52,.032,.07,iron);
    put(cylinder,brass,iron,bx+s*.5,roof+1.76,bz+.42,.16,.05,.16,turn);
  }
  block(bx,bz,1.7,.81,5);
  const breakerIndicatorMat=std({color:0x902a16,emissive:0xcb3514});
  const breakerLever=object(new T.BoxGeometry(.16,.66,.22),std({color:gold}),bx,roof+1.23,bz+.53);
  const breakerGlow=new T.PointLight(0xff4030,5,6);
  breakerGlow.position.set(bx,roof+2,breakerPosition.z-1);scene.add(breakerGlow);
  for(const s of [-1,1]){
    object(new T.BoxGeometry(.17,.18,.11),breakerIndicatorMat,bx+s*.5,roof+1.76,bz+.45);
    box(bx+s*.6,roof+1,bz+.43,.07,1.03,.12,iron);
  }
  label('主 电 闸',bx,roof+2.18,bz+.43,1.27,.36,PI);
  label('POWER    ↗',35,roof+1.62,-3.8,2.15,.51,PI);
  box(35,roof+.82,-3.86,.08,1.64,.07,iron);
  // East lift. The car is parented separately from the stationary landings.
  wing=1;section='lift';
  const liftCar=new T.Group();scene.add(liftCar);
  function carPart(u,y,v,w,h,d,c){
    const m=object(new T.BoxGeometry(w,h,d),std({color:c}),u,y,v,liftCar);
    return m;
  }
  carPart(0,.006,LIFT_CX,5.69,.06,5.83,iron);
  carPart(0,3.55,LIFT_CX,5.69,.13,5.86,0x998869);
  carPart(0,1.76,46.16,5.7,3.52,.15,wood);
  for(const s of [-1,1]){
    carPart(s*2.78,1.76,LIFT_CX,.14,3.5,5.55,wood);
    carPart(s*2.64,1.1,LIFT_CX,.1,.08,5,gold);
    for(let i=0;i<8;i++)carPart(s*2.68,1.75,41+i*.69,.06,3.43,.043,gold);
    liftCarDoors.push(carPart(s*1.38,1.75,LIFT_FRONT+.16,2.76,3.5,.1,0x807662));
  }
  const liftLamp=new T.PointLight(0xffd6a3,25,8);
  liftLamp.position.set(LIFT_CX,3.13,0);liftCar.add(liftLamp);
  object(new T.BoxGeometry(2.2,.06,3),luminous,0,3.45,LIFT_CX,liftCar);
  for(let f=0;f<=5;f++){
    const y=f*STORY;
    const panels=[];
    for(const s of [-1,1]){
      panels.push(object(new T.BoxGeometry(2.88,3.58,.16),brass,s*1.44,y+1.79,LIFT_FRONT));
      box(s*2.98,y+2.05,43.5,.3,4.1,6.6,jade);
      box(s*2.89,y+1.79,LIFT_FRONT-.13,.25,3.58,.42,gold,brass);
      if(f>0&&f<5)box(s*3.15,y+2.2,31.4,.23,4.4,17.8,0xffffff,paper);
    }
    liftLandingDoors.push(panels);
    box(0,y+3.91,LIFT_FRONT,6.24,.72,.43,jade);
    box(0,y+2,46.74,6.23,4,.34,jade);
    label(f===5?'天 台  /  ROOF':'LIFT   ·   0'+(f+1),0,y+3.84,LIFT_FRONT-.24,2.3,.42);
    if(f>0&&f<5){
      box(0,y-.15,34.5,6.4,.29,24,stone);
      box(0,y+4.37,31.5,6.45,.22,18,stone);
      for(let z=25;z<40;z+=5){
        box(0,y+4.16,z,1.48,.13,.47,0xffcd8b,luminous);
        light(0,y+3.72,z,16,0xffbf88,.48);
      }
    }
  }
  box(0,roof+4.22,43.5,6.38,.35,6.66,stone);
  const pieces=[];
  for(const batch of groups.values()){
    const group=new T.InstancedMesh(batch.geo,batch.mat,batch.items.length);
    batch.items.forEach(([m,c],i)=>{group.setMatrixAt(i,m);group.setColorAt(i,c);});
    group.computeBoundingSphere();scene.add(group);
    pieces.push({mesh:group,section:batch.section});
  }
  groups.clear();

  function walkable(x,z,floor){
    const a=abs(x),b=abs(z),radius=Math.max(a,b);
    const lift=x>=39.9&&x<45.7&&b<2.42;
    let valid=lift;
    if(floor===5){
      valid ||= radius>19.52&&radius<55.1&&!(x>40&&x<47.2&&b<3.4);
    }else{
      valid ||= floor===0 ? radius<14.88||radius<22&&Math.min(a,b)<1.24 : radius<21.85&&radius>15.71;
      valid ||= x>=21.8&&x<=40.3&&b<(x<23?1.77:2.62);
      if(floor===0){
        for(const [u,v] of [[x,-z],[-x,z],[-z,-x]]){
          valid ||= v>=21.8&&v<54.78&&abs(u)<(v<23?1.75:2.54);
          valid ||= (u>=2.45&&u<3.62&&abs(v-30)<.58)||(u>=3.55&&u<10.64&&abs(v-30)<2.6);
        }
      }
    }
    if(!valid)return false;
    return !barriers.some(o=>o.floor===floor&&abs(x-o.x)<o.w&&abs(z-o.z)<o.d);
  }
  // Camera-centred sky shared by the direct and reflected views.
  const dome=new T.Mesh(new T.SphereGeometry(165,48,32),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,
    vertexShader:`
      varying vec3 ray;
      void main(){
        ray=position;
        gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
      }`,
    fragmentShader:`
      varying vec3 ray;
      void main(){
        vec3 d=normalize(ray);
        vec3 sky=mix(vec3(.063,.105,.16),vec3(.002,.005,.019),smoothstep(-.2,.92,d.y));
        float r=distance(d,normalize(vec3(-.28,.99,-1.)));
        vec2 uv=d.xz/(.35+max(d.y,0.))*215.;
        float seed=fract(sin(dot(floor(uv),vec2(91.8,12.3)))*4375.6);
        float stars=step(.989,seed)*(1.-smoothstep(.02,.24,length(fract(uv)-.5)));
        sky+=vec3(.6,.8,1.)*(stars*.32+exp(-r*13.)*.27+(1.-smoothstep(.041,.043,r))*1.9);
        gl_FragColor=vec4(sky,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  }));
  dome.frustumCulled=false;scene.add(dome);
  const localLights=Array.from({length:5},()=>{
    const l=new T.PointLight(0xffc67d,12,10);scene.add(l);return l;
  });
  const courtFog=new T.Color(),litFog=new T.Color(0x4f425d);
  function render(power){
    const pos=camera.position;
    daylight.value=power;
    const courtMix=(1-T.MathUtils.smoothstep(pos.y,roof-.3,roof+1))*
      (1-T.MathUtils.smoothstep(Math.max(abs(pos.x),abs(pos.z)),16,22));
    sky.intensity=T.MathUtils.lerp(.94+power*.62,.94+power*.52,courtMix);
    moon.intensity=T.MathUtils.lerp(1.18,.66+power*.6,courtMix);
    soffit.emissiveIntensity=.045+power*.74;
    scene.fog.color.setHex(0x23354a).lerp(courtFog.setHex(0x141116).lerp(litFog,power),courtMix);
    for(let f=0;f<glass.length;f++){
      const fade=T.MathUtils.smoothstep(power,f*.14,f*.14+.38);
      for(const mat of glass[f])mat.userData.level.value=fade;
    }
    for(const light of fixtures)light.dist=pos.distanceToSquared(light.pos);
    fixtures.sort((a,b)=>a.dist-b.dist);
    localLights.forEach((l,i)=>{
      const source=fixtures[i];
      l.position.copy(source.pos);l.color.set(source.tint);
      l.intensity=source.power*T.MathUtils.lerp(source.backup,1,power)*(1-T.MathUtils.smoothstep(source.dist,36,115));
    });
    for(const {mesh,section} of pieces){
      if(section==='roof')mesh.visible=pos.y>17;
      if(section==='corridor')mesh.visible=pos.y<5;
    }
    renderer.render(scene,camera);
  }
  return {walkable,render,doors,radioRecords:radios,exitSign,exitLight,liftCar,liftCarDoors,liftLandingDoors,
    breakerIndicatorMat,breakerLever,breakerGlow};
}






