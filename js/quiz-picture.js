// The pictures of the quiz (js/quiz.js), made from what the game already has: marks, lights, sound signals,
// drawings, and the ships of the lessons with their lanterns or day shapes. What the names mean: js/quiz-questions.js.

import * as THREE from 'three';
import { createMarkPictures } from './mark-picture.js';
import { createLightPicture, createDrawing } from './light-picture.js';
import { createSignalPicture } from './signals.js';
import { createLessonShips } from './lesson-ships.js';
import { buildShipModel } from './scene.js';

const W = 320; // CSS pixels of a picture of a ship
const H = 190;
const RAD = Math.PI / 180;
const COLOURS = { white: '#fff6d8', red: '#ff2a2a', green: '#22ff66', yellow: '#ffb000' };

/** Is a lantern seen from this side? deg: where you are from the ship's bow, −180 to 180, positive to starboard. */
function shines(arc, deg) {
  if (arc === 'all') return true;
  if (arc === 'masthead') return Math.abs(deg) <= 112.5;
  if (arc === 'starboard') return deg >= -1 && deg <= 112.5;
  if (arc === 'port') return deg <= 1 && deg >= -112.5;
  return Math.abs(deg) >= 112.5; // stern
}

/** play(pattern) sounds a signal. */
export function createQuizPictures(renderer, play) {
  const marks = createMarkPictures(renderer);
  let ships = null;

  /** night: only her lanterns; seen: with the ship faintly behind them, for the answer. */
  function shipPicture(id, deg, night, seen) {
    ships ??= createLessonShips().ships;
    const ship = ships.find((s) => s.id === id);
    const scene = new THREE.Scene();
    const sky = new THREE.Color(night ? (seen ? 0x24364e : 0x070d18) : 0xa9d0e6);
    scene.background = sky;
    scene.add(new THREE.HemisphereLight(0xe8f4ff, 0x3a5a40, night ? 0.5 : 1.8));
    const sun = new THREE.DirectionalLight(0xfff4dd, night ? 0.25 : 2);
    const a = deg * RAD;
    // From behind the viewer's shoulder.
    sun.position.set(Math.sin(a + 0.6), 0.8, -Math.cos(a + 0.6));
    scene.add(sun);
    const sea = new THREE.Mesh(new THREE.CircleGeometry(6000, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: night ? (seen ? 0x14263a : 0x04080f) : 0x2f7397 }));
    const model = buildShipModel(ship);
    scene.add(sea, model);
    if (night) model.userData.dayShapes.visible = false;
    model.visible = !night || seen;

    // As much of her as is needed: all of her length by day and night, and up to the top lantern or shape.
    const tops = night ? ship.lanterns.map((l) => l.at[1]) : (ship.shapes || []).map((s) => s.at[1] + 2 * s.r);
    const height = Math.max(ship.airDraft * (night && !ship.type.startsWith('sail') ? 0.5 : 1), ...tops) * 1.12;
    const width = ship.length * Math.abs(Math.sin(a)) + ship.beam * Math.abs(Math.cos(a));
    const fov = 12;
    const tan = Math.tan((fov / 2) * RAD);
    const d = Math.max((height * 0.62) / tan, (width * 0.56) / (tan * (W / H))) + ship.length * 0.5;
    const camera = new THREE.PerspectiveCamera(fov, W / H, 1, 12000);
    camera.position.set(Math.sin(a) * d, height * 0.35 + 1, -Math.cos(a) * d);
    camera.lookAt(0, height * 0.46, 0);

    const ratio = renderer.getPixelRatio();
    const size = renderer.getSize(new THREE.Vector2());
    const [w, h] = [Math.min(W, size.x), Math.min(H, size.y)];
    renderer.setViewport(0, 0, w, h);
    renderer.setScissor(0, 0, w, h);
    renderer.setScissorTest(true);
    renderer.render(scene, camera);
    renderer.setScissorTest(false);
    renderer.setViewport(0, 0, size.x, size.y);
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(W * ratio);
    canvas.height = Math.round(H * ratio);
    const ctx = canvas.getContext('2d');
    const [pw, ph] = [Math.floor(w * ratio), Math.floor(h * ratio)];
    ctx.drawImage(renderer.domElement, 0, renderer.domElement.height - ph, pw, ph, 0, 0, canvas.width, canvas.height);
    scene.traverse((o) => { o.geometry?.dispose(); });

    if (night) {
      ctx.scale(canvas.width / W, canvas.height / H);
      const p = new THREE.Vector3();
      for (const l of ship.lanterns) {
        if (!shines(l.arc, deg)) continue;
        p.set(...l.at).project(camera);
        const [x, y] = [((p.x + 1) / 2) * W, ((1 - p.y) / 2) * H];
        const c = COLOURS[l.c];
        const g = ctx.createRadialGradient(x, y, 0, x, y, 13);
        g.addColorStop(0, '#ffffff');
        g.addColorStop(0.18, c);
        g.addColorStop(0.35, `${c}77`);
        g.addColorStop(1, `${c}00`);
        ctx.fillStyle = g;
        ctx.fillRect(x - 13, y - 13, 26, 26);
      }
    }
    return canvas;
  }

  /** spec: as in js/quiz-questions.js. seen: the question has been answered, so a night picture may show the ship. */
  return (spec, seen = false) => {
    const at = spec.indexOf(':');
    const [kind, rest] = [spec.slice(0, at), spec.slice(at + 1)];
    if (kind === 'mark') return copy(marks(rest));
    if (kind === 'light' || kind === 'buoylight') return createLightPicture(rest, { strip: seen, buoy: kind === 'buoylight' });
    if (kind === 'signal') return createSignalPicture(rest, play);
    if (kind !== 'ship') return createDrawing(spec);
    const [id, deg, time] = rest.split(',');
    const canvas = shipPicture(id, Number(deg), time === 'night', seen);
    canvas.classList.add('wide');
    return canvas;
  };
}

/** The pictures of marks are kept, and one element cannot be on the page twice. */
function copy(from) {
  const c = document.createElement('canvas');
  c.width = from.width;
  c.height = from.height;
  c.getContext('2d').drawImage(from, 0, 0);
  return c;
}
