// Living pictures of lights for the lesson about fyrkarakterer: a lighthouse in the dark that blinks as its
// characteristic says. Under it a strip shows two periods second by second, with a mark for the present
// moment. 2D canvas only; the on and off times come from js/lights.js.

import { createDistressPicture } from './distress-picture.js';
import { parseLight, isOn, colourAt, lightColour } from './lights.js';
import { DEVIATION_TABLE } from './nav.js';
import { t, formatNumber } from './i18n.js';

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
 * other), 'three-courses', 'drift:', 'norths:', 'rose:', 'course:' and 'dev-table:' (compass; see js/lessons.js) and 'shapes:ball,diamond' (day shapes one above the other: ball, diamond, cone-down, cone-up, cylinder).
 */
export function createDrawing(name) {
  if (name.startsWith('distress:')) return createDistressPicture(name.slice(9)); // nødsignaler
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
  const numbers = (name.split(':')[1] || '').split(',').map(Number);
  if (name === 'clock') drawClock(ctx);
  else if (name === 'ranks') drawRanks(ctx);
  else if (name.startsWith('meet:')) drawMeeting(ctx, ...name.slice(5).split(','));
  else if (name === 'three-courses') drawThreeCourses(ctx);
  else if (name.startsWith('drift:')) drawDrift(ctx, ...name.slice(6).split(','));
  else if (name.startsWith('lines:')) drawLines(ctx, ...name.slice(6).split(','));
  else if (name === 'ftd') drawFtd(ctx);
  else if (name.startsWith('leg:')) drawLeg(ctx, name.slice(4));
  else if (name.startsWith('routes:')) drawRoutes(ctx, name.slice(7));
  else if (name === 'kiming-table') drawHorizonTable(ctx);
  else if (name.startsWith('norths:')) drawNorths(ctx, ...numbers);
  else if (name.startsWith('rose:')) drawRose(ctx, ...numbers);
  else if (name.startsWith('course:')) drawCourse(ctx, ...numbers);
  else if (name.startsWith('dev-table:')) drawDeviationTable(ctx, ...numbers);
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

const RAD = Math.PI / 180;
const NORTHS = { R: '#ffffff', M: '#ff6b70', D: '#f7c948' };

/** An arrow from (x, y) in direction deg (from straight up, clockwise), with a letter at its end. */
function northArrow(ctx, x, y, deg, length, colour, letter) {
  const [sx, sy] = [Math.sin(deg * RAD), -Math.cos(deg * RAD)];
  const [ex, ey] = [x + sx * length, y + sy * length];
  ctx.strokeStyle = colour;
  ctx.fillStyle = colour;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(ex - sx * 6, ey - sy * 6);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(ex, ey);
  for (const s of [1, -1]) ctx.lineTo(ex - sx * 11 + sy * 5 * s, ey - sy * 11 - sx * 5 * s);
  ctx.fill();
  if (!letter) return;
  ctx.font = '700 18px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(letter, x + sx * (length + 13), y + sy * (length + 13));
}

/** The angle from a to b (degrees from straight up) as an arc with a word outside it. */
function angleArc(ctx, x, y, r, a, b, colour, word, size = 15) {
  ctx.strokeStyle = colour;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x, y, r, (Math.min(a, b) - 90) * RAD, (Math.max(a, b) - 90) * RAD);
  ctx.stroke();
  const mid = ((a + b) / 2) * RAD;
  ctx.fillStyle = colour;
  ctx.font = `700 ${size}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(word, x + Math.sin(mid) * (r + 13), y - Math.cos(mid) * (r + 13));
}

/** True north (R), magnetic north (M) and, with dv, compass north (D). The angles are drawn as given. */
function drawNorths(ctx, mv, dv) {
  const x = dv === undefined ? W / 2 - Math.sign(mv) * 20 : 38;
  const y = 156;
  northArrow(ctx, x, y, 0, 118, NORTHS.R, 'R');
  northArrow(ctx, x, y, mv, 118, NORTHS.M, 'M');
  angleArc(ctx, x, y, 66, 0, mv, '#cfdbe8', 'mv');
  if (dv === undefined) return;
  northArrow(ctx, x, y, mv + dv, 118, NORTHS.D, 'D');
  angleArc(ctx, x, y, 66, mv, mv + dv, '#cfdbe8', 'dv');
}

/** The compass rose of a chart: variation (whole degrees E) in a year, and its yearly change in minutes E. */
function drawRose(ctx, mv, year, change) {
  ctx.fillStyle = '#f7f9fa';
  ctx.fillRect(0, 0, W, H);
  const [x, y, r] = [W / 2, 66, 56];
  const ink = '#a02c8a'; // compass roses are magenta on a chart
  ctx.strokeStyle = ink;
  const ring = (radius, turn) => {
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.stroke();
    for (let d = 0; d < 360; d += 10) {
      const a = (d + turn) * RAD;
      const long = d % 30 === 0 ? 8 : 4;
      ctx.beginPath();
      ctx.moveTo(x + Math.sin(a) * radius, y - Math.cos(a) * radius);
      ctx.lineTo(x + Math.sin(a) * (radius - long), y - Math.cos(a) * (radius - long));
      ctx.stroke();
    }
  };
  ring(r, 0);
  ring(r - 16, mv);
  northArrow(ctx, x, y + 34, 0, 88, ink);
  northArrow(ctx, x, y, mv, 38, ink);
  ctx.fillStyle = '#5d1650';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '700 16px system-ui, sans-serif';
  ctx.fillText(`${mv}°00' ${t('east')} ${year}`, x, 138);
  ctx.fillText(`(${change}' ${t('east')})`, x, 158);
}

