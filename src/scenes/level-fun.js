import * as THREE from 'three';
import { PointerLockControls } from 'three/addons/controls/PointerLockControls.js';

const symbols = [
  { id: 'star', glyph: '★', label: '星星', color: '#f2d77b' },
  { id: 'moon', glyph: '☾', label: '月亮', color: '#8ed2d2' },
  { id: 'circle', glyph: '●', label: '圆环', color: '#ed9fb2' },
  { id: 'triangle', glyph: '▲', label: '三角', color: '#b2a1e0' },
];
const answer = ['star', 'moon', 'circle', 'triangle'];

export function createLevelFun(container) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x282332);
  scene.fog = new THREE.Fog(0x282332, 17, 34);
  const camera = new THREE.PerspectiveCamera(72, 1, 0.08, 70);
  camera.position.set(0, 1.62, 9);
  const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;
  renderer.domElement.className = 'level0-canvas';
  renderer.domElement.setAttribute('aria-label', 'Level Fun 第一人称派对房间');
  container.replaceChildren(renderer.domElement);

  const controls = new PointerLockControls(camera, renderer.domElement);
  const materials = [];
  const material = (color, roughness = 0.88) => {
    const value = new THREE.MeshStandardMaterial({ color, roughness, metalness: 0 });
    materials.push(value);
    return value;
  };
  const wallMat = material(0x594b60);
  const trimMat = material(0x9d7785);
  const floorMat = material(0x473b4a);
  const carpetMat = material(0x8d4456);
  const paperMat = material(0xe7d9b2);
  const cakeMat = material(0xe9d5ca);
  const darkMat = material(0x242129);
  const giftMats = [material(0xc95f68), material(0x72a6a1), material(0x8672b5), material(0xd4a64e)];
  const candleMat = material(0xe9c873);
  const light = new THREE.HemisphereLight(0xffe7cf, 0x40334d, 1.55);
  scene.add(light);
  const ceilingLight = new THREE.PointLight(0xf3abc0, 28, 27, 1.6);
  ceilingLight.position.set(0, 6.6, -1);
  scene.add(ceilingLight);
  const farLight = new THREE.PointLight(0x8ebbc0, 13, 17, 1.8);
  farLight.position.set(0, 3.6, -9);
  scene.add(farLight);

  const room = new THREE.Group();
  scene.add(room);
  const box = (w, h, d, mat, x, y, z, group = room) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    mesh.position.set(x, y, z);
    group.add(mesh);
    return mesh;
  };
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(24, 24), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = 0;
  room.add(floor);
  const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(24, 24), darkMat);
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.y = 7.3;
  room.add(ceiling);
  box(24, 7.3, 0.55, wallMat, 0, 3.65, -12);
  box(24, 7.3, 0.55, wallMat, 0, 3.65, 12);
  box(0.55, 7.3, 24, wallMat, -12, 3.65, 0);
  box(0.55, 7.3, 24, wallMat, 12, 3.65, 0);
  box(24, 0.18, 0.34, trimMat, 0, 0.12, -11.55);
  box(24, 0.18, 0.34, trimMat, 0, 0.12, 11.55);
  box(0.34, 0.18, 24, trimMat, -11.55, 0.12, 0);
  box(0.34, 0.18, 24, trimMat, 11.55, 0.12, 0);
  const carpet = new THREE.Mesh(new THREE.PlaneGeometry(5.4, 21), carpetMat);
  carpet.rotation.x = -Math.PI / 2;
  carpet.position.set(0, 0.015, -0.1);
  room.add(carpet);

  // An EXIT door sits at the far end; its lock is solved from the entrance invitation.
  const exitDoor = new THREE.Group();
  exitDoor.position.set(0, 0, -11.55);
  scene.add(exitDoor);
  box(2.7, 4.8, 0.22, darkMat, 0, 2.4, 0, exitDoor);
  box(2.15, 3.7, 0.08, trimMat, 0, 2.35, 0.15, exitDoor);
  box(1.74, 3.22, 0.09, wallMat, 0, 2.35, 0.22, exitDoor);
  box(1.05, 0.22, 0.08, paperMat, 0, 4.25, 0.29, exitDoor);
  const exitSign = makeTextTexture('EXIT', '#f0d9b4', '#563a46');
  const signMat = new THREE.MeshBasicMaterial({ map: exitSign, transparent: false, side: THREE.DoubleSide });
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.02, 0.28), signMat);
  sign.position.set(0, 4.25, 0.34);
  exitDoor.add(sign);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), candleMat);
  knob.position.set(0.64, 1.8, 0.34);
  exitDoor.add(knob);

  // Cake table and invitation at the entrance.
  box(2.8, 0.22, 1.8, trimMat, 0, 1.05, 7.0);
  box(0.22, 1.05, 0.22, darkMat, -1.15, 0.53, 6.4);
  box(0.22, 1.05, 0.22, darkMat, 1.15, 0.53, 6.4);
  box(0.22, 1.05, 0.22, darkMat, -1.15, 0.53, 7.6);
  box(0.22, 1.05, 0.22, darkMat, 1.15, 0.53, 7.6);
  const cake = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.72, 0.5, 10), cakeMat);
  cake.position.set(0, 1.41, 6.95);
  room.add(cake);
  const icing = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.65, 0.14, 10), material(0xd98e9a));
  icing.position.set(0, 1.68, 6.95);
  room.add(icing);
  for (let i = 0; i < 5; i += 1) {
    const candle = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.34, 6), candleMat);
    candle.position.set((i - 2) * 0.2, 1.91, 6.95);
    room.add(candle);
    const flame = new THREE.Mesh(new THREE.SphereGeometry(0.065, 6, 5), material(0xffcb7b));
    flame.position.set((i - 2) * 0.2, 2.13, 6.95);
    room.add(flame);
  }
  const invitationTexture = makeTextTexture('YOU ARE INVITED\n18:00 / ROOM 04', '#52424b', '#efe1c3');
  const invitationMaterial = new THREE.MeshBasicMaterial({ map: invitationTexture, side: THREE.DoubleSide });
  const invitation = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.62), invitationMaterial);
  invitation.position.set(-0.78, 1.19, 6.35);
  invitation.rotation.x = -0.16;
  room.add(invitation);
  const invitePoint = new THREE.Vector3(-0.78, 0, 6.35);

  // Four isolated party stands help players recognize each symbol in the lock.
  const stations = [
    { id: 'star', x: -7.2, z: 1.0 },
    { id: 'moon', x: 7.2, z: 1.0 },
    { id: 'circle', x: -7.2, z: -6.0 },
    { id: 'triangle', x: 7.2, z: -6.0 },
  ].map((station, index) => {
    const symbol = symbols.find((entry) => entry.id === station.id);
    const pedestalMat = giftMats[index];
    const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.64, 0.78, 0.85, 8), pedestalMat);
    pedestal.position.set(station.x, 0.43, station.z);
    room.add(pedestal);
    const plate = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.76, 0.12), paperMat);
    plate.position.set(station.x, 2.3, station.z - 0.32);
    room.add(plate);
    const labelTexture = makeTextTexture(symbol.glyph, symbol.color, '#514653');
    const label = new THREE.Mesh(new THREE.PlaneGeometry(0.65, 0.54), new THREE.MeshBasicMaterial({ map: labelTexture, transparent: true, side: THREE.DoubleSide }));
    label.position.set(station.x, 2.31, station.z - 0.245);
    room.add(label);
    return { ...station, symbol };
  });

  // Balloons and pennants make it read as a party room while keeping the palette uncanny.
  const balloonMats = [material(0xc65e77), material(0x6ca5a5), material(0xe4bd68), material(0x8879bd)];
  const balloonPositions = [
    [-9.2, 3.2, 7.4], [-8.2, 3.8, 7.8], [-9.0, 4.2, 7.2],
    [9.2, 3.3, 4.5], [8.1, 4.1, 4.2], [9.1, 4.4, 5.0],
    [-9.2, 3.7, -8.8], [-8.3, 4.2, -8.2], [9.1, 3.4, -8.4],
  ];
  balloonPositions.forEach(([x, y, z], index) => {
    const balloon = new THREE.Mesh(new THREE.SphereGeometry(0.42, 8, 6), balloonMats[index % balloonMats.length]);
    balloon.scale.set(0.82, 1.1, 0.82);
    balloon.position.set(x, y, z);
    room.add(balloon);
    const string = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 1.3, 4), paperMat);
    string.position.set(x, y - 0.9, z);
    room.add(string);
  });
  const pennantColors = [0xc65e77, 0xe3bd6e, 0x78aaa5, 0x8b79b8];
  for (let i = 0; i < 9; i += 1) {
    const shape = new THREE.Shape();
    shape.moveTo(-0.27, 0.24); shape.lineTo(0.27, 0.24); shape.lineTo(0, -0.3); shape.closePath();
    const pennant = new THREE.Mesh(new THREE.ShapeGeometry(shape), material(pennantColors[i % pennantColors.length]));
    pennant.position.set(-8 + i * 2, 6.25 - Math.sin((i / 8) * Math.PI) * 0.45, -10.7);
    room.add(pennant);
  }

  const entry = document.querySelector('#fun-entry');
  const startButton = document.querySelector('#fun-enter');
  const status = document.querySelector('#fun-status-text');
  const interactionButton = document.querySelector('#fun-interact');
  const clueCard = document.querySelector('#fun-invitation');
  const clueClose = document.querySelector('#fun-invitation-close');
  const puzzlePanel = document.querySelector('#fun-puzzle-panel');
  const puzzleClose = document.querySelector('#fun-puzzle-close');
  const puzzleFeedback = document.querySelector('#fun-puzzle-feedback');
  const slotButtons = [...document.querySelectorAll('#fun-symbol-slots [data-slot]')];
  const submitButton = document.querySelector('#fun-submit');
  const movePad = document.querySelector('#fun-move-pad');
  const moveKnob = document.querySelector('#fun-move-knob');
  const keys = new Set();
  let slots = [-1, -1, -1, -1];
  let started = false;
  let paused = false;
  let clueRead = false;
  let doorUnlocked = false;
  let completed = false;
  let dragLook = false;
  let lastPointer = null;
  let joystick = { x: 0, y: 0 };
  let joystickPointer = null;
  let frame = 0;
  let previousTime = 0;
  const direction = new THREE.Vector3();
  const forward = new THREE.Vector3();
  const right = new THREE.Vector3();

  const resize = () => {
    const width = Math.max(1, container.clientWidth);
    const height = Math.max(1, container.clientHeight);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
  };
  const setSlot = (index) => {
    slots[index] = (slots[index] + 1) % symbols.length;
    const symbol = symbols[slots[index]];
    const button = slotButtons[index];
    button.querySelector('b').textContent = symbol.glyph;
    button.querySelector('b').style.color = symbol.color;
    button.setAttribute('aria-label', `${['第一', '第二', '第三', '第四'][index]}位图案：${symbol.label}`);
  };
  const slotHandlers = slotButtons.map((button, index) => {
    const handler = () => setSlot(index);
    button.addEventListener('click', handler);
    return [button, handler];
  });
  const openClue = () => {
    clueCard.hidden = false;
    paused = true;
    clueRead = true;
    if (controls.isLocked) controls.unlock();
    status.textContent = '邀请函已记录 · 找到远处的 EXIT 锁';
    clueClose.focus();
  };
  const closeClue = () => { clueCard.hidden = true; paused = false; };
  clueClose.addEventListener('click', closeClue);
  const openPuzzle = () => {
    if (!clueRead) { status.textContent = '先调查入口桌上的邀请函'; return; }
    puzzleFeedback.textContent = '';
    puzzlePanel.hidden = false;
    paused = true;
    if (controls.isLocked) controls.unlock();
    puzzleClose.focus();
  };
  const closePuzzle = () => { puzzlePanel.hidden = true; paused = false; };
  puzzleClose.addEventListener('click', closePuzzle);
  const submitPuzzle = () => {
    if (slots.some((slot) => slot < 0)) {
      puzzleFeedback.textContent = '四个图案都排好后再提交。';
      return;
    }
    const attempt = slots.map((slot) => symbols[slot].id);
    if (attempt.join('|') !== answer.join('|')) {
      puzzleFeedback.textContent = '锁芯发出一声低响。顺序不对，可以重新排列。';
      return;
    }
    doorUnlocked = true;
    puzzlePanel.hidden = true;
    paused = false;
    exitDoor.rotation.y = -0.95;
    status.textContent = '图案顺序正确 · EXIT 已解锁';
    puzzleFeedback.textContent = '门后的灯亮了。回到出口处按 E 离开。';
    interactionButton.textContent = 'EXIT 已解锁 · 按 E 离开';
  };
  submitButton.addEventListener('click', submitPuzzle);

  const updateJoystick = (event) => {
    const rect = movePad.getBoundingClientRect();
    const radius = rect.width * 0.36;
    const dx = event.clientX - (rect.left + rect.width / 2);
    const dy = event.clientY - (rect.top + rect.height / 2);
    const distance = Math.max(1, Math.hypot(dx, dy));
    const scale = Math.min(distance / radius, 1);
    joystick = { x: dx / distance * scale, y: dy / distance * scale };
    moveKnob.style.transform = `translate(${joystick.x * radius}px, ${joystick.y * radius}px)`;
  };
  const resetJoystick = () => { joystick = { x: 0, y: 0 }; joystickPointer = null; moveKnob.style.transform = ''; };
  const nearbyTarget = () => {
    const x = camera.position.x;
    const z = camera.position.z;
    if (Math.hypot(x - invitePoint.x, z - invitePoint.z) < 2.1) return { id: 'invitation', distance: Math.hypot(x - invitePoint.x, z - invitePoint.z) };
    const station = stations.map((item) => ({ ...item, distance: Math.hypot(x - item.x, z - item.z) })).sort((a, b) => a.distance - b.distance)[0];
    if (station?.distance < 2.1) return { id: station.id, label: station.symbol.label, distance: station.distance };
    const exitDistance = Math.hypot(x, z + 9.8);
    if (exitDistance < 2.65) return { id: 'exit', distance: exitDistance };
    return null;
  };
  const interact = () => {
    if (!started || paused || completed) return;
    const target = nearbyTarget();
    if (!target) return;
    if (target.id === 'invitation') { openClue(); return; }
    if (target.id === 'exit') {
      if (!doorUnlocked) openPuzzle();
      else {
        completed = true;
        window.dispatchEvent(new CustomEvent('game:level-completed', { detail: { level: 'fun' } }));
        window.dispatchEvent(new CustomEvent('game:backrooms-exit-requested', { detail: { level: 'fun' } }));
      }
      return;
    }
    status.textContent = `装饰台：${target.label} · 记下图案，再按邀请函顺序排列`;
  };
  const keyDown = (event) => {
    if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.code)) {
      keys.add(event.code);
      if (started && !paused) event.preventDefault();
    }
    if (event.code === 'KeyE') interact();
    if (event.code === 'Escape') {
      if (!clueCard.hidden) closeClue();
      if (!puzzlePanel.hidden) closePuzzle();
      if (controls.isLocked) controls.unlock();
    }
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
    camera.rotation.x = THREE.MathUtils.clamp(camera.rotation.x - dy * 0.0025, -1.3, 1.3);
  };
  const pointerUp = () => { dragLook = false; lastPointer = null; };
  const moveJoystickStart = (event) => { if (!started || paused) return; joystickPointer = event.pointerId; movePad.setPointerCapture(event.pointerId); updateJoystick(event); };
  const moveJoystickMove = (event) => { if (event.pointerId === joystickPointer) updateJoystick(event); };
  const moveJoystickEnd = (event) => { if (event.pointerId === joystickPointer) resetJoystick(); };
  const panelOpen = () => { paused = true; keys.clear(); resetJoystick(); if (controls.isLocked) controls.unlock(); };
  const panelClose = () => { if (started && clueCard.hidden && puzzlePanel.hidden) paused = false; };
  const animate = (time) => {
    frame = requestAnimationFrame(animate);
    const dt = Math.min((time - previousTime) / 1000, 0.05);
    previousTime = time;
    if (started && !paused && !completed) {
      const forwardInput = Number(keys.has('KeyW') || keys.has('ArrowUp')) - Number(keys.has('KeyS') || keys.has('ArrowDown')) - joystick.y;
      const sideInput = Number(keys.has('KeyD') || keys.has('ArrowRight')) - Number(keys.has('KeyA') || keys.has('ArrowLeft')) + joystick.x;
      if (forwardInput || sideInput) {
        camera.getWorldDirection(forward);
        forward.y = 0;
        forward.normalize();
        right.crossVectors(forward, camera.up).normalize();
        direction.set(0, 0, 0).addScaledVector(forward, forwardInput).addScaledVector(right, sideInput).normalize();
        camera.position.x = THREE.MathUtils.clamp(camera.position.x + direction.x * 4.2 * dt, -10.7, 10.7);
        camera.position.z = THREE.MathUtils.clamp(camera.position.z + direction.z * 4.2 * dt, -10.3, 10.3);
      }
      const target = nearbyTarget();
      interactionButton.disabled = !target;
      interactionButton.textContent = !target ? '靠近物件后按 E 调查'
        : target.id === 'invitation' ? '查看入口桌上的邀请函 · E'
          : target.id === 'exit' ? doorUnlocked ? '通过 EXIT 返回实验室 · E' : '调查 EXIT 图案锁 · E'
            : `检查装饰台：${target.label} · E`;
      if (target?.id === 'exit') status.textContent = doorUnlocked ? '出口已解锁 · 按 E 返回实验室' : clueRead ? 'EXIT 锁定 · 使用邀请函顺序解锁' : '出口锁定 · 先找到邀请函';
    }
    renderer.render(scene, camera);
  };
  const begin = () => {
    started = true;
    entry.hidden = true;
    camera.position.set(0, 1.62, 9);
    if (window.matchMedia('(pointer: fine)').matches) controls.lock();
  };
  startButton.addEventListener('click', begin);
  interactionButton.addEventListener('click', interact);
  movePad.addEventListener('pointerdown', moveJoystickStart);
  movePad.addEventListener('pointermove', moveJoystickMove);
  movePad.addEventListener('pointerup', moveJoystickEnd);
  movePad.addEventListener('pointercancel', moveJoystickEnd);
  renderer.domElement.addEventListener('pointerdown', pointerDown);
  renderer.domElement.addEventListener('pointermove', pointerMove);
  renderer.domElement.addEventListener('pointerup', pointerUp);
  renderer.domElement.addEventListener('pointercancel', pointerUp);
  window.addEventListener('keydown', keyDown);
  window.addEventListener('keyup', keyUp);
  window.addEventListener('blur', resetJoystick);
  window.addEventListener('archive:panel-open', panelOpen);
  window.addEventListener('archive:panel-close', panelClose);
  controls.addEventListener('unlock', () => { if (started && !paused) paused = false; });
  const observer = new ResizeObserver(resize);
  observer.observe(container);
  resize();
  animate(previousTime);

  return {
    dispose() {
      cancelAnimationFrame(frame);
      observer.disconnect();
      controls.dispose();
      renderer.dispose();
      scene.traverse((object) => {
        if (!object.isMesh) return;
        object.geometry.dispose();
        if (Array.isArray(object.material)) object.material.forEach((entry) => { entry.map?.dispose(); entry.dispose(); });
        else { object.material.map?.dispose(); object.material.dispose(); }
      });
      slotHandlers.forEach(([button, handler]) => button.removeEventListener('click', handler));
      startButton.removeEventListener('click', begin);
      interactionButton.removeEventListener('click', interact);
      window.removeEventListener('keydown', keyDown);
      window.removeEventListener('keyup', keyUp);
      window.removeEventListener('blur', resetJoystick);
      window.removeEventListener('archive:panel-open', panelOpen);
      window.removeEventListener('archive:panel-close', panelClose);
      renderer.domElement.removeEventListener('pointerdown', pointerDown);
      renderer.domElement.removeEventListener('pointermove', pointerMove);
      renderer.domElement.removeEventListener('pointerup', pointerUp);
      renderer.domElement.removeEventListener('pointercancel', pointerUp);
      movePad.removeEventListener('pointerdown', moveJoystickStart);
      movePad.removeEventListener('pointermove', moveJoystickMove);
      movePad.removeEventListener('pointerup', moveJoystickEnd);
      movePad.removeEventListener('pointercancel', moveJoystickEnd);
      clueClose.removeEventListener('click', closeClue);
      puzzleClose.removeEventListener('click', closePuzzle);
      submitButton.removeEventListener('click', submitPuzzle);
      container.replaceChildren();
      entry.hidden = false;
      clueCard.hidden = true;
      puzzlePanel.hidden = true;
    },
  };
}

function makeTextTexture(text, color, background) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 320;
  const context = canvas.getContext('2d');
  context.fillStyle = background;
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.strokeStyle = 'rgba(72,55,66,.35)';
  context.lineWidth = 8;
  context.strokeRect(10, 10, canvas.width - 20, canvas.height - 20);
  context.fillStyle = color;
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  const lines = text.split('\n');
  if (lines.length === 1) {
    context.font = 'bold 190px Georgia, serif';
    context.fillText(lines[0], 256, 166);
  } else {
    context.font = 'bold 46px Georgia, serif';
    context.fillText(lines[0], 256, 123);
    context.font = '28px monospace';
    context.fillText(lines[1], 256, 197);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}
