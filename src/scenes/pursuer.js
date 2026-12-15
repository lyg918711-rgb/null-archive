import * as T from 'three';
import { joint, placeLeg, sculpt } from '../../public/assets/figure.js';

const soot=0x100f17, graphite=0x37313a, tendon=0x652f30, pewter=0x8f7770;
const bone=0xd3b397, ivory=0xffe8c1, pit=0x09050a, rust=0xa14b31;

// The porcelain skin is formed around three recessed cavities. The outer rim,
// socket lips, cracks and fasteners follow the same curved surface.
function mask(head,{ball,cord,add}){
  ball(head,soot,0,.126,-.018,.283,.381,.268);
  const surface=(x,y)=>{
    const bulge=Math.max(.05,1-(x/.31)**2-((y-.135)/.443)**2);
    return .123+.183*Math.sqrt(bulge)+.034*Math.exp(-x*x*230-(y-.074)**2*66);
  };
  const outline=new T.Shape();
  outline.moveTo(0,.51);
  outline.bezierCurveTo(.244,.5,.345,.289,.241,.048);
  outline.bezierCurveTo(.172,-.015,.157,-.228,.072,-.258);
  outline.quadraticCurveTo(0,-.285,-.072,-.258);
  outline.bezierCurveTo(-.157,-.228,-.172,-.015,-.241,.048);
  outline.bezierCurveTo(-.345,.289,-.244,.5,0,.51);
  const mouth=new T.Path();
  mouth.moveTo(0,.028);
  mouth.bezierCurveTo(.102,.026,.072,-.116,.045,-.19);
  mouth.quadraticCurveTo(0,-.233,-.045,-.19);
  mouth.bezierCurveTo(-.072,-.116,-.102,.026,0,.028);
  outline.holes.push(mouth);
  for(const side of [-1,1]){
    const eye=new T.Path();
    eye.absellipse(.119*side,.177,.088,.067,0,Math.PI*2,false,.26*side);
    outline.holes.push(eye);
  }
  // Tessellate long edges before curving the shell. This keeps the eye rims
  // on the same sphere as the brow even at an oblique viewing angle.
  const shell=new T.ExtrudeGeometry(outline,{curveSegments:14,depth:.012,bevelEnabled:true,
    bevelThickness:.009,bevelSize:.009,bevelSegments:3});
  const v=shell.attributes.position,points=[];
  function triangle(a,b,c,depth){
    const ab=a.distanceToSquared(b),bc=b.distanceToSquared(c),ca=c.distanceToSquared(a);
    const longest=Math.max(ab,bc,ca);
    if(depth>0&&longest>.003){
      if(longest===bc)[a,b,c]=[b,c,a];
      else if(longest===ca)[a,b,c]=[c,a,b];
      const m=a.clone().lerp(b,.5);
      triangle(a,m,c,depth-1);triangle(m,b,c,depth-1);
    }else for(const u of [a,b,c])points.push(u.x,u.y,u.z+surface(u.x,u.y));
  }
  const read=i=>new T.Vector3().fromBufferAttribute(v,i);
  for(let i=0;i<v.count;i+=3)triangle(read(i),read(i+1),read(i+2),14);
  const enamel=new T.BufferGeometry();
  enamel.setAttribute('position',new T.Float32BufferAttribute(points,3));
  enamel.computeVertexNormals();
  const smooth=new T.Vector3(),normal=enamel.attributes.normal;
  for(let i=0;i<normal.count;i++){
    const [x,y,z]=smooth.fromBufferAttribute(enamel.attributes.position,i);
    if(z-surface(x,y)<.0209)continue;
    smooth.set(surface(x-.001,y)-surface(x+.001,y),surface(x,y-.001)-surface(x,y+.001),.002).normalize();
    normal.setXYZ(i,smooth.x,smooth.y,smooth.z);
  }
  add(head,enamel,(x,y,z)=>z-surface(x,y)<.009?0x917866:
    Math.abs(x)>.204||y<-.125?0xc49d79:ivory);
  shell.dispose();
  ball(head,pit,0,-.077,.199,.103,.178,.063,-.36);
  const eyes=new T.Group();
  head.add(eyes);
  const glow=new T.MeshBasicMaterial({color:0xff531c,toneMapped:false});
  const cores=new T.MeshBasicMaterial({color:0xfff7c0,toneMapped:false});
  const bead=new T.SphereGeometry(1,16,10);
  const crack=(pts,width=.004)=>cord(head,0x46261e,width,pts.map(([x,y])=>[x,y,surface(x,y)+.021]),pts.length*3,.0015,5);
  for(const s of [-1,1]){
    ball(head,pit,.12*s,.176,.22,.109,.092,.05,0,s*.34,s*.24);
    for(const [mat,w,h,z] of [[glow,.029,.042,.27],[cores,.010,.029,.288]]){
      const iris=new T.Mesh(bead,mat);
      iris.scale.set(w,h,.021);iris.position.set(.108*s,.172,z);eyes.add(iris);
    }
    for(const [x,y] of [[.215,.271],[.199,.082],[.102,-.122]]){
      ball(head,graphite,x*s,y,surface(x,y)+.019,.014);
      ball(head,pewter,x*s,y,surface(x,y)+.029,.007);
    }
    for(let j=0;j<4;j++){
      const y=.056-j*.049,x=.164-.014*j;
      ball(head,pit,s*x,y,surface(x,y)+.021,.009,.021,.007,0,0,-s*.37);
    }
    // Jaw rails and narrow porcelain bars hang below the mouth.
    cord(head,graphite,.038,[[s*.23,.126,.133],[s*.239,.01,.124],[s*.137,-.181,.096],[s*.072,-.254,.113]],12,.016);
    for(let i=0;i<3;i++)cord(head,pewter,.006,[[s*.068,-.035-.043*i,.29-i*.014],
      [s*.041,-.045-.043*i,.286-i*.014],[s*.026,-.051-.043*i,.275-i*.014]],5,.002);
    cord(head,soot,.027,[[s*.225,.187,.118],[s*.318,.19,0],[s*.275,.085,-.231],[s*.133,-.135,-.19]]);
    ball(head,pewter,s*.269,.103,-.005,.051,.079,.079);
    ball(head,soot,s*.298,.103,-.005,.031,.054,.054);
  }
  crack([[-.046,.494],[-.028,.405],[-.057,.368],[-.043,.344],[-.083,.292],[-.092,.234]],.006);
  crack([[-.057,.368],[-.109,.369],[-.126,.34],[-.17,.337]]);
  crack([[.179,.137],[.216,.117],[.23,.071],[.19,.046]]);
  crack([[.134,.126],[.11,.078],[.12,.034],[.085,-.02],[.097,-.057]]);
  crack([[-.102,-.195],[-.083,-.147],[-.117,-.106]]);
  return eyes;
}