/** One course measured from true and from magnetic north; the variation is drawn five times too large. */
function drawCourse(ctx, course, mv) {
  const [x, y] = [30, 142];
  const pad = (n) => `${String(n).padStart(3, '0')}°`;
  northArrow(ctx, x, y, 0, 108, NORTHS.R, 'R');
  northArrow(ctx, x, y, mv * 5, 108, NORTHS.M, 'M');
  northArrow(ctx, x, y, course, 112, '#8fc7e8');
  angleArc(ctx, x, y, 86, 0, course, NORTHS.R, '');
  angleArc(ctx, x, y, 30, mv * 5, course, NORTHS.M, '');
  ctx.font = '700 17px system-ui, sans-serif';
  ctx.fillStyle = NORTHS.R;
  ctx.fillText(pad(course), x + 92, y - 66);
  ctx.fillStyle = NORTHS.M;
  ctx.fillText(pad(course - mv), x + 52, y - 38);
}

/** Six lines of the deviation table, from the compass course `from`. */
function drawDeviationTable(ctx, from) {
  ctx.fillStyle = '#f3eedf';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#1f3b57';
  ctx.fillRect(0, 0, W, 36);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 14px system-ui, sans-serif';
  const cols = [27, 75, 123];
  [['Kurs', 'dv'], ['dv'], ['Kurs', 'mv']].forEach((lines, i) => lines.forEach((s, j) => ctx.fillText(s, cols[i], lines.length > 1 ? 11 + j * 15 : 18)));
  const first = DEVIATION_TABLE.findIndex(([c]) => c === from);
  DEVIATION_TABLE.slice(first, first + 6).forEach(([c, d, m], i) => {
    const y = 47 + i * 22;
    if (i % 2) { ctx.fillStyle = '#e4dcc6'; ctx.fillRect(0, y - 11, W, 22); }
    ctx.fillStyle = '#1b1b1b';
    ctx.font = '600 16px system-ui, sans-serif';
    const pad = (n) => String(n).padStart(3, '0');
    [pad(c), d ? `${Math.abs(d)}° ${t(d > 0 ? 'east' : 'west')}` : '0°', pad(m)].forEach((s, j) => ctx.fillText(s, cols[j], y + 1));
  });
}

