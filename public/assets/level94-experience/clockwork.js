import * as T from 'three';
import { joint, sculpt, placeLeg, contactShadow } from '../figure.js';

const ink=0x170f1c, navy=0x233247, lacquer=0xad2032, wine=0x651429;
const brass=0xedab49, bronze=0x865431, silk=0xffe1ac, enamel=0xffd3a2, pearl=0xffffe6;
const tau=Math.PI*2;

function toyFace(head,{ball,cord,loft,ring,box}){
  // The ivory face is a turned wooden shell. The overhanging cheeks and
  // separate eye sockets catch the warm light from below the brim.
  loft(head,enamel,[[-.209,.012],[-.185,.148,.128,.031],[-.124,.28,.26,.022],
    [-.021,.403,.366,.009],[.132,.482,.443],[.265,.5,.473],[.366,.491,.463],
    [.505,.45,.424],[.654,.361,.342],[.714,.235],[.733,.012]],56);
  ring(head,bronze,0,.245,0,.5,.007,0,0,0,.95);
  const zAt=x=>Math.sqrt(1-(x/.49)**2);
  const eyes=[];
  for(const s of [-1,1]){
    ball(head,brass,.49*s,.249,0,.075,.116,.093);
    ball(head,wine,.529*s,.248,0,.053,.083,.068);
    ball(head,brass,.57*s,.25,0,.026,.036,.031);
    const socket=joint(head,'socket.'+s,s*.184,.352,.426);
    socket.rotation.y=s*.362;
    ball(socket,0x77382b,0,0,0,.128,.157,.033);
    ring(socket,bronze,0,0,.012,.119,.009,0,0,0,1.2);
    ball(socket,ink,0,0,.018,.115,.144,.052);
    const iris=joint(socket,'iris.'+s,-s*.014,0,.064);
    const led=new T.Mesh(new T.SphereGeometry(1,22,14),new T.MeshBasicMaterial({color:0xffc862}));
    led.scale.set(.056,.079,.018);iris.add(led);
    ball(iris,ink,0,-.003,.012,.033,.057,.015);
    ball(iris,pearl,-.015,.036,.027,.014);
    ball(iris,silk,.019,-.029,.025,.007);
    eyes.push(iris);
    cord(head,ink,.022,[[s*.074,.525,.421],[s*.163,.57,.381],[s*.239,.546,.352],[s*.301,.498,.315]],14,.008);
    // Red spirals and little tear drops painted onto the cheek plates.
    const cheek=joint(head,'rouge.'+s,s*.312,.157,.339);
    cheek.rotation.set(.18,.71*s,0,'YXZ');
    ball(cheek,lacquer,0,0,0,.096,.084,.029);
    const curl=[];
    for(let i=0;i<=30;i++){
      const a=i*.335,r=.003+.00221*i;
      curl.push([s*r*Math.cos(a),r*Math.sin(a),.031-r*.115]);
    }
    cord(cheek,0xff995a,.006,curl,34,.004);
    ball(head,ink,s*.175,.168,.428,.018,.028,.009,.12,s*.32);
    cord(head,ink,.015,[[s*.175,.163,.428],[s*.164,.141,.422],[s*.153,.112,.413]],6,.001);
  }
  ball(head,wine,0,.238,.476,.091,.081,.075);
  ball(head,0xda3028,0,.248,.507,.078,.074,.064);
  ball(head,0xffb588,-.021,.284,.56,.019,.011,.006);
  // Crescent grin follows the roundness of the chin.
  const lip=(x,offset=0)=>[x,.031+1.27*x*x+offset,(.418+.47*(1.27*x*x)+offset*.71)*zAt(x)];
  const smile=Array.from({length:19},(_,i)=>lip((i-9)*.028));
  cord(head,ink,.015,smile,36);
  for(const s of [-1,1]){
    ball(head,wine,...lip(s*.253),.034,.022,.015,.25,.57*s,s*.41);
    cord(head,0x5b2c27,.005,[[s*.203,.076,.402],[s*.181,.008,.361],[s*.129,-.105,.256]],9,.003);
  }
  cord(head,0x3f1020,.032,smile.slice(2,-2),34,.032,12);
  for(let i=-5;i<=5;i++){
    const x=i*.031;
    const [u,y,z]=lip(x);
    box(head,silk,u,y-.012,z+.028,.027,.042,.012,.52,x*2,x*2.41);
  }
  // Top hat with rolled brim, grosgrain ribbon and punched brass numerals.
  const hat=joint(head,'hat',0,.631,0);
  hat.rotation.z=-.075;
  loft(hat,navy,[[-.006,.014],[0,.511],[.021,.556],[.045,.56],[.072,.507],
    [.077,.341],[.132,.334],[.29,.352],[.383,.382],[.406,.353],[.411,.001]],48);
  ring(hat,brass,0,.043,0,.556,.009,Math.PI/2);
  loft(hat,lacquer,[[.09,.347],[.215,.352]],48);
  for(const [y,r] of [[.096,.352],[.212,.356],[.383,.38]])ring(hat,brass,0,y,0,r,.012,Math.PI/2);
  for(let i=0;i<16;i++){
    const a=i*tau/16;
    box(hat,wine,.351*Math.sin(a),.155,.351*Math.cos(a),.057,.057,.014,0,a,Math.PI/4);
  }
  ball(hat,ink,0,.192,.359,.129,.129,.035);
  ring(hat,brass,0,.192,.365,.124,.013);
  ring(hat,brass,-.041,.221,.397,.027,.008);
  cord(hat,brass,.009,[[-.014,.22,.397],[-.02,.162,.397],[-.062,.141,.397]],9);
  box(hat,brass,.056,.195,.397,.016,.11,.016);
  box(hat,brass,.036,.176,.397,.078,.014,.016);
  box(hat,brass,.016,.214,.397,.015,.082,.016,0,0,-.52);
  return eyes;
}

