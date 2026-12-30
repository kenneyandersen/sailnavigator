// Small pictures of the marks for the lessons, taken of the same 3D models as in the game, so no
// image files are needed. The game's own renderer draws them in a corner of its canvas, and they are
// copied before the next frame of the game covers them.

import * as THREE from 'three';
import { buildMarkModel } from './scene.js';

const MARKS = {
  port: { kind: 'lateral', type: 'port' },
  starboard: { kind: 'lateral', type: 'starboard' },
  preferredPort: { kind: 'preferred', type: 'preferredPort' }, // green with a red band
  preferredStarboard: { kind: 'preferred', type: 'preferredStarboard' }, // red with a green band
  north: { kind: 'cardinal', quadrant: 'N' },
  east: { kind: 'cardinal', quadrant: 'E' },
  south: { kind: 'cardinal', quadrant: 'S' },
  west: { kind: 'cardinal', quadrant: 'W' },
  safewater: { kind: 'safewater' },
  isolated: { kind: 'isolated' },
  special: { kind: 'special' },
  wreck: { kind: 'wreck' },
};
const W = 150; // CSS pixels
const H = 170;

export function createMarkPictures(renderer) {
  const cache = new Map();

  function draw(kind) {
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xa9d0e6);
    scene.add(new THREE.HemisphereLight(0xe8f4ff, 0x3a5a40, 1.8));
    const sun = new THREE.DirectionalLight(0xfff4dd, 2);
    sun.position.set(-4, 6, 6);
    scene.add(sun);
    const sea = new THREE.Mesh(new THREE.CircleGeometry(300, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x2f7397 }));
    const model = buildMarkModel(MARKS[kind]);
    scene.add(sea, model);
    const box = new THREE.Box3().setFromObject(model);
    const height = box.max.y;
    const camera = new THREE.PerspectiveCamera(30, W / H, 0.1, 400);
    const d = (height * 0.62) / Math.tan((15 * Math.PI) / 180);
    camera.position.set(0, height * 0.75, d);
    camera.lookAt(0, height * 0.47, 0);

    const ratio = renderer.getPixelRatio();
    const size = renderer.getSize(new THREE.Vector2());
    renderer.setViewport(0, 0, W, H);
    renderer.setScissor(0, 0, W, H);
    renderer.setScissorTest(true);
    renderer.render(scene, camera);
    renderer.setScissorTest(false);
    renderer.setViewport(0, 0, size.x, size.y);
    const canvas = document.createElement('canvas');
    canvas.width = Math.floor(W * ratio);
    canvas.height = Math.floor(H * ratio);
    // The renderer counts from the bottom of its canvas.
    canvas.getContext('2d').drawImage(renderer.domElement, 0, renderer.domElement.height - canvas.height, canvas.width, canvas.height, 0, 0, canvas.width, canvas.height);
    scene.traverse((o) => { o.geometry?.dispose(); });
    return canvas;
  }

  return (kind) => {
    if (!cache.has(kind)) cache.set(kind, draw(kind));
    return cache.get(kind);
  };
}