/** A vessel from above at (x, y), heading deg. wind: where it comes from, for the sails. */
function drawVessel(ctx, kind, x, y, deg, colour, wind) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(deg * RAD);
  ctx.fillStyle = colour;
  ctx.strokeStyle = '#0a1424';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(0, -17);
  ctx.quadraticCurveTo(9, -5, 7, 14);
  ctx.lineTo(-7, 14);
  ctx.quadraticCurveTo(-9, -5, 0, -17);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#0a1424';
  if (kind === 'motor') ctx.fillRect(-4, -2, 8, 10);
  if (kind === 'fisher') {
    ctx.beginPath(); // two cones, points together
    for (const [px, py] of [[-5, -7], [5, -7], [-5, 9], [5, 9]]) ctx.lineTo(px, py);
    ctx.fill();
  }
  if (kind.startsWith('sail')) {
    // The boom swings to leeward, further out the more the wind comes from astern.
    const rel = ((wind - deg + 540) % 360) - 180;
    const out = -Math.sign(rel) * Math.min(80, Math.max(12, Math.abs(rel) * 0.5)) * RAD;
    ctx.strokeStyle = '#d6336c';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(0, -8);
    ctx.lineTo(Math.sin(out) * 25, -8 + Math.cos(out) * 25);
    ctx.stroke();
  }
  ctx.restore();
  if (kind !== 'sailmotor') return;
  ctx.fillStyle = '#111111';
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(x - 8, y - 33);
  ctx.lineTo(x + 8, y - 33);
  ctx.lineTo(x, y - 18);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
}

/** Two vessels that meet, from above: the own one white, bow up. rel, course, wind: degrees from its bow. */
function drawMeeting(ctx, own, other, rel, course, wind) {
  ctx.fillStyle = '#17466a';
  ctx.fillRect(0, 0, W, H);
  const side = Math.sin(rel * RAD);
  const a = { x: W / 2 - side * 48, y: 138 };
  const b = { x: W / 2 + side * 62, y: Number(rel) === 0 ? 40 : a.y - 82 };
  // Where they are going.
  ctx.setLineDash([5, 5]);
  ctx.lineWidth = 2;
  for (const [p, deg, colour, length] of [[a, 0, '#ffffff', 95], [b, Number(course), '#ff9d4d', Number(rel) === 0 ? 50 : 105]]) {
    ctx.strokeStyle = colour;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(p.x + Math.sin(deg * RAD) * length, p.y - Math.cos(deg * RAD) * length);
    ctx.stroke();
  }
  ctx.setLineDash([]);
  drawVessel(ctx, own, a.x, a.y, 0, '#ffffff', Number(wind));
  drawVessel(ctx, other, b.x, b.y, Number(course), '#ff9d4d', Number(wind));
  if (wind === undefined) return;
  // The wind: an arrow in the corner it comes from.
  const d = { x: Math.sin(wind * RAD), y: -Math.cos(wind * RAD) };
  const c = { x: d.x > 0 ? W - 24 : 24, y: d.y > 0 ? H - 24 : 24 };
  if (Math.hypot(c.x - b.x, c.y - b.y) < 45) c.y = H - 24;
  northArrow(ctx, c.x + d.x * 16, c.y + d.y * 16, Number(wind) + 180, 34, '#9fe0ff');
}

/** Styret, sejlet and beholden kurs from one place, the angles between them larger than in life. */
function drawThreeCourses(ctx) {
  ctx.fillStyle = '#17466a';
  ctx.fillRect(0, 0, W, H);
  const [x, y] = [32, 140];
  drawVessel(ctx, 'motor', x, y, 20, '#ffffff');
  const list = [[20, '#ffffff', 'st.K'], [46, '#8fd3ff', 'sejl.K'], [74, '#f7c948', 'beh.K']];
  ctx.font = '700 15px system-ui, sans-serif';
  list.forEach(([deg, colour, word], i) => {
    const r = [92, 88, 66][i];
    northArrow(ctx, x, y, deg, r, colour);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(word, Math.min(W - 26, x + Math.sin(deg * RAD) * (r + 16) + (i ? 4 : 0)), y - Math.cos(deg * RAD) * (r + 13));
  });
}

