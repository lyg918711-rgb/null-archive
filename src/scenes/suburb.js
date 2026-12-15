import * as T from 'three';
import { joint, sculpt } from '../../public/assets/figure.js';

export function build({scene,camera,r,pick,box,solid,lit,tube,orb,block,sign,pool,glow,floor,light,sky,dust,animations}) {
  light(0x203650,.034,0x94b9ff,0x655e75,1.1,0xb9d6ff,.64);
  sky('#04091d','#344869');
  floor(190,200,'#233e37',4);
  const asphalt='#343c4b', trim=0xabb5ba;
  for(const x of [-36,0,36]){
    const road=floor(8,190,asphalt,5,(c,w)=>{
      c.strokeStyle='#15192366';c.lineWidth=1.2;
      for(let i=0;i<6;i++){
        c.beginPath();
        for(let j=0;j<16;j++)c.lineTo(i*82+Math.sin(j*13.7+i)*6+j*3,80*i+Math.cos(i+j)*6+j*4);
        c.stroke();
      }
    },.02,x);
    road.material.bumpMap=road.material.map;
    road.material.bumpScale=.035;
    for(const s of [-1,1]){
      for(let j=-6;j<=6;j++){
        const z=j*12;
        if(j%4===0)continue;
        const h=3.1+(r()>.65?2.5:0),cx=x+s*12;
        const siding=pick([0x879299,0x94776c,0x557583,0xada884]);
        solid(cx,h/2,z,8,h,8.6,siding);
        for(let k=.2;k<h;k+=.28)box(cx-s*4.02,k,z,.05,.028,8.58,0x434651);
        for(const side of [-1,1]){
          box(cx,h+.98,z+side*2.26,8.86,.19,5.1,0x202736,0,0,side*.406);
          box(cx-s*4.35,h+.925,z+side*2.26,.14,.21,5.1,trim,0,0,side*.406);
          if(side===1)for(let k=0;k<15;k++)box(cx,h+k*.124,z,8.1,.142,8.58-k*.572,0x556273);
          for(let y=1.62;y<h;y+=2.5) {
            const wz=z+side*2.45,wx=cx-s*4.09;
            box(wx,y,wz,.15,1.6,1.86,trim);
            const on=r()>.59 || (Math.abs(j)===1&&s===-1&&y<2);
            lit(wx-s*.09,y,wz,.04,1.4,1.66,on?pick([0xffcb7e,0xffe5ad,0x84b9cc]):0x0b1524);
            box(wx-s*.12,y,wz,.03,.06,1.65,0x34353b);
            box(wx-s*.12,y,wz,.03,1.44,.06,0x34353b);
            box(wx-s*.13,y-.81,wz,.32,.09,2,trim);
            for(const edge of [-1,1]){
              box(wx-s*.035,y,wz+edge*1.08,.09,1.56,.31,0x243341);
              for(let k=0;k<8;k++)box(wx-s*.09,y-.64+k*.18,wz+edge*1.08,.042,.038,.29,0x475268);
            }
            if(on)for(let k=0;k<5;k++)box(wx-s*.13,y+.63-k*.092,wz,.04,.032,1.68,0x685340);
            if(on && x===0)glow(wx-s*.17,y,wz,3,0xff9c50,.32);
          }
        }
        box(cx+1,h+1.8,z-2,.7,2.5,.8,0x663b37);
        box(cx-s*4.06,1.16,z,.18,2.32,1.18,0x432e2a);
        lit(cx-s*4.2,2.48,z,.14,.18,.3,0xffd593);
        box(x+s*7,.12,z,2,.24,2.8,0x757576);
        box(x+s*7,2.73,z,2.5,.17,3.1,0x273044);
        for(const side of [-1,1]){
          box(x+s*7,1,z+side*1.22,1.84,.085,.1,trim);
          for(let k=0;k<7;k++)box(x+s*(6.25+k*.26),.59,z+side*1.22,.053,.75,.053,trim);
        }
        if(x===0){
          glow(s*7.48,2.35,z,2.5,0xffb058,.47);
          pool(s*6.75,.25,z,3.9,2.65,0xffb064,.72);
        }
        for(const t of [-1,1])tube(x+s*6.16,1.38,z+t*1.25,.11,2.7,trim);
        block(x+s*7,z,2,2.8);
        tube(x+s*4.12,.55,z+2,.09,1.1,0x604531);
        box(x+s*4.12,1.11,z+2,.66,.31,.34,0x334359);
        box(x+s*4,1.31,z+2.18,.19,.22,.035,0xc52e29);
        if(x===0)sign(x+s*4.12,1.12,z+2.175,.48,.15,String(140+j*2+s/2+.5),'#132335','#f3d7a5');
        for(let k=0;k<6;k++)orb(x+s*(6+r()),.55,z+pick([-1,1])*(2+r()*2),1.4,1.1,1.5,0x234234);
        const tx=x+s*6.5,tz=z-4.95;
        for(let k=0;k<15;k++){
          const a=k*2.4;
          orb(tx+1.8*Math.cos(a),4.4+Math.sin(k*6.1),tz+1.72*Math.sin(a),1.63,1.5,1.45,0x18352d);
        }
        tube(tx,2.3,tz,.39,4.6,0x291e20);block(tx,tz,.42,.42);
        for(let k=0;k<8;k++)orb(tx+r()*3-1.5,4+r()*3,tz+r()*2-1,3.3,3.9,3.5,pick([0x17362e,0x14292b,0x1f363a]));
        box(x+s*4.98,.035,z,1.85,.07,11.97,0x777a80);
        box(x+s*4,.06,z,.13,.12,12,trim);
        if(Math.abs(j%4)===(s===1?1:3) && Math.abs(j)<=5) {
          const px=x+s*3.79;
          tube(px,2.41,z,.12,4.82,0x435366);block(px,z,.13,.13);
          box(px-s*.64,4.8,z,1.39,.09,.1,0x435366);
          const lx=x+s*2.5;
          box(lx,4.74,z,.72,.19,.46,0x182331);
          lit(lx,4.62,z,.62,.08,.36,0xffedbb);
          glow(lx,4.55,z,5,0xffb151);
          pool(lx,.09,z,12,13,0xffaa55,.78);
          pool(lx,.1,z+2,1.4,12,0xffbb77,.28);
          if(x!==0)continue;
          const bulb=new T.PointLight(0xffb764,22,10);
          bulb.position.set(s*2.5,4.37,z);scene.add(bulb);
          if(j===1) animations.push(t=>bulb.intensity=Math.sin(t*2)>.97?12+9*Math.sin(t*46):22);
        }
      }
    }
  }
  // The marked porch is part of the house, set behind the railing.
  const doorX=-7.77;
  box(doorX,1.29,-12,.18,2.13,1.24,0x286460);
  for(const s of [-1,1]){
    box(-7.63,1.29,-12+s*.63,.14,2.19,.1,0xe6d8aa);
    box(-7.64,.72,-12+s*.235,.075,.69,.36,0x102924);
    box(-7.59,.72,-12+s*.235,.04,.55,.29,0x376a60);
  }
  lit(-7.65,1.72,-12,.05,.81,.86,0xffe39b);
  for(let i=-1;i<=1;i++){
    box(-7.6,1.72+i*.41,-12,.06,.045,.93,0x25413b);
    box(-7.6,1.72,-12+i*.43,.06,.84,.048,0x25413b);
  }
  orb(-7.54,1.13,-11.52,.165,.165,.165,0xf4bb5c);
  sign(-5.72,2.72,-12,2.04,.42,'MOTION  /  94','#28423c','#ffe4aa',Math.PI/2);
  for(let i=0;i<2;i++)box(-5.82+i*.28,.06+i*.066,-12,.38,.12,1.79,0x847974);
  const porch=new T.PointLight(0xffc67a,3.4,4);
  porch.position.set(-6.56,2.36,-12);scene.add(porch);
  // A watcher at the window withdraws when the player approaches.
  const watcher=joint(scene,'window-watcher',-7.734,0,-9.55);
  watcher.rotation.y=Math.PI/2;
  watcher.scale.z=.31;
  const silhouette=new T.MeshBasicMaterial({vertexColors:true});
  // Clip against the sill as the figure ducks out of sight.
  silhouette.onBeforeCompile=shader=>{
    shader.vertexShader='varying float heightAtGlass;\n'+shader.vertexShader.replace('#include <project_vertex>',
      '#include <project_vertex>\nheightAtGlass=(modelMatrix*vec4(position,1.)).y;');
    shader.fragmentShader='varying float heightAtGlass;\n'+shader.fragmentShader.replace('#include <color_fragment>',
      '#include <color_fragment>\nif(heightAtGlass<.927 || heightAtGlass>2.31) discard;');
  };
  const {ball,loft,cord,finish}=sculpt(silhouette),shadow=0x090e1a;
  loft(watcher,shadow,[[.84,.282,.088],[1.28,.312,.09],[1.46,.361,.108],[1.55,.258,.107],
    [1.6,.102,.082,0,-.033],[1.79,.072,.059,0,-.15]]);
  const face=joint(watcher,'head',-.15,1.759,0);
  loft(face,shadow,[[-.074,.05,.052],[.02,.112,.07],[.161,.156,.1],[.256,.126,.092],[.304,.063,.065],[.316,.001]]);
  for(const s of [-1,1]){
    ball(face,0xbaad82,s*.055,.116,.103,.014,.009,.009);
    const palm=joint(watcher,'palm.'+s,s*.496,s>0?1.786:1.45,.034);
    cord(watcher,shadow,.078,[[s*.262,1.464,0],[s*.384,1.252,0],[s*.43,1.115,.01],[s*.494,palm.position.y-.057,.025]],16,.039);
    ball(palm,shadow,0,0,0,.068,.098,.054);
    for(let i=-2;i<=2;i++){
      const length=.267-.023*i*i;
      cord(palm,shadow,.019,[[i*.025,.023,0],[i*.038,length*.53,.048],[i*.054,length*.89,.056],
        [i*.061,length,.064]],9,.008);
    }
    palm.rotation.z=-s*.186;
  }
  finish();
  // Mullions in front of the silhouette also occlude the fingers.
  box(-7.656,1.62,-9.55,.025,.054,1.66,0x34353b);
  box(-7.655,1.62,-9.55,.025,1.42,.049,0x34353b);
  animations.push((t,dt)=>{
    const close=Math.hypot(camera.position.x+7.68,camera.position.z+9.55)<6;
    face.rotation.z=.21+.123*Math.sin(t*.88);
    watcher.position.y=T.MathUtils.damp(watcher.position.y,close?-1.75:0,close?5:1.4,dt);
    watcher.visible=watcher.position.y> -1.25;
    porch.intensity=3.5+.17*Math.sin(t*13);
  });
  for(const s of [-1,1])for(let j=-16;j<=16;j++){
    const z=j*4;
    if(Math.abs(z%48)<6)continue;
    box(s*3.57,.035,z,.089,.013,2.8,0xadb3a9);
    if(j%3===0){
      box(s*3.82,.041,z,.32,.02,.84,0x101721);
      for(let k=0;k<9;k++)box(s*3.82,.055,z-.36+k*.09,.31,.022,.024,0x63646c);
    }
  }
  for(const z of [-36,-12,12,36]){
    const x=Math.abs(z)===12?2.5:-2.5;
    pool(x,.045,z+1.8,.63,5,0xffaf59,.16);
  }
  for(let i=-3;i<=3;i++){
    const z=i*48;
    floor(166,8,asphalt,5,null,.03,0,z);
    for(const s of [-1,1]){
      tube(s*4.52,1.52,z+s*4.7,.09,3.04,trim);
      sign(s*4.52,2.88,z+s*4.7,2,.45,i%2?'WILLOW DR':'HOLLOW AVE','#143f35','#e5edd6');
      for(let j=0;j<7;j++)box(j-3,.045,z+s*5,.54,.02,1.55,0xafb1a2);
    }
  }
  for(let i=-4;i<=4;i++) {
    tube(-5.7,4,i*24,.21,8,0x433132);
    box(-5.7,7.6,i*24,2.6,.14,.16,0x433132);
    for(const x of [-6.7,-5.7,-4.7])for(let j=0;j<12;j++)
      box(x,7.72-Math.sin((j+.5)*Math.PI/12)*.87,i*24+j*2+1,.034,.034,2.03,0x0c111d,0,0,.113*Math.cos((j+.5)*Math.PI/12));
  }
  const moon=new T.Mesh(new T.SphereGeometry(3,32,20),new T.MeshBasicMaterial({color:0xdbeaff,fog:false}));
  const halo=glow(9,22,-76,29,0x93beff,.42);
  halo.material.fog=false;
  scene.add(moon);moon.position.set(9,22,-76);
  dust(2000,34,9,74,0xb1d0dc,.023,.55);
  return {bounds:[36,48],wrap:[true,true],start:[-.75,19,0,.02]};
}
