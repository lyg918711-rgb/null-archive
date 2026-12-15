import * as T from 'three';
import {joint,sculpt} from './figure.js';

const gold=0xffc36b,cream=0xf8e4bc,black=0x181221,pink=0xe83a60,teal=0x198f9b;

function porter(head,{loft,ball,box,ring,cord}){
  // Smooth, deliberately featureless face with a sculpted jaw and ears.
  loft(head,0xe7c9a9,[[-.047,.012,.014,.092],[-.03,.061,.069,.071],
    [.018,.098,.122,.027],[.089,.125,.152],[.178,.129,.143],[.238,.086,.084],[.259,.002]],36);
  loft(head,black,[[.202,.137,.156],[.235,.153,.169],[.297,.173,.184],[.316,.127,.14],[.32,.002]]);
  ball(head,black,0,.207,.116,.158,.014,.13,.062);
  for(const y of [.225,.292])ring(head,gold,0,y,0,y<.25?.147:.17,.005,Math.PI/2,0,0,1.09);
  ball(head,gold,0,.264,.181,.033,.029,.009);
  for(const s of [-1,1]){
    box(head,black,s*.008,.266,.191,.006,.028,.003);
    ball(head,0xd4ab87,s*.126,.072,-.003,.021,.047,.029);
    ball(head,gold,s*.141,.22,.057,.012);
    cord(head,gold,.005,[[s*.141,.219,.056],[s*.107,.214,.156],[0,.211,.19]],9);
  }
}

function partyFace(head,{loft,ball,cord,ring}){
  const amber=0xffad31;
  ball(head,amber,0,.11,0,.181,.195,.169);
  for(const s of [-1,1]){
    ball(head,black,s*.068,.13,.155,.023,.041,.013,0,s*.34,s*.076);
    ball(head,cream,s*.068-.004,.144,.167,.007);
    ball(head,pink,s*.117,.091,.127,.028,.017,.009,0,s*.637);
    cord(head,black,.007,[[s*.045,.185,.151],[s*.072,.196,.135],[s*.095,.182,.131]],8,.003);
  }
  const grin=Array.from({length:13},(_,i)=>{
    const x=(i-6)*.016;
    return [x,.032+4.88*x*x,.155-.97*x*x];
  });
  cord(head,black,.01,grin,22);
  for(let i=0;i<5;i++){
    const y=.253+.052*i,r=.118-i*.022;
    loft(head,[pink,cream,teal,cream,pink][i],[[y,r,r,0,i*.009],[y+.052,r-.022,r-.022,0,(i+1)*.009]]);
  }
  ring(head,teal,0,.26,0,.118,.012,Math.PI/2);
  ball(head,cream,.045,.52,0,.038);
}

export function attendant(x,y,z,party=false){
  const root=new T.Group();root.position.set(x,y,z);
  root.name=party?'party-host':'hotel-porter';
  const cloth=party?0xb6355b:0x344667,trim=party?teal:0x1d2237;
  const brush=sculpt(new T.MeshStandardMaterial({vertexColors:true,metalness:.08,
    roughness:.56,emissive:party?0x25160e:0x111221}));
  const {ball,box,cord,loft,ring,finish}=brush;
  loft(root,cloth,[[.788,.21,.155],[.837,.216,.152],[1.056,.171,.122],[1.27,.227,.144],
    [1.365,.257,.132],[1.426,.135,.098],[1.44,.07,.075]]);
  loft(root,cream,[[1.375,.078],[1.555,.071]]);
  ball(root,cream,0,1.335,.132,.084,.099,.017);
  box(root,trim,0,1.198,.143,.023,.289,.019);
  box(root,gold,.139,1.294,.119,.085,.032,.016,0,.447);
  for(let i=0;i<4;i++)box(root,black,.116+.01*i,1.293,.141-.005*i,.005,.013,.004);
  const head=joint(root,'head',0,1.514,0);
  if(party)partyFace(head,brush);else porter(head,brush);
  const arms=[];
  for(const s of [-1,1]){
    cord(root,trim,.036,[[s*.117,1.417,.082],[s*.094,1.337,.139],[0,1.19,.137]],12,.008);
    cord(root,gold,.006,[[s*.142,1.411,.097],[s*.092,1.282,.162],[0,1.186,.149]]);
    for(let i=0;i<4;i++)ball(root,gold,s*.072,1.17-i*.072,.132,.015);
    box(root,trim,s*.129,.95,.119,.093,.026,.021,0,s*.38,s*.1);
    ball(root,party?teal:0x9e2e32,s*.039,1.372,.161,.045,.025,.018,0,0,s*.264);
    ball(root,gold,0,1.371,.18,.019);
    const trouser=joint(root,'leg.'+s,s*.096,0,0);
    loft(trouser,trim,[[.073,.076],[.137,.088],[.435,.079],[.497,.077],[.74,.103],[.86,.108]]);
    cord(trouser,gold,.006,[[.08*s,.116,0],[.082*s,.409,0],[.107*s,.784,0]],8);
    ball(trouser,black,0,.054,.041,.085,.056,.153);
    ball(trouser,black,0,.105,-.007,.078,.092,.09);
    const arm=joint(root,'sleeve.'+s,s*.229,1.34,0);
    loft(arm,cloth,[[-.34,.063],[-.125,.079],[-.01,.081],[.056,.047],[.073,.002]]);
    const fore=joint(arm,'elbow.'+s,0,-.31,0);
    ball(fore,cloth,0,0,0,.063);
    loft(fore,cloth,[[-.28,.054],[-.15,.067],[0,.063]]);
    for(const y of [-.243,-.211])ring(fore,gold,0,y,0,.06,.006,Math.PI/2);
    loft(fore,cream,[[-.308,.045],[-.27,.058]]);
    const hand=joint(fore,'glove.'+s,0,-.296,0);
    ball(hand,cream,0,-.045,0,.051,.061,.033);
    ball(hand,cream,-s*.047,-.048,.017,.019,.042,.018,.18,0,-s*.44);
    for(let i=-1.5;i<2;i++){
      ball(hand,cream,i*.024,-.105+.012*Math.abs(i),.008,.012,.048,.013,-.12,0,i*.126);
    }
    arms.push({arm,fore,hand,s});
  }
  if(party)for(let i=0;i<18;i++){
    const a=i*Math.PI/9;
    ball(root,i%2?cream:gold,.115*Math.sin(a),1.445,.116*Math.cos(a),.029,.042,.065,-.37,a);
  }
  finish();
  function track(player,t){
    const dx=player.x-x,dz=player.z-z;
    const dir=Math.atan2(dx,dz)-root.rotation.y;
    const near=Math.hypot(dx,dz);
    head.rotation.y=T.MathUtils.clamp(Math.atan2(Math.sin(dir),Math.cos(dir)),-1.16,1.16);
    head.rotation.z=party?.137*Math.sin(t*1.2):.087*Math.sin(t*.7);
    head.rotation.x=party?.034*Math.cos(t*4):.29*(1-T.MathUtils.smoothstep(near,3,5.5));
    for(const {arm,fore,hand,s} of arms){
      const wave=party&&s>0?1-T.MathUtils.smoothstep(near,5,6):0;
      arm.rotation.z=s*(.123+wave*1.19);
      fore.rotation.set(-.134-wave*.174,0,wave*(1.674+.22*Math.sin(t*4.3)));
      hand.rotation.z=wave*.3*Math.cos(t*4.3);
    }
  }
  track({x,z:z+9},0);
  return {root,track};
}
