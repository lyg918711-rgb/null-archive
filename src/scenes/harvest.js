import * as T from 'three';

export function build({scene,r,pick,light,sky,floor,box,solid,block,orb,shape,cone,tube,sign,pool,dust,animations,glow,lit}) {
  light(0xffdfa3,.016,0xfff4cf,0xbd8048,1.68,0xffde96,2.16);
  sky('#5597be','#fff1c5');
  glow(-20,18,-48,43,0xffd578,.74);
  floor(220,220,'#c18f45',6);
  floor(4,190,'#bb8b5b',4,(c,w)=>{
    for(const i of [60,355])for(let j=0;j<w;j++){
      c.fillStyle='#deb67e';
      c.fillRect(i+4*Math.sin(j*.049)+3*Math.sin(j*.29),j,92+5*Math.cos(j*.19),1);
      if(j%31<6){c.fillStyle='#8a643e55';c.fillRect(i+8,j,73,1);}
    }
    for(let k=0;k<800;k++){
      c.fillStyle=pick(['#79573550','#f9d19b70']);c.fillRect(r()*w,r()*w,r()*6,1+r()*7);
    }
  },.014);
  floor(100,3.6,'#c19668',5,null,.01,0,-6);
  // Each stalk has a shaded leaf and a pale ear. Wind phases follow world position.
  const pos=[],colors=[];
  function blade(x,z,height,width,offset,c1,c2) {
    const a=new T.Color(c1),b=new T.Color(c2);
    const y=height*.72;
    pos.push(x-width,0,z,x+width,0,z+.04,x+offset,height,z,
      x+offset*.72-width*.48,y,z,x+offset*.72+width*.48,y,z,x+offset,height+.06,z);
    for(const c of [a,a,b,b,b,b])colors.push(c.r,c.g,c.b);
    if(Math.abs(x)<5.8 || Math.abs(z+6)<3.6){
      for(let j=0;j<6;j++){
        const u=.75+j*.045,side=j%2===0?1:-1,px=x+offset*u;
        pos.push(px,height*u,z,px+side*.046,height*u+.045,z+.01,px+side*.053,height*u+.13,z);
        for(const c of [a,b,b])colors.push(c.r,c.g,c.b);
      }
    }
  }
  for(let i=0;i<110000;i++){
    const x=(r()-.5)*122,z=(r()-.5)*140;
    if(Math.abs(x)<2.45+r()*.25||Math.abs(z+6)<1.72||x< -4&&x> -19&&Math.abs(z+13)<9)continue;
    const h=.89+r()*.52+.12*Math.sin(x+z*.27);
    blade(x,z,h,.07+r()*.085,r()*.37-.16,pick([0x795127,0x926320,0xd39931]),pick([0xeeb849,0xffda76,0xffe9a1]));
    if(Math.abs(x)<6)blade(x+.13,z+.13,h*.94,.034,-.09,0x926320,0xffdb73);
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  const wind={value:0};
  const mat=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
  mat.onBeforeCompile=shader=>{
    shader.uniforms.wind=wind;
    shader.vertexShader='uniform float wind;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      vec3 transformed=position;
      float wave=sin(position.x*.6+position.z*.31-wind*1.9)+.45*sin(position.z*1.3-wind*3.);
      transformed.x+=position.y*position.y*(.12*wave+.09);
      transformed.z+=position.y*.09*wave;
      vColor.rgb*=.87+.12*wave;
    `);
  };
  scene.add(new T.Mesh(geo,mat));animations.push(t=>wind.value=t);
  for(let i=0;i<104;i++){
    const a=i*.42,x=68*Math.sin(a),z=78*Math.cos(a);
    orb(x,0,z,29,4+r()*12,29,0x81854a);
    tube(x,3,z,.5,6,0x674836);
    orb(x,6,z,4,9,4,0x555d30);
  }
  const white=0xf1e0bb,wood=0x74452e;
  // Barn, board siding, open central aisle
  for(const s of [-1,1]){
    solid(-11+s*4,2,-15,.22,4,10,0x883b28);
    for(let j=0;j<19;j++)box(-11+s*4.15,2,-19.7+j*.52,.09,4,.07,0x592d22);
    box(-11+s*2.12,5.04,-15,5,.23,11,0x483c36,0,-s*.47);
    solid(-11+s*2.88,2,-10,2.25,4,.18,0x953729);
    for(const y of [.2,3.88])box(-11+s*2.88,y,-9.88,2.3,.12,.1,white);
    for(const d of [-1,1])box(-11+s*2.88,2,-9.84,.12,4.18,.1,white,0,d*.51);
    box(-11+s*1.76,2,-9.91,.17,4,.17,white);
    if(s===1)for(let i=0;i<6;i++)box(-11,4.15+i*.34,-10,7.98-i*1.29,.35,.18,0x9e432d);
  }
  solid(-11,2,-20,8,4,.2,wood);
  for(let j=0;j<12;j++)box(-11,4.05+j*.165,-20,8-j*.65,.19,.2,wood);
  for(let j=0;j<22;j++){
    const x=-14.78+j*.36;
    box(x,2,-19.87,.345,3.97,.08,j%3?0x975431:0x814627);
    for(const y of [.36,3.62])orb(x,y,-19.82,.035,.035,.026,0x39271e);
    box(x,.014,-15,.35,.022,9.98,j%2?0xa17046:0x90623e);
  }
  for(const s of [-1,1]){
    for(let j=0;j<24;j++)box(-11+s*3.858,2,-19.74+j*.41,.08,3.97,.395,j%3?0x975431:0x814627);
    for(const z of [-19,-16,-13,-10.35])box(-11+s*3.71,2,z,.24,4,.21,0x603a25);
    for(const y of [.32,3.65])box(-11+s*2.53,y,-19.78,2.54,.14,.09,wood);
    for(let i=0;i<4;i++){
      const x=-11+s*(1.73+i*.56);
      box(x,4.46,-19.823,.146,.65,.02,0x633514);
    }
    lit(-11+s*1.93,2.69,-19.5,.19,.38,.2,0xffcd70);
    for(const y of [2.46,2.9])tube(-11+s*1.93,y,-19.5,.34,.065,0x482f28);
    glow(-11+s*1.93,2.69,-19.37,1.8,0xffaa43,.6);
    for(const y of [1.24,2.43])box(-11+s*2.59,y,-19.73,2.36,.06,.06,0x593124);
  }
  const barnLight=new T.PointLight(0xffce74,9,6);
  barnLight.position.set(-11,2.75,-18.3);scene.add(barnLight);
  for(const [x,z,h] of [[-14,-18.28,2],[-8.32,-18.2,1],[-8.32,-16.98,2],[-8.3,-12.22,1]]){
    block(x,z,1.2,1.18);
    for(let j=0;j<h;j++){
      const y=.51+j*.98;
      box(x,y,z,1.19,.96,1.15,0x694325);
      for(let k=0;k<5;k++)box(x-.46+k*.23,y,z+.585,.215,.89,.046,0xaf7a44);
      for(const s of [-1,1]){
        box(x,y+s*.41,z+.62,1.21,.087,.08,wood);
        box(x+s*.54,y,z+.62,.092,.89,.08,wood);
        box(x+s*.601,y,z,.052,.073,1.17,0x3e3025,0,0,.53);
      }
      box(x,y,z+.624,1.28,.087,.06,0xd0995e,0,.61);
    }
  }
  // Resting handcart, with an iron tyre around each spoked wheel.
  const iron=0x403731;
  block(-16.82,-8.61,1.82,2.67);
  for(let i=0;i<6;i++)box(-17.42+i*.235,.82,-8.61,.216,.13,2.46,wood);
  const rim=new T.TorusGeometry(.655,.065,8,36);
  for(const side of [-1,1]){
    const x=-16.82+side*.83;
    for(let j=0;j<3;j++)box(-16.82+side*.69,.98+j*.18,-8.61,.08,.157,2.48,0x954731);
    for(let i=-1;i<=1;i++)box(-16.82+side*.737,1.17,-8.61+i*1.08,.06,.87,.098,iron);
    shape(rim,x,.74,-8.72,1,1,1,iron,Math.PI/2);
    for(let j=0;j<8;j++)box(x,.74,-8.72,.075,.046,1.27,wood,0,0,j*Math.PI/8);
    tube(x,.74,-8.72,.22,.36,iron,Math.PI/2);
    box(-16.82+side*.55,.52,-6.48,.092,.11,2.46,wood,0,0,.315);
  }
  pool(-16.82,.04,-8.46,3.1,4,0,.77);
  sign(-11,4.82,-9.87,2.65,.63,'GRAIN  /  10','#622f1d','#ffecbf');
  pool(-10,.03,-15,16,16,0,.87);
  for(const [x,z] of [[-6,-9],[-5,-11],[-5,-13],[-14,-15],[7,8],[9,10],[11,9],[15,-2]]) {
    tube(x,1.02,z,2.04,2.1,0xe5ac48,0,Math.PI/2);block(x,z,2,2);
    for(const offset of [-.72,.72])tube(x,1.02,z+offset,2.06,.052,wood,0,Math.PI/2);
    for(let j=0;j<6;j++)tube(x,1.02,z+1.06+j*.004,1.86-j*.32,.02,j%2?0xe4a744:0xca8e36,0,Math.PI/2);
  }
  const tower=new T.Mesh(new T.CylinderGeometry(1.55,2.58,9,24),new T.MeshLambertMaterial({color:white}));
  tower.position.set(9,4.5,-16);scene.add(tower);block(9,-16,4.8,4.8);
  shape(cone,9,10.3,-16,4.7,3.3,4.7,0x683727);
  box(9,1.2,-13.55,1.14,2.4,.33,wood);
  for(const y of [.25,3.42,3.77,8.91])tube(9,y,-16,5.27-y*.226,.14,wood);
  for(let j=0;j<24;j++){
    const a=j*Math.PI/12,u=Math.sin(a),v=Math.cos(a);
    box(9+u*2.35,3.66,-16+v*2.35,.66,.15,1.04,wood,a);
    tube(9+u*2.78,4.12,-16+v*2.78,.064,1.06,wood);
    box(9+u*2.77,4.63,-16+v*2.77,.79,.08,.08,wood,a);
    if(j%4===0){
      box(9+u*1.92,6,-16+v*1.92,.74,1.32,.23,wood,a);
      box(9+u*2.05,6,-16+v*2.05,.56,1.14,.04,0x243e48,a);
      box(9+u*2.08,6,-16+v*2.08,.05,1.17,.04,white,a);
    }
  }
  for(let j=0;j<20;j++){
    const x=-14.84+j*.405;
    if(Math.abs(x+11)>1.78)box(x,2,-9.89,.033,3.67,.023,0x582817);
  }
  for(const z of [-19,-16,-13,-10]){
    box(-11,3.93,z,8,.19,.25,wood);
    for(const s of [-1,1])box(-11+s*3,3.1,z,.16,2.47,.17,wood,0,s*.84);
  }
  for(let j=0;j<360;j++){
    const s=j%2?1:-1,z=r()*70-35,x=s*(1.47+r()*.99);
    const size=.02+r()*.08;
    orb(x,.017,z,size,size*.46,size*.85,pick([0x826339,0xaa7949,0xbd9665]));
  }
  const rotor=new T.Group();rotor.position.set(9,8,-13.12);scene.add(rotor);
  tube(9,8,-13.8,.63,1.65,wood,0,Math.PI/2);
  const slat=new T.BoxGeometry(),paint=new T.MeshLambertMaterial({color:wood});
  for(let i=0;i<4;i++){
    const arm=new T.Group();arm.rotation.z=Math.PI*i/2;rotor.add(arm);
    function beam(x,y,w,h){const m=new T.Mesh(slat,paint);m.position.set(x,y,0);m.scale.set(w,h,.11);arm.add(m);}
    beam(0,2.8,.15,5.6);beam(.89,3.51,.07,4.18);
    for(let j=0;j<15;j++)beam(.46,1.4+j*.3,1,.06);
  }
  animations.push((t,dt)=>{if(!rotor.userData.stopped)rotor.rotation.z+=dt*.23;});
  for(let i=-26;i<=26;i++) {
    const z=i*2.3;
    if(Math.abs(z+6)<3)continue;
    for(const s of [-1,1]){
      box(s*2.42,.68,z,.14,1.36,.14,wood);
      for(const y of [.59,1.09])orb(s*2.365,y,z,.037,.043,.043,0x433832);
      for(const y of [.59,1.09])box(s*2.42,y,z,.08,.1,2.32,wood);
      block(s*2.42,z,.14,2.3);
    }
  }
  dust(1400,43,5,60,0xfff4cc,.035,.72);
  return {rotor,bounds:[42,48],wrap:[false,true],start:[.4,9,0,.04]};
}
