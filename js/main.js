import * as THREE from 'three';
import { WORLD, BOATS } from './config.js';
import { generateTerrain, findStart } from './terrain.js';
import { Boat } from './boat.js';
import { createInput } from './input.js';
import { createHud } from './hud.js';
import { initI18n, toggleLang } from './i18n.js';
import { buildTerrainMesh, buildWater, buildBoatModel } from './scene.js';

const params = new URLSearchParams(location.search);
const seed = Number.parseInt(params.get('seed'), 10) || WORLD.seed;
initI18n(params.get('lang'));

// World
const terrain = generateTerrain({ seed, size: WORLD.size, resolution: WORLD.resolution });
const start = findStart(terrain);
const boat = new Boat(BOATS.motorboat, start.x, start.z, start.heading);

// Renderer and scene
const canvas = document.getElementById('scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

const SKY = 0xbcd8ea;
const scene = new THREE.Scene();
scene.background = new THREE.Color(SKY);
scene.fog = new THREE.Fog(SKY, 400, 2200);
scene.add(new THREE.HemisphereLight(0xe8f4ff, 0x3a5a40, 1.4));
const sun = new THREE.DirectionalLight(0xfff4dd, 1.8);
sun.position.set(-600, 900, -300);
scene.add(sun);

scene.add(buildTerrainMesh(terrain));
scene.add(buildWater(WORLD.size));
const boatModel = buildBoatModel(boat.spec);
boatModel.rotation.order = 'YXZ';
scene.add(boatModel);

const camera = new THREE.PerspectiveCamera(60, 1, 0.5, 5000);
let camDistance = 22;
const camPos = new THREE.Vector3();
const camTarget = new THREE.Vector3();

function resize() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);
resize();

canvas.addEventListener('wheel', (e) => {
  camDistance = Math.min(80, Math.max(10, camDistance * (e.deltaY > 0 ? 1.1 : 0.9)));
  e.preventDefault();
}, { passive: false });

// Interface
const helpEl = document.getElementById('help');
const toggleHelp = () => helpEl.classList.toggle('hidden');
document.getElementById('btn-help').addEventListener('click', toggleHelp);
document.getElementById('btn-help-close').addEventListener('click', toggleHelp);
document.getElementById('btn-lang').addEventListener('click', toggleLang);

const input = createInput({
  throttleEl: document.getElementById('throttle'),
  rudderEl: document.getElementById('rudder'),
  onHelp: toggleHelp,
});
const hud = createHud();

// Camera follows behind the boat and turns with it.
function updateCamera(dt, snap) {
  const rad = (boat.heading * Math.PI) / 180;
  const fx = Math.sin(rad);
  const fz = -Math.cos(rad);
  const wantPos = new THREE.Vector3(boat.x - fx * camDistance, camDistance * 0.38 + 2, boat.z - fz * camDistance);
  const wantTarget = new THREE.Vector3(boat.x + fx * 12, 1, boat.z + fz * 12);
  const k = snap ? 1 : 1 - Math.exp(-dt * 4);
  camPos.lerp(wantPos, k);
  camTarget.lerp(wantTarget, k);
  camera.position.copy(camPos);
  camera.lookAt(camTarget);
}

const clock = new THREE.Clock();
let elapsed = 0;
updateCamera(0, true);

function frame() {
  const dt = Math.min(0.05, clock.getDelta());
  elapsed += dt;

  input.update(dt);
  boat.throttle = input.state.throttle;
  boat.rudder = input.state.rudder;
  boat.update(dt, terrain);

  // A little motion on the water: bow lifts with speed, the boat leans into turns.
  const speedFrac = boat.speed / (boat.spec.maxSpeedKn * 0.5144);
  boatModel.position.set(boat.x, Math.sin(elapsed * 1.4) * 0.06, boat.z);
  boatModel.rotation.y = (-boat.heading * Math.PI) / 180;
  boatModel.rotation.x = speedFrac * 0.06 + Math.sin(elapsed * 1.1) * 0.012;
  boatModel.rotation.z = -boat.rudder * Math.max(0, speedFrac) * 0.09 + Math.sin(elapsed * 0.9) * 0.015;

  updateCamera(dt, false);
  hud.update(performance.now(), boat, terrain.depthAt(boat.x, boat.z), input.state);
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
