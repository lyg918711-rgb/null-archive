import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { placeProp, releaseProps } from './props.js';
import { getTimePeriod, getWorldState, hasSouvenir } from '../systems/game-state.js';

export function createLabScene(container, items) {
  const renderer = new T.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;
  const scene = new T.Scene();
  scene.background = new T.Color(0x081419);
  const camera = new T.PerspectiveCamera(48, 1, .05, 30);
  const canvas = renderer.domElement;
  canvas.setAttribute('aria-label', '实验室，拖动观察，点击物件');
  container.replaceChildren(canvas);
  container.classList.add('lab3d');
  const cube = new T.BoxGeometry();
  const cylinder = new T.CylinderGeometry(.5,.5,1,24);
  const sphere = new T.SphereGeometry(.5,18,12);
  const metal = 0x344442, ivory = 0xe2d9bd, dark = 0x162222;
  const materials = new Map();
  function part(x,y,z,w,h,d,color,geometry=cube) {
    if (!materials.has(color)) materials.set(color, color.isMaterial ? color : new T.MeshStandardMaterial({color}));
    const mesh = new T.Mesh(geometry, materials.get(color));
    mesh.position.set(x,y,z);
    mesh.scale.set(w,h,d);
    mesh.castShadow = mesh.receiveShadow = true;
    scene.add(mesh);
    return mesh;
  }
  function print(x,y,z,w,h,text,bg,fg,flat=false) {
    const sheet = document.createElement('canvas');
    sheet.width = 512;
    sheet.height = Math.round(512*h/w);
    const ctx = sheet.getContext('2d');
    ctx.fillStyle = bg;
    ctx.fillRect(0,0,512,sheet.height);
    ctx.fillStyle = fg;
    ctx.font = 'bold '+Math.round(sheet.height*.63)+'px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text,256,sheet.height/2,460);
    const map = new T.CanvasTexture(sheet);
    map.colorSpace = T.SRGBColorSpace;
    const panel = part(x,y,z,w,h,.005,new T.MeshStandardMaterial({map}));
    if (flat) panel.rotation.x = -Math.PI/2;
    return panel;
  }
  const glow = new T.MeshBasicMaterial({color:0xe1fff6});
  const amber = new T.MeshBasicMaterial({color:0xffcc72});
  const brass = new T.MeshStandardMaterial({color:0xd99a56, metalness:.42, roughness:.31});
  function curve(points,r,color) {
    const path = new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
    return part(0,0,0,1,1,1,color,new T.TubeGeometry(path,32,r,8,false));
  }
  const fill = new T.HemisphereLight(0xd4edff,0x736550,1);
  const key = new T.PointLight(0xddfff4,10,8);
  key.position.set(0,2.85,1.33);
  key.castShadow = true;
  key.shadow.mapSize.set(512,512);
  key.shadow.normalBias = .008;
  key.shadow.bias = -.00015;
  const lamp = new T.PointLight(0xffa34e,2,2.5);
  lamp.position.set(-1.04,1.43,1.75);
  const monitor = new T.PointLight(0x5affca,.38,1.25);
  monitor.position.set(.04,1.21,2.1);
  scene.add(fill,key,lamp,monitor);

  // Grouted floor, painted concrete and the recessed passage.
  function surface(base, grout, size) {
    const sheet = document.createElement('canvas');
    sheet.width = sheet.height = 1024;
    const ctx = sheet.getContext('2d');
    ctx.fillStyle = base;
    ctx.fillRect(0,0,1024,1024);
    ctx.strokeStyle = grout;
    ctx.lineWidth = 3;
    for(let i=0;i<1024;i+=size) for(let j=0;j<1024;j+=size) ctx.strokeRect(i,j,size,size);
    for(let i=0;i<90000;i++) {
      ctx.fillStyle = i%2 ? '#00000016' : '#ffffff10';
      ctx.fillRect(Math.random()*1024,Math.random()*1024,2,3);
    }
    const map = new T.CanvasTexture(sheet);
    map.wrapS = map.wrapT = T.RepeatWrapping;
    map.repeat.set(3,2);
    map.colorSpace = T.SRGBColorSpace;
    return new T.MeshStandardMaterial({map});
  }
  const concrete = surface('#93988a','#777e73',512);
  const tiles = surface('#416761','#2d4743',128);
  part(0,-.06,2,10,.12,9,surface('#525c57','#283534',160));
  part(0,3.55,2,10,.1,9,metal).receiveShadow=false;
  for(const [x,w] of [[-4,1.4],[.4,5.2],[4,2]]) {
    part(x,2.4,-.1,w,2.2,.2,concrete);
    part(x,.65,-.1,w,1.3,.2,tiles);
    part(x,1.3,.025,w,.045,.06,metal);
    part(x,.1,.02,w,.2,.07,metal);
  }
  for(const s of [-1,1]) {
    part(s*4.65,1.75,3,.12,3.5,6,tiles);
    part(-2.75+s*.55,1.16,-3,.08,2.32,6,metal);
    part(-2.75+s*.57,1.16,.06,.1,2.32,.14,dark);
    for(let i=0;i<6;i++) part(-2.75+s*.48,1.2,-i,.024,2.1,.04,glow);
    part(s*.92,3.22,1.33,.016,.57,.016,dark);
  }
  part(-2.75,0,-3,1.15,.04,6,metal);
  part(-2.75,2.91,-.07,1.1,1.18,.14,concrete);
  part(-2.75,2.32,.06,1.23,.12,.14,dark);
  const door = new T.Group();
  scene.add(door);
  door.add(part(-2.75,1.14,.04,1.02,2.25,.08,0x536966),
    part(-2.75,1.69,.09,.61,.48,.04,dark),part(-2.75,1.69,.12,.53,.4,.02,0x243736),
    part(-2.38,1,.13,.06,.26,.07,metal),part(-2.46,1,.19,.19,.035,.04,ivory),
    print(-2.75,1.3,.092,.54,.13,'LAB  001','#182526','#ebead6'));
  const status = part(-2.75,2.43,.09,.35,.05,.08,amber);
  for(const y of [2.81,2.94,3.13]) {
    part(0,y,.15,.09,9.3,.09,y===2.94?0x935032:metal,cylinder).rotation.z = Math.PI/2;
    for(let x=-4;x<=4;x+=2) part(x,y,.15,.12,.06,.12,dark,cylinder).rotation.z = Math.PI/2;
  }
  part(0,2.98,1.33,2.16,.1,.36,metal);
  for(const z of [1.22,1.44]) part(0,2.9,z,.06,2,.06,glow,cylinder).rotation.z = Math.PI/2;
  print(.83,2.11,.01,1.25,.52,'01 / A','#818a7e','#354442');
  print(.83,1.78,.01,1.25,.14,'NULL ARCHIVE   +   RESEARCH','#344442','#dad9c6');
  // The stopped lab clock matches the timestamp of the hotel call.
  const clockX=1.94, clockY=2.42;
  for(const [d,z,c] of [[.53,.05,dark],[.48,.092,brass],[.45,.106,ivory],[.029,.153,0x993a24]]){
    part(clockX,clockY,z,d,.035,d,c,cylinder).rotation.x=Math.PI/2;
  }
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6;
    part(clockX+Math.sin(a)*.19,clockY+Math.cos(a)*.19,.13,.009,i%3?.021:.045,.008,dark).rotation.z=-a;
  }
  function hand(length,width,z,c){
    const pivot=new T.Group();
    pivot.position.set(clockX,clockY,z);
    pivot.add(part(0,length*.36,0,width,length,.008,c));
    scene.add(pivot);
    return pivot;
  }
  const minute=hand(.201,.012,.137,0x912617), hour=hand(.136,.019,.147,dark);
  for(let i=0;i<6;i++)door.add(part(-2.75,.28+.039*i,.088,.61,.019,.022,dark));
  for(const y of [.24,1.12,2.04])door.add(part(-3.232,y,.101,.044,.138,.044,brass,cylinder));

  // Noticeboard and pinned reports
  part(-.91,2.05,.07,1.87,1.1,.12,metal);
  part(-.91,2.05,.14,1.78,1.01,.04,0x564635);
  for(let i=0;i<5;i++) {
    const x=-1.56+i*.32, y=2.05+Math.sin(i*4)*.17;
    part(x,y,.17,.29,.41,.01,i===3?0xd2a260:ivory).rotation.z=Math.cos(i)*.09;
    for(let j=0;j<7;j++) part(x,y+.1-j*.039,.18,j%3?.22:.14,.009,.003,metal);
    part(x,y+.18,.185,.032,.032,.025,0xab412c,sphere);
  }
  // A lightweight set of drawers remains available while the cabinet loads.
  const drawerStart=scene.children.length;
  part(2.48,1.01,.4,1.44,2.02,.76,dark);
  for(let i=0;i<3;i++) for(let j=0;j<7;j++) {
    const x=2.02+i*.46,y=.23+j*.27,z=.8+(i===1&&j===4?.09:0);
    part(x,y,z,.448,.256,.24,0x526662);
    part(x,y+.025,z+.13,.216,.085,.02,metal);
    part(x,y+.025,z+.143,.184,.056,.008,ivory);
    part(x,y-.057,z+.15,.14,.022,.055,dark);
  }
  const fallbackDrawers=scene.children.slice(drawerStart);
  for(let i=0;i<6;i++) {
    const x=2.48+i*.1;
    part(x,2.23,.55,.094,.42,.36,[metal,0x884b37,0xafaa8a][i%3]);
    part(x,2.29,.735,.069,.16,.01,ivory);
  }
  const glass=[0x276e66,0x9b491a,0x2a536e].map(color=>new T.MeshStandardMaterial({
    color,roughness:.16,metalness:.14,emissive:color,emissiveIntensity:.095
  }));
  const flask=new T.LatheGeometry([[0,0],[.054,0],[.064,.022],[.064,.58],[.061,.64],
    [.051,.69],[.033,.74],[.031,.83],[.039,.84],[.039,.89],[0,.89]].map(p=>new T.Vector2(...p)),32);
  for(let i=0;i<5;i++){
    const x=1.18+i*.15, h=.37+.093*Math.sin(i*3.6), z=1.55+.06*Math.cos(i*3.2);
    part(x,.96,z,1,h,1,glass[i%3],flask);
    part(x,.96+h*.928,z,.081,h*.134,.081,dark,cylinder);
    part(x,.96+h*.87,z,.082,.012,.082,brass,cylinder);
    part(x,.96+h*.344,z,.13,h*.33,.13,ivory,cylinder);
    print(x,.96+h*.344,z+.066,.084,.046,'0'+(i+1),'#ddd8b7','#463b2f');
  }
  part(1.48,.87,1.59,.86,.17,.51,metal);
  print(1.48,.87,1.85,.49,.105,'SAMPLES','#d6cbb3','#141f1a');
  for(const s of [-1,1]){
    part(1.48+s*.406,.98,1.59,.029,.068,.5,dark);
    part(1.48+s*.317,.87,1.848,.027,.027,.012,brass,sphere);
    part(1.48,.978,1.59+s*.232,.81,.049,.024,dark);
  }
  // Workbench, chair, articulated reading lamp
  part(.17,.75,1.57,3.65,.1,1.12,0x74573e);
  part(.17,.66,1.57,3.6,.09,1.08,metal);
  for(const x of [-1.52,1.86]) for(const z of [1.13,2]) part(x,.33,z,.09,.66,.09,metal);
  part(1.47,.34,1.52,.62,.66,.87,metal);
  for(let i=0;i<3;i++){
    const y=.16+i*.195;
    part(1.47,y,1.98,.54,.17,.06,0x7d887d);
    part(1.47,y+.004,2.03,.16,.022,.044,dark);
    for(const s of [-1,1])part(1.47+s*.081,y+.004,2.022,.024,.043,.042,brass);
  }
  part(-.94,.47,2.51,.58,.1,.52,0x382e25);
  for(const x of [-1.17,-.71]) {
    for(const z of [2.32,2.7]) part(x,.23,z,.04,.46,.04,metal);
    part(x,.64,2.72,.04,.46,.04,metal);
  }
  part(-.94,.87,2.72,.57,.23,.065,0x59402d);
  part(-1.35,.828,1.38,.29,.055,.29,dark,cylinder);
  part(-1.35,.867,1.38,.108,.055,.108,brass,cylinder);
  const arm=[[-1.35,.88,1.38],[-1.28,1.35,1.38],[-1.08,1.72,1.38],[-1.02,1.62,1.38]];
  for(const [x,y,z] of arm)part(x,y,z,.082,.067,.082,brass,cylinder).rotation.x=Math.PI/2;
  for(const offset of [-.014,.014])for(let j=1;j<arm.length;j++){
    const seg=arm.slice(j-1,j+1).map(([x,y,z])=>[x+offset,y,z]);
    curve(seg,.011,dark);
  }
  const shade=new T.MeshStandardMaterial({color:0x995429,side:T.DoubleSide,metalness:.45,roughness:.26});
  part(-1.02,1.54,1.38,1,1,1,shade,new T.CylinderGeometry(.055,.171,.18,40,1,true));
  part(-1.02,1.45,1.38,1,1,1,brass,new T.TorusGeometry(.17,.009,8,40)).rotation.x=Math.PI/2;
  const bulb=part(-1.02,1.485,1.38,.134,.14,.134,amber,sphere);
  curve([[-1.34,.823,1.25],[-1.11,.821,1.08],[-.785,.76,1],[-.6,.37,1],[-.33,.43,.24],[-.27,.82,.1]],.011,dark);
  curve([[.4,.84,1.26],[.73,.815,1.22],[.86,.82,1.11],[.85,.63,.92],[.02,.52,.54],[-.08,.82,.1]],.014,dark);
  part(-.18,.82,.04,.39,.176,.073,ivory);
  for(const x of [-.27,-.08])part(x,.82,.09,.083,.074,.075,dark);
  for(let i=0;i<6;i++) part(-.75,.81+i*.012,1.75,.46,.011,.57,ivory).rotation.y = .1*Math.sin(i);
  print(-.75,.883,1.68,.38,.107,'FILE 0000','#903d26','#fff5ce',true);
  for(let i=0;i<5;i++) part(-.75,.883,1.81+i*.032,.31,.002,.009,metal);
  part(-1.94,1.35,.08,.25,.37,.13,ivory);
  part(-1.94,1.13,.08,.08,.023,.04,amber);
  part(-1.94,2.18,.076,.029,1.3,.029,metal,cylinder);
  const switchLight = new T.PointLight(0xffd89c,.3,1.15);
  switchLight.position.set(-1.94,1.52,.64);
  scene.add(switchLight);
  for(const [x,y,z,w,d] of [[.12,.801,1.57,1.42,1.1],[-.94,.002,2.51,1.5,1.2],[2.48,.002,.75,2.35,1.5],[.18,.002,1.6,4.9,2.4]]) {
    const sheet = document.createElement('canvas');
    sheet.width = sheet.height = 96;
    const ctx = sheet.getContext('2d');
    const gradient = ctx.createRadialGradient(48,48,8,48,48,48);
    gradient.addColorStop(0,'#000b');
    gradient.addColorStop(1,'#0000');
    ctx.fillStyle = gradient;
    ctx.fillRect(0,0,96,96);
    const shadow = part(x,y,z,w,d,1,new T.MeshBasicMaterial({
      map:new T.CanvasTexture(sheet),transparent:true,depthWrite:false
    }),new T.PlaneGeometry());
    shadow.rotation.x=-Math.PI/2;
    shadow.castShadow=false;
  }

  const targets = [];
  function target(id,x,y,z,w,h,prop,inner=false) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'lab-target';
    if(prop) {
      button.dataset.souvenirPickup = id;
      button.dataset.world = inner?'inner':'surface';
      button.setAttribute('aria-label','检查隐藏物件');
    } else {
      button.dataset.labItem = id;
      const label = document.createElement('span');
      label.className = 'object-tag';
      label.textContent = items[id].label;
      button.append(label);
    }
    container.append(button);
    targets.push({button,id,x,y,z,w,h,prop,inner});
  }
  target('door',-2.75,1.18,.12,1.09,2.3);
  target('notice',-.91,2.05,.18,1.86,1.09);
  target('cabinet',2.48,1.05,.93,1.44,2);
  target('switch',-1.94,1.35,.2,.28,.37);
  target('terminal',.12,1.21,1.86,1.04,.86);
  target('papers',-.75,.867,1.8,.5,.22);
  target('supplies',1.48,1.08,1.84,.84,.52);
  target('tarotCard',-.355,.81,1.97,.15,.12,part(-.355,.81,1.97,.133,.01,.2,0x954931));
  target('catnipBall',-.48,.08,2.59,.18,.18,part(-.48,.08,2.59,.16,.16,.16,0x849346,sphere));
  const banana = part(-.34,2.37,.21,.15,.15,.15,0xc99d39,new T.TorusGeometry(.67,.17,8,20,2.5));
  banana.rotation.z = -2.8;
  target('wallBanana',-.34,2.32,.23,.25,.2,banana);
  target('tapeRoll',2.13,2.1,.64,.22,.2,part(2.13,2.1,.64,.13,.13,.13,ivory,new T.TorusGeometry(.52,.17,10,20)),true);
  const bunny = new T.Group();
  scene.add(bunny);
  bunny.add(part(.94,.11,2,.18,.22,.16,ivory,sphere),part(.94,.25,2,.17,.16,.17,ivory,sphere));
  for(const x of [.9,.98]) bunny.add(part(x,.36,2,.055,.16,.05,ivory,sphere),part(x,.26,2.08,.018,.018,.018,dark,sphere));
  target('bunnyToy',.94,.22,2,.25,.44,bunny,true);
  const jar = new T.Group();
  scene.add(jar);
  jar.add(part(.84,.95,1.86,.2,.3,.2,new T.MeshStandardMaterial({color:0xbadad7,transparent:true,opacity:.36}),cylinder),
    part(.84,.93,1.86,.14,.07,.05,0xd46c2a,sphere),part(.84,1.11,1.86,.2,.03,.2,metal,cylinder));
  target('deadGoldfish',.84,.96,1.86,.22,.32,jar,true);

  let yaw=0, pitch=0, width=0, height=0, disposed=false;
  const clamp = T.MathUtils.clamp;
  const a = new T.Vector3(), b = new T.Vector3();
  let dragFrame = null;
  function cancelDragFrame() {
    if(dragFrame !== null) cancelAnimationFrame(dragFrame);
    dragFrame = null;
  }
  function draw() {
    // A resize or scene update already renders the latest drag position.
    cancelDragFrame();
    if(!width || !height || disposed) return;
    camera.position.set(yaw*.9,1.65,5.1);
    camera.rotation.set(-.095+pitch,-yaw,0,'YXZ');
    camera.updateMatrixWorld();
    renderer.render(scene,camera);
    for(const {button,x,y,z,w,h,prop} of targets) {
      a.set(x-w/2,y+h/2,z).project(camera);
      b.set(x+w/2,y-h/2,z).project(camera);
      button.hidden = (prop && !prop.visible) || a.x>1 || b.x< -1 || a.y< -1 || b.y>1;
      Object.assign(button.style,{
        left:width*(2+a.x+b.x)/4+'px', top:height*(2-a.y-b.y)/4+'px',
        width:Math.max(32,width*(b.x-a.x)/2)+'px',height:Math.max(32,height*(a.y-b.y)/2)+'px'
      });
    }
  }
  function update() {
    const inner = getWorldState().activeWorld==='inner';
    const era = getTimePeriod();
    door.visible = !inner;
    status.material = era==='past'?glow:era==='future'?materials.get(dark):amber;
    key.color.set(inner?0x78b6ff:era==='past'?0xffdda4:0xdbfff2);
    key.intensity = era==='future'?4:era==='past'?14:10;
    fill.intensity = inner ? .48 : era==='future' ? .57 : 1;
    lamp.intensity = era==='future' ? 0 : inner ? .38 : 2;
    bulb.material=era==='future'?materials.get(ivory):amber;
    const minutes=era==='past'?16:era==='future'?18:17;
    minute.rotation.z=-Math.PI*minutes/30;
    hour.rotation.z=-Math.PI*(3+minutes/60)/6;
    glow.color.set(inner?0x79cfff:era==='future'?0x738887:0xe1fff6);
    for(const t of targets) if(t.prop) t.prop.visible = inner===t.inner && !hasSouvenir(t.id);
    renderer.shadowMap.needsUpdate = true;
    draw();
  }
  const resize = new ResizeObserver(()=>{
    width=container.clientWidth;
    height=container.clientHeight;
    if(!width || !height) return;
    renderer.setSize(width,height,false);
    camera.aspect=width/height;
    camera.fov=clamp(T.MathUtils.radToDeg(2*Math.atan(.83/camera.aspect)),39,65);
    camera.updateProjectionMatrix();
    draw();
  });
  resize.observe(container);
  const controller = new AbortController();
  const listen = (el,type,fn,capture=false)=>el.addEventListener(type,fn,{signal:controller.signal,capture});
  let drag, moved=false, touchTarget;
  listen(container,'pointerdown',e=>{
    if(!e.isPrimary) return;
    touchTarget=null;
    moved=false;
    drag={x:e.clientX,y:e.clientY,yaw,pitch};
    e.target.setPointerCapture(e.pointerId);
  });
  listen(container,'pointermove',e=>{
    if(!drag || !e.isPrimary || !height) return;
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    if(!moved && Math.hypot(dx,dy)<5) return;
    moved=true;
    const nextYaw=clamp(drag.yaw-dx/height*1.25,-.68,.68);
    const nextPitch=clamp(drag.pitch+dy/height,-.2,.19);
    if(nextYaw===yaw && nextPitch===pitch) return;
    yaw=nextYaw;
    pitch=nextPitch;
    if(dragFrame === null) dragFrame=requestAnimationFrame(draw);
  });
  listen(container,'pointerup',e=>{
    if(!drag || !e.isPrimary) return;
    drag=null;
    if(e.pointerType==='touch' && !moved) {
      touchTarget=e.target.closest('.lab-target');
      touchTarget?.click();
    }
  });
  listen(container,'pointercancel',()=>{drag=null;});
  listen(container,'click',e=>{
    if(e.detail && (moved || touchTarget===e.target)) e.stopImmediatePropagation();
  },true);
  for(const name of ['archive:world-changed','archive:time-changed','archive:souvenir-updated']) listen(window,name,update);
  update();
  const loader = new GLTFLoader();
  loader.load('/assets/props/cabinet.glb',({scene:root})=>{
    if(disposed)return releaseProps(root);
    fallbackDrawers.forEach(mesh=>mesh.visible=false);
    const cabinet=placeProp(root,2.48,0,.54,1.65,0,2.02,.95);
    cabinet.traverse(m=>{
      if(!m.isMesh)return;
      m.castShadow=m.receiveShadow=true;
      m.material.color.setHex(0xb58254);
      m.material.metalness=.07;m.material.roughness=.66;
      // Grain follows the horizontal rails and drawer fronts in local space.
      m.material.onBeforeCompile=shader=>{
        shader.vertexShader='varying vec3 timber;\n'+shader.vertexShader.replace('#include <begin_vertex>',
          '#include <begin_vertex>\n timber=(modelMatrix*vec4(position,1.)).xyz;');
        shader.fragmentShader='varying vec3 timber;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
          #include <color_fragment>
          float v=timber.y*115.+sin(timber.x*7.+timber.z*2.)+cos(timber.x*17.)*.3;
          float fibers=sin(v)*.05+sin(v*2.45)*.04;
          diffuseColor.rgb*=.91+fibers+.09*sin(timber.y*17.+timber.z*6.);
        `);
      };
    });
    scene.add(cabinet);
    update();
  },undefined,()=>{ /* Leave the original drawers visible. */ });
  function release(root) {
    root.traverse(m=>{
      m.geometry?.dispose();
      if(m.material) {
        for(const v of Object.values(m.material)) if(v?.isTexture) v.dispose();
        m.material.dispose();
      }
    });
  }
  function model(name,x,y,z,size,angle) {
    loader.load('/assets/lab/'+name+'/scene.gltf',({scene:root})=>{
      if(disposed) return release(root);
      root.rotation.y=angle;
      const bounds=new T.Box3().setFromObject(root);
      const dimensions=bounds.getSize(new T.Vector3());
      const scale=size/Math.max(dimensions.x,dimensions.y,dimensions.z);
      const center=bounds.getCenter(new T.Vector3());
      const group=new T.Group();
      group.add(root);
      group.scale.setScalar(scale);
      group.position.set(x-center.x*scale,y-bounds.min.y*scale,z-center.z*scale);
      root.traverse(m=>{if(m.isMesh) m.castShadow=m.receiveShadow=true;});
      scene.add(group);
      update();
    },undefined,()=>{
      part(x,y+size*.4,z,size*.82,size*.8,size*.45,metal);
      part(x,y+size*.43,z+size*.23,size*.68,size*.52,.01,glow);
      update();
    });
  }
  model('terminal',.12,.805,1.57,1.02,0);
  model('switch',-1.94,1.2,.19,.31,0);
  return {dispose(){
    disposed=true;
    cancelDragFrame();
    controller.abort();
    resize.disconnect();
    release(scene);
    key.shadow.dispose();
    renderer.dispose();
  }};
}
