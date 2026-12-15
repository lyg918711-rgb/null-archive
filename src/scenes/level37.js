import * as THREE from 'three';
import { PointerLockControls } from 'three/addons/controls/PointerLockControls.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { collectMemoryPage, createMemoryPageMesh } from '../systems/memory-page.js';
import { addItem, hasItem, hasMemoryPage } from '../systems/game-state.js';

const CHUNK_SIZE = 36;
const HALF_CHUNK = CHUNK_SIZE / 2;
const CELL_SIZE = 9;
const WALL_HEIGHT = 5.8;
const TILE_SIZE = 1.2;

// Level 37 is generated from connected pool-hall chunks. Chunk layouts use a
// coordinate seed, so streaming the same coordinates always gives the same map.
export function createLevel37(container) {
  const scene = new THREE.Scene();
  const fogColor = new THREE.Color(0x91b2b0);
  scene.background = fogColor;
  scene.fog = new THREE.Fog(fogColor, 24, 112);

  const camera = new THREE.PerspectiveCamera(72, 1, 0.08, 145);
  camera.position.set(4.5, 1.62, 4.5);

  const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.15));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.04;
  renderer.domElement.className = 'level0-canvas';
  renderer.domElement.setAttribute('aria-label', 'Level 37 第一人称场景');
  container.replaceChildren(renderer.domElement);

  scene.add(new THREE.HemisphereLight(0xe7f4f1, 0x526b6b, 1.45));
  scene.add(new THREE.AmbientLight(0xc6d9d5, 0.34));
  const keyLight = new THREE.DirectionalLight(0xfff0d4, 1.1);
  keyLight.position.set(-14, 20, 12);
  scene.add(keyLight);

  const textureLoader = new THREE.TextureLoader();
  const loadTexture = (path, colorTexture = true) => {
    const texture = textureLoader.load(path);
    texture.flipY = false;
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.magFilter = THREE.LinearFilter;
    texture.minFilter = THREE.LinearMipmapLinearFilter;
    texture.generateMipmaps = true;
    texture.anisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 4);
    if (colorTexture) texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
  };
  const exitSignCanvas = document.createElement('canvas');
  exitSignCanvas.width = 256; exitSignCanvas.height = 96;
  const exitSignContext = exitSignCanvas.getContext('2d');
  exitSignContext.fillStyle = '#183d3b'; exitSignContext.fillRect(0, 0, 256, 96);
  exitSignContext.strokeStyle = '#92dfc4'; exitSignContext.lineWidth = 7; exitSignContext.strokeRect(5, 5, 246, 86);
  exitSignContext.fillStyle = '#c8ffe8'; exitSignContext.font = 'bold 48px monospace'; exitSignContext.textAlign = 'center'; exitSignContext.fillText('EXIT', 128, 66);
  const exitSignTexture = new THREE.CanvasTexture(exitSignCanvas);
  exitSignTexture.colorSpace = THREE.SRGBColorSpace;
  const materials = {
    wall: new THREE.MeshStandardMaterial({
      map: loadTexture('/assets/level37/textures/Ceramic__warm_white_30_cm.001_baseColor.png'),
      normalMap: loadTexture('/assets/level37/textures/Ceramic__warm_white_30_cm.001_normal.png', false),
      normalScale: new THREE.Vector2(0.28, 0.28), roughness: 0.88,
    }),
    floor: new THREE.MeshStandardMaterial({
      map: loadTexture('/assets/level37/textures/Ceramic__gray_30_cm.001_baseColor.png'),
      normalMap: loadTexture('/assets/level37/textures/Ceramic__gray_30_cm.001_normal.png', false),
      normalScale: new THREE.Vector2(0.24, 0.24), roughness: 0.9,
    }),
    blue: new THREE.MeshStandardMaterial({
      map: loadTexture('/assets/level37/textures/Ceramic__petrol_blue_15_cm.001_baseColor.png'),
      normalMap: loadTexture('/assets/level37/textures/Ceramic__petrol_blue_15_cm.001_normal.png', false),
      normalScale: new THREE.Vector2(0.25, 0.25), roughness: 0.84,
    }),
    poolBed: new THREE.MeshStandardMaterial({
      map: loadTexture('/assets/level37/textures/Ceramic__petrol_blue_15_cm.001_baseColor.png'),
      normalMap: loadTexture('/assets/level37/textures/Ceramic__petrol_blue_15_cm.001_normal.png', false),
      color: 0xc4e0dc, normalScale: new THREE.Vector2(0.18, 0.18), roughness: 0.76,
    }),
    trim: new THREE.MeshStandardMaterial({ color: 0xb5d1ca, roughness: 0.78 }),
    light: new THREE.MeshStandardMaterial({
      color: 0xfff1d0, emissive: 0xffe1a6, emissiveIntensity: 0.52, roughness: 0.7,
    }),
    water: new THREE.MeshPhysicalMaterial({
      map: loadTexture('/assets/level37/textures/Water__turquoise_surface.001_baseColor.png'),
      normalMap: loadTexture('/assets/level37/textures/Water__turquoise_surface.001_normal.png', false),
      color: 0xe4f8f3, normalScale: new THREE.Vector2(0.22, 0.22),
      roughness: 0.24, metalness: 0, transparent: true, opacity: 0.38,
      depthWrite: false, side: THREE.DoubleSide, clearcoat: 0.72, clearcoatRoughness: 0.12,
    }),
    key: new THREE.MeshStandardMaterial({ color: 0xffc34f, metalness: 0.42, roughness: 0.28, emissive: 0xe88918, emissiveIntensity: 1.05, transparent: true, opacity: 0.96, depthTest: false, depthWrite: false }),
    exitMetal: new THREE.MeshStandardMaterial({ color: 0x86d5c5, metalness: 0.3, roughness: 0.48, emissive: 0x2f9b88, emissiveIntensity: 0.7, transparent: true, opacity: 0.82, depthTest: false, depthWrite: false }),
    exitDoor: new THREE.MeshStandardMaterial({ color: 0x69c5b6, metalness: 0.12, roughness: 0.78, emissive: 0x1a6c61, emissiveIntensity: 0.72, transparent: true, opacity: 0.65, depthTest: false, depthWrite: false }),
    exitSign: new THREE.MeshStandardMaterial({ map: exitSignTexture, emissive: 0x5ac8a9, emissiveIntensity: 0.8, roughness: 0.5, side: THREE.DoubleSide, transparent: true, opacity: 0.96, depthTest: false, depthWrite: false }),
  };

  const waterShaders = [];
  materials.water.onBeforeCompile = (shader) => {
    shader.uniforms.uPoolTime = { value: 0 };
    waterShaders.push(shader);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vPoolWorldPosition;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvPoolWorldPosition = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vPoolWorldPosition;\nuniform float uPoolTime;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        float rippleA = sin(vPoolWorldPosition.x * 1.8 + vPoolWorldPosition.z * 0.62 + uPoolTime);
        float rippleB = sin(vPoolWorldPosition.z * 1.35 - vPoolWorldPosition.x * 0.78 - uPoolTime * 0.74);
        diffuseColor.rgb *= 0.95 + max(0.0, rippleA * rippleB) * 0.08;`);
  };
  materials.water.customProgramCacheKey = () => 'null-archive-procedural-pool-water-v1';

  const controls = new PointerLockControls(camera, renderer.domElement);
  const keys = new Set();
  const forward = new THREE.Vector3();
  const right = new THREE.Vector3();
  const direction = new THREE.Vector3();
  const chunks = new Map();
  let hasPoolKey = hasItem('poolKey');
  let exitUsed = false;
  let started = false;
  let paused = false;
  let dragLook = false;
  let lastPointer = null;
  let joystick = { x: 0, y: 0 };
  let joystickPointer = null;
  let cameraHeight = 1.62;
  let inWater = false;
  let previousTime = performance.now();
  let walkPhase = 0;
  let frame = 0;

  const entry = document.querySelector('#level37-entry');
  const startButton = document.querySelector('#level37-enter');
  const entryTitle = entry?.querySelector('h1');
  const entryNote = entry?.querySelector('p');
  const underwaterFilter = document.querySelector('#level37-underwater');
  const levelStatus = document.querySelector('#level37-status-text');
  const exitInteractButton = document.querySelector('#level37-exit-interact');
  const pad = document.querySelector('#level37-move-pad');
  const knob = document.querySelector('#level37-move-knob');
  if (startButton) {
    startButton.disabled = true;
    startButton.firstChild.textContent = '正在生成场景… ';
  }
  if (entryNote) entryNote.textContent = '正在生成延伸至远方的泳池大厅…';

  const createRng = (x, z) => {
    let state = (Math.imul(x + 173, 374761393) ^ Math.imul(z - 31, 668265263) ^ 0x9e3779b9) >>> 0;
    return () => {
      state = (state + 0x6d2b79f5) >>> 0;
      let value = state;
      value = Math.imul(value ^ (value >>> 15), value | 1);
      value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
      return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
    };
  };

  const setBoxUv = (geometry, width, height, depth) => {
    const positions = geometry.attributes.position;
    const normals = geometry.attributes.normal;
    const uv = geometry.attributes.uv;
    for (let i = 0; i < positions.count; i += 1) {
      const x = positions.getX(i);
      const y = positions.getY(i);
      const z = positions.getZ(i);
      const nx = Math.abs(normals.getX(i));
      const ny = Math.abs(normals.getY(i));
      const u = ny > 0.5 ? x / TILE_SIZE : nx > 0.5 ? z / TILE_SIZE : x / TILE_SIZE;
      const v = ny > 0.5 ? z / TILE_SIZE : y / TILE_SIZE;
      uv.setXY(i, u, v);
    }
    uv.needsUpdate = true;
  };

  const createChunk = (chunkX, chunkZ) => {
    const root = new THREE.Group();
    root.position.set(chunkX * CHUNK_SIZE, 0, chunkZ * CHUNK_SIZE);
    const geometryBuckets = new Map();
    const colliders = [];
    const waterZones = [];
    const waterSurfaces = [];
    let memoryPickup = null;
    let keyPickup = null;
    const addGeometry = (material, geometry) => {
      if (!geometryBuckets.has(material)) geometryBuckets.set(material, []);
      geometryBuckets.get(material).push(geometry);
    };
    const addBox = (width, height, depth, x, y, z, material, collider = false) => {
      const geometry = new THREE.BoxGeometry(width, height, depth);
      setBoxUv(geometry, width, height, depth);
      geometry.translate(x, y, z);
      addGeometry(material, geometry);
      if (collider) {
        const worldX = chunkX * CHUNK_SIZE + x;
        const worldZ = chunkZ * CHUNK_SIZE + z;
        colliders.push({ minX: worldX - width / 2, maxX: worldX + width / 2, minZ: worldZ - depth / 2, maxZ: worldZ + depth / 2 });
      }
    };
    const addPlane = (width, depth, x, y, z, material, upward = true) => {
      const geometry = new THREE.PlaneGeometry(width, depth);
      const positions = geometry.attributes.position;
      const uv = geometry.attributes.uv;
      for (let i = 0; i < positions.count; i += 1) {
        uv.setXY(i, positions.getX(i) / TILE_SIZE, positions.getY(i) / TILE_SIZE);
      }
      geometry.rotateX(upward ? -Math.PI / 2 : Math.PI / 2);
      geometry.translate(x, y, z);
      addGeometry(material, geometry);
    };
    const addWallRun = (axis, coordinate, start, end, y, height, material = materials.wall) => {
      const length = end - start;
      if (length < 0.35) return;
      const middle = (start + end) / 2;
      if (axis === 'x') {
        addBox(0.42, height, length, coordinate, y + height / 2, middle, material, true);
        addBox(0.44, 0.26, length, coordinate, y + 0.13, middle, materials.blue);
      } else {
        addBox(length, height, 0.42, middle, y + height / 2, coordinate, material, true);
        addBox(length, 0.26, 0.44, middle, y + 0.13, coordinate, materials.blue);
      }
    };
    const addDoorFrame = (axis, coordinate, center, width, y, height = 3.8) => {
      const post = 0.34;
      const postHeight = height;
      if (axis === 'x') {
        addBox(0.5, postHeight, post, coordinate, y + postHeight / 2, center - width / 2 - post / 2, materials.blue);
        addBox(0.5, postHeight, post, coordinate, y + postHeight / 2, center + width / 2 + post / 2, materials.blue);
        addBox(0.54, 0.32, width + post * 2, coordinate, y + height - 0.16, center, materials.trim);
      } else {
        addBox(post, postHeight, 0.5, center - width / 2 - post / 2, y + postHeight / 2, coordinate, materials.blue);
        addBox(post, postHeight, 0.5, center + width / 2 + post / 2, y + postHeight / 2, coordinate, materials.blue);
        addBox(width + post * 2, 0.32, 0.54, center, y + height - 0.16, coordinate, materials.trim);
      }
    };

    // Each chunk opens at its four center points. The matching openings make
    // neighbouring chunks join without a visible wall at their boundaries.
    const edge = HALF_CHUNK;
    const opening = 3.6;
    const edgeGapStart = -opening / 2;
    const edgeGapEnd = opening / 2;
    for (const coordinate of [-edge, edge]) {
      addWallRun('x', coordinate, -edge, edgeGapStart, -0.08, WALL_HEIGHT);
      addWallRun('x', coordinate, edgeGapEnd, edge, -0.08, WALL_HEIGHT);
      addWallRun('z', coordinate, -edge, edgeGapStart, -0.08, WALL_HEIGHT);
      addWallRun('z', coordinate, edgeGapEnd, edge, -0.08, WALL_HEIGHT);
      addDoorFrame('x', coordinate, 0, opening, -0.08, 4.7);
      addDoorFrame('z', coordinate, 0, opening, -0.08, 4.7);
    }

    const rng = createRng(chunkX, chunkZ);
    const cellCenters = [-13.5, -4.5, 4.5, 13.5];
    const partitions = [-9, 0, 9];
    for (const coordinate of partitions) {
      for (let cell = 0; cell < 4; cell += 1) {
        const segmentStart = -HALF_CHUNK + cell * CELL_SIZE;
        const segmentEnd = segmentStart + CELL_SIZE;
        const segmentCenter = (segmentStart + segmentEnd) / 2 + (rng() - 0.5) * 2.4;
        const gapWidth = 2.6 + rng() * 0.65;
        addWallRun('x', coordinate, segmentStart, segmentCenter - gapWidth / 2, -0.08, WALL_HEIGHT);
        addWallRun('x', coordinate, segmentCenter + gapWidth / 2, segmentEnd, -0.08, WALL_HEIGHT);
        if (cell % 2 === 0 || rng() > 0.48) addDoorFrame('x', coordinate, segmentCenter, gapWidth, -0.08, 4.85);

        const crossCenter = (segmentStart + segmentEnd) / 2 + (rng() - 0.5) * 2.4;
        const crossWidth = 2.6 + rng() * 0.65;
        addWallRun('z', coordinate, segmentStart, crossCenter - crossWidth / 2, -0.08, WALL_HEIGHT);
        addWallRun('z', coordinate, crossCenter + crossWidth / 2, segmentEnd, -0.08, WALL_HEIGHT);
        if (cell % 2 === 1 || rng() > 0.48) addDoorFrame('z', coordinate, crossCenter, crossWidth, -0.08, 4.85);
      }
    }

    const poolCells = [];
    const dryCells = [];
    for (let row = 0; row < cellCenters.length; row += 1) {
      for (let column = 0; column < cellCenters.length; column += 1) {
        const cell = { x: cellCenters[column], z: cellCenters[row] };
        const spawnCell = chunkX === 0 && chunkZ === 0 && cell.x === 4.5 && cell.z === 4.5;
        const memoryCell = chunkX === 0 && chunkZ === 0 && cell.x === -13.5 && cell.z === 13.5;
        const keyCell = chunkX === 0 && chunkZ === 0 && cell.x === -4.5 && cell.z === -13.5;
        const exitCell = chunkX === 0 && chunkZ === 0 && cell.x === 13.5 && cell.z === 13.5;
        if (!spawnCell && !memoryCell && !keyCell && !exitCell && rng() < 0.22) poolCells.push(cell);
        else dryCells.push(cell);
      }
    }
    if (poolCells.length === 0) poolCells.push(dryCells.pop());

    const floorY = -0.08;
    for (const cell of dryCells) {
      addPlane(CELL_SIZE, CELL_SIZE, cell.x, floorY, cell.z, materials.floor);
    }
    for (const cell of poolCells) {
      const poolSize = 5.8 + rng() * 0.85;
      const half = poolSize / 2;
      const margin = (CELL_SIZE - poolSize) / 2;
      addPlane(CELL_SIZE, margin, cell.x, floorY, cell.z - half - margin / 2, materials.floor);
      addPlane(CELL_SIZE, margin, cell.x, floorY, cell.z + half + margin / 2, materials.floor);
      addPlane(margin, poolSize, cell.x - half - margin / 2, floorY, cell.z, materials.floor);
      addPlane(margin, poolSize, cell.x + half + margin / 2, floorY, cell.z, materials.floor);
      addBox(poolSize, 0.15, poolSize, cell.x, -0.49, cell.z, materials.poolBed);

      const curbY = 0.015;
      const curbHeight = 0.17;
      const entryGap = 2;
      const curbSpan = (poolSize - entryGap) / 2;
      addBox(curbSpan, curbHeight, 0.2, cell.x - (entryGap + curbSpan) / 2, curbY, cell.z - half, materials.blue);
      addBox(curbSpan, curbHeight, 0.2, cell.x + (entryGap + curbSpan) / 2, curbY, cell.z - half, materials.blue);
      addBox(poolSize, curbHeight, 0.2, cell.x, curbY, cell.z + half, materials.blue);
      addBox(0.2, curbHeight, poolSize, cell.x - half, curbY, cell.z, materials.blue);
      addBox(0.2, curbHeight, poolSize, cell.x + half, curbY, cell.z, materials.blue);

      for (let step = 0; step < 3; step += 1) {
        addBox(1.35, 0.12, 0.51, cell.x, -0.12 - step * 0.105, cell.z - half + 0.42 + step * 0.47, materials.trim);
      }

      const waterY = 0.19;
      const waterGeometry = new THREE.PlaneGeometry(poolSize - 0.36, poolSize - 0.36, 14, 14);
      const waterPositions = waterGeometry.attributes.position;
      const waterUv = waterGeometry.attributes.uv;
      for (let i = 0; i < waterPositions.count; i += 1) {
        waterUv.setXY(i, waterPositions.getX(i) / TILE_SIZE, waterPositions.getY(i) / TILE_SIZE);
      }
      waterGeometry.rotateX(-Math.PI / 2);
      waterGeometry.translate(cell.x, waterY, cell.z);
      const water = new THREE.Mesh(waterGeometry, materials.water);
      water.renderOrder = 2;
      root.add(water);
      waterSurfaces.push({
        geometry: waterGeometry,
        basePositions: Float32Array.from(waterGeometry.attributes.position.array),
      });
      waterZones.push({
        minX: chunkX * CHUNK_SIZE + cell.x - half,
        maxX: chunkX * CHUNK_SIZE + cell.x + half,
        minZ: chunkZ * CHUNK_SIZE + cell.z - half,
        maxZ: chunkZ * CHUNK_SIZE + cell.z + half,
        surfaceY: waterY,
      });
    }

    for (const cell of cellCenters) {
      for (const depth of cellCenters) {
        const hasPool = poolCells.some((pool) => pool.x === cell && pool.z === depth);
        const protectedCell = chunkX === 0 && chunkZ === 0 && (
          (cell === 4.5 && depth === 4.5)
          || (cell === -4.5 && depth === -13.5)
          || (cell === 13.5 && depth === 13.5)
        );
        if (!hasPool && rng() > 0.38 && !protectedCell) {
          const columnHeight = 4.6 + rng() * 0.6;
          addBox(0.44, columnHeight, 0.44, cell, columnHeight / 2 - 0.08, depth, materials.wall, true);
          addBox(0.66, 0.22, 0.66, cell, 0.03, depth, materials.blue);
          addBox(0.65, 0.18, 0.65, cell, columnHeight - 0.03, depth, materials.trim);
        }
        addBox(2.6, 0.075, 0.86, cell, WALL_HEIGHT - 0.18, depth, materials.light);
      }
    }

    if (chunkX === 0 && chunkZ === 0) {
      if (!hasPoolKey) {
        keyPickup = new THREE.Group();
        keyPickup.name = 'level37-key-pickup';
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.07, 8, 16), materials.key);
        ring.rotation.x = Math.PI / 2; ring.position.set(-0.29, 0.13, 0);
        const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.09, 0.09), materials.key);
        shaft.position.set(0.18, 0.13, 0);
        const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.19, 0.09), materials.key);
        tooth.position.set(0.37, 0.08, 0);
        keyPickup.add(ring, shaft, tooth);
        keyPickup.position.set(-4.5, -0.015, -13.5);
        keyPickup.scale.setScalar(1.45);
        keyPickup.traverse((object) => { if (object.isMesh) object.renderOrder = 10; });
        root.add(keyPickup);
      }

      const exit = new THREE.Group();
      exit.name = 'level37-keyed-exit';
      exit.position.set(13.5, 0, 13.5);
      for (const x of [-1.28, 1.28]) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.24, 3.45, 0.28), materials.exitMetal);
        post.position.set(x, 1.72, 0); exit.add(post);
      }
      const lintel = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.26, 0.28), materials.exitMetal);
      lintel.position.set(0, 3.43, 0); exit.add(lintel);
      const panel = new THREE.Mesh(new THREE.BoxGeometry(2.22, 3.08, 0.18), materials.exitDoor);
      panel.position.set(0, 1.54, 0); exit.add(panel);
      const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.18, 0.44), materials.exitSign);
      sign.position.set(0, 3.78, 0); exit.add(sign);
      exit.traverse((object) => { if (object.isMesh) object.renderOrder = 10; });
      root.add(exit);
    }

    // Tile the two broad surfaces as room-sized sheets to avoid seams between cells.
    addPlane(CHUNK_SIZE, CHUNK_SIZE, 0, WALL_HEIGHT, 0, materials.wall, false);
    for (let light = 0; light < 3; light += 1) {
      const x = (rng() - 0.5) * 22.5;
      const z = (rng() - 0.5) * 22.5;
      const point = new THREE.PointLight(0xffe7c7, 8, 18, 1.7);
      point.position.set(x, 4.9, z);
      root.add(point);
    }

    if (chunkX === 0 && chunkZ === 0 && !hasMemoryPage('level37Page')) {
      memoryPickup = createMemoryPageMesh();
      memoryPickup.position.set(-15.2, 1.05, 13.5);
      root.add(memoryPickup);
    }

    for (const [material, geometries] of geometryBuckets) {
      const merged = mergeGeometries(geometries, false);
      geometries.forEach((geometry) => geometry.dispose());
      if (!merged) continue;
      merged.computeBoundingSphere();
      root.add(new THREE.Mesh(merged, material));
    }
    scene.add(root);
    return { root, x: chunkX, z: chunkZ, colliders, waterZones, waterSurfaces, memoryPickup, keyPickup };
  };

  const syncChunks = () => {
    const centerX = Math.floor((camera.position.x + HALF_CHUNK) / CHUNK_SIZE);
    const centerZ = Math.floor((camera.position.z + HALF_CHUNK) / CHUNK_SIZE);
    for (let x = centerX - 1; x <= centerX + 1; x += 1) {
      for (let z = centerZ - 1; z <= centerZ + 1; z += 1) {
        const key = `${x}:${z}`;
        if (!chunks.has(key)) chunks.set(key, createChunk(x, z));
      }
    }
    for (const [key, chunk] of chunks) {
      if (Math.abs(chunk.x - centerX) <= 1 && Math.abs(chunk.z - centerZ) <= 1) continue;
      scene.remove(chunk.root);
      chunk.root.traverse((object) => { if (object.isMesh) object.geometry.dispose(); });
      if (chunk.memoryPickup) {
        chunk.memoryPickup.material.map?.dispose();
        chunk.memoryPickup.material.dispose();
      }
      chunks.delete(key);
    }
  };

  // Create the starting neighborhood before the player can enter.
  chunks.set('0:0', createChunk(0, 0));
  syncChunks();
  if (entryTitle) entryTitle.textContent = '水面泛起细微涟漪。';
  if (entryNote) entryNote.textContent = '在干燥地面寻找铜钥匙，再找到 EXIT 门返回实验室。进入水池后视角会潜入水面。';
  if (startButton) {
    startButton.disabled = false;
    startButton.firstChild.textContent = '进入水域 ';
  }

  const resize = () => {
    const width = Math.max(container.clientWidth, 1);
    const height = Math.max(container.clientHeight, 1);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
  };
  const begin = () => {
    if (started) return;
    started = true;
    paused = false;
    if (entry) entry.hidden = true;
    if (window.matchMedia('(pointer: fine)').matches) controls.lock();
  };
  const resetJoystick = () => {
    joystick = { x: 0, y: 0 };
    joystickPointer = null;
    if (knob) knob.style.transform = '';
  };
  const updateJoystick = (event) => {
    const rect = pad.getBoundingClientRect();
    const dx = event.clientX - rect.left - rect.width / 2;
    const dy = event.clientY - rect.top - rect.height / 2;
    const radius = rect.width * 0.37;
    const distance = Math.hypot(dx, dy);
    const scale = Math.min(distance / radius, 1) / (distance || 1);
    joystick = { x: dx * scale, y: dy * scale };
    knob.style.transform = `translate(${joystick.x * radius}px, ${joystick.y * radius}px)`;
  };
  const keyDown = (event) => {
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
    camera.rotation.order = 'YXZ';
    camera.rotation.y -= (event.clientX - lastPointer.x) * 0.0025;
    camera.rotation.x = THREE.MathUtils.clamp(camera.rotation.x - (event.clientY - lastPointer.y) * 0.0025, -1.35, 1.35);
    lastPointer = { x: event.clientX, y: event.clientY };
  };
  const pointerUp = () => { dragLook = false; lastPointer = null; };
  const padDown = (event) => {
    if (!started || paused) return;
    joystickPointer = event.pointerId;
    pad.setPointerCapture(event.pointerId);
    updateJoystick(event);
  };
  const padMove = (event) => { if (event.pointerId === joystickPointer) updateJoystick(event); };
  const padUp = (event) => { if (event.pointerId === joystickPointer) resetJoystick(); };
  const blocked = (x, z) => Array.from(chunks.values()).some((chunk) => chunk.colliders.some((box) =>
    x + 0.24 > box.minX && x - 0.24 < box.maxX && z + 0.24 > box.minZ && z - 0.24 < box.maxZ));
  const findWater = (x, z) => {
    for (const chunk of chunks.values()) {
      const zone = chunk.waterZones.find((water) => x >= water.minX && x <= water.maxX && z >= water.minZ && z <= water.maxZ);
      if (zone) return zone;
    }
    return null;
  };

  const useExit = () => {
    if (!started || paused || exitUsed) return;
    if (Math.hypot(camera.position.x - 13.5, camera.position.z - 13.5) > 3.2) {
      if (levelStatus) levelStatus.textContent = hasPoolKey ? '寻找带 EXIT 标记的门' : '先在干燥地面寻找铜钥匙';
      return;
    }
    if (!hasPoolKey) {
      if (levelStatus) levelStatus.textContent = '门锁着。先找到地上的铜钥匙。';
      return;
    }
    exitUsed = true;
    window.dispatchEvent(new CustomEvent('game:level-completed', { detail: { level: 37 } }));
    window.dispatchEvent(new CustomEvent('game:backrooms-exit-requested', { detail: { level: 37 } }));
  };

  const movePlayer = (dt) => {
    if (!started || paused) return false;
    const ahead = Number(keys.has('KeyW') || keys.has('ArrowUp')) - Number(keys.has('KeyS') || keys.has('ArrowDown')) - joystick.y;
    const side = Number(keys.has('KeyD') || keys.has('ArrowRight')) - Number(keys.has('KeyA') || keys.has('ArrowLeft')) + joystick.x;
    if (!ahead && !side) return false;
    camera.getWorldDirection(forward);
    forward.y = 0;
    forward.normalize();
    right.crossVectors(forward, camera.up).normalize();
    direction.set(0, 0, 0).addScaledVector(forward, ahead).addScaledVector(right, side).normalize();
    const speed = (keys.has('ShiftLeft') || keys.has('ShiftRight') ? 4 : (inWater ? 1.9 : 3.05)) * Math.min(dt, 0.05);
    const nextX = camera.position.x + direction.x * speed;
    const nextZ = camera.position.z + direction.z * speed;
    if (!blocked(nextX, camera.position.z)) camera.position.x = nextX;
    if (!blocked(camera.position.x, nextZ)) camera.position.z = nextZ;
    return true;
  };
  const panelOpen = () => { paused = true; keys.clear(); resetJoystick(); if (controls.isLocked) controls.unlock(); };
  const panelClose = () => { paused = false; };
  const animate = (time) => {
    frame = requestAnimationFrame(animate);
    const dt = (time - previousTime) / 1000;
    previousTime = time;
    const isWalking = movePlayer(dt);
    if (started) syncChunks();
    for (const chunk of chunks.values()) {
      const pickup = chunk.memoryPickup;
      if (pickup) {
        const worldPosition = pickup.getWorldPosition(new THREE.Vector3());
        if (Math.hypot(camera.position.x - worldPosition.x, camera.position.z - worldPosition.z) < 1.25) {
          if (collectMemoryPage('level37Page', pickup, camera, renderer.domElement)) {
            chunk.root.remove(pickup);
            pickup.geometry.dispose();
            pickup.material.map?.dispose();
            pickup.material.dispose();
            chunk.memoryPickup = null;
          }
        }
      }
      const key = chunk.keyPickup;
      if (key) {
        key.rotation.y += dt * 0.75;
        if (Math.hypot(camera.position.x - key.position.x, camera.position.z - key.position.z) < 1.3) {
          if (addItem('poolKey')) {
            hasPoolKey = true;
            if (levelStatus) levelStatus.textContent = '已捡到铜钥匙 · 找到 EXIT 门';
          }
          chunk.root.remove(key);
          key.traverse((object) => { if (object.isMesh) object.geometry.dispose(); });
          chunk.keyPickup = null;
        }
      }
    }
    if (started && !exitUsed) {
      const nearExit = Math.hypot(camera.position.x - 13.5, camera.position.z - 13.5) <= 3.2;
      if (levelStatus) {
        levelStatus.textContent = nearExit
          ? (hasPoolKey ? 'EXIT · 按 E 返回实验室' : 'EXIT 上锁 · 需要地上的铜钥匙')
          : (hasPoolKey ? '已找到钥匙 · 寻找 EXIT' : '水声异常 · 寻找地面钥匙');
      }
      if (exitInteractButton) {
        exitInteractButton.disabled = !nearExit;
        exitInteractButton.textContent = nearExit ? (hasPoolKey ? '用钥匙打开 EXIT · E' : 'EXIT 上锁 · 先找钥匙') : '寻找地面钥匙';
      }
    }
    const waterZone = started ? findWater(camera.position.x, camera.position.z) : null;
    inWater = Boolean(waterZone);
    const targetHeight = waterZone ? waterZone.surfaceY - 0.12 : 1.62;
    cameraHeight = THREE.MathUtils.damp(cameraHeight, targetHeight, 5.5, dt);
    walkPhase += dt * (isWalking ? (inWater ? 3.8 : 6) : 1.5);
    camera.position.y = cameraHeight + (isWalking ? Math.sin(walkPhase) * (inWater ? 0.045 : 0.018) : 0);
    underwaterFilter?.classList.toggle('is-active', inWater);
    waterShaders.forEach((shader) => { shader.uniforms.uPoolTime.value = time * 0.00042; });
    const waterTime = time * 0.00042;
    for (const chunk of chunks.values()) {
      for (const surface of chunk.waterSurfaces) {
        const positions = surface.geometry.attributes.position;
        for (let i = 0; i < positions.count; i += 1) {
          const x = surface.basePositions[i * 3];
          const z = surface.basePositions[i * 3 + 2];
          const wave = Math.sin(x * 0.62 + z * 0.38 + waterTime) * 0.014
            + Math.cos(x * 0.31 - z * 0.57 - waterTime * 0.72) * 0.009;
          positions.array[i * 3 + 1] = surface.basePositions[i * 3 + 1] + wave;
        }
        positions.needsUpdate = true;
        surface.geometry.computeVertexNormals();
      }
    }
    renderer.render(scene, camera);
  };

  startButton?.addEventListener('click', begin);
  exitInteractButton?.addEventListener('click', useExit);
  window.addEventListener('keydown', keyDown);
  window.addEventListener('keyup', keyUp);
  window.addEventListener('blur', resetJoystick);
  renderer.domElement.addEventListener('pointerdown', pointerDown);
  renderer.domElement.addEventListener('pointermove', pointerMove);
  renderer.domElement.addEventListener('pointerup', pointerUp);
  renderer.domElement.addEventListener('pointercancel', pointerUp);
  controls.addEventListener('unlock', () => { if (started && !paused) paused = false; });
  pad?.addEventListener('pointerdown', padDown);
  pad?.addEventListener('pointermove', padMove);
  pad?.addEventListener('pointerup', padUp);
  pad?.addEventListener('pointercancel', padUp);
  window.addEventListener('archive:panel-open', panelOpen);
  window.addEventListener('archive:panel-close', panelClose);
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
      chunks.forEach((chunk) => {
        chunk.root.traverse((object) => { if (object.isMesh) object.geometry.dispose(); });
        if (chunk.memoryPickup) {
          chunk.memoryPickup.material.map?.dispose();
          chunk.memoryPickup.material.dispose();
        }
      });
      Object.values(materials).forEach((material) => {
        Object.values(material).forEach((value) => { if (value?.isTexture) value.dispose(); });
        material.dispose();
      });
      window.removeEventListener('keydown', keyDown);
      window.removeEventListener('keyup', keyUp);
      window.removeEventListener('blur', resetJoystick);
      window.removeEventListener('archive:panel-open', panelOpen);
      window.removeEventListener('archive:panel-close', panelClose);
      exitInteractButton?.removeEventListener('click', useExit);
    },
  };
}