function tunic(trunk,{ball,box,ring,loft,cord}){
  loft(trunk,lacquer,[[-.043,.295,.211],[.043,.322,.224],[.215,.274,.209],
    [.422,.312,.233],[.61,.337,.252],[.72,.29,.227],[.814,.135,.137]],36);
  loft(trunk,navy,[[.022,.316,.232],[.089,.323,.238],[.152,.302,.233]]);
  ring(trunk,brass,0,.085,0,.317,.012,Math.PI/2,0,0,.738);
  box(trunk,brass,0,.088,.236,.142,.101,.031);
  box(trunk,ink,0,.088,.254,.104,.069,.016);
  ball(trunk,brass,0,.088,.269,.031,.026,.012);
  // Parade braid and fringed epaulettes.
  for(const s of [-1,1]){
    cord(trunk,brass,.009,[[s*.178,.158,.17],[s*.202,.374,.18],[s*.228,.592,.181],[s*.228,.712,.154]]);
    for(let i=0;i<4;i++){
      const y=.216+i*.112,w=.161+i*.016,z=.182+i*.012;
      cord(trunk,brass,.013,[[0,y,.221+i*.012],[s*w*.44,y-.022,z+.036],[s*w,y+.017,z]],10);
      ball(trunk,bronze,s*w,y+.017,z,.038);
      ball(trunk,brass,s*w,y+.019,z+.016,.03);
    }
    ball(trunk,wine,s*.348,.586,0,.112,.09,.112);
    ball(trunk,brass,s*.352,.673,0,.139,.054,.161);
    for(let i=0;i<9;i++){
      const a=Math.PI*i/8;
      const x=s*(.352+.121*Math.sin(a)),z=.143*Math.cos(a);
      cord(trunk,brass,.014,[[x,.681,z],[x+s*.017,.644,z],[x+s*.027,.552+.026*Math.cos(2*a),z]],5,.01,5);
    }
    ball(trunk,navy,s*.103,.698,.239,.124,.084,.046,0,0,s*.32);
    ball(trunk,brass,s*.107,.695,.274,.066,.043,.016,0,0,s*.32);
  }
  ball(trunk,wine,0,.695,.29,.063,.061,.044);
  for(let i=0;i<26;i++){
    const a=tau*i/26;
    ball(trunk,i%2?0xf3d7a2:0xd2ad7c,.215*Math.sin(a),.812,.205*Math.cos(a),.046,.056,.136,-.23,a);
  }
  loft(trunk,bronze,[[.778,.109],[.97,.099]]);
  for(let i=0;i<4;i++)ring(trunk,brass,0,.827+i*.052,0,.103,.011,Math.PI/2);
  // Escapement and a continuously turning double-loop winding key.
  ball(trunk,navy,0,.422,-.235,.226,.212,.06);
  ring(trunk,brass,0,.422,-.268,.182,.022);
  const key=joint(trunk,'winding-key',0,.422,-.291);
  for(let i=0;i<12;i++){
    const a=i*tau/12;
    box(key,brass,.132*Math.cos(a),.132*Math.sin(a),0,.053,.031,.034,0,0,a);
  }
  ring(key,bronze,0,0,0,.094,.026);
  cord(key,brass,.052,[[0,0,0],[0,0,-.22],[0,0,-.43]],8,.037,16);
  for(const s of [-1,1]){
    ring(key,brass,s*.172,0,-.404,.177,.038,0,0,0,.794);
    ring(key,bronze,s*.172,0,-.433,.177,.011,0,0,0,.794);
  }
  ball(key,brass,0,0,-.414,.077);
  return key;
}

