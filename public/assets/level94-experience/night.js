import { makeClockworkDoll } from './clockwork.js';

export function nightWatch(world){
  const {doll,pose}=makeClockworkDoll();
  world.add(doll);
  doll.visible=false;
  let tick=-1,nextClick=0;
  return function update({enabled,hidden,player,frame,terrain,blocked,say,caught,click}){
    if(!enabled||hidden){
      if(hidden&&doll.visible)say('屋里的发条声停了。');
      doll.visible=false;tick=-1;nextClick=0;return;
    }
    if(tick===frame)return;
    tick=frame;
    const pos=doll.position;
    if(!doll.visible){
      for(let i=0;i<18;i++){
        const a=player.yaw+i*2.4;
        const x=player.x-16*Math.sin(a),z=player.z-16*Math.cos(a),y=terrain(x,z);
        if(blocked(x,z,y)||blocked(x,z,y+1))continue;
        pos.set(x,y,z);doll.rotation.y=Math.atan2(player.x-x,player.z-z);
        pose(0,frame,16,terrain);doll.visible=true;
        say('听见发条声了。躲进开门的小屋，或切回白天。',4200);break;
      }
      return;
    }
    const dx=player.x-pos.x,dz=player.z-pos.z,d=Math.hypot(dx,dz);
    if(d<1.22&&Math.abs(player.fy-pos.y)<1){doll.visible=false;caught();return;}
    if(d>38){doll.visible=false;return;}
    if(frame>=nextClick){
      click(Math.max(.035,1-d/22));
      nextClick=frame+(d<5?3:d<11?5:8);
    }
    const angle=Math.atan2(dx,dz);
    const step=.24;
    let moved=0;
    for(const side of [0,.58,-.58,1.16,-1.16]){
      const x=pos.x+step*Math.sin(angle+side),z=pos.z+step*Math.cos(angle+side),y=terrain(x,z);
      if(blocked(x,z,y)||blocked(x,z,y+1))continue;
      pos.set(x,y,z);moved=step;break;
    }
    doll.rotation.y=angle;
    pose(moved,frame,d,terrain);
  };
}
