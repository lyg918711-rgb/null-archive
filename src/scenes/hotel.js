import * as T from 'three';
import { placeProp } from './props.js';
import { hotelDetails } from './hotel-details.js';

export function build(tools) {
  const {scene,r,light,floor,box,lit,solid,block,tube,orb,sign,pool,glow,dust,animations,load}=tools;
  light(0x251019,.034,0xffdbc1,0xaa6260,1.04,0xffdbb0,.54);
  const oak=0x4e251c,gold=0xd99b43,red=0x831d2a,linen=0xffe1bb;
  floor(36,110,'#741624',2.5,(c,w)=>{
    c.translate(256,256);c.rotate(Math.PI/4);
    for(let i=0;i<4;i++){
      c.strokeStyle=['#c18c42','#3d1421','#c18c42','#a14236'][i];
      const a=[180,168,157,116][i];c.lineWidth=i===1?12:4;
      c.strokeRect(-a,-a,a*2,a*2);
      for(let j=0;j<7;j++){
        c.beginPath();c.ellipse(0,30+j*14,8+j*3,18,.4,0,Math.PI*2);c.stroke();
      }
      c.rotate(Math.PI/2);
    }
  });
  box(0,7.23,0,38,.46,110,0x976948);
  for(let z=-36;z<=36;z+=12){
    for(let j=0;j<8;j++){
      const radius=3.5+.09*j;
      for(let i=0;i<32;i++){
        const a=i*Math.PI/16;
        box(Math.sin(a)*radius,6.9,z+Math.cos(a)*radius,.84,.11,.074,j%3?oak:gold,a);
      }
    }
    for(let i=0;i<24;i++){
      const a=i*Math.PI/12;
      orb(Math.sin(a)*4.46,6.89,z+Math.cos(a)*4.46,.23,.16,.23,gold);
    }
  }
  for(const s of [-1,1]){
    for(const x of [5.3,5.51,7.97,10.57]){
      box(x*s,6.78,0,.18,.38,104,oak);
      box(x*s,6.56,0,.23,.061,104,gold);
    }
    for(let z=-40;z<=32;z+=8){
      for(let j=0;j<24;j++){
        const a=(j+.5)*Math.PI/24;
        for(const radius of [3.62,3.86])box(s*8,2.68+radius*Math.sin(a),z+4+radius*Math.cos(a),.52,.25,.55,radius===3.62?gold:oak,0,0,Math.PI/2-a);
      }
    }
    for(const x of [1.48,1.59,10,15.6])box(s*x,.012,0,.045,.015,100,gold);
    box(s*16,3.5,0,.34,7,104,0x854137);
    for(const y of [.23,1.32,3.85,6.64])box(s*15.74,y,0,.21,.14,104,gold);
    for(let i=-12;i<=12;i++){
      const z=i*4;
      box(s*15.72,1.6,z,.16,3.2,1.85,0x331b1a);
      box(s*15.62,1.51,z,.09,3.02,1.58,oak);
      for(const y of [.68,2.14])box(s*15.56,y,z,.08,1.12,1.22,0x663526);
      sign(s*15.48,1.97,z,.64,.23,String(528+i*2+s),'#331c16','#ffd27d',-s*Math.PI/2);
      orb(s*15.45,1.11,z+.59,.14,.14,.14,gold);
      if(i%3!==0){
        solid(s*11.3,3.49,z,.33,6.98,4.02,oak);
        box(s*11.07,3.6,z,.18,5.76,3.56,red);
        for(const side of [-1,1]) {
          box(s*10.94,3.6,z+side*1.6,.07,5.28,.055,gold);
          for(let k=0;k<6;k++)tube(s*10.8,3.46,z+side*(1.25+k*.107),.15,6.8,k%2?red:0x5e0c20);
        }
        lit(s*10.93,3.75,z,.1,3.35,2.1,0x162037);
        for(let k=-1;k<=1;k++)box(s*10.83,3.75,z+k*.68,.1,3.42,.06,oak);
        box(s*10.83,3.75,z,.1,.085,2.18,oak);
      }
      if(i%2===0){
        tube(s*8,3.5,z,.82,7,0xbc8461);block(s*8,z,1,1);
        for(const y of [.15,.45,1.27,6,6.56,6.9])tube(s*8,y,z,1.16,.16,gold);
        for(let j=0;j<12;j++)tube(s*8+.42*Math.sin(j*.524),3.6,z+.42*Math.cos(j*.524),.06,5.1,oak);
        lit(s*7.44,2.44,z,.24,.59,.28,0xffdf94);
        glow(s*7.21,2.45,z,3,0xff9d3d);
        pool(s*7.15,.025,z,6,8,0xff893c,.5);
      }
    }
    for(let i=-6;i<=6;i++){
      const z=i*7,x=s*4.9;
      tube(x,.52,z,.42,1,oak);tube(x,1,z,3,.14,linen);
      tube(x,.81,z,2.99,.32,0xce9873);block(x,z,3,3);
      for(let i=0;i<36;i++){
        const a=i*Math.PI/18;
        box(x+1.45*Math.sin(a),.684+.05*Math.cos(6*a),z+1.45*Math.cos(a),
          .278,.61,.075,i%2?0xbe754d:0xe8bc8f,a);
      }
      pool(x,.024,z,6,5,0,.8);
      for(let j=0;j<6;j++){
        const a=j*Math.PI/3,u=Math.sin(a),v=Math.cos(a);
        tube(x+u*1.21,1.088,z+v*1.21,.39,.035,0xfff4d7);
        tube(x+u*1.21,1.111,z+v*1.21,.335,.009,gold);
        tube(x+u*1.21,1.118,z+v*1.21,.314,.012,linen);
        box(x+u*1.21,1.14,z+v*1.21,.105,.036,.24,red,a);
        for(const side of [-1,1])box(x+u*1.2+side*v*.26,1.09,z+v*1.2-side*u*.26,.035,.017,.34,gold,a);
        tube(x+u*.85,1.09,z+v*.85,.12,.024,gold);
        tube(x+u*.85,1.18,z+v*.85,.022,.18,gold);
        orb(x+u*.85,1.31,z+v*.85,.139,.166,.139,0xbda785);
        tube(x+u*.85,1.38,z+v*.85,.128,.013,gold);
        const cx=x+u*1.93,cz=z+v*1.93;
        box(cx,.52,cz,.62,.13,.61,red,a);
        box(cx+u*.26,.96,cz+v*.26,.59,.8,.1,oak,a);
        box(cx+u*.26,1.09,cz+v*.26,.48,.42,.145,red,a);
        for(const side of [-1,1])for(const end of [-1,1])
          tube(cx+v*side*.23+u*end*.21,.24,cz-u*side*.23+v*end*.21,.061,.48,oak);
        block(cx,cz,.54,.54);
      }
      for(const off of [-.22,0,.22]){
        tube(x+off,1.38,z,.067,.58,linen);lit(x+off,1.73,z,.044,.12,.044,0xffdd69);
      }
      glow(x,1.72,z,1.9,0xffb132);
    }
  }
  load('lamp',root=>{
    root.traverse(m=>{
      if(!m.isMesh)return;
      const mat=m.material;
      if(mat.metalness>.6){
        mat.metalness=.32;
        mat.color.setHex(0xcd9450);
      }
      if(mat.emissiveIntensity>1)mat.emissiveIntensity=1.15;
    });
    return placeProp(root,0,3.22,-12,4.45);
  });
  for(let j=-4;j<=4;j++){
    const z=j*12;
    for(let i=0;i<5;i++)tube(0,6.96-i*.04,z,7-i*.37,.065,i%2?oak:gold);
    box(0,6.8,z+5.93,32,.38,.32,oak);
    tube(0,j===-1?6.4:5.82,z,.095,j===-1?1.18:2.35,gold);
    if(j!==-1)for(let i=0;i<18;i++){
      const a=i*Math.PI/9,u=Math.sin(a),v=Math.cos(a);
      box(.99*u,4.89,z+.99*v,.068,.08,2,gold,a);
      tube(1.93*u,5.14,z+1.93*v,.106,.58,linen);
      lit(1.93*u,5.51,z+1.93*v,.083,.18,.083,0xffed99);
      orb(1.78*u,4.61,z+1.78*v,.14,.5,.14,0xffce78);
      tube(1.93*u,4.98,z+1.93*v,.28,.082,gold);
      for(let k=1;k<9;k++){
        const f=k/9,d=.22+1.68*f;
        const y=6.3-1.23*f-.61*Math.sin(Math.PI*f);
        orb(d*u,y,z+d*v,.107,.15,.107,k%2?gold:0xffe4b8);
      }
      const a2=a+Math.PI/18;
      lit(1.78*Math.sin(a2),4.59,z+1.78*Math.cos(a2),.031,.53,.031,0xffce72);
      if(i%3===0)glow(1.93*u,5.48,z+1.93*v,2,0xffb848);
    }
    if(j!==-1)for(let i=0;i<6;i++)tube(0,4.93-i*.21,z,2.08-i*.29,.21,i%2?gold:linen);
    glow(0,4.36,z,6,0xff9038,.54);
    pool(0,.027,z,11,12,0xffa653,.7);
    if(Math.abs(j)<=2){
      const bulb=new T.PointLight(0xffbd68,29,12);bulb.position.set(0,4,z);scene.add(bulb);
      animations.push(t=>bulb.intensity=28+Math.sin(5*t+j)*1.6);
    }
  }
  solid(0,.64,-16,5.42,1.28,1.4,oak);
  solid(0,1.54,-17.32,4.98,3.08,.26,oak);
  for(let i=0;i<7;i++)for(let j=0;j<4;j++){
    const x=(i-3)*.66,y=1.39+.43*j;
    box(x,y,-17.17,.58,.36,.12,0x231212);
    if((i+2*j)%3){
      tube(x,y+.07,-17.06,.049,.16,gold);
      box(x,y-.045,-17.06,.136,.145,.044,linen);
    }
  }
  for(let i=-3;i<=3;i++)box(i*.74,.64,-15.28,.052,1.18,.05,gold);
  box(0,1.34,-16,5.63,.14,1.56,gold);
  sign(0,.77,-15.19,3.62,.57,'RECEPTION','#311710','#ffcb76');
  const reception=hotelDetails(tools);
  dust(1600,25,7,65,0xffd58d,.019,.32);
  return {reception,bounds:[15,24],wrap:[false,true],start:[.58,8,.04,.09]};
}