export function makeClockworkDoll(){
  const doll=new T.Group();
  doll.name='clockwork-94';
  const brush=sculpt(new T.MeshStandardMaterial({vertexColors:true,metalness:.12,roughness:.423}));
  const {ball,box,loft,ring,cord,finish}=brush;
  const base=joint(doll,'pelvis',0,.963,0);
  const trunk=joint(base,'tunic',0,.046,0);
  const neck=joint(trunk,'head',0,.949,0);
  const key=tunic(trunk,brush), eyes=toyFace(neck,brush);
  const legs=[];
  ball(base,navy,0,-.003,0,.303,.173,.221);
  for(const s of [-1,1]){
    const hip=joint(base,'hip.'+s,s*.149,0,0),knee=joint(hip,'knee.'+s,0,-.46,0);
    const ankle=joint(knee,'ankle.'+s,0,-.48,0);
    loft(hip,navy,[[-.4,.093],[-.361,.117],[-.197,.129],[-.032,.143],[.029,.103]]);
    cord(hip,brass,.014,[[s*.09,-.015,0],[s*.132,-.224,0],[s*.101,-.378,0]]);
    ring(hip,brass,0,-.367,0,.106,.016,Math.PI/2);
    ball(knee,bronze,0,0,0,.104);
    ball(knee,brass,s*.081,0,0,.033,.069,.069);
    box(knee,ink,s*.113,0,0,.006,.009,.072,.79);
    loft(knee,enamel,[[-.44,.064],[-.269,.075],[-.177,.094],[-.065,.087]]);
    for(let i=0;i<3;i++)ring(knee,i===1?brass:lacquer,0,-.096-.032*i,0,.09,.013,Math.PI/2);
    loft(ankle,navy,[[-.061,.094],[.082,.094],[.133,.108],[.15,.12],[.18,.118]]);
    ring(ankle,brass,0,.164,0,.116,.013,Math.PI/2);
    ball(ankle,ink,0,-.059,.067,.139,.065,.224);
    ball(ankle,navy,0,-.005,.092,.134,.098,.213,-.039);
    box(ankle,brass,0,.088,.112,.098,.062,.042,-.37);
    box(ankle,ink,0,.09,.136,.059,.032,.016,-.37);
    const shoulder=joint(trunk,'shoulder.'+s,s*.352,.586,0);
    const elbow=joint(shoulder,'elbow.'+s,0,-.469,0);
    const wrist=joint(elbow,'wrist.'+s,0,-.411,0);
    loft(shoulder,lacquer,[[-.404,.079],[-.259,.114],[-.103,.133],[.009,.108],[.056,.068]]);
    ring(shoulder,brass,0,-.363,0,.092,.018,Math.PI/2);
    ball(elbow,bronze,0,0,0,.099);
    ball(elbow,brass,.08*s,0,0,.032,.059,.059);
    loft(elbow,enamel,[[-.343,.063],[-.141,.081],[-.033,.068]]);
    loft(elbow,navy,[[-.43,.094],[-.311,.104],[-.273,.111]]);
    for(const y of [-.292,-.398])ring(elbow,brass,0,y,0,.102,.012,Math.PI/2);
    box(elbow,brass,0,-.342,.102,.044,.044,.011,0,0,Math.PI/4);
    ball(wrist,silk,0,-.095,0,.096,.108,.08);
    ball(wrist,silk,-s*.078,-.111,.049,.051,.076,.039,.42,0,-s*.51);
    for(let j=0;j<4;j++){
      const x=(j-1.5)*.042;
      ball(wrist,silk,x,-.181+.011*Math.abs(j-1),.022,.026,.068,.036,-.26,0,.065*(j-1.5));
    }
    legs.push({s,hip,knee,ankle,shoulder,elbow,wrist});
  }
  finish();
  const glow=new T.PointLight(0xffdda6,3.45,3.84);
  glow.position.set(-.56,2.36,1.57);doll.add(glow);
  const moonlit=new T.PointLight(0xb5cbff,2.38,3.41);
  moonlit.position.set(1.12,1.88,-1.52);doll.add(moonlit);
  const shadow=contactShadow(doll,1.48,1.89);

  let distance=0;
  function pose(step,frame,range,terrain){
    const cos=Math.cos(doll.rotation.y),sin=Math.sin(doll.rotation.y),p=doll.position;
    const ground=(x,z)=>terrain?terrain(p.x+cos*x+sin*z,p.z+cos*z-sin*x)-p.y:0;
    for(let i=0;i<shadow.count;i++)shadow.setY(i,ground(shadow.getX(i),shadow.getZ(i)));
    shadow.needsUpdate=true;
    distance+=step;
    const phase=distance*tau/1.44, stride=step>0?1:0;
    const stare=1-T.MathUtils.smoothstep(range,1.2,8);
    base.position.y=.973-.025*Math.cos(phase*2)*stride;
    trunk.rotation.set(.044+.086*stare,.083*Math.cos(phase),.037*Math.sin(phase));
    key.rotation.z=-Math.floor(distance*8)*Math.PI/24;
    neck.rotation.set(.041+.077*stare,-trunk.rotation.y,.157*Math.sin(Math.floor(frame/13)*3.89));
    for(const iris of eyes){
      iris.position.y=-.014*stare;
      iris.scale.y=frame%53===0?.091:1;
    }
    for(const leg of legs){
      const {s,shoulder,elbow,wrist}=leg;
      const u=(distance/1.44+(s===1?0:.5))%1;
      const lift=u<.5?0:stride*Math.sin((u-.5)*tau);
      const z=stride*(u<.5?.36-1.44*u:-.36*Math.cos((u-.5)*tau));
      const h=ground(leg.hip.position.x,z+.067);
      placeLeg(leg,base.position.y-.121-lift*.224-h,z,.24*lift);
      shoulder.rotation.set(-.1+z*1.86-.98*stare,0,s*.31);
      elbow.rotation.x=-.243+.257*s*Math.sin(phase)-.21*stare;
      wrist.rotation.set(.075*s*Math.cos(phase),s*.34,-s*.22);
    }
  }
  pose(0,1,16);
  return {doll,pose};
}
