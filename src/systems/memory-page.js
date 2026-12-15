import * as THREE from 'three';
import { addMemoryPage } from './game-state.js';

export function createMemoryPageMesh() {
  const canvas = document.createElement('canvas');
  canvas.width = 192;
  canvas.height = 256;
  const context = canvas.getContext('2d');
  context.clearRect(0, 0, canvas.width, canvas.height);
  context.beginPath();
  context.moveTo(20, 10); context.lineTo(171, 15); context.lineTo(166, 224);
  context.lineTo(145, 238); context.lineTo(119, 231); context.lineTo(94, 244);
  context.lineTo(67, 234); context.lineTo(42, 240); context.lineTo(25, 225); context.closePath();
  context.fillStyle = '#e5dfc9';
  context.shadowColor = 'rgba(0,0,0,.4)';
  context.shadowBlur = 12;
  context.fill();
  context.shadowBlur = 0;
  context.strokeStyle = 'rgba(92,88,70,.34)';
  context.lineWidth = 2;
  context.stroke();
  context.fillStyle = 'rgba(103,105,88,.64)';
  context.font = '12px monospace';
  context.fillText('NULL / 0000', 39, 45);
  context.strokeStyle = 'rgba(81,86,75,.45)';
  context.lineWidth = 2;
  for (let line = 0; line < 7; line += 1) {
    const y = 76 + line * 19;
    context.beginPath();
    context.moveTo(39, y);
    context.lineTo(line % 3 === 1 ? 132 : 148, y + (line % 2 ? 1 : -1));
    context.stroke();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const geometry = new THREE.PlaneGeometry(0.5, 0.67);
  const material = new THREE.MeshBasicMaterial({ map: texture, transparent: true, side: THREE.DoubleSide, depthWrite: false });
  const page = new THREE.Mesh(geometry, material);
  page.name = 'memory-page-pickup';
  return page;
}

export function collectMemoryPage(id, mesh, camera, rendererElement) {
  const world = mesh.getWorldPosition(new THREE.Vector3()).project(camera);
  const rect = rendererElement.getBoundingClientRect();
  const origin = {
    x: rect.left + ((world.x + 1) / 2) * rect.width,
    y: rect.top + ((1 - world.y) / 2) * rect.height,
  };
  return addMemoryPage(id, origin);
}
