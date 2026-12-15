import * as T from 'three';
import { arcadeProgress, stampArcade } from '../systems/game-state.js';

const wrap=(v,size)=>v-Math.round(v/size)*size;
const distance=(x,z,a,b)=>Math.hypot(x-a,z-b);

export function createRoute({root,level,finish,scene,layout,sign,reset,jump}){
  const hud=document.createElement('div');
  hud.className='route-hud';
  hud.innerHTML='<div class="route-task"></div><div class="route-note" role="status"></div><button type="button" hidden></button><div class="route-menu" hidden></div>';
  root.append(hud);
  const [task,note,button,menu]=hud.children;
  let paused=false,done=false,action=null,time=0,until=0,audio;
  function hint(str){if(task.textContent!==str)task.textContent=str;}
  function tell(str){note.textContent=str;until=time+3.8;}
  function offer(label,fn){
    button.hidden=false;
    if(button.textContent!=='E · '+label)button.textContent='E · '+label;
    action=fn;
  }
  function use(){if(!paused&&!done&&menu.hidden)action?.();}
  button.onclick=use;
  function choose(title,choices){
    menu.replaceChildren();menu.hidden=false;reset();
    const titleNode=document.createElement('strong');titleNode.textContent=title;menu.append(titleNode);
    for(const [label,callback] of Object.entries({...choices,'关闭':()=>{}})){
      const b=document.createElement('button');b.textContent=label;
      b.onclick=()=>{if(!paused&&!done){menu.hidden=true;callback();}};
      menu.append(b);
    }
  }
  function complete(next){
    if(done||paused)return;
    done=true;reset();finish(next);
  }
  function chime(freq=660,volume=.042,duration=.55,delay=0){
    if(!window.AudioContext)return;
    audio??=new AudioContext();
    const osc=audio.createOscillator(),gain=audio.createGain();
    const start=audio.currentTime+delay;
    osc.frequency.value=freq;
    gain.gain.setValueAtTime(0,start);
    gain.gain.linearRampToValueAtTime(volume,start+.008);
    gain.gain.exponentialRampToValueAtTime(.0001,start+duration);
    osc.connect(gain).connect(audio.destination);osc.start(start);osc.stop(start+duration+.01);
  }
  const cube=new T.BoxGeometry();
  function prop(x,y,z,w,h,d,color,parent=scene){
    const mesh=new T.Mesh(cube,new T.MeshBasicMaterial({color}));
    mesh.position.set(x,y,z);mesh.scale.set(w,h,d);parent.add(mesh);return mesh;
  }
  function label(x,y,z,text,angle=0,width=2.4){
    return sign(x,y,z,width,.56,text,'#142420','#ffecac',angle);
  }
  function portal(x,z,angle,text,color){
    const g=new T.Group();scene.add(g);g.position.set(x,0,z);g.rotation.y=angle;
    for(const s of [-1,1])prop(s*1.17,1.46,0,.11,2.92,.16,color,g);
    prop(0,2.93,0,2.45,.1,.17,color,g);
    prop(0,.036,0,2.34,.04,.13,color,g);
    g.add(label(0,2.56,.1,text));
    return g;
  }
  function skyline(){
    const g=new T.Group();scene.add(g);
    for(let i=-8;i<=8;i++){
      const h=5+Math.abs(Math.sin(i*35+1))*15;
      prop(i*3,h/2,0,2.95,h,3,0x485664,g);
      for(let j=2;j<h;j+=2)prop(i*3,j,1.51,1.8,.23,.02,0xffdc91,g);
    }
    g.visible=false;return g;
  }
  function sideDoor(x,y,z,angle,title,trim,paint){
    const door=portal(x,z,angle,title,trim);
    door.position.y=y;
    prop(0,1.23,0,2.24,2.46,.1,paint,door);
    for(const s of [-1,1]){
      prop(s*.52,1.64,.065,.8,.67,.04,0x141925,door);
      for(let j=0;j<4;j++)prop(s*.52,1.38+j*.17,.092,.8,.022,.02,trim,door);
      prop(s*.52,.44,.07,.81,.42,.03,0x27252a,door);
    }
    prop(0,1.1,.12,1.97,.09,.11,trim,door);
    prop(0,3.13,0,.54,.16,.19,trim,door);
    return door;
  }
  const update=builders[level]({scene,layout,jump,complete,hint,tell,offer,choose,prop,label,portal,sideDoor,skyline,chime});
  return {
    tick(state){
      time=state.time;
      if(time>until&&note.textContent)note.textContent='';
      if(paused||done||!menu.hidden)return;
      action=null;
      update(state);
      if(!action)button.hidden=true;
    },use,locked:()=>done||!menu.hidden,
    pause(v){paused=v;hud.hidden=v;if(v)audio?.suspend();else audio?.resume();},
    dispose(){audio?.close();hud.remove();}
  };
}

