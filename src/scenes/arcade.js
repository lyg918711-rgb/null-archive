import * as T from 'three';

export function build({scene,r,pick,light,floor,box,lit,solid,block,tube,orb,sign,glow,pool,texture,plane,animations,dust}){
  light(0x20113c,.028,0xadb7ff,0xeb55aa,1.16,0xa7aaff,.64);
  const neon=[0xff398f,0x40edff,0xfbc43b,0xb974ff],dark=0x111023;
  block(-1.74,4,1.29,1);
  // Redemption kiosk with a segmented marquee, printer mouth and brass rollers.
  const kiosk=-1.74;
  box(kiosk,.76,4,1.29,1.52,1,dark);
  box(kiosk,.83,4.51,1.18,1.27,.06,0x572d60);
  box(kiosk,1.69,4,1.37,.51,1.08,0x412046);
  sign(kiosk,1.69,4.55,1.28,.4,'TICKETS','#351240','#ffe485');
  for(const s of [-1,1]){
    lit(kiosk+s*.602,.84,4.547,.026,1.37,.018,neon[s===1?0:1]);
    lit(kiosk,1.69+s*.245,4.562,1.35,.027,.02,neon[0]);
    for(let j=0;j<8;j++)box(kiosk+s*.647,.54+j*.055,4,.034,.021,.61,0x562b58);
  }
  box(kiosk,1.155,4.552,.94,.43,.044,0x201537);
  box(kiosk,.84,4.571,.79,.115,.07,0x0c0919);
  for(let i=0;i<2;i++)tube(kiosk,.79+i*.1,4.61,.026,.78,0xf5bb65,Math.PI/2);
  for(let i=0;i<5;i++)box(kiosk,.236+i*.066,4.553,.94,.028,.04,0x281131);
  const seals=[];
  for(let i=0;i<3;i++){
    const seal=new T.Mesh(new T.CylinderGeometry(.095,.095,.035,24),new T.MeshBasicMaterial());
    seal.position.set(kiosk+(i-1)*.28,1.16,4.595);seal.rotation.x=Math.PI/2;
    seals.push(seal);scene.add(seal);
  }
  const ticket=sign(kiosk,.7,4.617,.45,.24,'№ 3999','#ffe9b9','#591637');
  ticket.rotation.x=-.31;
  glow(kiosk,1.9,4.61,2,0xff2f87,.3);
  floor(40,68,'#1b123a',5,(c,w)=>{
    for(let i=0;i<240;i++){
      const x=r()*w,y=r()*w;
      c.strokeStyle=pick(['#ef4f97','#44b3cc','#d59c3c','#78469d']);
      c.lineWidth=1.7;c.beginPath();
      for(let j=0;j<11;j++){
        const a=j*Math.PI/5,d=j%2===0?9:3;
        c.lineTo(x+Math.cos(a)*d,y+Math.sin(a)*d);
      }
      c.stroke();
    }
  });
  box(0,6.52,0,41,.3,68,dark);
  for(let i=-12;i<=12;i++){
    box(i*1.6,6.24,0,.11,.2,62,0x342653);
    box(0,6.24,i*2.6,40,.2,.11,0x342653);
  }
  const titles=['NOVA','ORBIT','FLUX','LUNAR'];
  // All cabinets of one type share one small animated CRT texture.
  const screens=titles.map((title,k)=>{
    const map=texture(title,()=>{},256,202);
    const c=map.image.getContext('2d'),accent='#'+neon[k].toString(16);
    const stars=Array.from({length:74},()=>[r()*256,r()*202]);
    const disc=(x,y,radius,color)=>{
      c.fillStyle=color;c.beginPath();c.arc(x,y,radius,0,2*Math.PI);c.fill();
    };
    let last=-1;
    animations.push(t=>{
      const frame=Math.floor(t*10);
      if(frame===last)return;
      last=frame;
      c.fillStyle='#0b0927';c.fillRect(0,0,256,202);
      c.fillStyle='#fff';
      for(const [x,y] of stars)c.fillRect(x,(y+frame*2)%202,2,2);
      if(k===0){
        disc(128,98,51,'#ff9c45');
        for(let i=0;i<10;i++){
          c.fillStyle='#270e46';c.fillRect(70,89+i*6,116,i*.56);
        }
        for(let i=0;i<22;i++){
          const y=110+Math.sin(i*4.4)*17;
          c.fillStyle='#5b1b68';c.fillRect(i*12,y,11,166-y);
          c.fillStyle='#ff6eab';c.fillRect(i*12,y,11,3);
        }
      }else if(k===1){
        for(let i=1;i<=3;i++){
          c.strokeStyle='#398caa';c.beginPath();c.ellipse(128,106,i*34,i*17,-.26,0,Math.PI*2);c.stroke();
          const a=t*1.4/i+i;
          disc(128+i*33*Math.cos(a),106+i*17*Math.sin(a)-i*9*Math.cos(a),5+i,['','#ff86be','#ffd14d',accent][i]);
        }
        disc(128,106,17,'#fff2ba');
      }else if(k===2){
        for(let j=0;j<5;j++)for(let i=0;i<10;i++){
          if((i+3*j+Math.floor(frame/6))%7===0)continue;
          c.fillStyle='#'+neon[j%4].toString(16);c.fillRect(15+23*i,56+j*13,20,10);
        }
        c.fillStyle='#fff';c.fillRect(100+65*Math.sin(t*2),154,57,5);
        disc(128+65*Math.sin(t*2),149-44*Math.abs(Math.sin(t*4)),5,accent);
      }else{
        disc(174,84,34,'#dfdcff');disc(162,75,30,'#0b0927');
        for(let i=0;i<64;i++){
          const y=118+17*Math.sin((i+frame)*.13)+11*Math.sin((i+frame)*.44);
          c.fillStyle='#7346b5';c.fillRect(i*4,y,4,166-y);
          c.fillStyle='#c89aff';c.fillRect(i*4,y,4,4);
        }
      }
      c.fillStyle=accent;c.font='bold 34px monospace';c.textAlign='center';c.fillText(title,128,40);
      c.fillStyle='#100a38';c.fillRect(0,165,256,37);
      c.fillStyle='#ffefc2';c.font='17px monospace';c.fillText(frame%24<18?'INSERT COIN':'DEMO',128,186);
      c.fillStyle='#0005';for(let i=0;i<202;i+=4)c.fillRect(0,i,256,2);
      map.needsUpdate=true;
    });
    return new T.MeshBasicMaterial({map});
  });
  for(const s of [-1,1]){
    box(18*s,3.2,0,.28,6.4,56,0x242046);
    for(let i=0;i<4;i++) {
      lit(s*(2.5+i*.26),6,0,.073,.075,52,neon[i]);
      lit(17.78*s,3.3+i*.32,0,.055,.13,52,neon[i]);
      lit(s*2.36,.017,0,.045,.016,52,neon[s===1?0:1]);
    }
    for(let z=-20;z<=20;z+=5){
      tube(9*s,3.2,z,.73,6.4,dark);block(9*s,z,.82,.82);
      for(let y=.32;y<6;y+=.55)lit(8.59*s,y,z,.08,.1,.44,neon[Math.round(y*2)%4]);
      pool(3*s,.032,z,8,8,s===1?neon[0]:neon[1],.57);
      if(z%10===0){
        const bulb=new T.PointLight(s===1?neon[0]:neon[1],11,8);
        bulb.position.set(s*3.13,3.1,z);scene.add(bulb);
      }
    }
    for(let row=-4;row<=4;row++)for(let col=0;col<7;col++){
      const x=s*(3.2+col*1.34+(col>3?3.8:0)),z=row*4.8,k=(col+row+4)%4,c=neon[k];
      solid(x,.59,z,1.27,1.18,1.32,dark);
      box(x,1.84,z-.16,1.26,1.62,.94,0x292042);
      box(x,1.19,z+.22,1.29,.12,1.17,0x31315a);
      box(x,2.52,z+.09,1.29,.42,1.39,dark);
      lit(x,1.18,z+.818,1.28,.055,.03,c);
      lit(x,2.31,z+.782,1.2,.044,.04,c);
      for(const side of [-1,1]){
        box(x+side*.607,1.83,z,.071,1.73,1.14,dark);
        lit(x+side*.61,1.84,z+.585,.027,1.11,.032,c);
        lit(x+side*.58,.57,z+.67,.033,1.09,.023,c);
        box(x+side*.63,.65,z,.06,.94,1.04,0x27234b);
        for(let i=0;i<4;i++)lit(x+side*.669,.37+i*.126,z,.017,.039,.94-i*.14,c,0,0,-.47);
        for(let i=0;i<5;i++)box(x+side*.631,1.94+i*.047,z-.21,.055,.024,.5,dark);
      }
      box(x,1.79,z+.322,1.15,1.01,.012,0x080718);
      for(let i=0;i<8;i++)box(x-.35+i*.1,2.303,z+.59,.041,.028,.25,0x080718);
      plane(x,1.81,z+.329,1.04,.85,screens[k]);
      sign(x,2.53,z+.796,1.15,.33,titles[k],'#190b34','#'+c.toString(16));
      box(x,.75,z+.675,.33,.38,.05,0x424165);
      lit(x,.78,z+.707,.16,.048,.012,0xff446e);
      box(x,.57,z+.707,.24,.13,.024,0x0b0a19);
      box(x,.552,z+.728,.18,.069,.019,0x514465);
      for(const u of [-1,1])for(const v of [-1,1])orb(x+u*.139,.75+v*.158,z+.702,.025,.025,.025,0xc3c6d2);
      tube(x-.33,1.35,z+.61,.038,.22,0xaea9ba);
      orb(x-.33,1.47,z+.61,.14,.14,.14,c);
      for(let j=0;j<3;j++)tube(x+.09+j*.144,1.28,z+.59,.115,.057,neon[j]);
      if(col===0||col===4){
        glow(x,2.3,z+.84,1.98,c,.38);pool(x,.034,z+1.2,2.8,3.2,c,.53);
      }
    }
  }
  for(const z of [-24,-12,0,12,24]){
    for(let j=0;j<3;j++)lit(0,5.85-j*.21,z,16-j*.32,.061,.11,neon[j]);
    glow(0,5.6,z,5,0xba5eff,.42);
  }
  for(let i=-5;i<=5;i++){
    const z=i*4.8;
    for(const side of [-1,1]){
      const x=side*1.96;
      for(let k=0;k<3;k++)lit(x,.023,z+k*.22,.39,.012,.063,neon[side===1?0:1],side*.55);
      box(side*3.2,5.28,z,.2,2.06,.16,dark);
      lit(side*3.2,5.28,z,.116,1.92,.19,neon[side===1?0:1]);
      lit(side*3.74,4.33,z,1.2,.085,.095,neon[side===1?0:1],0,-side*.43);
      glow(side*3.2,4.52,z,2.46,neon[side===1?0:1],.39);
    }
  }
  // Stage and illuminated floor opposite the daylight wall.
  box(0,3.2,26,36,6.4,.24,0x100927);
  solid(0,.38,24,15,.76,4,0x352858);
  for(let j=0;j<3;j++)lit(0,.13+j*.21,21.98,15,.055,.04,neon[j]);
  for(let i=-14;i<=14;i++)lit(i*.45,2.86,25.66,.28,1+r()*3.2,.1,neon[Math.abs(i)%4]);
  sign(0,4.37,25.5,8,1.34,'N I G H T   S H I F T','#150521','#ffd9ff',Math.PI);
  const pads=[];
  for(let i=-3;i<=3;i++)for(let j=0;j<5;j++){
    const panel=plane(i,.03,21-j,.92,.92,new T.MeshBasicMaterial(),0,-Math.PI/2);pads.push(panel);
  }
  animations.push(t=>{
    pads.forEach((p,i)=>p.material.color.set(neon[(i+Math.floor(t*1.7))%4]).multiplyScalar(.38+.26*Math.sin(i+t*3)));
    screens.forEach((m,i)=>m.color.setScalar(.82+.18*Math.sin(t*2+i)));
  });
  box(0,3.2,-26,36,6.4,.3,0x241e43);
  lit(0,2.41,-25.76,12,4.82,.05,0xfffce2);
  for(let i=-4;i<=4;i++)if(i)box(i*1.49,2.41,-25.63,.095,4.82,.16,0x242043);
  for(const y of [.16,1.44,3.52,4.77])for(const s of [-1,1])box(s*3.75,y,-25.61,4.5,.12,.13,dark);
  const doors=[];
  for(const s of [-1,1]){
    const leaf=new T.Group(),trim=new T.MeshLambertMaterial({color:0x524061});
    const glass=new T.Mesh(new T.PlaneGeometry(1.49,3.54),new T.MeshBasicMaterial({color:0x674795,transparent:true,opacity:.46}));
    glass.position.set(s*.745,1.77,-25.54);leaf.add(glass);
    function rail(x,y,w,h,z=-25.5){
      const mesh=new T.Mesh(new T.BoxGeometry(w,h,.08),trim);
      mesh.position.set(s*x,y,z);leaf.add(mesh);
    }
    rail(.035,1.77,.07,3.54);
    rail(.22,1.33,.076,.87,-25.4);
    for(const y of [.16,1.44,3.52])rail(.745,y,1.49,.11);
    doors.push(leaf);scene.add(leaf);
  }
  sign(0,4.12,-25.44,2.9,.58,'RETURN  /  LAB','#1d1430','#ffeaec');
  glow(0,2.7,-25.27,14,0xfffae3,.9);
  pool(0,.04,-24.5,15,16,0xfff5cf,.83);
  sign(0,4.41,-8,6.3,1.46,'ARCADE  /  3999','#1a092b','#ff70c1');
  for(const s of [-1,1])tube(s*2.87,5.7,-8,.055,1.16,dark);
  dust(1100,29,6,46,0xddbbff,.023,.61);
  return {pads,seals,ticket,doors,bounds:[17.36,25.14],start:[-.36,8,-.04,.035]};
}