export function createPursuer(){
  const root=new T.Group();
  root.name='corridor-pursuer';
  const brush=sculpt(new T.MeshStandardMaterial({vertexColors:true,roughness:.39,metalness:.16}));
  const {ball,cord,loft,ring,finish}=brush;
  const body=joint(root,'pelvis',0,1.5,0);
  const chest=joint(body,'spine',0,.42,0);
  const head=joint(chest,'mask',0,.86,.224);
  const eyes=mask(head,brush);
  loft(body,soot,[[-.146,.12,.09],[-.05,.3,.175],[.095,.335,.22],[.249,.182,.14],[.515,.187,.138]]);
  loft(chest,graphite,[[-.12,.176,.114],[.092,.224,.143],[.343,.326,.183],[.583,.461,.19],
    [.669,.366,.17],[.731,.154,.126],[.89,.13,.14,.101]]);
  // An articulated sternum surrounded by asymmetrical, curved ribs.
  for(let j=0;j<11;j++){
    const y=-.293+j*.091,z=-.135-Math.max(0,y)*.12;
    ball(chest,pewter,0,y,z,.073,.053,.078);
    cord(chest,graphite,.04,[[0,y,z],[0,y+.056,z-.078],[0,y+.076,z-.146]],6,.006);
    if(j<4)ring(body,tendon,0,.188+j*.065,0,.163,.016,Math.PI/2,0,0,.84);
  }
  const pulse=new T.MeshBasicMaterial({color:0xff4115,toneMapped:false});
  const core=new T.Mesh(new T.SphereGeometry(1,18,14),pulse);
  core.position.set(0,.399,.225);core.scale.set(.042,.141,.036);chest.add(core);
  const dot=new T.Mesh(core.geometry,pulse);dot.position.set(0,.193,.218);dot.scale.setScalar(.044);chest.add(dot);
  const limbs=[];
  for(const s of [-1,1]){
    for(let j=0;j<7;j++){
      const y=.044+j*.081,w=.304+Math.sin(j*.38)*.166;
      const c=j===6?bone:j%2?0x89695a:0xa58772;
      cord(chest,c,.021+j*.0017,[[s*.067,y,.219],[s*w*.55,y+.062,.242],
        [s*w*.923,y+.103,.116],[s*w,y+.086,-.034],[s*w*.77,y+.054,-.163],[s*.044,y+.027,-.205]],20,.012);
    }
    cord(chest,tendon,.026,[[s*.066,.044,.219],[s*.084,.31,.22],[s*.07,.51,.247],[s*.138,.665,.126]]);
    cord(chest,soot,.066,[[s*.522,.572,0],[s*.328,.693,-.044],[s*.156,.792,.092],[s*.137,.913,.221]]);
    for(let j=0;j<3;j++){
      const X=s*(.13+j*.051);
      cord(chest,j===1?rust:graphite,.019,[[X,.624,.145],[s*(.28+j*.032),.772,.085],
        [s*(.217+j*.038),.806,-.113],[X,.609,-.256]]);
      cord(body,j===1?pewter:tendon,.027,[[s*(.26-j*.048),.073,.099],[X,.214,.154],
        [s*(.14+j*.031),.371,.124],[s*(.224+j*.036),.549,.106]],12,.013);
    }
    const side=s<0?'L':'R';
    const hip=joint(body,'hip.'+side,s*.207,0,0),knee=joint(hip,'knee.'+side,0,-.8,0);
    const ankle=joint(knee,'ankle.'+side,0,-.82,0);
    loft(hip,soot,[[-.791,.094,.088],[-.551,.111,.122],[-.313,.173,.158],[-.127,.186,.185],[.066,.132,.116]]);
    ball(hip,graphite,s*.052,-.33,.061,.105,.342,.107,-.055,.12,s*.12);
    cord(hip,tendon,.037,[[s*.102,-.012,.086],[s*.151,-.25,.094],[s*.083,-.609,.097],[0,-.802,.096]],13,.018);
    ball(knee,graphite,0,0,0,.125,.132,.123);
    ball(knee,pewter,0,.012,.097,.079,.114,.042);
    loft(knee,soot,[[-.84,.064,.067],[-.55,.076,.067],[-.22,.112,.139,-.039],[-.022,.083,.099]]);
    cord(knee,pewter,.029,[[0,-.063,.07],[0,-.266,.079],[0,-.451,.074],[0,-.78,.047]],10,.009);
    cord(knee,tendon,.032,[[s*.106,.02,0],[s*.115,-.268,-.046],[s*.068,-.583,-.079],[s*.064,-.816,-.047]],12,.008);
    ball(ankle,soot,0,-.009,.076,.116,.087,.217,-.084);
    for(let j=-1;j<=1;j++){
      const f=j*.069;
      cord(ankle,graphite,.044,[[f,-.009,.088],[f,-.031,.222],[f*1.4,-.03,.311],[f*1.6,-.064,.381]],9,.011);
    }
    const shoulder=joint(chest,'shoulder.'+side,s*.534,.589,0);
    ball(shoulder,graphite,0,0,0,.179,.189,.184);
    loft(shoulder,soot,[[-.984,.071,.074],[-.602,.084,.088],[-.318,.13,.125],[-.1,.133,.128],[.012,.087,.094]]);
    for(let i=0;i<3;i++){
      const x=s*(.028+.044*i);
      cord(shoulder,i===1?pewter:tendon,.025,[[x,.145,-.046],[x,.051,.163],[x,-.219,.103],[x*.68,-.592,.061],[x*.52,-.941,.058]],14,.008);
    }
    const elbow=joint(shoulder,'elbow.'+side,0,-.96,0);
    ball(elbow,graphite,0,0,0,.115,.118,.128);
    for(const k of [-1,1]){
      cord(elbow,k===s?pewter:graphite,.056,[[0,0,0],[k*.09,-.169,-.018],[k*.079,-.52,.02],[k*.031,-.923,.006]],14,.031);
      ring(elbow,rust,0,-.79+k*.036,0,.075,.012,Math.PI/2,0,0,.69);
    }
    cord(elbow,tendon,.041,[[.021,0,.067],[0,-.343,-.087],[-.021,-.711,.02],[0,-.96,.014]],12,.016);
    const hand=joint(elbow,'wrist.'+side,0,-.949,0);
    ball(hand,graphite,0,-.103,0,.127,.18,.074);
    const fingers=joint(hand,'digits.'+side,0,-.216,0);
    for(let i=0;i<4;i++){
      const x=s*(i-1.5)*.061,len=[.304,.37,.328,.239][i];
      cord(hand,pewter,.014,[[x*.45,-.012,.048],[x*.78,-.106,.076],[x,-.217,.043]],6,.009);
      cord(fingers,graphite,.035,[[x,0,.015],[x*1.42,-len*.52,.054],[x*1.69,-len*.86,.129],[x*1.68,-len,.195]],10,.014);
      ball(fingers,pewter,x*1.42,-len*.52,.052,.023,.029,.031);
      cord(fingers,bone,.018,[[x*1.69,-len*.86,.128],[x*1.68,-len,.195],[x*1.54,-len+.006,.262]],7,.001);
    }
    cord(hand,graphite,.052,[[-s*.065,-.059,0],[-s*.175,-.175,.07],[-s*.182,-.278,.172],[-s*.139,-.323,.22]],11,.01);
    // Loose leads attached at the back of the collar sway independently.
    const leads=joint(chest,'leads.'+side,s*.377,.646,-.077);
    for(let i=0;i<4;i++){
      const k=.13*i;
      cord(leads,i===1?tendon:soot,.024,[[0,0,0],[s*(.14+k*.62),.174+k*.24,-.242],
        [s*(.254+k),.047-k*.68,-.483],[s*(.19+k),-.297-k,-.66],
        [s*(.276+k),-.505-k*1.38,-.801-k]],22,.004);
    }
    limbs.push({s,hip,knee,ankle,shoulder,elbow,hand,fingers,leads});
  }
  finish();
  let phase=0,elapsed=0;
  function advance(distance,dt,range=8){
    elapsed+=dt;
    phase+=distance*Math.PI/1.05;
    const stride=Math.min(1,distance/Math.max(.001,dt*1.9));
    const reach=1-T.MathUtils.smoothstep(range,1.6,5.6);
    body.position.y=1.5-.042*Math.cos(phase*2)*stride;
    body.position.x=.042*Math.sin(phase)*stride;
    chest.rotation.set(.34+.044*Math.sin(phase*2)*stride+.17*reach,.188*Math.cos(phase)*stride,.047*Math.sin(phase));
    head.rotation.set(-.21+.047*Math.sin(elapsed*6)+reach*.116,-.135*Math.cos(phase),.082*Math.sin(elapsed*3.6));
    eyes.scale.y=1-.077*Math.cos(phase);
    pulse.color.setRGB(1,.043+.062*(1+Math.sin(elapsed*7)),.009);
    for(const leg of limbs){
      const {s,shoulder,elbow,hand,fingers,leads}=leg;
      const u=((phase/(2*Math.PI))+(s===1?0:.5))%1;
      const lift=u<.5?0:Math.sin((u-.5)*2*Math.PI);
      const z=stride*(u<.5?.525-u*2.1:-.525*Math.cos((u-.5)*2*Math.PI));
      placeLeg(leg,body.position.y-.094-lift*.35*stride,z,.38*lift*stride);
      shoulder.rotation.set(-.48+z*(1.35-.67*reach)-.92*reach,0,s*(.266+.071*Math.sin(elapsed*5)));
      elbow.rotation.x=-.49-.24*Math.cos(phase)*s;
      hand.rotation.set(.26*Math.sin(elapsed*6+s)-reach*.32,s*.32,s*.174);
      fingers.rotation.x=-.24+.25*Math.sin(phase+s)+reach*.23;
      leads.rotation.set(.157*Math.cos(phase+s),.188*Math.sin(phase+s),s*.12*Math.cos(phase*2));
    }
  }
  advance(0,0);
  return {root,advance};
}