function suburb({jump,hint,tell,complete,label,prop,skyline,chime,offer,scene}){
  const city=skyline();
  const board=label(0,2.7,0,'↑  CITY  /  01');
  const turn=label(0,2.7,0,'→  CITY  /  02');
  const straight=label(0,2.7,0,'↑  CITY  /  03',-Math.PI/2);
  const branch=label(0,1.52,0,'←  FIELD  /  10',-Math.PI/2);
  const lights=Array.from({length:3},(_,i)=>prop(0,2.25,0,.24,.09,.09,0xffcb68));
  const path=new T.Group();
  scene.add(path);
  prop(0,0,0,1.9,.05,6.48,0x92754b,path);
  const stake=prop(0,.75,0,.2,1.5,.2,0xd7ba82);
  for(const s of [-1,1]){
    prop(.49*s,.028,0,.15,.009,6.4,0x715030,path);
    for(let i=0;i<10;i++){
      const h=.28+.14*Math.sin(i*4.11+s);
      const z=-2.79+i*.59;
      prop(.88*s,h/2,z,.016,h,.016,0xd39a48,path);
      prop(.88*s+.028,h+.028,z,.052,.152,.049,0xffcc60,path).rotation.z=-.33;
    }
  }
  const stripes=Array.from({length:7},()=>prop(0,.052,0,1.45,.025,.55,0xe1d9af));
  let step=0,inside=false,lastU=null,onPath=false;
  const nodes=[[0,0],[0,-48],[36,-48]];
  return ({x,z})=>{
    if(x> -5.9&&distance(x,z,-5.8,-12)<2.3)offer('敲响亮窗住宅 · Level 94',()=>complete(94));
    const [cx,cz]=nodes[Math.min(step,2)];
    const u=wrap(x-cx,72),v=wrap(z-cz,96);
    const X=x-u,Z=z-v;
    board.visible=step===0;turn.visible=step===1;straight.visible=step===2;
    board.position.set(X+2.8,2.7,Z+2);turn.position.set(X+2.8,2.7,Z+2);
    straight.position.set(X-2,2.7,Z+2.8);
    lights.forEach((m,i)=>{m.visible=i<step;m.position.set(X-2,2.25,Z+2.6+i*.33);});
    city.visible=step>=2;city.position.set(X+29,0,Z);city.rotation.y=-Math.PI/2;
    stripes.forEach((m,i)=>{m.visible=step===3;m.position.set(X+10,.058,Z+i-3);});
    const field=step===2||step===3;
    const bx=x-wrap(x-5.64,72),bz=z-wrap(z+48,96);
    path.visible=stake.visible=branch.visible=field;
    path.position.set(bx,.089,bz-6.24);stake.position.set(bx,.75,bz-9.34);
    branch.position.set(bx+.86,1.52,bz-3.4);
    if(Math.abs(x-bx)>1.2||z-bz> -3||z-bz< -12)onPath=false;
    else if(field&&z-bz> -6)onPath=true;
    if(onPath&&Math.abs(z-bz+9.34)<1){complete(10);return;}
    hint(['01 / 03　沿街向前，直穿第一个路口','02 / 03　沿原路前进，下个路口向右转','03 / 03　穿过前方路口，或沿 FIELD 木桩进入麦田','穿过楼群前的斑马线 · Level 11'][step]);
    if(step===3){
      if(lastU!==null&&lastU<10&&u>=10&&u<10.5&&Math.abs(v)<3.5)complete(11);
      lastU=Math.abs(v)<3.5?u:null;
      return;
    }
    if(Math.max(Math.abs(u),Math.abs(v))<3.8)inside=true;
    if(!inside||Math.max(Math.abs(u),Math.abs(v))<5)return;
    inside=false;
    if(step===0?v< -4.9:u>4.9){
      step++;chime(440+step*120);tell(['','路灯重新亮起','雾里出现了城市，左侧有条田间小径','最后一条街'][step]);
    }else{
      tell('路牌又出现了。照箭头走。');
      if(step===2)jump(26,-47.9,0,-Math.PI/2);
      else jump(0,cz+10);
    }
  };
}

