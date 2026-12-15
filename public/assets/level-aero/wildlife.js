import * as T from 'three';

// Components share one instance transform and vertex animation per animal.
// Geometry is built only once and never consumes the island's seeded RNG.
function pieces(){
  const parts=[];
  function oval(x,y,z,w,h,d,tint,n=8,m=5){
    const g=new T.SphereGeometry(1,n,m).scale(w,h,d).translate(x,y,z);
    const pos=g.attributes.position, colors=[], c=new T.Color();
    for(let i=0;i<pos.count;i++){
      if(typeof tint==='function')tint(c,pos.getX(i),pos.getY(i),pos.getZ(i));
      else c.set(tint);
      colors.push(c.r,c.g,c.b);
    }
    g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    parts.push(g);
  }
  // Each successive pair defines the two edges of a fin or wing section.
  function ribbon(rows){
    const xyz=[],rgb=[],idx=[],c=new T.Color();
    for(const [a,b,col,tip=col] of rows){
      const i=xyz.length/3;
      xyz.push(...a,...b);
      for(const color of [col,tip]){c.set(color);rgb.push(c.r,c.g,c.b);}
      if(i)idx.push(i-2,i-1,i,i,i-1,i+1);
    }
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
    g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
    g.setIndex(idx);
    g.computeVertexNormals();
    parts.push(g);
  }
  return {parts,oval,ribbon};
}

const pearl=0xffffff,ink=0x11243e;

export function shoalFish(){
  const {parts,oval,ribbon}=pieces();
  const dusk=new T.Color(0x664799),light=new T.Color(0xfff4c6);
  oval(0,0,0,.532,.238,.168,(c,x,y)=>{
    c.set(pearl).lerp(dusk,T.MathUtils.smoothstep(y,.012,.24)*.75);
    if(y<0)c.lerp(light,-y*3).multiplyScalar(1-y*3.5);
    if(x<.21)c.multiplyScalar(.88+.12*Math.cos(38*x-4*y));
  },20,12);
  ribbon([
    [[.214,.203,0],[.216,.223,0],0xd58549],
    [[.007,.222,0],[-.08,.366,0],pearl,0x652956],
    [[-.208,.193,0],[-.268,.292,0],0xffc683,0xb26465],
    [[-.383,.148,0],[-.361,.173,0],pearl,0x723254]
  ]);
  for(const s of [-1,1]){
    // Forked caudal fin, paired pectoral fins, gill covers and eyes.
    ribbon([
      [[-.393,0,0],[-.397,.108*s,0],pearl],
      [[-.549,0,0],[-.6,.105*s,0],0xffc47b,pearl],
      [[-.665,0,0],[-.763,.214*s,0],0xe78147,0xf8c696],
      [[-.757,.115*s,0],[-.864,.259*s,0],0xf2b07b,0x703863]
    ]);
    ribbon([
      [[.16,-.056,.152*s],[.131,.039,.161*s],0xffdda5],
      [[-.036,-.157,.249*s],[-.054,-.006,.241*s],0xdf805d,pearl],
      [[-.187,-.157,.296*s],[-.112,-.051,.273*s],0x8f4759,0xf1a862]
    ]);
    ribbon([
      [[.261,.112,.126*s],[.277,.108,.126*s],0xffdea0],
      [[.197,.039,.161*s],[.225,.041,.161*s],0x764f57,pearl],
      [[.205,-.072,.155*s],[.221,-.072,.155*s],0xa97162,pearl],
      [[.272,-.131,.114*s],[.284,-.125,.114*s],0xffca80]
    ]);
    oval(.356,.05,.119*s,.058,.055,.017,0xffde8a);
    oval(.362,.05,.132*s,.039,.04,.017,ink);
    oval(.375,.065,.148*s,.011,.011,.005,pearl,6,4);
  }
  return parts;
}

export function seaGull(){
  const {parts,oval,ribbon}=pieces();
  const mist=0xb0c6d6,slate=0x526078;
  oval(0,0,0,.116,.105,.383,pearl,12,8);
  oval(0,.066,.304,.096,.093,.123,pearl,10,7);
  oval(0,.046,.436,.034,.024,.097,0xe7a32e);
  for(const s of [-1,1]){
    oval(.082*s,.086,.345,.014,.016,.018,ink,6,4);
    ribbon([
      [[.056*s,.031,.159],[.069*s,.04,-.244],pearl,mist],
      [[.294*s,.105,.121],[.285*s,.087,-.205],mist,pearl],
      [[.473*s,.173,.138],[.48*s,.147,-.126],mist,0x8999ae],
      [[.65*s,.156,.064],[.652*s,.127,-.141],mist,slate],
      [[.875*s,.11,-.065],[.83*s,.079,-.194],slate,ink],
      [[1.126*s,.035,-.283],[1.091*s,.031,-.292],ink,pearl]
    ]);
    for(let i=0;i<5;i++){
      const u=.571+i*.069,v=-.103-.012*i,y=.139-i*.014;
      ribbon([
        [[u*s,y,v],[(u+.087)*s,y-.01,v-.013],slate],
        [[(u+.121)*s,y-.048,v-.108],[(u+.157)*s,y-.053,v-.084],i>0?ink:slate],
        [[(u+.148)*s,y-.056,v-.12],[(u+.165)*s,y-.054,v-.11],i>2?pearl:ink]
      ]);
    }
    ribbon([[[0,0,-.15],[.082*s,0,-.171],mist],
      [[0,.038,-.554],[.152*s,.036,-.52],pearl]]);
  }
  return parts;
}

export function meadowButterfly(){
  const {parts,oval,ribbon}=pieces();
  oval(0,0,-.016,.011,.012,.083,ink,6,5);
  oval(0,.004,.056,.017,.014,.02,ink,6,4);
  for(const s of [-1,1]){
    // Thin dark margins and small ocelli follow the wing as it folds.
    for(const outline of [
      [[.005,.048,-.017],[.064,.091,-.023],[.136,.127,.004],[.159,.119,.044],[.166,.097,.091]],
      [[.005,-.012,-.065],[.048,-.016,-.112],[.091,-.017,-.127],[.124,-.014,-.099],[.132,-.017,-.062]]
    ]){
      const edge=(x,z)=>[x*s,.048*x,z];
      ribbon(outline.map(([x,a,b],i)=>[edge(x,a),edge(x,b),i===0||i>2?ink:pearl,i===2?0xffd77a:ink]));
      ribbon(outline.map(([x,a])=>[edge(x,a),edge(x,a+.007),ink]));
    }
    for(const [x,z,r] of [[.12,.072,.017],[.085,-.075,.022]]){
      oval(s*x,.048*x,z,r,.003,r,ink,9,4);
      oval(s*x,.048*x,z,r*.53,.004,r*.53,pearl,7,4);
    }
    ribbon([[[.005*s,.01,.065],[.008*s,.01,.065],ink],
      [[.031*s,.038,.119],[.034*s,.038,.119],ink]]);
  }
  return parts;
}
