import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createLayout, CELL, HALF, SPAWN, PAGE, EXIT, CITY_WALL } from './level0-layout.js';
import * as THREE from 'three';
import { createPosture } from '../../public/assets/player-posture.js';
import { PointerLockControls } from 'three/addons/controls/PointerLockControls.js';
import { collectMemoryPage, createMemoryPageMesh } from '../systems/memory-page.js';
import { hasMemoryPage } from '../systems/game-state.js';

// Level 0 is a connected, repetitive office-like maze with one marked exit.
export function createLevel0(container, position) {
  const scene = new THREE.Scene();
  const haze = new THREE.Color(0x463d1f);
  scene.background = haze;
  scene.fog = new THREE.Fog(haze, 14, 44);

  const camera = new THREE.PerspectiveCamera(72, 1, 0.08, 46);
  camera.position.set(SPAWN.x, 1.62, SPAWN.z);
  camera.rotation.y = -Math.PI / 2;

  const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.15));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.22;
  renderer.domElement.className = 'level0-canvas';
  renderer.domElement.setAttribute('aria-label', 'Level 0 第一人称场景');
  container.replaceChildren(renderer.domElement);

  let disposed = false;
  const materials = [];
  const mat = (color, options = {}) => {
    const value = new THREE.MeshStandardMaterial({ color, roughness: 1, metalness: 0, ...options });
    materials.push(value);
    return value;
  };
  const wallMat = mat(0xffffff, { map: makeWallpaper() });
  const floorMat = mat(0xffffff);
  const ceilingMat = mat(0xffffff);
  const lightMat = mat(0xf0e9b3, { emissive: 0xd7cb7b, emissiveIntensity: 1.8 });
  const textureLoader = new THREE.TextureLoader();
  const loadSurfaceTexture = (url, material, repeatX = 1, repeatY = 1) => {
    textureLoader.load(url, (texture) => {
      if (disposed) { texture.dispose(); return; }
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.wrapS = THREE.RepeatWrapping;
      texture.wrapT = THREE.RepeatWrapping;
      texture.repeat.set(repeatX, repeatY);
      texture.magFilter = THREE.LinearFilter;
      texture.minFilter = THREE.LinearMipmapLinearFilter;
      texture.generateMipmaps = true;
      texture.anisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 4);
      material.map?.dispose();
      material.map = texture;
      material.needsUpdate = true;
    }, undefined, (error) => console.warn(`Level 0 texture failed to load: ${url}`, error));
  };
  loadSurfaceTexture('/assets/level0/wall.png', wallMat);
  loadSurfaceTexture('/assets/level0/floor.png', floorMat, HALF*.8, HALF*.8);
  loadSurfaceTexture('/assets/level0/ceiling.png', ceilingMat, HALF/2, HALF/2);
  let memoryPageCollected = hasMemoryPage('level0Page');
  const memoryPagePickup = memoryPageCollected ? null : createMemoryPageMesh();
  if (memoryPagePickup) {
    memoryPagePickup.position.set(PAGE.x, 1.05, PAGE.z);
    memoryPagePickup.rotation.y = -Math.PI / 2;
    scene.add(memoryPagePickup);
  }

  const {walls, lamps, beams, blocked} = createLayout();
  if (position && !blocked(position.x, position.z)) {
    camera.position.set(position.x, 1.62, position.z);
    camera.rotation.set(THREE.MathUtils.clamp(position.pitch, -1.35, 1.35),
      position.yaw % (Math.PI * 2), 0, 'YXZ');
  }
  const trim = mat(0x66552e);
  const steel = mat(0x878167);
  const dead = mat(0x625f4f);
  // Bake fluorescent falloff and contact shadows once, independent of light count.
  const atlas = document.createElement('canvas');
  atlas.width = atlas.height = 1024;
  const ctx = atlas.getContext('2d');
  const scale = atlas.width/(2*HALF);
  ctx.scale(scale,scale);
  ctx.translate(HALF,HALF);
  ctx.fillStyle = '#212121';
  ctx.fillRect(-HALF,-HALF,2*HALF,2*HALF);
  ctx.globalCompositeOperation = 'lighter';
  for (const {x,z,lit} of lamps) {
    if (!lit) continue;
    const pool = ctx.createRadialGradient(x,z,0,x,z,6.8);
    pool.addColorStop(0,'#dedede');
    pool.addColorStop(.35,'#828282');
    pool.addColorStop(1,'#000000');
    ctx.fillStyle = pool;
    ctx.fillRect(x-7,z-7,14,14);
  }
  ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = 'rgba(0,0,0,.12)';
  for (const {x,z,w,d} of walls) {
    for (const r of [.1,.26,.55]) ctx.fillRect(x-w/2-r,z-d/2-r,w+2*r,d+2*r);
  }
  const lightField = new THREE.CanvasTexture(atlas);
  lightField.flipY = false;
  for (const surface of [wallMat,floorMat,ceilingMat,trim,steel]) {
    surface.onBeforeCompile = shader => {
      shader.uniforms.field = {value:lightField};
      shader.vertexShader = 'varying vec3 room;\n'+shader.vertexShader.replace('#include <project_vertex>',`
        #include <project_vertex>
        room = (modelMatrix * vec4(transformed,1.)).xyz;
      `);
      shader.fragmentShader = 'uniform sampler2D field; varying vec3 room;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
        float illumination = texture2D(field, room.xz / ${(2*HALF).toFixed(1)} + .5).r;
        float edge = smoothstep(.0,.48,room.y)*smoothstep(0.,.2,3.28-room.y);
        outgoingLight *= (.14 + 2.25*illumination) * mix(.64,1.,edge);
        #include <opaque_fragment>
      `);
    };
  }

  // Spatial batches keep distant rooms out of the draw list.
  const batches = new Map();
  function box(x,y,z,w,h,d,material) {
    const geo = new THREE.BoxGeometry(w,h,d);
    if (material === wallMat) tileWallUv(geo,w,h,d);
    geo.translate(x,y,z);
    const id = [Math.floor(x/36),Math.floor(z/36),material.id].join('/');
    if (!batches.has(id)) batches.set(id,{material,parts:[]});
    batches.get(id).parts.push(geo);
  }
  for (const {x,z,w,d} of walls) {
    box(x,1.64,z,w,3.28,d,wallMat);
    box(x,.065,z,w+.044,.13,d+.044,trim);
    box(x,3.24,z,w+.025,.075,d+.025,trim);
  }
  for (const {x,z,w,d} of beams) box(x,3.07,z,w,.41,d,wallMat);
  for (const {x,z,lit} of lamps) {
    box(x,3.235,z,2.46,.08,.85,steel);
    box(x,3.182,z,2.34,.03,.74,lit ? lightMat : dead);
    for (const dx of [-.78,0,.78]) box(x+dx,3.16,z,.025,.016,.75,steel);
  }
  for (const {material,parts} of batches.values()) {
    const mesh = new THREE.Mesh(mergeGeometries(parts),material);
    scene.add(mesh);
    for (const geo of parts) geo.dispose();
  }
  batches.clear();
  for (const [y,material,rotation] of [[0,floorMat,-1],[3.28,ceilingMat,1]]) {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2*HALF,2*HALF),material);
    mesh.rotation.x = rotation*Math.PI/2;
    mesh.position.y = y;
    scene.add(mesh);
  }
  scene.add(new THREE.HemisphereLight(0xfff4c5,0x97824d,1.65));
  scene.add(new THREE.AmbientLight(0xffecaf,.85));

  const exitTrim = new THREE.MeshStandardMaterial({ color: 0x252826, metalness: 0.36, roughness: 0.72 });
  const exitPanelMat = new THREE.MeshStandardMaterial({ color: 0x41433d, roughness: 0.76 });
  const exitSignCanvas = document.createElement('canvas');
  exitSignCanvas.width = 256; exitSignCanvas.height = 96;
  const signContext = exitSignCanvas.getContext('2d');
  signContext.fillStyle = '#321a16'; signContext.fillRect(0, 0, 256, 96);
  signContext.strokeStyle = '#d56e43'; signContext.lineWidth = 7; signContext.strokeRect(5, 5, 246, 86);
  signContext.fillStyle = '#ffb07b'; signContext.font = 'bold 54px monospace'; signContext.textAlign = 'center'; signContext.fillText('EXIT', 128, 67);
  const exitSignTexture = new THREE.CanvasTexture(exitSignCanvas);
  exitSignTexture.colorSpace = THREE.SRGBColorSpace;
  const exitSignMat = new THREE.MeshBasicMaterial({ map: exitSignTexture, side: THREE.DoubleSide });
  const exitGroup = new THREE.Group();
  exitGroup.position.set(EXIT.x, 0, EXIT.z);
  const exitPostGeo = new THREE.BoxGeometry(0.3, 3.1, 0.3);
  for (const z of [-2.1, 2.1]) {
    const post = new THREE.Mesh(exitPostGeo, exitTrim);
    post.position.set(0, 1.55, z);
    exitGroup.add(post);
  }
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.28, 4.45), exitTrim);
  lintel.position.set(0, 3.02, 0); exitGroup.add(lintel);
  const exitDoor = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.72, 3.82), exitPanelMat);
  exitDoor.position.set(0.02, 1.38, 0); exitGroup.add(exitDoor);
  for (const side of [-1,1]) {
    const pushBar = new THREE.Mesh(new THREE.BoxGeometry(.12,.11,1.56),steel);
    pushBar.position.set(-.14,-.3,side*.95);
    exitDoor.add(pushBar);
    const kickPlate = new THREE.Mesh(new THREE.BoxGeometry(.03,.29,1.8),steel);
    kickPlate.position.set(-.1,-1.18,side*.95);
    exitDoor.add(kickPlate);
  }
  const seam = new THREE.Mesh(new THREE.BoxGeometry(.04,2.72,.045),exitTrim);
  seam.position.x = -.1;
  exitDoor.add(seam);
  const plaque = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 0.78), exitSignMat);
  plaque.position.set(-0.17, 2.75, 0); plaque.rotation.y = -Math.PI / 2; exitGroup.add(plaque);
  const exitGlow = new THREE.PointLight(0xd65b34, 13, 9, 1.8);
  exitGlow.position.set(EXIT.x-2.2, 2.72, EXIT.z); scene.add(exitGlow);
  scene.add(exitGroup);
  // Sector D01. Eleven lit windows are visible through a split in the wallpaper.
  const cityWall=new THREE.Group();
  cityWall.position.set(CITY_WALL.x,0,CITY_WALL.z);
  scene.add(cityWall);
  const cityLight=new THREE.PointLight(0x89d7ff,8,6);
  cityLight.position.set(0,1.8,.65);cityWall.add(cityLight);
  const glass=mat(0x122a3a,{emissive:0x0a1b2b});
  const litWindow=mat(0x9fdfff,{emissive:0x90dfff});
  function inset(x,y,z,w,h,material){
    const panel=new THREE.Mesh(new THREE.PlaneGeometry(w,h),material);
    panel.position.set(x,y,z);cityWall.add(panel);
  }
  inset(0,1.55,0,1.46,3.1,glass);
  for(const s of [-1,1])inset(.73*s,1.55,.01,.035,3.1,litWindow);
  for(let i=0;i<11;i++)inset((i%3-1)*.4,.34+Math.floor(i/3)*.52,.02,.19,.23,litWindow);
  const nearCity=()=>Math.hypot(camera.position.x-cityWall.position.x,camera.position.z-cityWall.position.z)<2.35;
  let exitOpened = false;

  const controls = new PointerLockControls(camera, renderer.domElement);
  const keys = new Set();
  const direction = new THREE.Vector3();
  const forward = new THREE.Vector3();
  const right = new THREE.Vector3();
  let started = false;
  let paused = false;
  let jumpHeight = 0;
  let jumpVelocity = 0;
  let jumpRequested = false;
  let dragLook = false;
  let lastPointer = null;
  let joystick = { x: 0, y: 0 };
  let joystickPointer = null;
  let previousTime = performance.now();
  let animationFrame = 0;

  const entry = document.querySelector('#level0-entry');
  if(entry)entry.hidden=false;
  const startButton = document.querySelector('#level0-enter');
  const levelStatus = document.querySelector('#level0-status-text');
  const exitInteractButton = document.querySelector('#level0-exit-interact');
  const sectorLabel = document.querySelector('#level0-view .level0-coordinates span:last-child');
  let lastStatus, lastSector;
  const pad = document.querySelector('#move-pad');
  const knob = document.querySelector('#move-knob');
  const jumpButton = document.querySelector('#level0-jump');
  const resize = () => {
    const width = Math.max(container.clientWidth, 1);
    const height = Math.max(container.clientHeight, 1);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    // Render below native resolution for a restrained PSX image; CSS expands it cleanly.
    renderer.setSize(Math.ceil(width * 0.82), Math.ceil(height * 0.82), false);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
  };
  const begin = () => {
    started = true;
    paused = false;
    if (entry) entry.hidden = true;
    if (window.matchMedia('(pointer: fine)').matches) controls.lock();
  };
  const updateJoystick = (event) => {
    const rect = pad.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dx = event.clientX - cx;
    const dy = event.clientY - cy;
    const radius = rect.width * 0.37;
    const magnitude = Math.max(Math.hypot(dx, dy), radius, 1);
    joystick = { x: dx / magnitude, y: dy / magnitude };
    knob.style.transform = `translate(${joystick.x * radius}px, ${joystick.y * radius}px)`;
  };
  const resetJoystick = () => {
    joystick = { x: 0, y: 0 };
    joystickPointer = null;
    if (knob) knob.style.transform = '';
  };
  const useExit = () => {
    if (!started || paused || exitOpened) return;
    if(nearCity()){
      exitOpened=true;
      if(controls.isLocked)controls.unlock();
      window.dispatchEvent(new CustomEvent('game:level-completed',{detail:{level:0,to:11}}));
      window.dispatchEvent(new CustomEvent('game:backrooms-level-switch-requested',{detail:{from:0,level:11}}));
      return;
    }
    if (Math.hypot(camera.position.x - EXIT.x, camera.position.z - EXIT.z) > 3.2) return;
    exitOpened = true;
    exitDoor.rotation.y = Math.PI / 2;
    if (levelStatus) levelStatus.textContent = '出口已打开 · 返回实验室';
    window.dispatchEvent(new CustomEvent('game:level-completed', { detail: { level: 0, to:'lab' } }));
    window.dispatchEvent(new CustomEvent('game:backrooms-exit-requested', { detail: { level: 0 } }));
  };
  const requestJump = () => { if (started && !paused && jumpHeight <= 0.01) jumpRequested = true; };
  const posture = createPosture({ root:container, active:() => started && !paused && !exitOpened });
  const keyDown = (event) => {
    if (paused) return;
    if (event.code === 'Space') {
      if (event.target.tagName !== 'BUTTON' && !event.repeat) requestJump();
      event.preventDefault();
      return;
    }
    if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ShiftLeft', 'ShiftRight'].includes(event.code)) {
      keys.add(event.code);
      if (started && !paused) event.preventDefault();
    }
    if (event.code === 'Escape' && controls.isLocked) controls.unlock();
    if (event.code === 'KeyE') useExit();
  };
  const keyUp = (event) => keys.delete(event.code);
  const pointerDown = (event) => {
    if (!started || paused || controls.isLocked || event.target.closest('button, .virtual-joystick')) return;
    dragLook = true;
    lastPointer = { x: event.clientX, y: event.clientY };
    renderer.domElement.setPointerCapture?.(event.pointerId);
  };
  const pointerMove = (event) => {
    if (!dragLook || !lastPointer) return;
    const dx = event.clientX - lastPointer.x;
    const dy = event.clientY - lastPointer.y;
    lastPointer = { x: event.clientX, y: event.clientY };
    camera.rotation.order = 'YXZ';
    camera.rotation.y -= dx * 0.0025;
    camera.rotation.x = THREE.MathUtils.clamp(camera.rotation.x - dy * 0.0025, -1.35, 1.35);
  };
  const pointerUp = () => { dragLook = false; lastPointer = null; };
  const moveJoystickStart = (event) => {
    if (!started || paused) return;
    joystickPointer = event.pointerId;
    pad.setPointerCapture(event.pointerId);
    updateJoystick(event);
  };
  const moveJoystick = (event) => { if (event.pointerId === joystickPointer) updateJoystick(event); };
  const moveJoystickEnd = (event) => { if (event.pointerId === joystickPointer) resetJoystick(); };

  const move = (dt) => {
    // Keyboard movement never depends on pointer lock: this also works if the
    // browser blocks pointer lock. Click-drag remains available as a look fallback.
    if (!started || paused) return;
    const step = Math.min(dt, 0.05);
    if (jumpRequested && jumpHeight <= 0.01) jumpVelocity = 5.2;
    jumpRequested = false;
    if (jumpHeight > 0 || jumpVelocity > 0) {
      jumpVelocity -= 12 * step;
      jumpHeight = Math.max(0, jumpHeight + jumpVelocity * step);
      if (jumpHeight === 0) jumpVelocity = 0;
    }
    camera.position.y = 1.62 + jumpHeight - posture.update(step);
    const forwardInput = Number(keys.has('KeyW') || keys.has('ArrowUp')) - Number(keys.has('KeyS') || keys.has('ArrowDown')) - joystick.y;
    const sideInput = Number(keys.has('KeyD') || keys.has('ArrowRight')) - Number(keys.has('KeyA') || keys.has('ArrowLeft')) + joystick.x;
    if (!forwardInput && !sideInput) return;
    camera.getWorldDirection(forward);
    forward.y = 0;
    forward.normalize();
    right.crossVectors(forward, camera.up).normalize();
    direction.set(0, 0, 0).addScaledVector(forward, forwardInput).addScaledVector(right, sideInput).clampLength(0,1);
    const speed = (keys.has('ShiftLeft') || keys.has('ShiftRight') ? 6.2 : 3.7) * step * posture.speed;
    const nextX = THREE.MathUtils.clamp(camera.position.x + direction.x * speed, -HALF, HALF);
    const nextZ = THREE.MathUtils.clamp(camera.position.z + direction.z * speed, -HALF, HALF);
    if (!blocked(nextX, camera.position.z)) camera.position.x = nextX;
    if (!blocked(camera.position.x, nextZ)) camera.position.z = nextZ;
  };
  const panelOpen = () => {
    paused = true;
    keys.clear();
    jumpRequested = false;
    posture.hide();
    resetJoystick();
    pointerUp();
    if (controls.isLocked) controls.unlock();
  };
  const panelClose = () => { paused = false; };
  const animate = (time) => {
    animationFrame = requestAnimationFrame(animate);
    const dt = (time - previousTime) / 1000;
    previousTime = time;
    if (paused) return;
    move(dt);
    if (!memoryPageCollected) memoryPagePickup.lookAt(camera.position.x, 1.05, camera.position.z);
    if (started && !memoryPageCollected && Math.hypot(camera.position.x - PAGE.x, camera.position.z - PAGE.z) < 1.25) {
      memoryPageCollected = collectMemoryPage('level0Page', memoryPagePickup, camera, renderer.domElement);
      if (memoryPageCollected) scene.remove(memoryPagePickup);
    }
    if (levelStatus && started && !exitOpened) {
      const col = Math.floor((camera.position.x+HALF)/CELL);
      const row = Math.floor((camera.position.z+HALF)/CELL);
      const sector = row*100+col;
      if (sectorLabel && sector !== lastSector) {
        lastSector = sector;
        sectorLabel.textContent = 'SECTOR ' + String.fromCharCode(65+col) + String(row+1).padStart(2,'0');
      }
      const distance = Math.hypot(camera.position.x-EXIT.x,camera.position.z-EXIT.z);
      const nearExit = distance <= 3.2;
      const city=nearCity();
      const status = city ? '墙后传来车流声 · E 前往 Level 11' : nearExit ? 'EXIT · 按 E 返回实验室' : distance<25 ? '信号强 · 寻找红光' : distance<65 ? '信号增强 · 寻找 EXIT' : '信号不稳定 · 寻找 EXIT';
      if (status !== lastStatus) {
        lastStatus = levelStatus.textContent = status;
        if (exitInteractButton) {
          exitInteractButton.disabled = !nearExit&&!city;
          exitInteractButton.textContent = city?'穿过蓝光墙 · Level 11':nearExit ? '通过 EXIT 返回实验室 · E' : '靠近 EXIT 后离开';
        }
      }
    }
    renderer.render(scene, camera);
  };

  startButton?.addEventListener('click', begin);
  exitInteractButton?.addEventListener('click', useExit);
  const jumpPress = event => { event.preventDefault(); requestJump(); };
  jumpButton?.addEventListener('pointerdown', jumpPress);
  window.addEventListener('keydown', keyDown);
  window.addEventListener('keyup', keyUp);
  window.addEventListener('blur', resetJoystick);
  renderer.domElement.addEventListener('pointerdown', pointerDown);
  renderer.domElement.addEventListener('pointermove', pointerMove);
  renderer.domElement.addEventListener('pointerup', pointerUp);
  renderer.domElement.addEventListener('pointercancel', pointerUp);
  controls.addEventListener('unlock', () => { if (started && !paused) paused = false; });
  pad?.addEventListener('pointerdown', moveJoystickStart);
  pad?.addEventListener('pointermove', moveJoystick);
  pad?.addEventListener('pointerup', moveJoystickEnd);
  pad?.addEventListener('pointercancel', moveJoystickEnd);
  const observer = new ResizeObserver(resize);
  observer.observe(container);
  resize();
  animate(previousTime);

  return {
    getPosition() {
      return { x:camera.position.x, z:camera.position.z, yaw:camera.rotation.y, pitch:camera.rotation.x };
    },
    setPaused(value) {
      if (value) panelOpen();
      else {
        previousTime = performance.now();
        panelClose();
      }
    },
    dispose() {
      cancelAnimationFrame(animationFrame);
      observer.disconnect();
      posture.dispose();
      controls.dispose();
      disposed = true;
      renderer.dispose();
      if (memoryPagePickup) {
        memoryPagePickup.geometry.dispose();
        memoryPagePickup.material.map?.dispose();
        memoryPagePickup.material.dispose();
      }
      scene.traverse(obj => { if (obj.isMesh && obj !== memoryPagePickup) obj.geometry.dispose(); });
      lightField.dispose();
      cityLight.dispose();
      materials.forEach((m) => { m.map?.dispose(); m.dispose(); });
      exitTrim.dispose(); exitPanelMat.dispose(); exitSignMat.map?.dispose(); exitSignMat.dispose();
      startButton?.removeEventListener('click', begin);
      jumpButton?.removeEventListener('pointerdown', jumpPress);
      pad?.removeEventListener('pointerdown', moveJoystickStart);
      pad?.removeEventListener('pointermove', moveJoystick);
      pad?.removeEventListener('pointerup', moveJoystickEnd);
      pad?.removeEventListener('pointercancel', moveJoystickEnd);
      exitInteractButton?.removeEventListener('click', useExit);
      window.removeEventListener('keydown', keyDown);
      window.removeEventListener('keyup', keyUp);
      window.removeEventListener('blur', resetJoystick);
    },
  };
}

function makeWallpaper() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#d6cd86';
  ctx.fillRect(0, 0, 256, 256);

  // Fine, evenly spaced pin dots sit behind a faded vertical wallpaper motif.
  // The texture repeats at a human-scale interval instead of stretching across
  // an entire wall segment, while mipmaps keep it stable at a distance.
  for (let y = 4; y < 256; y += 8) {
    for (let x = (y % 16 ? 0 : 4); x < 256; x += 8) {
      ctx.fillStyle = 'rgba(93,82,38,0.18)';
      ctx.fillRect(x, y, 1.25, 1.25);
    }
  }

  for (let x = 0; x < 256; x += 64) {
    ctx.fillStyle = 'rgba(116,105,49,0.16)';
    ctx.fillRect(x + 1, 0, 1.5, 256);
    ctx.fillRect(x + 62, 0, 1.5, 256);
    for (let y = -32; y < 256; y += 64) {
      const center = x + 32;
      ctx.save();
      ctx.translate(center, y + 32);
      ctx.strokeStyle = 'rgba(116,105,49,0.52)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, -29);
      ctx.bezierCurveTo(13, -19, 13, -7, 0, 0);
      ctx.bezierCurveTo(-13, 7, -13, 19, 0, 29);
      ctx.bezierCurveTo(13, 19, 13, 7, 0, 0);
      ctx.bezierCurveTo(-13, -7, -13, -19, 0, -29);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, -22); ctx.lineTo(7, -11); ctx.lineTo(0, 0); ctx.lineTo(-7, -11); ctx.closePath();
      ctx.moveTo(0, 0); ctx.lineTo(7, 11); ctx.lineTo(0, 22); ctx.lineTo(-7, 11); ctx.closePath();
      ctx.stroke();
      ctx.fillStyle = 'rgba(126,112,51,0.5)';
      ctx.beginPath();
      ctx.arc(0, 0, 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.magFilter = THREE.NearestFilter;
  texture.minFilter = THREE.NearestMipmapNearestFilter;
  texture.generateMipmaps = true;
  texture.anisotropy = 4;
  return texture;
}

function tileWallUv(geometry, width, height, depth) {
  const positions = geometry.attributes.position;
  const normals = geometry.attributes.normal;
  const uv = geometry.attributes.uv;
  const horizontalTile = 1.8;
  const verticalTile = 2.0;
  for (let i = 0; i < positions.count; i += 1) {
    const x = positions.getX(i);
    const y = positions.getY(i);
    const z = positions.getZ(i);
    const nx = Math.abs(normals.getX(i));
    const ny = Math.abs(normals.getY(i));
    const u = ny > 0.5 ? (x + width / 2) / horizontalTile : nx > 0.5 ? (z + depth / 2) / horizontalTile : (x + width / 2) / horizontalTile;
    const v = ny > 0.5 ? (z + depth / 2) / horizontalTile : (y + height / 2) / verticalTile;
    uv.setXY(i, u, v);
  }
  uv.needsUpdate = true;
}