function harvest({layout,hint,tell,complete,prop,skyline,chime,label,offer,sideDoor}){
  sideDoor(-11,0,-19.68,0,'HOTEL  /  05',0xf6c17b,0x51232b);
  label(-9,1.56,-9.72,'☾  RECEPTION',0,1.52);
  let direction=0,progress=0,lap=0,anchor=9;
  const city=skyline(),poles=[];
  const asphalt=prop(0,.034,0,4,.022,25,0x42454b);
  const marker=label(0,2.35,0,'↓  ROAD  ↓');
  const line=prop(0,.064,0,4.2,.03,.68,0xffce62);
  for(let j=0;j<5;j++)for(const s of [-1,1]){
    poles.push([prop(s*2.9,3,0,.15,6,.15,0x48392e),prop(s*2.9,5.8,0,1.6,.13,.15,0x48392e),j]);
  }
  return ({x,z})=>{
    if(z> -19.7&&distance(x,z,-11,-19.68)<2.35)offer('推开谷仓后门 · Level 5',()=>complete(5));
    const dz=wrap(z-anchor,96);
    if(Math.abs(x)<2.1 && Math.abs(dz)<=.35){
      if(!direction&&Math.abs(dz)>.001)direction=Math.sign(dz);
      progress=Math.max(lap*96,progress+direction*dz);
      anchor=z;
      if(progress===0)direction=0;
      if(progress>=(lap+1)*96){
        lap++;chime();tell(['','风车停了。','远处出现了电线杆。','柏油路通往城市。'][lap]);
      }
    }
    const off=Math.abs(x)>=2.1||Math.abs(wrap(z-anchor,96))>.35;
    const back=wrap(z-anchor,96);
    marker.visible=line.visible=off;
    marker.position.z=line.position.z=z-back;
    marker.rotation.y=Math.atan2(x,back);
    hint(off?'回到土路上的金色标线 · '+Math.ceil(Math.hypot(x,back))+' 米':
      '沿土路一直走　'+Math.floor(progress)+' / 288 米　'+(lap===0?'风车':lap===1?'静止的麦田':'城市边界'));
    layout.rotor.userData.stopped=lap>0;
    for(const [pole,arm,j] of poles){
      pole.visible=arm.visible=lap>=2;
      pole.position.z=arm.position.z=z-wrap(z-j*19,96);
    }
    city.visible=asphalt.visible=progress>244;
    city.position.z=z+direction*(310-progress);city.rotation.y=direction>0?Math.PI:0;
    asphalt.position.z=z+direction*(300.5-progress);
    if(progress>=288)complete(11);
  };
}

function mall({layout,hint,tell,offer,jump,complete,portal,prop,label,scene,chime,sideDoor}){
  sideDoor(12.22,4.5,-8,-Math.PI/2,'STAFF  /  THE END',0xb8ffdb,0x293e43);
  let active=false,bay=0;
  const door=portal(0,17,Math.PI,'1F   /   SUN',0xffcd85);
  const emblem=new T.Mesh(new T.CircleGeometry(.43,32,0,Math.PI),new T.MeshBasicMaterial({color:0xffae34}));
  emblem.position.set(0,1.43,.1);door.add(emblem);
  const glass=prop(0,1.2,0,2.23,2.4,.055,0x426772,door);
  for(const s of [-1,1])label(8.98*s,6.37,-3.5,'1F  /  SUN',-s*Math.PI/2,1.96);
  label(0,1.11,3.07,'2F  /  DIRECTORY');
  const leaks=[];
  for(let i=0;i<16;i++){
    const x=(i%2?1:-1)*(3.5+i%5),z=-19+i*2.5;
    leaks.push(prop(x,2,z,.019,4,.018,0x799497),prop(x,.028,z,.84,.012,1.33,0x627d83),
      prop(Math.sign(x)*12.53,2.67,z,.08,.79,.16,0x85452d));
  }
  return ({x,z,y,previousZ})=>{
    if(z-previousZ>24)bay--;
    if(z-previousZ< -24)bay++;
    if(!active&&y>4.4&&Math.abs(x)>8.2&&Math.abs(z+3.5)<2){
      active=layout.display.closed=true;chime(326);tell('闭店广播　请从一楼太阳门离场。二楼员工通道已解锁。');
      scene.fog.density=.042;scene.fog.color.set(0x6f7373);
      scene.children.filter(o=>o.isHemisphereLight).forEach(l=>l.intensity=.89);
    }
    for(const mesh of leaks)mesh.visible=active;
    if(y>4.4&&distance(x,z,12.22,-8)<2.25)
      offer('进入员工通道 · The End',()=>active?complete('end'):tell('员工通道仅在闭店后开放，查看二楼导览牌。'));
    layout.water.visible=emblem.visible=bay===0;
    glass.material.color.set(bay===0?0x426772:0x343744);
    hint(!active?'从喷泉两侧上楼，走到二楼回廊导览牌':bay===0?'回一楼，从仍在喷水的中庭寻找半圆太阳门':'喷泉已经干涸 · 找回原来的中庭');
    if(y===0&&Math.abs(x)<1.48&&z>=14.6&&z<17)
      offer('推开玻璃门',()=>{
        if(!active)tell('门外仍是商场。先上楼查看导览牌。');
        else if(bay===0)complete(11);
        else {bay=0;jump(8.59,-3.5,4.5,Math.PI/2);tell('错误的门。回到有喷泉的中庭。');}
      });
  };
}

