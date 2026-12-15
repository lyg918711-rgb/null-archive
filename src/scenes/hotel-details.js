import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { sculpt } from '../../public/assets/figure.js';

// The wing map is shared by the whole swarm. ShapeGeometry already provides
// local XY coordinates in its UVs, so the veins follow the real wing outline.
function mothWing(){
  const wing=new T.Shape();
  wing.moveTo(0,.016);
  wing.bezierCurveTo(.085,.081,.165,.104,.207,.079);
  wing.quadraticCurveTo(.206,.057,.172,.019);
  wing.quadraticCurveTo(.158,.021,.147,.002);
  wing.quadraticCurveTo(.123,.009,.097,-.014);
  wing.bezierCurveTo(.166,-.066,.108,-.105,.082,-.144);
  wing.quadraticCurveTo(.083,-.091,.064,-.086);
  wing.quadraticCurveTo(.018,-.09,0,-.034);
  const geo=new T.ShapeGeometry(wing,18);
  const sheet=document.createElement('canvas');sheet.width=sheet.height=384;
  const ctx=sheet.getContext('2d');
  const silk=ctx.createRadialGradient(0,153,8,0,153,356);
  ['#592619','#f7bf5c','#ffeab8','#bc6333','#ffdc83','#5c281c'].forEach((c,i)=>silk.addColorStop([0,.23,.53,.68,.79,1][i],c));
  ctx.fillStyle=silk;ctx.fillRect(0,0,384,384);
  function arc(x,y,r,c){
    ctx.beginPath();ctx.arc(x,y,r,0,2*Math.PI);ctx.fillStyle=c;ctx.fill();
  }
  for(let i=-4;i<=4;i++){
    ctx.beginPath();ctx.moveTo(0,148);
    ctx.quadraticCurveTo(105,124+27*i,342-12*i*i,155+59*i);
    ctx.strokeStyle='#64251494';ctx.lineWidth=2.3;ctx.stroke();
  }
  for(const [x,y,r] of [[211,106,43],[108,218,26]]){
    for(const [f,c] of [[1,'#713c1f'],[.86,'#ffdc87'],[.71,'#7b4125'],[.54,'#261a24']])arc(x,y,r*f,c);
    arc(x+6,y-3,r*.34,'#f2ac50');arc(x+10,y-6,r*.33,'#261a24');
  }
  for(let j=0;j<11;j++)arc(301-j*12,54+j*10,4,'#fff5d8');
  const map=new T.CanvasTexture(sheet);map.colorSpace=T.SRGBColorSpace;
  map.repeat.set(4.4,4);map.offset.y=.58;
  const mat=new T.MeshLambertMaterial({side:T.DoubleSide,map,emissiveMap:map,emissive:0x714629});
  return {geo,mat};
}

