// Fire on the cards of a lesson: the fire triangle, where the student takes one side away at a time, and a fire to
// put out with the right thing. 2D canvas and DOM only.
// Both work like js/lesson-call.js: { el, below, solved, state: the reply to show, solve() }.

import { t } from './i18n.js';

const W = 300;
const H = 150;

/** A canvas of W × H that is drawn all the time while it is on the page. draw(ctx, seconds). */
function living(draw) {
  const canvas = document.createElement('canvas');
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = W * dpr;
  canvas.height = H * dpr;
  const ctx = canvas.getContext('2d');
  const began = performance.now();
  let shown = false;
  const frame = () => {
    if (canvas.isConnected) shown = true;
    else if (shown) return; // the card is gone
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    draw(ctx, (performance.now() - began) / 1000);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
  return canvas;
}

/** Flames with their foot at (x, y), w wide and h high. */
function flames(ctx, x, y, w, h, s) {
  if (h < 2) return;
  for (let i = 0; i < 5; i++) {
    const at = x + (i - 2) * w * 0.19;
    const top = h * (1 - Math.abs(i - 2) * 0.2) * (0.85 + 0.15 * Math.sin(s * 9 + i * 2.1));
    for (const [k, colour] of [[1, '#ff5a1a'], [0.66, '#ffb02e'], [0.34, '#fff2b0']]) {
      ctx.fillStyle = colour;
      const r = w * 0.17 * k;
      ctx.beginPath();
      ctx.moveTo(at - r, y);
      ctx.quadraticCurveTo(at - r * 1.3, y - top * k * 0.5, at + Math.sin(s * 7 + i) * 3, y - top * k);
      ctx.quadraticCurveTo(at + r * 1.3, y - top * k * 0.5, at + r, y);
      ctx.fill();
    }
  }
}
function smoke(ctx, x, y, s, strength) {
  for (let i = 0; i < 9; i++) {
    const age = (s / 3 + i / 9) % 1;
    ctx.fillStyle = `rgba(150,158,166,${0.4 * strength * (1 - age)})`;
    ctx.beginPath();
    ctx.arc(x + Math.sin(i * 2.3 + age * 3) * 12, y - age * 70, 5 + age * 14, 0, 7);
    ctx.fill();
  }
}

const SIDES = ['heat', 'oxygen', 'fuel'];

/** The fire triangle. Solved when the student has taken each side away once. state: the side taken away. */
export function createFireTriangle(onChange) {
  const el = document.createElement('div');
  el.className = 'fire';
  const gone = new Set();
  let out = null; // the side that is missing now
  let burn = 1;
  const corner = { heat: [[150, 12], [78, 124]], oxygen: [[150, 12], [222, 124]], fuel: [[78, 124], [222, 124]] };
  const label = { heat: [70, 66, 'right'], oxygen: [230, 66, 'left'], fuel: [150, 145, 'center'] };
  const canvas = living((ctx, s) => {
    ctx.fillStyle = '#0a1424';
    ctx.fillRect(0, 0, W, H);
    burn += ((out ? 0 : 1) - burn) * 0.08;
    for (const side of SIDES) {
      const missing = side === out;
      const [[ax, ay], [bx, by]] = corner[side];
      ctx.strokeStyle = missing ? '#4a5a6c' : { heat: '#ff6a4a', oxygen: '#6fb7dc', fuel: '#f7c948' }[side];
      ctx.lineWidth = missing ? 2 : 8;
      ctx.setLineDash(missing ? [4, 7] : []);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.lineTo(bx, by);
      ctx.stroke();
      ctx.setLineDash([]);
      const [x, y, align] = label[side];
      ctx.fillStyle = missing ? '#8a9aaa' : '#ffffff';
      ctx.font = '600 14px system-ui, sans-serif';
      ctx.textAlign = align;
      ctx.fillText(t(`fire.${side}`), x, y);
    }
    if (burn < 0.6) smoke(ctx, 150, 106, s, 1 - burn);
    flames(ctx, 150, 116, 62, 62 * burn, s);
  });
  const buttons = document.createElement('div');
  buttons.className = 'fire-tools';
  // fine: no reply here tells of a mistake.
  const card = { el, below: true, fine: true, solved: false, state: '', solve() { for (const side of SIDES) gone.add(side); card.solved = true; mark(); } };
  const mark = () => [...buttons.children].forEach((b, i) => { b.classList.toggle('right', gone.has(SIDES[i])); b.setAttribute('aria-pressed', String(out === SIDES[i])); });
  for (const side of SIDES) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'btn';
    b.textContent = t(`fire.no.${side}`);
    b.addEventListener('click', () => {
      out = side;
      gone.add(side);
      card.state = side;
      card.solved = gone.size === SIDES.length;
      mark();
      onChange();
    });
    buttons.append(b);
  }
  el.append(canvas, buttons);
  return card;
}

