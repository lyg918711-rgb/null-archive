import * as T from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { joint, sculpt } from '../../public/assets/figure.js';

function polishedFloor(scene) {
  const compact=matchMedia('(pointer: coarse)').matches;
  const mirror=new Reflector(new T.PlaneGeometry(26,132),{
    textureWidth:compact?256:512,textureHeight:compact?160:320,multisample:0,
    clipBias:.001,color:0x808080
  });
  mirror.rotation.x=-Math.PI/2;
  mirror.position.y=.004;
  mirror.material.transparent=true;
  mirror.material.depthWrite=false;
  mirror.material.fragmentShader=mirror.material.fragmentShader.replace(
    '#include <colorspace_fragment>',
    '#include <colorspace_fragment>\n gl_FragColor.a=.26;'
  );
  const renderMirror=mirror.onBeforeRender;
  const previous=new T.Matrix4();
  let last=-Infinity;
  mirror.onBeforeRender=function(renderer,world,camera){
    const now=performance.now();
    if(now-last<1000/(compact?15:30) || (previous.equals(camera.matrixWorld)&&now-last<200))return;
    previous.copy(camera.matrixWorld);
    last=now;
    renderMirror.call(mirror,renderer,world,camera);
  };
  scene.add(mirror);
}

export function build({scene,camera,light,floor,box,lit,tube,orb,shape,block,sign,pool,glow,pick,r,dust,animations}) {
  light(0xd7c8c1,.021,0xfffafa,0xf3b5b0,1.74,0xfff6e5,1.32);
  polishedFloor(scene);
  const pink=0xd28987,cream=0xffedda,rail=0x407272,peach=0xe9bba4;
  const display={closed:false};
  // Porcelain display figures on the upper gallery turn toward passers-by after closing.
  const clay=new T.MeshStandardMaterial({vertexColors:true,roughness:.32});
  const oval=new T.SphereGeometry(1,20,14);
  const profile=points=>new T.LatheGeometry(points.map(p=>new T.Vector2(...p)),28);
  const cut=[[.253,.77],[.236,.919],[.213,1.02],[.19,1.135],[.235,1.326],
    [.223,1.398],[.107,1.467],[.08,1.495]];
  const coat=profile([[0,.77],...cut,[0,1.495]]);
  // Follow both sides of the elliptical coat instead of burying flat trim in the cloth.
  function tailor(rows,seam){
    const xyz=[],faces=[];
    for(const s of [-1,1]){
      for(const [y,inner,outer] of rows){
        const i=cut.findIndex(p=>p[1]>=y);
        const r=T.MathUtils.mapLinear(y,cut[i-1][1],cut[i][1],cut[i-1][0],cut[i][0]);
        for(let j=0;j<=6;j++){
          const x=s*T.MathUtils.lerp(inner,outer,j/6),k=xyz.length/3;
          xyz.push(x,y,.66*Math.sqrt(r*r-x*x)+seam);
          if(j&&y!==rows[0][0]){
            if(s>0)faces.push(k-8,k-7,k-1,k-1,k-7,k);
            else faces.push(k-8,k-1,k-7,k-1,k,k-7);
          }
        }
      }
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
    geo.setIndex(faces);geo.computeVertexNormals();
    return geo;
  }
  const lapels=tailor([[1.267,.005,.013],[1.326,.018,.066],[1.386,.037,.125],
    [1.398,.038,.093],[1.407,.037,.128],[1.46,.004,.072]],.006);
  const pockets=tailor([[.859,.056,.124],[.884,.032,.148],[.919,.032,.148]],.004);
  const piping=tailor([[.909,.032,.148],[.919,.032,.148]],.006);
  const leg=profile([[0,.065],[.043,.085],[.047,.17],[.069,.333],[.063,.441],[.059,.49],
    [.066,.526],[.079,.62],[.098,.78],[.097,.837],[0,.89]]);
  const belt=new T.CylinderGeometry(.196,.207,.055,24);
  const brass=0xc3924f;
  for(const [x,z] of [[11.5,-4.75],[11.52,-11.55],[-11.4,-6],[-11.4,-7.3]]){
    const side=Math.sign(x),base=4.66;
    const fabric=z< -7?0x314751:0x783143;
    tube(x,4.58,z,.91,.16,rail);
    tube(x,4.65,z,.88,.04,cream);
    tube(x,4.628,z,.923,.016,brass);
    block(x,z,.76,.76,4);
    shape(coat,x,base,z,.66,1,1,fabric);
    shape(belt,x,base+1.096,z,.676,1,1,0x21191e);
    box(x-side*.14,base+1.095,z,.015,.044,.069,brass);
    tube(x,base+1.5,z,.127,.181,cream);
    tube(x,base+1.482,z,.184,.04,brass);
    for(let i=0;i<4;i++)orb(x-side*(.148-i*.006),base+1.302-i*.05,z,.025,.025,.025,brass);
    const facing=-side*Math.PI/2;
    shape(lapels,x,base,z,1,1,1,fabric===0x314751?0xa5baba:0xe4ba97,facing);
    shape(pockets,x,base,z,1,1,1,0x251b28,facing);
    shape(piping,x,base,z,1,1,1,brass,facing);
    for(const s of [-1,1]){
      shape(oval,x,base+1.34,z+s*.208,.098,.089,.086,fabric);
      shape(oval,x,base+1.215,z+s*.231,.086,.211,.073,fabric,0,0,-s*.13);
      shape(oval,x-side*.051,base+.956,z+s*.254,.072,.192,.063,fabric,0,-side*.32);
      shape(oval,x-side*.099,base+.821,z+s*.254,.061,.039,.061,brass,0,-side*.32);
      shape(oval,x-side*.115,base+.759,z+s*.254,.045,.084,.037,cream,0,-side*.24);
      shape(oval,x-side*.148,base+.758,z+s*.222,.018,.046,.02,cream,0,-side*.32);
      for(let k=0;k<4;k++)shape(oval,x-side*(.109+.016*k),base+.69,z+s*.254,.011,.052,.014,cream,0,-side*.18);
      shape(leg,x,base,z+s*.106,1,1,1,cream);
      tube(x,base+.481,z+s*.106,.132,.012,brass);
      shape(oval,x-side*.066,base+.485,z+s*.106,.017,.037,.031,0xa16c45);
      shape(oval,x-side*.055,base+.05,z+s*.106,.137,.053,.06,0x271924);
      tube(x,base+.141,z+s*.106,.098,.018,brass);
    }
    const head=joint(scene,'porcelain-mask',x,base+1.58,z);
    const art=sculpt(clay);
    art.loft(head,cream,[[-.072,.02,.036,.057],[-.052,.059,.079,.041],[-.011,.091,.106,.018],
      [.073,.119,.134],[.152,.106,.119],[.188,.069,.09],[.21,.004,.004]],32);
    art.ball(head,0xf1d3bc,0,.031,.125,.014,.033,.018,-.21);
    art.ball(head,0x94424a,0,-.014,.128,.031,.007,.005);
    const gaze=joint(head,'glass-eyes',0,.062,0);
    for(const s of [-1,1]){
      art.ball(gaze,0x2b1320,.049*s,0,.126,.024,.012,.01,0,s*.413);
      art.ball(gaze,0xffebcd,.047*s,.002,.135,.004);
      art.cord(head,0x744b38,.0035,[[s*.021,.067,.136],[s*.05,.065,.129],[s*.077,.07,.108],[s*.087,.08,.093]],9,.001);
      art.cord(head,0xb68764,.0018,[[s*.101,.128,.044],[s*.109,.063,.058],[s*.096,.017,.053],[s*.051,-.054,.079]],10);
      art.ball(head,brass,s*.115,.055,.006,.012,.029,.024);
      art.ball(head,cream,s*.123,.012,.013,.011,.017,.012);
    }
    const hat=joint(head,'cloche',0,.152,0);
    hat.rotation.z=side*.165;
    art.loft(hat,fabric,[[0,.153,.174],[.012,.164,.184],[.023,.134,.152],[.094,.118,.13],[.134,.065,.081],[.139,.002]],32);
    art.ring(hat,brass,0,.045,0,.135,.006,Math.PI/2,0,0,1.104);
    for(let i=0;i<7;i++){
      const a=i*2*Math.PI/7;
      art.ball(hat,0xffe4b9,.101*side+.016*Math.cos(a),.046+.016*Math.sin(a),.115,.012,.011,.01);
    }
    art.ball(hat,brass,.101*side,.046,.124,.011);
    art.finish();
    const yaw=-side*Math.PI/2;
    head.rotation.y=yaw;
    animations.push((t,dt)=>{
      const dx=camera.position.x-x,dz=camera.position.z-z;
      const angle=Math.atan2(dx,dz)-yaw;
      const target=display.closed&&Math.hypot(dx,dz)<8
        ? yaw+T.MathUtils.clamp(Math.atan2(Math.sin(angle),Math.cos(angle)),-1.27,1.27):yaw;
      head.rotation.y=T.MathUtils.damp(head.rotation.y,target,4,dt);
      gaze.scale.y=T.MathUtils.damp(gaze.scale.y,display.closed?1:.04,5,dt);
      head.rotation.x=display.closed?Math.atan2(base+1.64-camera.position.y,Math.max(1,Math.hypot(dx,dz))):0;
      head.rotation.z=display.closed?side*.187:0;
    });
  }
  floor(30,140,'#e9d4c2',4,(c,w)=>{
    for(let i=0;i<4;i++)for(let j=0;j<4;j++) {
      c.strokeStyle='#b9aa9f';c.strokeRect(i*128,j*128,128,128);
      c.fillStyle='#c58181';c.fillRect(i*128-9,j*128-9,18,18);
    }
  });
  for(const s of [-1,1]){
    for(const x of [3.55,10.9])box(x*s,.006,0,.19,.01,136,pink);
    box(10.5*s,4.32,0,5,.36,136,cream);
    box(10.5*s,9,0,6.6,.38,136,cream);
    box(13*s,4.5,0,.3,9,136,peach);
    box(s*8,4.28,0,.12,.22,136,pink);
    lit(s*3.65,10.21,0,7.9,.1,136,0xafe1eb,0,-s*.29);
    for(let i=1;i<4;i++)box(s*i*1.82,11.15-i*.54,0,.084,.16,136,cream);
    for(let z=-54;z<=54;z+=6){
      box(s*6.18,9.16,z,2.88,.11,.12,cream,0,-s*.67);
      box(s*5.06,9.15,z,.106,1.77,.13,cream);
      box(s*6.23,8.32,z,2.54,.12,.12,cream);
    }
    for(let z=-60;z<=60;z+=3){
      box(3.65*s,10.12,z,7.9,.2,.16,cream,0,-s*.29);
      box(s*7.26,8.85,z,.32,.62,.22,cream);
      if(z%6===0){
        tube(s*9.1,4.5,z,.73,9,cream);block(s*9.1,z,.8,.8);
        for(const y of [.2,3.92,4.78,8.47])tube(s*9.1,y,z,1.05,.29,pink);
      }
    }
    for(let z=-60;z<=60;z+=8)for(const y of [0,4.5]){
      const c=pick(['#915675','#2a7377','#c76f66','#4b6579']);
      box(12.76*s,y+1.6,z,.12,3.2,7.9,0x354550);
      for(let i=0;i<24;i++)box(12.64*s,y+.07+i*.125,z,.12,.083,7.5,0xa3aaa6);
      // Leave the seam between these shutters clear for the staff door.
      if(!(s===1&&y===4.5&&z===-12))box(12.47*s,y+1.6,z+3.87,.6,3.3,.43,pink);
      sign(12.45*s,y+3.54,z,7.52,.89,pick(['SUN MART','SODA CLUB','WAVE  33','CANDY','TROPIC','ORBIT','VIDEO'] ),c,'#fff1cd',-s*Math.PI/2);
      for(const side of [-1,1]){
        box(12.51*s,y+1.5,z+side*3.56,.21,3,.12,rail);
        box(12.46*s,y+.18,z+side*.16,.12,.25,.22,0x526671);
      }
      lit(12.39*s,y+3.06,z,.11,.048,7.5,0xffecbb);
      lit(10.61*s,y+4.06,z,.28,.055,4.9,0xfff5c2);
    }
    // Paired inclined conveyors and landings.
    for(let bay=-1;bay<=1;bay++){
      const base=bay*48;
      for(const side of [-1,1]){
        const x=6*s+side*1.32;
        box(x,2.56,base+3,.16,1.15,11.02,rail,0,0,.423);
        box(x,3.24,base+3,.19,.13,11.03,0x243940,0,0,.423);
        for(const y of [2.16,3.06])lit(x,y,base+3,.18,.034,10.93,0x98e7dd,0,0,.423);
        box(x,.63,base+8,.25,1.26,.55,rail);
        box(x,1.26,base+8,.26,.12,.58,0x243940);
        lit(x,.82,base+8.285,.113,.113,.02,0x67ffcc);
        block(x,base+3,.16,10);
      }
      box(s*6,.027,base+8.6,2.5,.031,1.2,0x878980);
      for(let i=-7;i<=7;i++)box(6*s+i*.156,.048,base+8.6,.023,.015,1.17,rail);
      for(let j=0;j<40;j++){
        const z=base+7.875-j*.25;
        box(6*s,j*.1125,z,2.54,.22,.26,0x575866);
        box(6*s,j*.1125+.116,z+.09,2.49,.016,.044,0xf1bd58);
      }
      box(s*5.98,4.35,base-3.5,4.05,.3,3,cream);
      for(const z of [-5,-2]){
        const width=z===-5?4: .72;
        box(s*(4+width/2),5.43,base+z,width,.09,.1,rail);
        for(let j=0;j<=width;j+=.65)box(s*(4+j),4.96,base+z,.045,.95,.05,rail);
      }
      box(4*s,5.43,base-3.5,.08,.08,3,rail);
      for(let i=-24;i<24;i++){
        if(i>=-5&&i< -2)continue;
        box(8*s,5.43,base+i+.5,.08,.085,1.01,rail);
        box(8*s,4.95,base+i,.05,.95,.05,rail);
      }
      for(const z of [base+14,base-12,base-21]){
        const x=s*4.4;
        tube(x,.48,z,1.69,.96,peach);tube(x,.92,z,1.81,.14,cream);
        tube(x,2.35,z,.24,3.1,0x865335);block(x,z,1.65,1.65);
        for(let i=0;i<10;i++)tube(x,1.15+i*.266,z,.27,.054,0x62432f);
        for(let i=0;i<15;i++){
          const a=i*2.4, rise=.48+.61*r(), color=pick([0x428465,0x347452,0x5b995f]);
          for(let j=0;j<7;j++){
            const u=(j+.5)/7,dist=u*1.68;
            box(x+Math.sin(a)*dist,3.8+rise*u-1.38*u*u,z+Math.cos(a)*dist,
              .06+.32*Math.sin(Math.PI*u),.052,.35,color,a,0,Math.atan((2.76*u-rise)/1.68));
          }
        }
        pool(x,.02,z,5,5,0,.44);
      }
    }
  }
  for(const base of [-48,0,48]){
    for(const [y,w,h,c] of [[.16,6,.32,peach],[.41,5.55,.22,cream],[.54,5.1,.05,0x62b7bb],[1.2,.68,1.56,pink],[1.75,2.68,.29,cream],[1.92,2.38,.08,0x76d9da],[2.34,.39,.86,pink],[2.75,1.42,.19,cream]]) tube(0,y,base,w,h,c);
    block(0,base,5.55,5.55);
    pool(0,.014,base,10,10,0,.64);
    for(let i=0;i<72;i++){
      const a=i*Math.PI/36;
      box(2.89*Math.sin(a),.33,base+2.89*Math.cos(a),.235,.05,.22,i%3?cream:rail,a);
    }
    for(const side of [-1,1]){
      const x=side*3.38;
      box(x,5.94,base-1,1.58,3.31,.063,side===1?rail:pink);
      sign(x,6.13,base-.957,1.42,1.48,side===1?'33':'% ',side===1?'#356861':'#ae525e','#ffedc9');
      tube(x,8.89,base-1,.039,2.76,rail);
      for(let i=0;i<4;i++)box(x,4.53+i*.144,base-.951,1.56,.055,.014,cream);
    }
    for(let i=0;i<24;i++){
      const a=i*Math.PI/12;
      lit(1.27*Math.cos(a),1.09,base+1.27*Math.sin(a),.034,1.09,.034,0x9cdae5);
    }
    sign(0,6.65,base-7,6.6,1.27,'◇  GALLERIA  33  ◇','#bc7378','#ffffdc');
    for(const x of [-2.86,2.86])tube(x,8.75,base-7,.036,4.21,rail);
    for(let i=0;i<9;i++)pool(0,.023,base-21+i*5,17,4.5,0xffe9c8,.32);
  }
  const drops=new T.BufferGeometry(),p=new Float32Array(600);
  drops.setAttribute('position',new T.BufferAttribute(p,3));
  const water=new T.Points(drops,new T.PointsMaterial({color:0xf5ffff,size:.069}));
  water.frustumCulled=false;scene.add(water);
  animations.push(t=>{
    for(let i=0;i<200;i++){
      const f=(i*.313+t*.66)%1;
      p[i*3]=Math.sin(i*2.4)*f*1.04;p[i*3+1]=2.8+4*f-4.93*f*f;p[i*3+2]=Math.cos(i*2.4)*f*1.04;
    }
    drops.attributes.position.needsUpdate=true;
  });
  dust(1000,18,9,52,0xffffdc,.027,.21);
  return {display,water,bounds:[12.18,24],wrap:[false,true],start:[.32,12,0,.12],
    height(x,z,prev){
      const a=Math.abs(x);
      if(a>4.78&&a<7.22&&z>=-2&&z<=8)return (8-z)*.45;
      if(prev>4.17)return a>=8.21||a>=4.24&&z>=-4.76&&z<=-2 ? 4.5 : Infinity;
      if(a>4.6&&a<7.4&&z<=-2&&z> -2.4)return Infinity;
      return 0;
    }};
}
