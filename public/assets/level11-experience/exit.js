import * as T from 'three';
import { attendant } from '../attendant.js';
import { destinationSet } from './vistas.js';

export function cityExit(scene,player,origin,active,say,clear){
  const [x,z]=origin;
  const phone={x:x+12,z:z-2.3},gate={x:x+47,z};
  const porter=attendant(gate.x-1.38,0,z+2.21);
  porter.root.rotation.y=-Math.PI/2;scene.add(porter.root);porter.root.visible=false;
  const directory=[
    ['033','GALLERIA','商场入口','mall',0x70ffb8],
    ['005','GRAND HOTEL','旅馆大堂','hotel',0xffca73],
    ['009','WILLOW DR','午夜住宅街','suburb',0xbfa4ff],
    ['010','FARM ROAD','麦田后街','fields',0xffec89],
  ];
  let opened=null,left=false;
  const hud=document.createElement('button'),dial=document.createElement('dialog');
  hud.className='chip';hud.hidden=true;
  hud.style.cssText='position:fixed;bottom:18%;left:50%;transform:translateX(-50%);white-space:nowrap;padding:10px 14px';
  dial.style.cssText='background:#14242b;color:white;text-align:center;padding:clamp(10px,3vmin,22px);border:1px solid #76bdb8;border-radius:10px;box-sizing:border-box;width:min(390px,94vw);max-height:92dvh;overflow:auto';
  dial.innerHTML='<b>市内专线 · 东街分机簿</b><p>拨号后，东边的卷帘门会通往所选地点。</p><div></div><form method="dialog"><input aria-label="分机号码" inputmode="numeric" autocomplete="off" maxlength="3" style="font:24px monospace;width:95px;text-align:center"><button value="dial">拨号</button><button value="cancel">挂断</button></form>';
  document.body.append(hud,dial);
  const input=dial.querySelector('input');
  for(const [number,,name] of directory){
    const item=document.createElement('button');
    item.textContent=number+'　'+name;
    item.style.cssText='display:block;width:100%;margin:8px 0;padding:9px;text-align:left;color:#ffe6af;background:#213a42;border:1px solid #557874';
    item.onclick=()=>{input.value=number;dial.querySelector('[value=dial]').focus();};
    dial.querySelector('div').append(item);
  }
  function part(pt,y,w,h,d,color,offset=0){
    const m=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshBasicMaterial({color}));
    m.position.set(pt.x,y,pt.z+offset);scene.add(m);return m;
  }
  function sign(pt,y,text,width){
    const sheet=document.createElement('canvas');sheet.width=512;sheet.height=100;
    const ctx=sheet.getContext('2d');ctx.fillStyle='#17363b';ctx.fillRect(0,0,512,100);
    ctx.fillStyle='#ffeda7';ctx.font='bold 64px monospace';ctx.textAlign='center';ctx.fillText(text,256,73,478);
    const map=new T.CanvasTexture(sheet);map.colorSpace=T.SRGBColorSpace;
    const panel=new T.Mesh(new T.PlaneGeometry(width,.69),new T.MeshBasicMaterial({map,side:T.DoubleSide}));
    panel.position.set(pt.x-.68,y,pt.z);panel.rotation.y=-Math.PI/2;scene.add(panel);
    return panel;
  }
  part(phone,1.32,1.2,2.64,1.13,0x226266);
  part(phone,.1,1.34,.2,1.25,0x17262b);
  part(phone,2.77,1.51,.08,1.47,0x15393b);
  part(phone,1.1,1.23,1.75,.95,0x24414a);
  for(let i=0;i<6;i++)part(phone,.34+i*.055,1.247,.022,.62,0x101f26);
  part(phone,.88,1.27,.2,.42,0x132730);
  part(phone,.88,1.28,.12,.32,0x98aa9d);
  part(phone,2.67,1.3,.12,1.3,0xffedab);
  part(phone,1.43,1.24,.84,.53,0x15313b);
  part(phone,1.68,1.26,.18,.38,0x78ffdf);
  for(let i=0;i<12;i++)part(phone,1.45-.1*Math.floor(i/3),1.26,.058,.058,0xadd4b8,(i%3-1)*.1);
  part(phone,1.43,1.29,.46,.07,0x0d2026,-.39);
  for(const y of [1.21,1.65])part(phone,y,1.35,.14,.14,0x0d2026,-.39);
  for(const side of [-1,1]){
    part(phone,1.32,1.34,2.64,.055,0x15393b,side*.55);
    part(phone,1.32,1.36,.11,.065,0x659b91,side*.55);
  }
  sign(phone,2.22,'TEL',1.48);
  const cord=[];
  for(let i=0;i<=180;i++){
    const v=i/180;
    cord.push(new T.Vector3(phone.x-.68-.08*Math.sin(v*Math.PI)+.017*Math.cos(21*v*Math.PI),
      1.17-.82*Math.sin(v*Math.PI)+.017*Math.sin(21*v*Math.PI),phone.z-.4+.19*v));
  }
  scene.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(cord),200,.011,6,false),
    new T.MeshLambertMaterial({color:0x15191d})));
  for(const s of [-1,1]){
    part(gate,.135,1.62,.27,.7,0x172b32,s*2.17);
    part(gate,1.64,1.29,2.63,.08,0xbaccc6,s*2.17);
    part(gate,2.95,1.45,.15,.62,0x183a3c,s*2.17);
  }
  part(gate,4,1.72,.14,5.58,0x132831);
  part(gate,3.96,1.76,.045,5.5,0xffd791);
  part(gate,3,1.42,.085,4.08,0xbee1d3);
  for(const side of [-1,1])part(gate,1.8,1.18,3.6,.35,0x28827f,side*2.17);
  part(gate,3.49,1.26,.96,5.24,0x193436);
  const boards=directory.map(([code,title],i)=>{
    const board=sign(gate,3.49,title+' '+code,5);
    board.visible=i===0;return board;
  });
  const shutter=part(gate,1.51,.22,3.02,4.02,0x446270);
  const slat=new T.BoxGeometry(.016,.021,4.02),metal=new T.MeshBasicMaterial({color:0x294553});
  for(let i=0;i<18;i++){
    const seam=new T.Mesh(slat,metal);
    seam.position.set(-.11,(i-8.5)*.166,0);shutter.add(seam);
  }
  const strip=part(gate,.04,1.42,.075,4,0xffb354);
  const vistas=directory.map(([,,,id])=>{
    const set=destinationSet(id);
    set.position.set(gate.x,0,gate.z);
    scene.add(set);
    return set;
  });
  const dist=p=>Math.hypot(player.x-p.x,player.z-p.z);
  function call(){
    if(!active()||left||dist(phone)>3||dial.open)return;
    if(document.pointerLockElement)document.exitPointerLock();
    clear();dial.returnValue='';input.value='';dial.showModal();
    if(matchMedia('(pointer:fine)').matches)input.focus();
  }
  hud.onclick=call;
  addEventListener('keydown',e=>{if(e.code==='KeyE'&&!e.repeat)call();});
  dial.onclose=()=>{
    clear();
    document.querySelector('#c').focus();
    if(dial.returnValue!=='dial'||!active())return;
    const route=directory.find(([code])=>code===input.value);
    if(!route)return say('空号 · 请查阅分机簿');
    opened=route;
    boards.forEach((board,i)=>{board.visible=vistas[i].visible=directory[i]===route;});
    shutter.visible=false;strip.material.color.setHex(route[4]);
    say('专线接通 · 沿街向东，穿过亮起的入口前往'+route[2]);
  };
  return {
    blocks(a,b){
      return Math.abs(a-phone.x)<.88&&Math.abs(b-phone.z)<.86 ||
        Math.abs(a-gate.x)<.85&&Math.abs(Math.abs(b-gate.z)-2.17)<.45 ||
        a>gate.x+(opened ? .45 : -.41)&&a<gate.x+3.09&&Math.abs(b-gate.z)<2.28;
    },
    map(ctx,X,Y){
      ctx.fillStyle='#ffe282';ctx.font='bold 14px system-ui';
      ctx.fillText('☎',X(phone.x),Y(phone.z)-9);ctx.fillText('◆ '+(opened?.[0]??'033'),X(gate.x),Y(gate.z)-9);
    },
    locked:()=>dial.open||!active(),
    update(oldX,t){
      porter.root.visible=!!opened&&dist(gate)>3;
      if(porter.root.visible)porter.track(player,t);
      hud.hidden=!active()||dial.open||left;
      if(hud.hidden)return;
      const near=dist(phone)<=3,target=opened?gate:phone;
      const msg=near&&!opened?'E · 拨打市内专线':(opened?.[2]??'公用电话')+' · '+Math.ceil(dist(target))+' m　'+(target.x>player.x?'东':'西')+(target.z>player.z+4?'南':target.z<player.z-4?'北':'')+(near?'　E 重拨':'');
      if(hud.textContent!==msg)hud.textContent=msg;
      hud.style.pointerEvents=near?'auto':'none';
      if(opened&&oldX<gate.x&&player.x>=gate.x&&Math.abs(player.z-gate.z)<1.92){
        left=true;clear();
        parent.postMessage({source:'null-archive-level11',type:opened[3]},location.origin);
      }
    }
  };
}