function hotel({hint,tell,offer,complete,prop,layout,chime,sideDoor,choose}){
  sideDoor(-14.99,0,-12,Math.PI/2,'B1  /  BOILER  !',0xff7348,0x531914);
  for(const z of [-13.38,-10.62]){
    prop(-14.83,2,z,.22,4,.22,0x866754);
    prop(-14.66,1.53,z,.21,.33,.33,0xff563a);
  }
  let key=false,open=false,passed=false,nextChirp=0;
  const token=layout.reception.key;
  const curtain=prop(11.31,2.3,-10.24,.12,4.5,.48,0x8a2734);
  return ({x,z,time})=>{
    curtain.rotation.x=.15*Math.sin(time*3);
    const nearby=distance(x,z,14.65,-12)<1.65;
    const proximity=1-distance(x,z,14.65,-12)/10;
    if(key&&!open&&proximity>0&&time>nextChirp){
      nextChirp=time+1.95-.85*proximity;
      for(let i=0;i<4;i++)chime(3280+i*58,.011*proximity,.071,.092*i);
    }
    if(distance(x,z,-14.99,-12)<2.1)offer('检查锅炉房检修门',()=>choose('门后传来急促的脚步声，进入后将开始追逐。',{
      '进入逃离走廊 · Level !':()=>complete('!')
    }));
    hint(!key?'前台 · 寻找没有房号的黄铜钥匙':open?'走过月牙门 · 午夜郊区':'穿过前台右侧帘幕，寻找漏光的月牙门');
    if(distance(x,z,.87,-15.42)<2.05&&z> -15.4)
      offer(key?'查看钥匙架':'拿起月牙钥匙',()=>{key=true;token.visible=false;chime();tell('钥匙上只有一弯月牙。右廊传来虫鸣。');});
    if(nearby&&!open)offer('打开月牙门',()=>{
      if(!key)return tell('门锁刻有月牙。前台还亮着灯。');
      open=true;passed=x<14.35;layout.reception.open();chime(290);
    });
    if(open){
      if(x<14.35)passed=true;
      if(x>=14.68&&Math.abs(z+12)<.92&&passed&&layout.reception.clear)complete(9);
      else if(!passed)hint('后退一步，再走入月牙门');
    }
  };
}

function library({hint,tell,choose,offer,complete,prop,label,jump,chime,layout}){
  let card=false,inserted=false;
  const stamp=label(-3.55,1.65,-5.71,'RETURN',0,.96);
  const file=prop(-3.31,.89,-5.68,.37,.12,.22,0xffe09b);
  label(0,2.75,-12.79,'THE END  /  EXIT');
  return ({x,z})=>{
    hint(card?'带目录卡回绿色终端 · TRUEEND':'索引离线 · 找到 A / 04 的 RETURN 抽屉');
    if(!card&&distance(x,z,-3.55,-5.7)<1.85&&z> -5.8)
      offer('拉开退书抽屉',()=>{card=true;file.visible=stamp.visible=false;layout.display(1);chime();tell('电子馆藏　TRUEEND');});
    if(Math.abs(x)<1.67&&z> -8.15&&z< -6.25)
      offer(!card?'查看绿屏':inserted?'选择程序':'插入目录卡',()=>{
        if(!card)return tell('RETURN RECORD · A/04　左侧书架');
        inserted=true;layout.display(2);
        choose('PUBLIC LIBRARY　/　电子馆藏',{
          'EXIT.EXE':()=>{jump(.3,-2.15);tell('你又回到了服务台。');},
          'RESTART.EXE':()=>{inserted=false;layout.display(1);chime(96);tell('终端已重启，目录卡已退回。');},
          'TRUEEND.EXE':()=>{chime(990);complete(3999);}
        });
      });
    if(Math.abs(x)<2.7&&z< -10.85&&z> -12.95)
      offer('离开图书馆',()=>{jump(.3,-2.15);tell('出口仍然通向图书馆。');});
  };
}

