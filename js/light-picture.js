// Living pictures of lights for the lesson about fyrkarakterer: a lighthouse in the dark that blinks as its
// characteristic says. Under it a strip shows two periods second by second, with a mark for the present
// moment. 2D canvas only; the on and off times come from js/lights.js.

import { parseLight, isOn, colourAt, lightColour } from './lights.js';
import { t } from './i18n.js';

const W = 150; // CSS pixels, as js/mark-picture.js
const H = 170;

/**
 * text: the characteristic, e.g. 'Fl(2)10s'. strip: false leaves the strip out (in questions, where it would tell the answer).
 * buoy: a buoy instead of a lighthouse. clock: () => seconds, to blink in step with a light in the game; otherwise it starts with a flash.
 */
export function createLightPicture(text, { strip = true, buoy = false, clock = null } = {}) {
  const light = parseLight(text);
  const fixed = light.intervals === 'fixed';
  const css = (letter) => `#${lightColour(letter).toString(16).padStart(6, '0')}`;
  const colour = css(light.colours[0]);
  const canvas = document.createElement('canvas');
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = W * dpr;
  canvas.height = H * dpr;
  const ctx = canvas.getContext('2d');
  const periods = light.period > 10 ? 1 : 2; // on the strip; long patterns need the room
  const span = fixed ? 10 : light.period * periods; // seconds on the strip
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
      const now = css(colourAt(light, time));
      const g = ctx.createRadialGradient(lamp.x, lamp.y, 0, lamp.x, lamp.y, 36);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.16, now);
      g.addColorStop(0.3, `${now}88`);
      g.addColorStop(1, `${now}00`);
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
    else {
      for (let n = 0; n < periods; n++) {
        light.intervals.forEach(([a, b], i) => {
          if (light.intervalColours) ctx.fillStyle = css(light.intervalColours[i]);
          ctx.fillRect(x0 + (n * light.period + a) * px, y, (b - a) * px, 11);
        });
      }
    }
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

/**
 * Still drawings for the lessons: 'clock' (kardinalmærkernes blink på urskiven), 'sector' (vinkelfyr seen
 * from above; 'sector-red', 'sector-white' and 'sector-green' put a boat in that sector) and 'leading-line',
 * 'leading-right', 'leading-left' (ledefyr: the front light right under, right or left of the rear one).
 * 'ship-sectors' (a ship from above with the sectors of its lanterns), 'lamps:red,white' (lights one above the
 * other) and 'shapes:ball,diamond' (day shapes one above the other: ball, diamond, cone-down, cone-up, cylinder).
 */
export function createDrawing(name) {
  const canvas = document.createElement('canvas');
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = W * dpr;
  canvas.height = H * dpr;
  const ctx = canvas.getContext('2d');
  ctx.scale(dpr, dpr);
  ctx.fillStyle = '#0a1424';
  ctx.fillRect(0, 0, W, H);
  const glow = (x, y, r, colour) => {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.2, colour);
    g.addColorStop(1, `${colour}00`);
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
  };
  if (name === 'clock') drawClock(ctx);
  else if (name === 'ship-sectors') drawShipSectors(ctx);
  else if (name.startsWith('lamps:')) {
    const list = name.slice(6).split(',');
    ctx.fillStyle = '#26364a';
    ctx.fillRect(W / 2 - 1.5, 14, 3, H - 14);
    const gap = Math.min(42, (H - 50) / list.length);
    const colours = { red: '#ff2a2a', green: '#22ff66', white: '#fff6d8', yellow: '#ffb000' };
    list.forEach((c, i) => { const y = H / 2 + (i - (list.length - 1) / 2) * gap; glow(W / 2, y, 26, colours[c]); glow(W / 2, y, 16, colours[c]); });
  } else if (name.startsWith('shapes:')) drawShapes(ctx, name.slice(7).split(','));
  else if (name.startsWith('sector')) {
    const colours = { red: '#ff2a2a', white: '#fff6d8', green: '#22ff66' };
    const lamp = { x: W / 2, y: 22 };
    const deg = Math.PI / 180;
    // Looking in towards the light: red to port (left), green to starboard (right).
    for (const [from, to, c] of [[98, 124, 'red'], [82, 98, 'white'], [56, 82, 'green']]) {
      ctx.fillStyle = `${colours[c]}${c === 'white' ? 'cc' : '88'}`;
      ctx.beginPath();
      ctx.moveTo(lamp.x, lamp.y);
      ctx.arc(lamp.x, lamp.y, 136, from * deg, to * deg);
      ctx.fill();
    }
    ctx.fillStyle = '#c9b77f';
    ctx.fillRect(0, 0, W, 16);
    glow(lamp.x, lamp.y, 15, '#fff6d8');
    const at = { red: 114, white: 90, green: 66 }[name.split('-')[1]];
    if (at) {
      const x = lamp.x + Math.cos(at * deg) * 104;
      const y = lamp.y + Math.sin(at * deg) * 104;
      ctx.fillStyle = '#10151c';
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x, y - 14);
      ctx.quadraticCurveTo(x + 8, y - 4, x + 6, y + 11);
      ctx.lineTo(x - 6, y + 11);
      ctx.quadraticCurveTo(x - 8, y - 4, x, y - 14);
      ctx.fill();
      ctx.stroke();
    }
  } else {
    const dx = { 'leading-line': 0, 'leading-right': 24, 'leading-left': -24 }[name];
    ctx.fillStyle = '#14263a';
    ctx.fillRect(0, 96, W, 14);
    ctx.fillStyle = '#050b14';
    ctx.fillRect(0, 110, W, H - 110);
    glow(W / 2 - dx / 2, 46, 20, '#fff6d8'); // the rear light, the higher one
    glow(W / 2 + dx / 2, 84, 20, '#fff6d8');
  }
  return canvas;
}