export function hotelDetails({scene,animations,box,orb,tube,shape,lit,bright,glow,sign}){
  const brass=new T.MeshStandardMaterial({color:0xf6bb52,metalness:.36,roughness:.29,emissive:0x492100});
  const gold=new T.MeshBasicMaterial({color:0xffdc79});
  const walnut=new T.MeshStandardMaterial({color:0x692f1f,roughness:.6});
  const lacquer=new T.MeshStandardMaterial({color:0x32130f,roughness:.37});
  function piece(parent,geo,mat,x,y,z){
    const m=new T.Mesh(geo,mat);m.position.set(x,y,z);parent.add(m);return m;
  }
  function board(parent,mat,x,y,z,w,h,d,r=.012){
    return piece(parent,new RoundedBoxGeometry(w,h,d,2,r),mat,x,y,z);
  }
  const moon=new T.Shape();
  moon.moveTo(.052,.143);
  moon.bezierCurveTo(-.18,.18,-.18,-.18,.052,-.143);
  moon.bezierCurveTo(-.055,-.082,-.055,.082,.052,.143);
  const crescent=new T.ExtrudeGeometry(moon,{depth:.012,bevelThickness:.005,bevelSize:.004,bevelSegments:2});
  // A real bow, shank and warded bit on a velvet stand.
  const key=new T.Group();
  key.position.set(.9,1.75,-15.52);scene.add(key);
  board(scene,lacquer,.9,1.45,-15.66,.65,.079,.44,.025);
  board(scene,brass,.9,1.49,-15.66,.58,.012,.37);
  board(scene,lacquer,.9,1.76,-15.69,.43,.54,.08,.032);
  board(scene,brass,.9,2.025,-15.69,.46,.025,.11);
  piece(key,new T.TorusGeometry(.115,.017,10,40),brass,0,.118,0);
  piece(key,crescent,gold,.018,.118,.003).scale.setScalar(.57);
  piece(key,new T.CylinderGeometry(.017,.02,.262,16),brass,0,-.123,0);
  for(const y of [-.026,-.053,-.22])piece(key,new T.CylinderGeometry(.029,.029,.014,18),gold,0,y,0);
  for(const y of [-.145,-.173,-.209])board(key,brass,.045,y,0,y===-.173?.051:.086,.02,.025);
  animations.push(t=>{key.rotation.y=.26*Math.sin(t*1.6);});
  // The swarm leaves the chandelier and flies ahead of the player to the east wing.
  const {geo:wingGeo,mat:silk}=mothWing();
  const body=new T.Group(),art=sculpt();
  art.ball(body,0x904021,0,-.016,0,.016,.056,.015);
  art.ball(body,0xe3a44b,0,.014,0,.023,.026,.021);
  for(const s of [-1,1]){
    art.ball(body,0x45231b,s*.012,.031,.013,.007);
    art.cord(body,0xa46131,.0026,[[s*.008,.026,0],[s*.02,.056,.007],[s*.051,.077,.012]],8,.001);
  }
  for(let j=0;j<4;j++)art.ring(body,0xe1a554,0,-.019-j*.011,0,.015-j*.001,.002,Math.PI/2);
  art.finish();
  const trail=new T.CatmullRomCurve3([
    new T.Vector3(.4,3.46,-11.6),new T.Vector3(1.6,2.24,-14.82),
    new T.Vector3(5,2.25,-12.55),new T.Vector3(9,2.88,-11.6),
    new T.Vector3(11.35,2.25,-11.97),new T.Vector3(14.55,2.06,-12)
  ]);
  for(let i=0;i<5;i++){
    const moth=new T.Group();scene.add(moth);
    const wings=[];
    for(const s of [-1,1]){
      const w=piece(moth,wingGeo,silk,0,0,0);
      w.scale.x=s;
      wings.push(w);
    }
    moth.add(body.clone());
    let flight=0;
    animations.push((t,dt)=>{
      if(!key.visible)flight=Math.min(1.5,flight+dt*.146);
      const u=T.MathUtils.clamp(flight-i*.084,0,1);
      trail.getPointAt(u,moth.position);
      const a=t*(1.64+i*.142)+i*2.4;
      moth.position.x+=Math.sin(a)*(u===0?1.06:.29);
      moth.position.y+=Math.cos(a*1.64)*.34;
      moth.position.z+=Math.cos(a)*.46;
      moth.rotation.set(.28*Math.cos(a),-.4-u*.85,.68*Math.sin(a));
      wings[0].rotation.y=1.14*Math.sin(t*29+i);
      wings[1].rotation.y=-wings[0].rotation.y;
      moth.visible=leaf.visible;
    });
  }
  // Brass desk bell, sign-in book, pen, pleated lamps and labelled cubbies.
  for(const [y,w,h,c] of [[1.435,.39,.05,0x301711],[1.469,.35,.025,0xffd88b],[1.5,.32,.04,0x552c17],[1.67,.028,.09,0xffc655],[1.712,.08,.025,0xffe4a5]])tube(0,y,-15.72,w,h,c);
  shape(new T.SphereGeometry(.5,32,16,0,Math.PI*2,0,Math.PI/2),0,1.52,-15.72,.32,.28,.32,0xf9bc58);
  for(let i=0;i<7;i++)for(let j=0;j<4;j++){
    const x=(i-3)*.66;
    sign(x,1.61+.43*j,-17.115,.24,.087,String(501+i+j*7),'#794820','#f9ce7c');
  }
  box(-.96,1.428,-15.7,1.05,.036,.68,0x541d17);
  for(const s of [-1,1]){
    box(-.96+s*.24,1.457,-15.7,.47,.027,.63,0xf0ce9c,0,-s*.04);
    for(let j=0;j<10;j++)box(-.96+s*.24,1.476,-15.96+j*.054,.407,.002,.004,0x98522a,0,-s*.04);
    const x=s*2;
    for(const [y,w,h] of [[1.44,.42,.06],[1.486,.31,.035],[1.71,.075,.45],[2.53,.062,.19]])tube(x,y,-16,w,h,0xc98642);
    orb(x,1.77,-16,.26,.39,.26,0xb26329);
    shape(new T.CylinderGeometry(.27,.42,.47,40),x,2.24,-16,1,1,1,0xffcf75,0,0,0,bright);
    for(let j=0;j<32;j++){
      const a=j*Math.PI/16;
      box(x+.35*Math.sin(a),2.24,-16+.35*Math.cos(a),.012,.49,.013,0xc07932,a,0,-.31);
    }
    for(const v of [-1,1])tube(x,2.24+v*.235,-16,.72-v*.15,.026,0x965321);
    glow(x,2.2,-15.85,1.5,0xffb556,.42);
  }
  box(-1.13,1.506,-15.61,.031,.028,.42,0x180e0c,.43);
  // The brass outline stays in place while the inlaid door slides back.
  const frame=new T.Group(),leaf=new T.Group();frame.position.set(15.32,0,-12);frame.rotation.y=-Math.PI/2;
  scene.add(frame);frame.add(leaf);
  for(const s of [-1,1]){
    board(frame,walnut,1.04*s,1.58,0,.18,3.17,.28);
    board(frame,brass,1.03*s,1.56,.15,.035,3.08,.025);
    board(frame,brass,1.04*s,.14,.01,.22,.28,.31);
  }
  board(frame,walnut,0,3.19,0,2.39,.24,.32);
  board(frame,brass,0,3.2,.17,2.42,.054,.037);
  board(leaf,lacquer,0,1.57,0,1.94,3.06,.12);
  for(const x of [-.447,.447])for(const [y,h] of [[.61,.9],[2.12,1.69]]){
    board(leaf,walnut,x,y,.069,.786,h,.06,.029);
    board(leaf,brass,x,y,.1,.692,h-.09,.024);
    board(leaf,lacquer,x,y,.12,.661,h-.125,.043,.02);
  }
  piece(leaf,new T.CylinderGeometry(.31,.31,.06,40),brass,0,1.93,.17).rotation.x=Math.PI/2;
  piece(leaf,new T.CylinderGeometry(.277,.277,.062,40),lacquer,0,1.93,.176).rotation.x=Math.PI/2;
  piece(leaf,crescent,gold,.045,1.93,.21).scale.setScalar(1.34);
  board(leaf,brass,-.75,1.18,.17,.13,.47,.044);
  piece(leaf,new T.SphereGeometry(.084,20,14),brass,-.75,1.24,.24);
  board(leaf,lacquer,-.75,1.075,.202,.019,.073,.019);
  // Night street seen through the open threshold.
  board(frame,new T.MeshBasicMaterial({color:0x152039}),0,1.53,-.155,2,3.05,.045);
  for(let i=0;i<7;i++)lit(15.33,.032,-12.82+i*.26,.09,.042,.14,0xffc56f);
  for(let i=0;i<15;i++)lit(15.445,1.36+.36*Math.sin(i*17),-12.87+i*.12,.018,.052,.049,i%3?0xf8c473:0x85ace7);
  let opened=false;
  animations.push((t,dt)=>{if(opened){leaf.position.x=Math.min(2.1,leaf.position.x+dt*3.2);leaf.visible=leaf.position.x<2.1;}});
  return {key,open(){opened=true;},get clear(){return leaf.position.x>1.83;}};
}