function arcade({hint,tell,offer,complete,prop,label,chime,layout}){
  const {pads,seals,ticket,doors}=layout;
  let sequence=0,last=-1,started=false;
  const order=[8,17,26];
  const lock=prop(0,1.42,-25.29,1.25,.14,.11,0xff4677);
  const screen=label(0,1.81,0,'PLAYER 01',0,1.02);
  const receipt=prop(0,.63,0,.16,.23,.012,0xfff7d7);
  screen.visible=receipt.visible=false;
  for(let i=0;i<3;i++){
    const tile=pads[order[i]];
    const n=label(tile.position.x,.07,tile.position.z,String(i+1),0,.58);
    n.rotation.x=-Math.PI/2;
  }
  return ({x,z,time,dt})=>{
    const a=arcadeProgress();
    seals.forEach((seal,i)=>seal.material.color.setHex([a.ticket,a.dance,a.stamp][i]?0x67ffe1:0x6b4568));
    ticket.visible=!a.issued;
    if(a.redeemed)doors.forEach((door,i)=>door.position.x=(i?1:-1)*Math.min(1.49,Math.abs(door.position.x)+dt*1.7));
    const counter=distance(x,z,-1.74,4)<1.74;
    hint(!a.issued?'到入口左侧 TICKETS 兑票台领取任务单':a.redeemed?'玻璃门已解锁 · 穿过白光':a.ready?'三枚印章已齐 · 返回兑票台交单':
      [a.ticket?'✓ 票根':'□ 启动街机',a.dance?'✓ 舞台':'□ 后方舞台 '+sequence+'/3',a.stamp?'✓ 出口':'□ 通过其他层级'].join('　'));
    if(counter&&!a.redeemed){
      offer(!a.issued?'领取任务单':a.ready?'交还任务单':'查看任务单',()=>{
        if(!a.issued){stampArcade('issued');chime();tell('靠近任一机台，启动游戏获得票根。');}
        else if(a.ready){stampArcade('redeemed');started=true;chime(900);tell('纸面褪白。玻璃门已解锁。');}
        else tell('机台票根、舞台 1 → 2 → 3、通过 9 / 10 / 33 / 5 / end / 23 中任一关。');
      });
    }else if(a.issued&&!a.ticket){
      const row=Math.round(z/4.8);
      const col=Math.round((Math.abs(x)-3.2-(Math.abs(x)>10?3.8:0))/1.34);
      const cx=Math.sign(x)*(3.2+col*1.34+(col>3?3.8:0));
      if(Math.abs(row)<=4&&z-row*4.8>.83&&z-row*4.8<2.35&&
        col>=0&&col<=6&&cx&&Math.abs(x-cx)<.76)
        offer('启动街机',()=>{
          screen.position.set(cx,1.81,row*4.8+.35);
          receipt.position.set(cx,.63,row*4.8+.75);
          screen.visible=receipt.visible=true;
          stampArcade('ticket');chime(780);tell('PLAYER 01　票根已打印。');
        });
    }
    if(a.issued&&!a.dance){
      const index=pads.findIndex(p=>Math.abs(p.position.x-x)<.47&&Math.abs(p.position.z-z)<.47);
      order.forEach((id,i)=>pads[id].material.color.setHex(i===sequence?0xfff990:i<sequence?0x1eddad:0x38225d));
      if(z>15)hint('舞台 · 踩亮 '+(sequence+1)+' 号地砖');
      if(index!==last&&index>=0){
        if(index===order[sequence]){
          sequence++;chime(420+sequence*150);
          if(sequence===3){stampArcade('dance');tell('最后一拍 · 已盖章');}
        }else if(order.includes(index)){sequence=0;tell('再来一次，从 1 号开始。');}
      }
      last=index;
    }
    lock.visible=!a.redeemed;
    if(z< -22&&Math.abs(x)<2){
      if(!a.redeemed)offer('试推玻璃门',()=>tell(a.ready?'先交还任务单。':'门仍锁着，回 TICKETS 兑票台查看任务。'));
      else if(started&&z< -24.75&&Math.abs(x)<1.36)complete(null);
    }
    started=a.redeemed&&z>= -24.75;
  };
}

const builders={9:suburb,10:harvest,33:mall,5:hotel,end:library,3999:arcade};