function drawClock(ctx) {
  const c = { x: W / 2, y: H / 2 };
  const r = 66;
  ctx.fillStyle = '#f3eedf';
  ctx.beginPath();
  ctx.arc(c.x, c.y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#1b1b1b';
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6;
    const long = i % 3 === 0 ? 7 : 4;
    ctx.lineWidth = i % 3 === 0 ? 2.5 : 1;
    ctx.beginPath();
    ctx.moveTo(c.x + Math.sin(a) * r, c.y - Math.cos(a) * r);
    ctx.lineTo(c.x + Math.sin(a) * (r - long), c.y - Math.cos(a) * (r - long));
    ctx.stroke();
  }
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const letters = t('cardinals'); // N Ø S V
  [['12', 0, -1], ['3', 1, 0], ['6', 0, 1], ['9', -1, 0]].forEach(([hour, dx, dy], i) => {
    ctx.fillStyle = '#1b1b1b';
    ctx.font = '700 20px system-ui, sans-serif';
    ctx.fillText(hour, c.x + dx * 47, c.y + dy * 47);
    ctx.fillStyle = '#b3541e';
    ctx.font = '700 17px system-ui, sans-serif';
    ctx.fillText(letters[i], c.x + dx * 23, c.y + dy * 24);
  });
}

/** Day shapes, black against a day sky. */
function drawShapes(ctx, list) {
  ctx.fillStyle = '#a9d0e6';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#55606a';
  ctx.fillRect(W / 2 - 1.5, 0, 3, H);
  ctx.fillStyle = '#111111';
  const r = 18;
  // Two cones point to point touch; the rest hang a little apart.
  const gap = list[0] === 'cone-down' && list[1] === 'cone-up' ? r * 2 : 48;
  list.forEach((kind, i) => {
    const y = H / 2 + (i - (list.length - 1) / 2) * gap;
    ctx.beginPath();
    if (kind === 'ball') ctx.arc(W / 2, y, r, 0, Math.PI * 2);
    else if (kind === 'cylinder') ctx.rect(W / 2 - r, y - r * 2, r * 2, r * 4);
    else {
      const top = kind === 'cone-down' ? r : 0; // half the width at the top, middle and bottom
      const mid = kind === 'diamond' ? r : 0;
      const bottom = kind === 'cone-up' ? r : 0;
      const pts = [[top, -r], [mid, 0], [bottom, r], [-bottom, r], [-mid, 0], [-top, -r]].filter(([, dy]) => dy || kind === 'diamond');
      pts.forEach(([dx, dy], j) => ctx[j ? 'lineTo' : 'moveTo'](W / 2 + dx, y + dy * (kind === 'diamond' ? 1.2 : 1)));
    }
    ctx.fill();
  });
}

/** A ship from above, bow up: masthead light 225° (outer ring), sidelights 112.5° each and sternlight 135°. */
function drawShipSectors(ctx) {
  const c = { x: W / 2, y: H / 2 };
  const deg = Math.PI / 180;
  const sector = (from, to, r, colour) => {
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.moveTo(c.x, c.y);
    ctx.arc(c.x, c.y, r, (from - 90) * deg, (to - 90) * deg);
    ctx.fill();
  };
  sector(-112.5, 112.5, 72, '#fff6d8cc');
  sector(-112.5, 112.5, 58, '#0a1424');
  sector(-112.5, 0, 55, '#ff2a2aaa');
  sector(0, 112.5, 55, '#22ff66aa');
  sector(112.5, 247.5, 72, '#fff6d8cc');
  ctx.fillStyle = '#10151c';
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(c.x, c.y - 24);
  ctx.quadraticCurveTo(c.x + 12, c.y - 6, c.x + 9, c.y + 20);
  ctx.lineTo(c.x - 9, c.y + 20);
  ctx.quadraticCurveTo(c.x - 12, c.y - 6, c.x, c.y - 24);
  ctx.fill();
  ctx.stroke();
}