/** A boat on a course, north up, with the current (where it goes) and the wind (where it comes from); '' leaves one out. sides: names BB and SB. */
function drawDrift(ctx, course, current, wind, sides) {
  ctx.fillStyle = '#17466a';
  ctx.fillRect(0, 0, W, H);
  const [x, y] = [W / 2, H / 2 + 6];
  const deg = Number(course);
  const at = (a, r) => [x + Math.sin(a * RAD) * r, y - Math.cos(a * RAD) * r];
  northArrow(ctx, 14, 46, 0, 20, '#ffffff', 'N');
  ctx.setLineDash([5, 5]);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(...at(deg, 22));
  ctx.lineTo(...at(deg, 62));
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1.25, 1.25);
  drawVessel(ctx, 'motor', 0, 0, deg, '#ffffff');
  ctx.restore();
  // Both arrows point the way the water or the air goes, and stand on the side they come from.
  const flow = (to, aside, colour, word) => {
    const [px, py] = at(to + 180, 62);
    const sx = Math.cos(to * RAD) * aside;
    const sy = Math.sin(to * RAD) * aside;
    northArrow(ctx, px + sx, py + sy, to, 34, colour);
    ctx.font = '700 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const [wx, wy] = at(to + 180, 71);
    ctx.fillText(word, Math.min(W - 24, Math.max(24, wx + sx)), Math.min(H - 9, Math.max(9, wy + sy)));
  };
  const both = current && wind;
  if (current) flow(Number(current), both ? 26 : 0, '#7cc4ff', t('schemaCurrent'));
  if (wind) flow(Number(wind) + 180, both ? -26 : 0, '#d9f3ff', t('fill.wind'));
  if (!sides) return;
  ctx.font = '700 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const [side, colour, word] of [[-90, '#ff8088', t('bb')], [90, '#5fe08f', t('sb')]]) {
    ctx.fillStyle = colour;
    ctx.fillText(word, ...at(deg + side * 1.55, 36));
  }
}

/**
 * Stedlinjer seen from above, with the boat at the bottom: 'transit' (two things in line), 'bearing', 'distance',
 * 'cross' with an angle (two bearings, with the few degrees they may be wrong) and 'three' (a small triangle).
 */