// What burns. Each draws the thing itself and says where the flames stand: [x, y, width, height].
const THINGS = {
  pan(ctx) {
    ctx.fillStyle = '#59636e';
    ctx.fillRect(60, 122, 180, 28);
    ctx.fillStyle = '#20262c';
    ctx.beginPath();
    ctx.roundRect(106, 98, 88, 22, 6);
    ctx.fill();
    ctx.fillRect(190, 101, 56, 7);
    return [150, 100, 78, 62];
  },
  cushion(ctx) {
    ctx.fillStyle = '#7a5233';
    ctx.fillRect(40, 120, 220, 30);
    ctx.fillStyle = '#2f5f9a';
    ctx.beginPath();
    ctx.roundRect(56, 94, 188, 28, 10);
    ctx.roundRect(56, 44, 34, 62, 10);
    ctx.fill();
    return [172, 98, 84, 56];
  },
  panel(ctx, s) {
    ctx.fillStyle = '#d5d9dc';
    ctx.beginPath();
    ctx.roundRect(88, 26, 124, 118, 6);
    ctx.fill();
    for (let i = 0; i < 8; i++) {
      ctx.fillStyle = '#2a3138';
      ctx.fillRect(102 + (i % 4) * 26, 40 + (i >> 2) * 40, 18, 28);
      ctx.fillStyle = '#e63946';
      ctx.fillRect(108 + (i % 4) * 26, 46 + (i >> 2) * 40, 6, 9);
    }
    if (s % 0.9 < 0.12) {
      ctx.strokeStyle = '#fff7b0';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(150, 112); ctx.lineTo(162, 100); ctx.lineTo(158, 94); ctx.lineTo(174, 82);
      ctx.stroke();
    }
    return [150, 118, 52, 50];
  },
  engine(ctx) {
    ctx.fillStyle = '#3a4450';
    ctx.fillRect(30, 20, 240, 130);
    ctx.fillStyle = '#7d8790';
    ctx.beginPath();
    ctx.roundRect(96, 52, 108, 62, 8);
    ctx.fill();
    for (let i = 0; i < 4; i++) { ctx.fillStyle = '#4b555f'; ctx.fillRect(106 + i * 24, 42, 14, 14); }
    ctx.fillStyle = '#caa24a';
    ctx.beginPath();
    ctx.ellipse(150, 134, 100, 10, 0, 0, 7);
    ctx.fill();
    return [150, 136, 150, 60];
  },
};
const TOOLS = ['water', 'blanket', 'powder', 'foam', 'co2'];
const SPRAY = { water: '#8fd0f0', powder: '#e9e4d2', foam: '#ffffff', co2: '#d8ecf6' };

/**
 * A fire to put out. thing: a key of THINGS. ok: what puts it out. state: the tool picked last, whose reply is shown.
 * Something wrong lets the fire grow.
 */
export function createFire({ thing, ok }, onChange) {
  const el = document.createElement('div');
  el.className = 'fire';
  let used = null;
  let usedAt = 0;
  let size = 1;
  let now = 0;
  const canvas = living((ctx, s) => {
    now = s;
    const since = s - usedAt;
    const good = ok.includes(used);
    const goal = !used ? 1 : good ? (since > 0.8 ? 0 : 1) : since > 0.5 && since < 4 ? 1.5 : 1.15;
    size += (goal - size) * 0.06;
    ctx.fillStyle = '#16283a';
    ctx.fillRect(0, 0, W, H);
    const [x, y, w, h] = THINGS[thing](ctx, s);
    if (size < 0.7) smoke(ctx, x, y - 6, s, 1 - size);
    flames(ctx, x, y, w * Math.min(1.2, size), h * size, s);
    if (!used) return;
    if (used === 'blanket') {
      const down = Math.min(1, since / 0.8);
      if (!good && since > 1.6) return;
      ctx.fillStyle = '#c2483a';
      ctx.beginPath();
      ctx.moveTo(x - w * 0.68, y + 6);
      ctx.quadraticCurveTo(x, y - 24 - 90 * (1 - down), x + w * 0.68, y + 6);
      ctx.fill();
    } else if (since < 2.4) {
      // From the left, at the foot of the fire.
      ctx.fillStyle = SPRAY[used];
      for (let i = 0; i < 46; i++) {
        const k = (s * 1.9 + i * 0.137) % 1;
        ctx.globalAlpha = 0.75 * (1 - k * 0.6);
        ctx.beginPath();
        ctx.arc(8 + (x - 8) * k, 62 + (y - 70) * k + Math.sin(i * 7.7) * 20 * k, used === 'water' ? 2 : 3 + 6 * k, 0, 7);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
  });
  const buttons = document.createElement('div');
  buttons.className = 'fire-tools';
  const card = { el, below: true, solved: false, state: '', solve() { used = ok[0]; usedAt = now - 9; card.solved = true; mark(); } };
  const mark = () => [...buttons.children].forEach((b, i) => {
    b.classList.toggle('right', used === TOOLS[i] && ok.includes(used));
    b.classList.toggle('wrong', used === TOOLS[i] && !ok.includes(used));
    b.disabled = card.solved;
  });
  for (const tool of TOOLS) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'btn';
    b.textContent = t(`fire.${tool}`);
    b.addEventListener('click', () => {
      used = tool;
      usedAt = now;
      card.state = tool;
      card.solved = ok.includes(tool);
      mark();
      onChange();
    });
    buttons.append(b);
  }
  el.append(canvas, buttons);
  return card;
}
