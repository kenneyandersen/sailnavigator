// The view through binoculars (kikkert) on the lesson cards about ships: the same scene as in the game, drawn
// again with a narrow angle from on board, so what the card shows is always what is out there.
// It is drawn on a buffer of its own: copying from the game's canvas now and then left the sea blank for a moment.

import * as THREE from 'three';

const W = 300; // CSS pixels
const H = 150;
const EVERY = 80; // ms between pictures: enough for a ship on slow waves, and cheap on a phone

/** hemi: the light from the sky, which is turned down here at night so the lanterns tell what it is, not the hull. */
export function createBinoculars({ renderer, scene, hemi }) {
  const camera = new THREE.PerspectiveCamera(5, W / H, 8, 5000);
  const right = new THREE.Vector3();
  const spot = new THREE.Vector3();
  let target = null; // the buffer, and its pixels
  let pixels = null;
  const flat = document.createElement('canvas');
  let ship = null;
  let part = null; // the part of the ship to see, instead of all of it: { y, h } as ship.aim
  let canvas = null;
  let ctx = null;
  let nextAt = 0;

  /** What the binoculars point at and how many metres of it they cover, by day (0) or night (1). */
  function frame(eye, dark) {
    const r = (ship.heading * Math.PI) / 180;
    const d = Math.hypot(ship.x - eye.x, ship.z - eye.z);
    right.set(-(ship.z - eye.z) / d, 0, (ship.x - eye.x) / d);
    const across = (x, z) => (Math.cos(r) * x - Math.sin(r) * z) * right.x + (Math.sin(r) * x + Math.cos(r) * z) * right.z;
    if (part) {
      spot.set(ship.x + right.x * across(part.x, part.z), part.y, ship.z + right.z * across(part.x, part.z));
      return { d, h: part.h };
    }
    // By night all the lanterns must be in the picture.
    let [left, most, top] = [Infinity, -Infinity, 0];
    for (const { at: [x, y, z] } of ship.lanterns) {
      const side = across(x, z);
      left = Math.min(left, side);
      most = Math.max(most, side);
      top = Math.max(top, y);
    }
    const nightH = Math.max(top * 1.5, ship.aim.h * 0.85, (most - left + 6) * 1.35 * (H / W));
    // By day they point between the middle of the ship and its day shapes.
    const { aim, shapes = [] } = ship;
    const signal = shapes.reduce((sum, { at: [x, , z] }) => sum + across(x, z), 0) / (shapes.length || 1);
    const middle = signal * 0.65 * (1 - dark) + ((left + most) / 2) * dark;
    spot.set(ship.x + right.x * middle, aim.y + (top * 0.52 - aim.y) * dark, ship.z + right.z * middle);
    return { d, h: aim.h + (nightH - aim.h) * dark };
  }

  return {
    /** A canvas that shows this ship from now on, until it is taken off the page. aim: only a part of it, { x, z on board, y, h }. */
    look(s, aim = null) {
      ship = s;
      part = aim;
      canvas = document.createElement('canvas');
      canvas.className = 'binoculars';
      const ratio = renderer.getPixelRatio();
      canvas.width = Math.floor(W * ratio);
      canvas.height = Math.floor(H * ratio);
      ctx = canvas.getContext('2d');
      if (target?.width !== canvas.width) {
        target?.dispose();
        target = new THREE.WebGLRenderTarget(canvas.width, canvas.height, { samples: 4, colorSpace: THREE.SRGBColorSpace, internalFormat: 'RGBA8' });
        target.isXRRenderTarget = true; // makes Three.js write colours as for the screen, not linear ones
        pixels = new Uint8Array(canvas.width * canvas.height * 4);
        flat.width = canvas.width;
        flat.height = canvas.height;
      }
      nextAt = 0;
      return canvas;
    },
    /** The ship looked at. */
    get ship() { return ship; },
    get wanted() {
      if (!canvas?.isConnected) return false;
      return performance.now() >= nextAt;
    },
    /** eye: where the student stands; scaleLanterns(factor, back): js/night.js, for the ship looked at. */
    render(eye, dark, scaleLanterns) {
      nextAt = performance.now() + EVERY;
      const { d, h } = frame(eye, dark);
      camera.position.set(eye.x, eye.y, eye.z);
      camera.lookAt(spot);
      camera.fov = (2 * Math.atan(h / 2 / d) * 180) / Math.PI;
      camera.updateProjectionMatrix();
      // The lanterns are drawn the same size at any distance, so the narrow angle would blow them up.
      const factor = 4.5 * Math.tan((camera.fov * Math.PI) / 360) / Math.tan(Math.PI / 6);
      const sky = hemi.intensity;
      hemi.intensity *= 1 - 0.75 * dark;
      scaleLanterns(factor);
      renderer.setRenderTarget(target);
      renderer.render(scene, camera);
      renderer.setRenderTarget(null);
      scaleLanterns(factor, true);
      hemi.intensity = sky;
      renderer.readRenderTargetPixels(target, 0, 0, target.width, target.height, pixels);
      for (let i = 3; i < pixels.length; i += 4) pixels[i] = 255;
      flat.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(pixels.buffer), target.width, target.height), 0, 0);
      // Two round fields that overlap, as in a pair of binoculars.
      const { width: w, height: hh } = canvas;
      ctx.clearRect(0, 0, w, hh);
      const fields = (inset) => {
        ctx.beginPath();
        for (const x of [hh / 2, w - hh / 2]) { ctx.moveTo(x, hh / 2); ctx.arc(x, hh / 2, hh / 2 - inset, 0, Math.PI * 2); }
        ctx.rect(hh / 2, hh * 0.09 + inset, w - hh, hh * 0.82 - 2 * inset);
      };
      ctx.save();
      ctx.fillStyle = '#5b6b7c'; // the rim, so the picture can also be seen on the card at night
      fields(0);
      ctx.fill();
      fields(hh / 90);
      ctx.clip();
      // The renderer counts from the bottom, so the picture is turned over.
      ctx.translate(0, hh);
      ctx.scale(1, -1);
      ctx.drawImage(flat, 0, 0);
      ctx.restore();
    },
  };
}
