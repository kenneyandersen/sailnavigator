// Sound signals on the cards of a lesson (js/lesson.js): a picture of a signal that plays it when pressed, and a
// horn the student holds down to give a signal. The sounds are made in js/sound.js; the patterns are written
// with the letters of BLAST there: s short, l prolonged, b bell, g gong, k one stroke on the bell, x a shot, c without
// a break, and . and - for Morse.

import { t } from './i18n.js';
import { signalTimes } from './sound.js';

const W = 150;
const H = 170;
const WIDTH = { s: 13, l: 54, b: 40, g: 40, k: 5, x: 44, c: 130, '.': 8, '-': 24 };
const GAP = 9;

/** One sign of the signal, centred on y, from x and w wide. */
function drawSign(ctx, c, x, y, w, colour) {
  ctx.fillStyle = colour;
  ctx.strokeStyle = colour;
  const m = x + w / 2;
  const r = w / 2;
  if (c === 'b') {
    ctx.beginPath();
    ctx.moveTo(m - r, y + r * 0.7);
    ctx.quadraticCurveTo(m - r * 0.6, y + r * 0.4, m - r * 0.6, y - r * 0.2);
    ctx.quadraticCurveTo(m - r * 0.5, y - r, m, y - r);
    ctx.quadraticCurveTo(m + r * 0.5, y - r, m + r * 0.6, y - r * 0.2);
    ctx.quadraticCurveTo(m + r * 0.6, y + r * 0.4, m + r, y + r * 0.7);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(m, y + r * 0.9, r * 0.2, 0, 7);
    ctx.fill();
  } else if (c === 'g') {
    ctx.lineWidth = r * 0.25;
    ctx.beginPath();
    ctx.arc(m, y, r * 0.85, 0, 7);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(m, y, r * 0.35, 0, 7);
    ctx.fill();
  } else if (c === 'x') {
    ctx.beginPath();
    for (let i = 0; i < 16; i++) {
      const a = (i * Math.PI) / 8;
      const d = i % 2 ? r * 0.45 : r;
      ctx[i ? 'lineTo' : 'moveTo'](m + Math.cos(a) * d, y + Math.sin(a) * d);
    }
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.roundRect(x, y - 10, w, 20, Math.min(w / 2, 5));
    ctx.fill();
  }
}

/** played: seconds into the signal, or −1 when it is silent. */
function draw(ctx, pattern, played) {
  ctx.fillStyle = '#1b3a57';
  ctx.fillRect(0, 0, W, H);
  const signs = [...pattern];
  const total = signs.reduce((sum, c) => sum + WIDTH[c], 0) + GAP * (signs.length - 1);
  const scale = Math.min(1, (W - 16) / total);
  const { signs: times } = signalTimes(pattern);
  let x = (W - total * scale) / 2;
  signs.forEach((c, i) => {
    const on = played >= times[i].from && played < times[i].from + times[i].length;
    drawSign(ctx, c, x, 62, WIDTH[c] * scale, on ? '#f7c948' : '#ffffff');
    x += (WIDTH[c] + GAP) * scale;
  });
  // The play button.
  ctx.fillStyle = played >= 0 ? '#f7c948' : '#2b6ea0';
  ctx.beginPath();
  ctx.arc(W / 2, 128, 21, 0, 7);
  ctx.fill();
  ctx.fillStyle = played >= 0 ? '#0a1424' : '#ffffff';
  ctx.beginPath();
  ctx.moveTo(W / 2 - 7, 117);
  ctx.lineTo(W / 2 + 12, 128);
  ctx.lineTo(W / 2 - 7, 139);
  ctx.fill();
}

let playing = null; // the picture that plays: only one at a time

/** A button with the signal drawn on it. play(pattern) sounds it. */
export function createSignalPicture(pattern, play) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'signal-play';
  button.setAttribute('aria-label', t('lesson.hear'));
  button.title = t('lesson.hear');
  const canvas = document.createElement('canvas');
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = W * dpr;
  canvas.height = H * dpr;
  const ctx = canvas.getContext('2d');
  ctx.scale(dpr, dpr);
  button.append(canvas);
  draw(ctx, pattern, -1);
  button.addEventListener('click', () => {
    play(pattern);
    const began = performance.now();
    const { total } = signalTimes(pattern);
    playing = button;
    const tick = () => {
      const s = (performance.now() - began) / 1000;
      const on = playing === button && s < total && button.isConnected;
      draw(ctx, pattern, on ? s : -1);
      if (on) requestAnimationFrame(tick);
    };
    playing = null; // stops the picture's own earlier run
    requestAnimationFrame(() => { playing = button; tick(); });
  });
  return button;
}

const SHORT_MAX = 2; // s: the rules say about 1 s ...
const LONG_MIN = 3.5; // ... and 4 to 6 s; a little is forgiven
const SILENCE = 1.8; // s of silence end the signal

/**
 * The horn: hold it down to sound it. blow(on) starts and stops the sound. onSignal(pattern) gets what was given,
 * with '?' for a blast that was neither short nor prolonged.
 */
export function createHorn(blow, onSignal) {
  const box = document.createElement('div');
  box.className = 'horn';
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'btn horn-btn';
  button.textContent = t('lesson.horn');
  const given = document.createElement('div');
  given.className = 'horn-given';
  box.append(button, given);
  let pattern = '';
  let from = 0;
  let bar = null;
  let wait = 0;
  const grow = () => {
    if (!bar) return;
    if (!box.isConnected) { up(); return; }
    const s = (performance.now() - from) / 1000;
    bar.style.width = `${10 + Math.min(6, s) * 14}px`;
    bar.classList.toggle('long', s >= LONG_MIN);
    if (s > 8) up();
    else requestAnimationFrame(grow);
  };
  // Timed by when the press happened, not by when a slow phone got round to it.
  function down(at) {
    if (bar) return;
    clearTimeout(wait);
    if (!pattern) given.replaceChildren();
    from = at;
    bar = document.createElement('span');
    given.append(bar);
    button.classList.add('on');
    blow(true);
    grow();
  }
  function up(at = performance.now()) {
    if (!bar) return;
    const s = (at - from) / 1000;
    bar = null;
    button.classList.remove('on');
    blow(false);
    pattern += s < SHORT_MAX ? 's' : s >= LONG_MIN ? 'l' : '?';
    clearTimeout(wait);
    wait = setTimeout(() => {
      const p = pattern;
      pattern = '';
      if (box.isConnected) onSignal(p);
    }, SILENCE * 1000);
  }
  button.addEventListener('pointerdown', (e) => { button.setPointerCapture(e.pointerId); down(e.timeStamp); });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture', 'blur']) button.addEventListener(type, (e) => up(e.timeStamp));
  button.addEventListener('contextmenu', (e) => e.preventDefault()); // a long press on a phone
  const key = (e) => e.key === ' ' || e.key === 'Enter';
  button.addEventListener('keydown', (e) => { e.stopPropagation(); if (key(e)) { e.preventDefault(); if (!e.repeat) down(e.timeStamp); } });
  button.addEventListener('keyup', (e) => { if (key(e)) { e.preventDefault(); up(e.timeStamp); } });
  return box;
}
