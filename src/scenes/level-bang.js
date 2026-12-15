import * as THREE from 'three';
import { createPursuer } from './pursuer.js';
import { contactShadow } from '../../public/assets/figure.js';
import { createPosture } from '../../public/assets/player-posture.js';
import { PointerLockControls } from 'three/addons/controls/PointerLockControls.js';

export function createLevelBang(container) {
  const doorRows = Array.from({ length: 28 }, (_, index) => 10 - index * 8);
  const doors = doorRows.flatMap((z, row) => [
    { id: `left-${row}`, x: -6.72, z, rotation: Math.PI / 2, side: '左侧' },
    { id: `right-${row}`, x: 6.72, z, rotation: -Math.PI / 2, side: '右侧' },
  ]);
  const exitDoorId = doors[Math.floor(Math.random() * doors.length)].id;
  const destinationLevels = [0, 11, 37, 'fun', 'aero'];
  const destinationLevel = destinationLevels[Math.floor(Math.random() * destinationLevels.length)];
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x21090b);
  scene.fog = new THREE.Fog(0x21090b, 22, 58);
  const camera = new THREE.PerspectiveCamera(72, 1, 0.08, 90);
  camera.position.set(0, 1.62, 14);

  const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.domElement.className = 'level0-canvas';
  renderer.domElement.setAttribute('aria-label', 'Level ! 第一人称逃离走廊');
  container.replaceChildren(renderer.domElement);

  const materials = [];
  const geometries = [];
  const material = (color, options = {}) => {
    const value = new THREE.MeshStandardMaterial({ color, roughness: 0.88, ...options });
    materials.push(value);
    return value;
  };
  const mesh = (geometry, mat, position, rotation = null) => {
    geometries.push(geometry);
    const object = new THREE.Mesh(geometry, mat);
    object.position.set(...position);
    if (rotation) object.rotation.set(...rotation);
    scene.add(object);
    return object;
  };
  const wallMat = material(0x4a3937);
  const floorMat = material(0x35302e);
  const ceilingMat = material(0x322729);
  const trimMat = material(0x171516, { metalness: 0.18 });
  const doorMat = material(0x21191a);
  const crateMat = material(0x49372e);
  const metalMat = material(0x373536, { metalness: 0.32, roughness: 0.75 });
  const trashMat = material(0x201b1c, { roughness: 0.98 });
  const floorSpan = 260;
  const corridorEnd = -230;
  mesh(new THREE.PlaneGeometry(14, floorSpan), floorMat, [0, 0, -100], [-Math.PI / 2, 0, 0]);
  mesh(new THREE.PlaneGeometry(14, floorSpan), ceilingMat, [0, 4.2, -100], [Math.PI / 2, 0, 0]);
  // Repeated wall segments leave an opening beside every door.
  for (const x of [-7, 7]) {
    let wallCursor = 30;
    for (const z of doorRows) {
      const segmentEnd = z + 1.8;
      const length = wallCursor - segmentEnd;
      if (length > 0) mesh(new THREE.BoxGeometry(0.35, 4.2, length), wallMat, [x, 2.1, (wallCursor + segmentEnd) / 2]);
      wallCursor = z - 1.8;
    }
    const finalLength = wallCursor - corridorEnd;
    if (finalLength > 0) mesh(new THREE.BoxGeometry(0.35, 4.2, finalLength), wallMat, [x, 2.1, (wallCursor + corridorEnd) / 2]);
  }
  mesh(new THREE.BoxGeometry(14, 4.2, 0.35), wallMat, [0, 2.1, 30]);
  mesh(new THREE.BoxGeometry(14, 4.2, 0.35), wallMat, [0, 2.1, corridorEnd]);
  scene.add(new THREE.HemisphereLight(0xb26c69, 0x49303a, 1.15));
  scene.add(new THREE.AmbientLight(0x85505b, 0.53));

  const makeSign = (title, line1, line2, background = '#262b29') => {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 192;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = '#b5b49c';
    ctx.lineWidth = 5;
    ctx.strokeRect(8, 8, canvas.width - 16, canvas.height - 16);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#e2deca';
    ctx.font = 'bold 32px "Microsoft YaHei", sans-serif';
    ctx.fillText(title, 256, 53);
    ctx.font = '26px "Microsoft YaHei", sans-serif';
    ctx.fillText(line1, 256, 103);
    ctx.fillText(line2, 256, 151);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    return material(0xffffff, { map: texture, emissive: 0x35332b, emissiveIntensity: 0.16, side: THREE.DoubleSide });
  };

  const overheadMat = material(0x7f171c, { emissive: 0x9b121a, emissiveIntensity: 1.3 });
  for (let z = 22; z >= -222; z -= 12) {
    mesh(new THREE.BoxGeometry(2.8, 0.08, 0.48), overheadMat, [0, 4.02, z]);
  }
  // Only the fixtures nearest the player need to cast dynamic light.
  const lamps = Array.from({length: 5}, () => {
    const lamp = new THREE.PointLight(0xff3436, 34, 15, 1.8);
    scene.add(lamp);
    return lamp;
  });
  function strips(y, w, h, length, mat) {
    const pieces = new THREE.InstancedMesh(new THREE.BoxGeometry(w,h,length), mat, doors.length);
    const transform = new THREE.Matrix4();
    doors.forEach(({x,z}, i) => {
      pieces.setMatrixAt(i, transform.makeTranslation(Math.sign(x)*6.79, y, z+4));
    });
    scene.add(pieces);
    return pieces;
  }
  const guides = strips(.23, .12, .042, 3.95, material(0xc98a62, {emissive:0xff9577, emissiveIntensity:.58}));
  const rails = strips(.99, .16, .14, 4.31, metalMat);
  const stripe = strips(1.12, .09, .065, 4.31, material(0x842524, {emissive:0x54130e}));
  const blankSign = makeSign('', '', '', '#211b1b');

  // Clutter stays close to the walls so the running lane remains clear.
  for (let i = 0; i < 54; i += 1) {
    const side = i % 2 ? 1 : -1;
    const z = 20 - Math.floor(i / 2) * 9.1 + (Math.random() - 0.5) * 2.4;
    const x = side * (5.55 + Math.random() * 0.75);
    const kind = i % 3;
    if (kind === 0) {
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.7 + Math.random() * 0.55, 0.45 + Math.random() * 0.6, 0.65 + Math.random() * 0.5), crateMat);
      box.position.set(x, box.geometry.parameters.height / 2, z);
      box.rotation.y = (Math.random() - 0.5) * 0.3;
      scene.add(box); geometries.push(box.geometry);
    } else if (kind === 1) {
      const debris = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.32, 0.9, 7), metalMat);
      debris.position.set(x, 0.22, z); debris.rotation.z = Math.PI / 2;
      scene.add(debris); geometries.push(debris.geometry);
    } else {
      const bag = new THREE.Mesh(new THREE.SphereGeometry(0.42, 7, 5), trashMat);
      bag.position.set(x, 0.32, z); bag.scale.set(1.25, 0.75, 0.9);
      scene.add(bag); geometries.push(bag.geometry);
    }
  }

  for (const door of doors) {
    const isExit = door.id === exitDoorId;
    const doorGroup = new THREE.Group();
    doorGroup.position.set(door.x, 0, door.z);
    doorGroup.rotation.y = door.rotation;
    const frameSideGeo = new THREE.BoxGeometry(0.22, 3.35, 0.32);
    geometries.push(frameSideGeo);
    for (const side of [-1.72, 1.72]) {
      const post = new THREE.Mesh(frameSideGeo, trimMat);
      post.position.set(side, 1.68, 0);
      doorGroup.add(post);
    }
    const header = new THREE.Mesh(new THREE.BoxGeometry(3.65, 0.24, 0.32), trimMat);
    geometries.push(header.geometry);
    header.position.set(0, 3.34, 0);
    doorGroup.add(header);
    const doorPanel = new THREE.Mesh(new THREE.BoxGeometry(3.15, 2.9, 0.2), doorMat);
    geometries.push(doorPanel.geometry);
    doorPanel.position.set(0, 1.48, -0.06);
    doorGroup.add(doorPanel);
    const label = new THREE.Mesh(new THREE.PlaneGeometry(1.05, 0.72), isExit ? makeSign('!', '出口', '', '#7b1118') : blankSign);
    geometries.push(label.geometry);
    label.position.set(0, 2.62, 0.08);
    doorGroup.add(label);
    const lampBar = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.18, 0.1), isExit ? overheadMat : trimMat);
    geometries.push(lampBar.geometry);
    lampBar.position.set(0, 1.78, 0.11);
    doorGroup.add(lampBar);
    const badge = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.26, 0.12), isExit ? overheadMat : trimMat);
    geometries.push(badge.geometry);
    badge.position.set(0, 0.75, 0.12);
    doorGroup.add(badge);
    scene.add(doorGroup);
  }

  const {root:entityGroup,advance}=createPursuer();
  contactShadow(entityGroup,1.58,2.38);
  const skinMaterials=new Set();
  entityGroup.traverse(m=>{if(m.material)skinMaterials.add(m.material);});
  materials.push(...skinMaterials);
  const key=new THREE.PointLight(0xffc8a3,12,5.5);
  key.position.set(-1.15,2.72,2.35);
  const rim=new THREE.PointLight(0x8dbaed,19,4.5);
  rim.position.set(1.1,2.3,-1.18);
  entityGroup.add(key,rim);
  entityGroup.position.set(0, 0, 22);
  scene.add(entityGroup);

  const controls = new PointerLockControls(camera, renderer.domElement);
  const keys = new Set();
  const forward = new THREE.Vector3();
  const right = new THREE.Vector3();
  const direction = new THREE.Vector3();
  const start = new THREE.Vector3(0, 1.62, 14);
  let started = false;
  let paused = false;
  let escaped = false;
  let jumpHeight = 0;
  let jumpVelocity = 0;
  let jumpRequested = false;
  let dragLook = false;
  let lastPointer = null;
  let joystick = { x: 0, y: 0 };
  let joystickPointer = null;
  let previousTime = performance.now();
  let animationFrame = 0;

  const entry = document.querySelector('#bang-entry');
  entry.hidden=false;
  const startButton = document.querySelector('#bang-enter');
  const interactButton = document.querySelector('#bang-interact');
  const status = document.querySelector('#bang-status');
  const pad = document.querySelector('#bang-move-pad');
  const knob = document.querySelector('#bang-move-knob');
  const jumpButton = document.querySelector('#bang-jump');
  const resize = () => {
    const width = Math.max(container.clientWidth, 1);
    const height = Math.max(container.clientHeight, 1);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    const scale=Math.min(1,Math.sqrt(1650000/(width*height*renderer.getPixelRatio()**2)));
    renderer.setSize(Math.ceil(width*scale), Math.ceil(height*scale), false);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
  };
  const begin = () => {
    started = true;
    paused = false;
    entry.hidden = true;
    if (window.matchMedia('(pointer: fine)').matches) controls.lock();
  };
  const updateJoystick = (event) => {
    const rect = pad.getBoundingClientRect();
    const dx = event.clientX - (rect.left + rect.width / 2);
    const dy = event.clientY - (rect.top + rect.height / 2);
    const radius = rect.width * 0.37;
    const length = Math.hypot(dx, dy) || 1;
    joystick = { x: dx / length * Math.min(length / radius, 1), y: dy / length * Math.min(length / radius, 1) };
    knob.style.transform = `translate(${joystick.x * radius}px, ${joystick.y * radius}px)`;
  };
  const resetJoystick = () => {
    joystick = { x: 0, y: 0 };
    joystickPointer = null;
    if (knob) knob.style.transform = '';
  };
  const nearestDoor = () => doors.map((door) => ({
    door,
    distance: Math.hypot(camera.position.x - door.x, camera.position.z - door.z),
  })).sort((a, b) => a.distance - b.distance)[0];
  const chooseDoor = () => {
    if (!started || paused || escaped) return;
    const nearest = nearestDoor();
    if (nearest.distance > 3.4) {
      status.textContent = '实体正在逼近。沿着走廊寻找贴有红色「!」的门。';
      return;
    }
    if (nearest.door.id !== exitDoorId) {
      status.textContent = '门被锁住了。只有贴有红色「!」的门可以离开。';
      return;
    }
    escaped = true;
    paused = true;
    const destinationName = destinationLevel === 'aero' ? '晴空水岛' : `Level ${destinationLevel === 0 ? '0000' : destinationLevel}`;
    status.textContent = `你冲进标记门，通道连接至 ${destinationName}。`;
    window.dispatchEvent(new CustomEvent('game:level-completed', { detail: { level: '!', to:destinationLevel } }));
    window.dispatchEvent(new CustomEvent('game:backrooms-level-switch-requested', { detail: { from: '!', level: destinationLevel } }));
    if (controls.isLocked) controls.unlock();
  };
  const requestJump = () => { if (started && !paused && !escaped && jumpHeight <= 0.01) jumpRequested = true; };
  const posture = createPosture({ root:container, active:() => started && !paused && !escaped });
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
    if (event.code === 'KeyE') chooseDoor();
    if (event.code === 'Escape' && controls.isLocked) controls.unlock();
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
    direction.set(0, 0, 0).addScaledVector(forward, forwardInput).addScaledVector(right, sideInput).normalize();
    const speed = (keys.has('ShiftLeft') || keys.has('ShiftRight') ? 6.2 : 3.7) * step * posture.speed;
    camera.position.x = THREE.MathUtils.clamp(camera.position.x + direction.x * speed, -6.1, 6.1);
    camera.position.z = THREE.MathUtils.clamp(camera.position.z + direction.z * speed, -226, 27.4);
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
  const panelClose = () => { if (!escaped) paused = false; };
  const animate = (time) => {
    animationFrame = requestAnimationFrame(animate);
    const dt = Math.min(.05, (time - previousTime) / 1000);
    previousTime = time;
    if (paused) return;
    move(dt);
    const row = THREE.MathUtils.clamp(Math.round((22-camera.position.z)/12), 2, 18);
    lamps.forEach((lamp, i) => lamp.position.set(0, 3.8, 22 - 12*(row + i - 2)));
    if (started && !paused && !escaped) {
      const dx = camera.position.x - entityGroup.position.x;
      const dz = camera.position.z - entityGroup.position.z;
      const distance = Math.hypot(dx, dz);
      if (distance < 1.65 && jumpHeight < 0.3) {
        escaped = true;
        paused = true;
        keys.clear();
        status.textContent = '实体抓住了你。黑暗吞没了走廊……';
        if (controls.isLocked) controls.unlock();
        window.dispatchEvent(new CustomEvent('game:backrooms-level-switch-requested', { detail: { from: '!', level: 14 } }));
      } else {
        const step = Math.max(0,Math.min(2.45 * dt, distance - 1.55));
        if (step > 0) {
          entityGroup.position.x += (dx / distance) * step;
          entityGroup.position.z += (dz / distance) * step;
        }
        entityGroup.lookAt(camera.position.x, 0, camera.position.z);
        advance(step,dt,distance);
      }
    }
    if (started && !escaped) {
      const { door, distance } = nearestDoor();
      const near = distance <= 3.4;
      interactButton.disabled = !near;
      interactButton.textContent = near ? (door.id === exitDoorId ? '进入标记门 · E' : '检查这扇门 · E') : '靠近门后检查';
    }
    renderer.render(scene, camera);
  };

  startButton?.addEventListener('click', begin);
  interactButton?.addEventListener('click', chooseDoor);
  jumpButton?.addEventListener('pointerdown', (event) => { event.preventDefault(); requestJump(); });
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
      for (const instance of [guides,rails,stripe]) instance.dispose();
      renderer.dispose();
      materials.forEach((item) => { item.map?.dispose(); item.dispose(); });
      const uniqueGeometries = new Set(geometries);
      scene.traverse((object) => { if (object.isMesh) uniqueGeometries.add(object.geometry); });
      uniqueGeometries.forEach((geometry) => geometry.dispose());
      window.removeEventListener('keydown', keyDown);
      window.removeEventListener('keyup', keyUp);
      window.removeEventListener('blur', resetJoystick);
      renderer.domElement.removeEventListener('pointerdown', pointerDown);
      renderer.domElement.removeEventListener('pointermove', pointerMove);
      renderer.domElement.removeEventListener('pointerup', pointerUp);
      renderer.domElement.removeEventListener('pointercancel', pointerUp);
      startButton?.removeEventListener('click', begin);
      interactButton?.removeEventListener('click', chooseDoor);
      pad?.removeEventListener('pointerdown', moveJoystickStart);
      pad?.removeEventListener('pointermove', moveJoystick);
      pad?.removeEventListener('pointerup', moveJoystickEnd);
      pad?.removeEventListener('pointercancel', moveJoystickEnd);
      container.replaceChildren();
    },
  };
}