function drawLines(ctx, kind, angle = 90) {
  ctx.fillStyle = '#17466a';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#d9c68a';
  ctx.beginPath();
  ctx.ellipse(W / 2, 0, 100, 44, 0, 0, Math.PI * 2);
  ctx.fill();
  const boat = { x: W / 2, y: 128 };
  const thing = (x, y) => {
    ctx.fillStyle = '#111111';
    ctx.beginPath();
    ctx.arc(x, y, 5, 0, Math.PI * 2);
    ctx.fill();
  };
  const line = (x, y, tx = boat.x, ty = boat.y, beyond = 34) => {
    const l = Math.hypot(tx - x, ty - y);
    ctx.strokeStyle = '#ffd94d';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(tx + ((tx - x) / l) * beyond, ty + ((ty - y) / l) * beyond);
    ctx.stroke();
  };
  const around = (deg, r) => [boat.x + Math.sin(deg * RAD) * r, boat.y - Math.cos(deg * RAD) * r];
  if (kind === 'transit') { line(50, 10, boat.x, boat.y); thing(50, 10); thing(57, 43); }
  if (kind === 'bearing') { line(105, 26); thing(105, 26); }
  if (kind === 'distance') {
    const r = Math.hypot(boat.x - 75, boat.y - 24);
    ctx.setLineDash([6, 4]);
    ctx.strokeStyle = '#ffd94d';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(75, 24, r, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
    ctx.setLineDash([]);
    thing(75, 24);
  }
  if (kind === 'cross') {
    const half = Number(angle) / 2;
    const from = [around(-half, half > 30 ? 88 : 100), around(half, half > 30 ? 88 : 100)];
    ctx.fillStyle = 'rgba(255, 217, 77, 0.32)';
    from.forEach(([x, y]) => {
      const a = Math.atan2(boat.y - y, boat.x - x);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.arc(x, y, 150, a - 5 * RAD, a + 5 * RAD);
      ctx.fill();
    });
    from.forEach(([x, y]) => { line(x, y); thing(x, y); });
  }
  if (kind === 'three') {
    [[-62, 86, -7, 0], [4, 98, 7, 0], [66, 84, 0, 9]].forEach(([deg, r, dx, dy]) => {
      const [x, y] = around(deg, r);
      line(x, y, boat.x + dx, boat.y + dy);
      thing(x, y);
    });
    return;
  }
  drawVessel(ctx, 'motor', boat.x, boat.y, 0, '#ffffff');
}

/** From above: 'channel' (two boats keeping to starboard), 'tss' (the parts of a trafikseparering), 'cross' and 'join' (right ways through it). */
function drawRoutes(ctx, kind) {
  ctx.fillStyle = '#17466a';
  ctx.fillRect(0, 0, W, H);
  if (kind === 'channel') {
    ctx.fillStyle = '#d9c68a';
    ctx.fillRect(0, 0, 26, H);
    ctx.fillRect(W - 26, 0, 26, H);
    ctx.setLineDash([6, 6]);
    ctx.strokeStyle = '#8fb8d6';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(W / 2, 0);
    ctx.lineTo(W / 2, H);
    ctx.stroke();
    ctx.setLineDash([]);
    drawVessel(ctx, 'motor', W - 48, 118, 0, '#ffffff');
    drawVessel(ctx, 'motor', 48, 52, 180, '#ff9d4d');
    northArrow(ctx, W - 48, 94, 0, 34, '#ffffff');
    northArrow(ctx, 48, 76, 180, 34, '#ff9d4d');
    return;
  }
  ctx.fillStyle = '#d9c68a';
  ctx.fillRect(0, 0, W, 16);
  // The lanes at 54 and 122, with the zone between them.
  ctx.fillStyle = 'rgba(224, 90, 190, 0.55)';
  ctx.fillRect(0, 78, W, 20);
  ctx.strokeStyle = '#e88fd0';
  ctx.setLineDash([7, 5]);
  ctx.lineWidth = 1.5;
  for (const y of [42, 134]) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
  ctx.setLineDash([]);
  for (const x of [22, 92]) { northArrow(ctx, x + 36, 60, 270, 36, '#f3b6e2'); northArrow(ctx, x, 116, 90, 36, '#f3b6e2'); }
  if (kind === 'tss') {
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 11.5px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    t('routes.names').split('|').forEach((word, i) => ctx.fillText(word, W / 2, [30, 88][i]));
  }
  if (kind === 'cross') { northArrow(ctx, W / 2, 150, 0, 122, '#ffffff'); drawVessel(ctx, 'motor', W / 2, 146, 0, '#ffffff'); }
  if (kind === 'join') {
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(14, 160);
    ctx.quadraticCurveTo(62, 118, 100, 117);
    ctx.stroke();
    northArrow(ctx, 98, 117, 90, 36, '#ffffff');
    drawVessel(ctx, 'motor', 22, 152, 62, '#ffffff');
  }
}

/** The triangle D over F and T: cover the one you want to find. */
function drawFtd(ctx) {
  ctx.fillStyle = '#17466a';
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2.5;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(W / 2, 14);
  ctx.lineTo(W - 8, H - 18);
  ctx.lineTo(8, H - 18);
  ctx.closePath();
  const mid = 88;
  const half = ((W - 16) / 2) * ((mid - 14) / (H - 32));
  ctx.moveTo(W / 2 - half, mid);
  ctx.lineTo(W / 2 + half, mid);
  ctx.moveTo(W / 2, mid);
  ctx.lineTo(W / 2, H - 18);
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const words = t('ftd.words').split('|');
  t('ftd.letters').split('|').forEach((letter, i) => {
    const [x, y] = [[W / 2, 58], [W / 2 - 32, 112], [W / 2 + 32, 112]][i];
    ctx.fillStyle = '#f7c948';
    ctx.font = '700 28px system-ui, sans-serif';
    ctx.fillText(letter, x, y);
    ctx.fillStyle = '#ffffff';
    ctx.font = '600 11px system-ui, sans-serif';
    ctx.fillText(words[i], x, y + 20);
  });
}

/** From the observed position (circle) along beh.K.rv to the gisset sted (triangle). 'one', 'two' legs, or 'current'. */
function drawLeg(ctx, kind) {
  ctx.fillStyle = '#d5e8f6';
  ctx.fillRect(0, 0, W, H);
  const pts = kind === 'two' ? [[22, 56], [104, 112], [122, 40]] : [[24, 92], [118, 92]];
  ctx.strokeStyle = '#1d4ed8';
  ctx.fillStyle = '#1d4ed8';
  ctx.lineWidth = 2;
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(pts[0][0], pts[0][1], 7, 0, Math.PI * 2);
  ctx.stroke();
  const tri = ([x, y]) => { ctx.beginPath(); ctx.moveTo(x, y - 8); ctx.lineTo(x + 8, y + 6); ctx.lineTo(x - 8, y + 6); ctx.closePath(); ctx.stroke(); };
  pts.slice(1).forEach(tri);
  if (kind === 'two') return;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '700 12px system-ui, sans-serif';
  if (kind === 'current') {
    // Through the water it is further than over the ground, as the current comes against the boat.
    drawVessel(ctx, 'motor', 24, 48, 90, '#ffffff');
    northArrow(ctx, 40, 48, 90, 84, '#17466a');
    northArrow(ctx, 124, 128, 270, 34, '#1f7fb8');
    ctx.fillStyle = '#17466a';
    const [through, over, current] = t('leg.words').split('|');
    ctx.fillText(through, 78, 28);
    ctx.fillText(over, 72, 75);
    ctx.fillText(current, 58, 128);
    return;
  }
  ctx.fillText('beh.K.rv 090°', W / 2, 74);
  ctx.fillText(t('leg.example'), W / 2, 110);
  ctx.font = '600 11px system-ui, sans-serif';
  ctx.fillText('12.00', 24, 118);
  ctx.fillText('12.30', 120, 118);
}

/** A few lines of the kimingstabel: height in metres and distance in sømil. */
function drawHorizonTable(ctx) {
  ctx.fillStyle = '#f3eedf';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#1b1b1b';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const rows = [t('horizon.head').split('|'), ...[2, 2.5, 3, 10, 17, 20, 25].map((h) => [formatNumber(h, h % 1 ? 1 : 0), formatNumber(2.08 * Math.sqrt(h), 1)])];
  rows.forEach((row, i) => {
    const y = 13 + i * 20.5;
    if (i % 2) { ctx.fillStyle = 'rgba(0, 0, 0, 0.07)'; ctx.fillRect(0, y - 10, W, 20.5); ctx.fillStyle = '#1b1b1b'; }
    ctx.font = `${i ? 600 : 700} ${i ? 15 : 13}px system-ui, sans-serif`;
    row.forEach((s, j) => ctx.fillText(s, W * (j ? 0.72 : 0.28), y));
  });
}

/** Who gives way to whom: each to those below. */
function drawRanks(ctx) {
  const rows = t('lesson.ranks').split('|');
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  rows.forEach((row, i) => {
    const y = 4 + i * 42;
    ctx.fillStyle = ['#2b6ea0', '#2a8577', '#8a6d1f', '#8f2430'][i];
    ctx.fillRect(6, y, W - 12, 32);
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 15px system-ui, sans-serif';
    const lines = row.split('/');
    lines.forEach((s, j) => { ctx.font = `700 ${lines.length > 1 ? 11.5 : 16}px system-ui, sans-serif`; ctx.fillText(s, W / 2, y + 16.5 + (j - (lines.length - 1) / 2) * 14); });
    if (i === 3) return;
    ctx.beginPath();
    ctx.moveTo(W / 2 - 6, y + 34);
    ctx.lineTo(W / 2 + 6, y + 34);
    ctx.lineTo(W / 2, y + 41);
    ctx.fill();
  });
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
