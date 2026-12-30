// Living pictures of lights for the lesson about fyrkarakterer: a lighthouse in the dark that blinks as its
// characteristic says. Under it a strip shows two periods second by second, with a mark for the present
// moment. 2D canvas only; the on and off times come from js/lights.js.

import { parseLight, isOn, lightColour } from './lights.js';

const W = 150; // CSS pixels, as js/mark-picture.js
const H = 170;

/**
 * text: the characteristic, e.g. 'Fl(2)10s'. strip: false leaves the strip out (in questions, where it would tell the answer).
 * buoy: a buoy instead of a lighthouse. clock: () => seconds, to blink in step with a light in the game; otherwise it starts with a flash.
 */
export function createLightPicture(text, { strip = true, buoy = false, clock = null } = {}) {
  const light = parseLight(text);
  const fixed = light.intervals === 'fixed';
  const colour = `#${lightColour(light.colours[0]).toString(16).padStart(6, '0')}`;
  const canvas = document.createElement('canvas');
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = W * dpr;
  canvas.height = H * dpr;
  const ctx = canvas.getContext('2d');
  const span = fixed ? 10 : light.period * 2; // seconds on the strip
  const sea = strip ? 112 : 138;
  const lamp = { x: W / 2, y: sea - (buoy ? 46 : 62) };

  function draw(time) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#0a1424';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#050b14';
    ctx.fillRect(0, sea, W, H - sea);
    ctx.fillStyle = '#26364a';
    if (buoy) {
      ctx.fillRect(lamp.x - 17, sea - 9, 34, 13); // the float
      ctx.beginPath();
      ctx.moveTo(lamp.x - 11, sea - 9);
      ctx.lineTo(lamp.x - 4, lamp.y + 5);
      ctx.lineTo(lamp.x + 4, lamp.y + 5);
      ctx.lineTo(lamp.x + 11, sea - 9);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.ellipse(lamp.x, sea, 42, 8, 0, Math.PI, 0);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(lamp.x - 8, sea - 5);
      ctx.lineTo(lamp.x - 5, lamp.y + 6);
      ctx.lineTo(lamp.x + 5, lamp.y + 6);
      ctx.lineTo(lamp.x + 8, sea - 5);
      ctx.fill();
    }
    ctx.fillRect(lamp.x - 4, lamp.y - 5, 8, 11);
    if (isOn(light, time)) {
      const g = ctx.createRadialGradient(lamp.x, lamp.y, 0, lamp.x, lamp.y, 36);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.16, colour);
      g.addColorStop(0.3, `${colour}88`);
      g.addColorStop(1, `${colour}00`);
      ctx.fillStyle = g;
      ctx.fillRect(lamp.x - 36, lamp.y - 36, 72, 72);
    }
    if (!strip) return;

    const x0 = 9;
    const px = (W - 2 * x0) / span;
    const y = 146;
    ctx.fillStyle = '#2b3b50';
    ctx.fillRect(x0, y, span * px, 11);
    ctx.fillStyle = colour;
    if (fixed) ctx.fillRect(x0, y, span * px, 11);
    else for (const start of [0, light.period]) for (const [a, b] of light.intervals) ctx.fillRect(x0 + (start + a) * px, y, (b - a) * px, 11);
    ctx.fillStyle = '#8296ad';
    for (let s = 0; s <= span; s++) ctx.fillRect(x0 + s * px - 0.5, y + 13, 1, s % 5 ? 3 : 6);
    if (!fixed) {
      // One period, from the first flash to where the pattern starts again.
      const end = x0 + light.period * px;
      ctx.strokeStyle = '#cfdbe8';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x0 + 0.5, y - 3);
      ctx.lineTo(x0 + 0.5, y - 8);
      ctx.lineTo(end, y - 8);
      ctx.lineTo(end, y - 3);
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.font = '600 14px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`${light.period} s`, (x0 + end) / 2, y - 12);
    }
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x0 + (time % span) * px - 1, y - 3, 2, 17);
  }

  const began = performance.now();
  let shown = false;
  function frame() {
    if (canvas.isConnected) shown = true;
    else if (shown) return; // the card is gone
    draw(clock ? clock() : (performance.now() - began) / 1000);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  return canvas;
}
