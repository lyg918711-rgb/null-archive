import * as T from 'three';
import { placeProp } from './props.js';

export function build({scene,light,floor,box,solid,block,lit,orb,tube,sign,glow,pool,pick,r,dust,animations,texture,plane,load}){
  light(0x303832,.045,0xe9ffed,0xc8a779,1.14,0xe5ffed,.62);
  const oak=0x76543a,edge=0xc19b6c,gray=0x66665c,black=0x181c1a;
  floor(74,100,'#687065',2,(c,w)=>{
    for(let i=0;i<500;i++){c.fillStyle=i%2?'#0000000d':'#ffffff0d';c.fillRect(0,i,w,1);}
    c.strokeStyle='#474c41';c.strokeRect(0,0,w,w);
  });
  box(0,5.38,0,72,.26,110,0x989484);
  for(let i=-14;i<=14;i++){
    box(0,5.2,i*3,70,.08,.047,gray);
    box(i*2,5.2,0,.046,.08,94,gray);
  }
  for(let x=-24;x<=24;x+=6)for(let z=-36;z<=36;z+=6){
    box(x,5.12,z,1.18,.16,2.56,gray);
    lit(x,5.02,z,.96,.06,2.35,0xf6ffeb);
    for(let i=-5;i<=5;i++)box(x,4.98,z+i*.2,1,.016,.025,0xc1ccbc);
    if(Math.abs(x)<9)pool(x,.018,z,9,10,0xfffbd9,.29);
  }
  for(const z of [-18,-12,-6,0,6,12,18]){
    const lamp=new T.PointLight(0xe4ffeb,14,7.8);
    lamp.position.set(0,4.76,z);scene.add(lamp);
    if(z===-6)animations.push(t=>lamp.intensity=14+Math.sin(t*11)*.35);
    for(const x of [-1.55,1.55]){
      box(x,5.14,z,1.07,.086,.74,black);
      for(let j=-4;j<=4;j++)box(x,5.08,z+j*.08,1,.046,.046,gray);
    }
  }
  const spines=[0x943d31,0x99743d,0x35514b,0x234359,0x453233,0x575133,0xab946e];
  for(const s of [-1,1])for(let i=0;i<6;i++)for(let j=-4;j<=4;j++){
    const x=s*(3.55+i*3.8),z=j*9;
    if((i===1||i===2)&&j%3===0)continue;
    box(x,1.59,z,1,3.18,6.3,oak);
    block(x,z,1.24,6.3);
    for(const offset of [-3.1,0,3.1])box(x,1.61,z+offset,1.29,3.22,.11,edge);
    for(let k=0;k<7;k++){
      box(x,.15+.48*k,z,1.28,.068,6.32,edge);
      if(k===6)continue;
      for(let t=-2.99;t<2.97;){
        const w=.082+r()*.14,h=.26+r()*.17;
        if(r()>.19&&Math.abs(t)>.08) {
          box(x,.186+h/2+k*.48,z+t+w/2,1.13+r()*.083,h,w-.008,pick(spines));
          if(r()>.52) {
            box(x,.253+k*.48,z+t+w/2,1.214,.027,w-.01,0xd9c497);
            if(i<2 && Math.abs(j)<3){
              box(x,.32+k*.48,z+t+w/2,1.215,.071,w*.69,0xe4ddbd);
              box(x,.334+k*.48,z+t+w/2,1.217,.013,w*.51,black);
            }
          }
        }
        t+=w;
      }
    }
    if(i<3) {
      for(const side of [-1,1]){
        const face=z+side*3.18;
        for(const e of [-1,1])box(x+e*.563,1.61,face,.105,3.2,.089,oak);
        for(const y of [.11,1.06,2.18,3.13])box(x,y,face,1.17,.109,.087,oak);
        for(let k=0;k<4;k++)for(const col of [-1,1]){
          const px=x+col*.24,py=.259+k*.218;
          box(px,py,face,.456,.197,.103,0x895333);
          box(px,py+.025,face+side*.062,.246,.083,.036,0xc59f51);
          box(px,py+.025,face+side*.083,.201,.053,.011,0xe8ddbd);
          box(px,py-.047,face+side*.089,.131,.028,.061,black);
        }
        for(let k=0;k<3;k++){
          const py=1.26+k*.32;
          box(x,py,face,.86,.234,.066,0xdac69c);
          for(let l=0;l<3;l++)box(x-.09+.05*l,py+.048-l*.046,face+side*.041,.53+.1*l,.016,.014,0x594430);
        }
      }
      sign(x,2.55,z+3.18,.95,.43,String.fromCharCode(65+i)+' / 0'+(j+5),'#343931','#e2d6bc');
      pool(x,.028,z,3.4,9,0,.79);
    }
  }
  for(const s of [-1,1])for(const z of [-27,0,27]){
    const x=9.18*s;
    solid(x,.84,z,3.42,.15,5.19,oak);
    for(const side of [-1,1])for(const end of [-1,1]){
      box(x+side*1.46,.4,z+end*2.31,.13,.8,.13,black);
      const cx=x+side*2.16,cz=z+end*1.38;
      box(cx,.53,cz,.77,.1,.69,oak);
      box(cx+side*.36,.88,cz,.095,.72,.72,oak);
      tube(cx,.26,cz,.12,.52,gray);block(cx,cz,.76,.69);
      for(let i=0;i<4;i++)box(x+side,.96+i*.092,cz,.42,.09,.64,pick(spines),r()*.42);
    }
    for(let i=-1;i<=1;i++){
      tube(x,1.25,z+i*1.55,.062,.73,edge);
      box(x,1.66,z+i*1.55,.52,.24,.93,0x175338);
      lit(x,1.51,z+i*1.55,.42,.04,.81,0xffeea3);
      pool(x,.925,z+i*1.55,3.3,2.6,0xffbc54,.82);
    }
  }
  for(const z of [-13,23]){
    solid(0,2.53,z,5.6,5.06,.31,0xb6aa92);
    for(const s of [-1,1]){
      sign(0,4.12,z+s*.165,4.95,.94,'THE END','#b5aa91','#251d17',s===1?0:Math.PI);
      sign(0,3.39,z+s*.17,3.25,.32,'PUBLIC   LIBRARY','#433831','#f5e3bf',s===1?0:Math.PI);
      for(const side of [-1,1]){
        box(side*2.59,2.48,z+s*.21,.11,4.99,.135,oak);
        box(side*1.71,1.75,z+s*.23,1.22,1.72,.085,oak);
        box(side*1.71,1.75,z+s*.29,1.1,1.6,.075,0x364035);
        for(let i=0;i<8;i++)box(side*1.71,2.32-i*.16,z+s*.34,.79,.024,.015,edge);
      }
    }
  }
  solid(0,.58,-9,4.14,1.16,1.74,oak);
  box(0,1.18,-9,4.26,.12,1.9,edge);
  for(let i=-8;i<=8;i++)box(i*.245,.59,-8.12,.042,1.13,.043,edge);
  sign(0,.72,-8.066,2.66,.41,'INFORMATION','#2f423c','#ddd6b7');
  const fallback=new T.Mesh(new T.BoxGeometry(1.32,1.28,1.04),new T.MeshLambertMaterial({color:0xbeb79f}));
  fallback.position.set(0,1.88,-9.12);scene.add(fallback);
  load('computer',root=>{
    fallback.visible=false;
    return placeProp(root,0,1.24,-9.16,1.36,-Math.PI/2);
  });
  for(let j=0;j<6;j++){
    box(-1.36,1.25+.014*j,-8.61,.73,.012,.68,0xefe1bb,j*.08);
  }
  for(let j=0;j<7;j++)box(-1.39,1.337,-8.78+j*.062,.44,.005,.016,gray);
  tube(-1.81,1.4,-9.23,.25,.31,0x584036);
  for(let j=0;j<5;j++)tube(-1.81+.031*j,1.61,-9.23,.026,.48,j%2?0xffb23a:0xa3452b,j*.13-.27);
  const map=texture('display',()=>{},400,288);
  function display(state){
    const c=map.image.getContext('2d'),{width:w,height:h}=map.image;
    c.fillStyle='#021d18';c.fillRect(0,0,w,h);c.fillStyle='#74ffa6';c.font='21px monospace';
    const messages=[
      ['INDEX OFFLINE','RETURN RECORD  A / 04','<-- LEFT STACKS'],
      ['CARD DETECTED','INSERT TO RESTORE','> TRUEEND_'],
      ['INDEX ONLINE','01 EXIT   02 RESTART','03 TRUEEND.EXE']
    ];
    c.shadowColor='#38ff8b';c.shadowBlur=5;
    ['PUBLIC LIBRARY  /  01','--------------------------',...messages[state],'','> _'].forEach((t,i)=>c.fillText(t,22,40+i*34));
    c.shadowBlur=0;
    c.fillStyle='#0004';for(let i=0;i<h;i+=4)c.fillRect(0,i,w,1);
    map.needsUpdate=true;
  }
  display(0);
  plane(0,2.09,-8.59,.96,.66,new T.MeshBasicMaterial({map}));
  box(0,1.275,-8.28,1.2,.064,.34,gray);
  for(let i=-7;i<=7;i++)for(let j=0;j<4;j++)box(i*.074,1.32,-8.173-j*.074,.065,.036,.062,0xded9c3);
  for(let i=0;i<9;i++)box(1.55,1.3+i*.09,-8.85,.84,.081,.54,pick(spines),r()*.51);
  const shine=glow(0,2,-8.43,2.3,0x4cff86,.25);
  animations.push(t=>shine.material.opacity=.22+.04*Math.sin(t*19));
  const bulb=new T.PointLight(0x53ff9d,1.06,3);bulb.position.set(0,1.91,-8.12);scene.add(bulb);
  dust(1400,26,5,48,0xe9e4d1,.016,.31);
  return {display,bounds:[19,18],wrap:[true,true],start:[.3,-2.15,.04,.06]};
}
