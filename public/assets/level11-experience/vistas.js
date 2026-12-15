import * as T from 'three';

// Shallow sets behind the shutter. Positions are local to the front of the gate,
// so the perspective changes with the player's position on the street.
export function destinationSet(id) {
  const set=new T.Group(), parts=new Map(), pose=new T.Object3D();
  const box=new T.BoxGeometry(), round=new T.CylinderGeometry(.5,.5,1,24);
  const sphere=new T.SphereGeometry(.5,20,16);
  const paint=new T.MeshBasicMaterial({vertexColors:true});
  function part(x,y,z,w,h,d,color,angle=0,geo=box){
    pose.position.set(x,y,z);
    pose.rotation.z=angle;
    pose.scale.set(w,h,d);
    pose.updateMatrix();
    if(!parts.has(geo))parts.set(geo,[]);
    parts.get(geo).push([pose.matrix.clone(),new T.Color(color)]);
  }
  const disk=(x,y,z,d,h,c)=>part(x,y,z,d,h,d,c,0,round);
  const ball=(x,y,z,d,c)=>part(x,y,z,d,d,d,c,0,sphere);
  const hotel=id==='hotel',mall=id==='mall',night=id==='suburb';
  const trim=hotel?0xc68d43:0x67c6c6, lamp=hotel?0xffdfa0:0xffeddb;
  const wall=hotel?0x42191a:mall?0x476d76:night?0x172442:0x85bfd6;
  const floor=hotel?0x61232a:mall?0xc6a6a5:night?0x243c35:0xad7b3b;
  part(0,1.5,-2.82,4.18,3.05,.08,wall);
  part(0,3.035,-1.4,4.18,.095,2.87,hotel?0x342021:wall);
  part(0,.037,-1.4,4.18,.084,2.82,floor);
  for(const s of [-1,1])part(s*2.03,1.51,-1.4,.08,3,2.83,wall);
  if(hotel||mall){
    for(const s of [-1,1]){
      part(s*1.87,.103,-1.36,.09,.05,2.82,trim);
      part(s*.75,.083,-1.36,.035,.006,2.82,trim);
      part(s*1.84,2.846,-1.38,.31,.086,2.77,trim);
      part(s*1.87,2.792,-1.38,.28,.025,2.77,lamp);
      for(let i=0;i<3;i++){
        const z=-.32-i*.98;
        disk(s*1.71,1.45,z,.244,2.74,hotel?0x714123:0xf2cfbc);
        for(const y of [.23,2.642]){
          disk(s*1.71,y,z,.365,.28,hotel?0x492320:0x35716e);
          disk(s*1.71,y+.116,z,.39,.044,trim);
          disk(s*1.71,y-.144,z,.405,.042,trim);
        }
        part(s*1.574,1.78,z,.1,.39,.144,lamp);
        for(const y of [1.56,2])part(s*1.574,y,z,.15,.067,.19,trim);
      }
      for(let i=0;i<2;i++){
        const x=s*(.38+i*.73);
        part(x,1.33,-2.72,.69,2.42,.09,hotel?0x2a1617:0x214049);
        for(let j=0;j<9;j++){
          const y=.26+j*.244;
          if(hotel){
            part(x,y,-2.64,.64,.182,.09,0x50312a);
            if((i+j)%3)part(x,y,-2.58,.124,.058,.018,trim);
          }else part(x,y,-2.63,.641,.172,.02,j%2?0x5b848f:0x77afc1);
        }
      }
    }
    for(let j=0;j<12;j++){
      const z=-.15-j*.22;
      part(0,.083,z,1.34,.006,.018,hotel?0x9e513b:0x8b7576);
      if(hotel)for(const s of [-1,1])part(s*.62,.083,z,.057,.006,.104,trim);
    }
    if(hotel){
      part(0,.473,-2.15,2.55,.79,.54,0x2c1919);
      for(let j=-3;j<=3;j++)part(j*.34,.47,-1.86,.019,.69,.029,trim);
      part(0,.897,-2.14,2.68,.078,.61,trim);
      for(const s of [-1,1]){
        disk(s*.973,1.11,-2.16,.046,.367,trim);
        disk(s*.973,1.32,-2.16,.31,.214,lamp);
      }
      disk(0,2.738,-1.32,.054,.56,trim);
      disk(0,2.43,-1.32,.77,.102,trim);
      for(let i=0;i<16;i++){
        const a=i*Math.PI/8,x=.319*Math.cos(a),z=-1.32+.319*Math.sin(a);
        disk(x,2.263,z,.033,.329,i%2?0xffbc54:lamp);
        ball(x,2.062+(i%2)*.1,z,.076,lamp);
      }
      ball(0,2.13,-1.32,.271,lamp);
    }else{
      ball(0,1.81,-2.48,1.01,0xffbf81);
      for(let j=0;j<5;j++)part(0,1.78-j*.086,-1.95,1.08,.022,.028,0x214049);
      for(const [y,d,c] of [[.21,1.56,0x235260],[.36,1.66,0xffd2b8],[.4,1.49,0x54d3f0],[.66,.24,0x386575],[.93,.73,0xffc193]])disk(0,y,-1.68,d,.135,c);
      for(let i=0;i<16;i++){
        const a=i*Math.PI/8;
        disk(.32*Math.cos(a),.67,-1.68+.32*Math.sin(a),.021,.56,0x8adfe2);
      }
      for(let j=0;j<6;j++)part(0,2.957,-.22-.43*j,3.46,.052,.076,lamp);
    }
  }else{
    ball(.93,2.254,-2.42,.53,night?0xd2ecff:0xffed9c);
    for(let i=0;i<12;i++)ball(-1.95+i*.35,.38+.14*Math.sin(i),-2.2,.98,night?0x0d2026:0x617748);
    for(const s of [-1,1]){
      const x=s*.902;
      part(x,.875,-2.08,1.26,1.25,.41,night?0x365067:0x9b402d);
      part(x,1.444,-2.08,.874,.874,.42,0x1e2934,Math.PI/4);
      part(x,1.352,-2.07,.825,.825,.45,night?0x365067:0x9b402d,Math.PI/4);
      part(x,.654,-1.82,.31,.752,.08,night?0x203441:0x603321);
      for(const k of [-1,1]){
        part(x+k*.41,1.056,-1.845,.262,.302,.064,night?0xffdb82:0x2c4154);
        part(x+k*.41,1.056,-1.802,.022,.32,.024,0x161a26);
      }
      for(let i=0;i<4;i++)part(s*.52,.341,-.18-i*.406,.045,.547,.051,night?0x747a87:0xe4cea2);
      for(const y of [.318,.536])part(s*.52,y,-.79,.03,.033,1.253,night?0x747a87:0xfce7be);
      for(let i=0;i<56;i++){
        const h=.25+.21*(.5+.5*Math.sin(i*36.6));
        const px=s*(.634+(i%14)*.092),z=-.18-Math.floor(i/14)*.319;
        if(night)ball(px,h*.44,z,.335,i%3?0x122d29:0x233a34);
        else{
          part(px,h*.5,z,.015,h,.017,0xe4ad4a,.1);
          part(px-.03,h+.026,z,.049,.137,.026,i%3?0xffda6b:0xffbd4e,.18);
        }
      }
    }
    part(0,.083,-1.31,.934,.012,2.58,night?0x202937:0xdcac6b);
  }
  // Static geometry only costs one draw per primitive in the selected scene.
  for(const [geo,items] of parts){
    const normal=geo.getAttribute('normal'),colors=[];
    for(let i=0;i<normal.count;i++){
      const c=.75+.17*normal.getZ(i)+.23*normal.getY(i)-.12*normal.getX(i);
      colors.push(c,c,c);
    }
    geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    const mesh=new T.InstancedMesh(geo,paint,items.length);
    items.forEach(([matrix,color],i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,color);});
    set.add(mesh);
  }
  set.rotation.y=-Math.PI/2;
  set.visible=false;
  return set;
}
