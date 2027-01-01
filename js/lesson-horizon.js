// Kiming (the visible horizon) on a lesson card: a lighthouse that comes up over the horizon as the student
// drags the boat towards it. Above: the light as seen from on board. Below: the curved sea from the side,
// far more curved than in life. DOM and 2D canvas only.

import { t, formatNumber } from './i18n.js';

/** Kimingsafstand in sømil for a height in metres (the table in the books: 17 m = 8.6, 2 m = 2.9). */
export const horizonNm = (height) => 2.08 * Math.sqrt(height);

const W = 300;
const H = 190;
const FAR = 18; // nm: where the slider begins
const NEAR = 3;

/**
 * def: { flame, eye } heights in metres. onChange(solved) after each time the slider is let go.
 * Returns { el, solved, state: 'under' | 'over' | 'right' | '' }. Solved when the light has just come up.
 */
export function createHorizon({ flame, eye }, onChange) {
  const answer = horizonNm(flame) + horizonNm(eye);
  const el = document.createElement('div');
  el.className = 'horizon';
  const canvas = document.createElement('canvas');
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = W * dpr;
  canvas.height = H * dpr;
  const ctx = canvas.getContext('2d');
  const label = document.createElement('label');
  const words = document.createElement('span');
  const slider = document.createElement('input');
  // To the right is nearer, as the boat in the picture sails.
  Object.assign(slider, { type: 'range', min: '0', max: String(FAR - NEAR), step: '0.1', value: '0' });
  label.append(words, slider);
  el.append(canvas, label);
  for (const type of ['keydown', 'keyup']) slider.addEventListener(type, (e) => e.stopPropagation());
  const card = { el, solved: false, state: '' }; // js/lesson-call.js has the same
  const distance = () => FAR - Number(slider.value);

  function draw() {
    const d = distance();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    // From on board: how much of the lighthouse is above the horizon.
    ctx.fillStyle = '#0a1424';
    ctx.fillRect(0, 0, W, H);
    const sea = 78;
    const size = 0.55 + 4 / d; // it also grows as it comes nearer
    const hidden = Math.max(0, ((d - horizonNm(eye)) / 2.08)) ** 2; // metres of it below the horizon
    const px = 2.1 * size;
    const top = sea - (flame - hidden) * px;
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, W, sea);
    ctx.clip();
    ctx.fillStyle = '#5a6b80';
    ctx.fillRect(W / 2 - 3 * size, top, 6 * size, flame * px);
    const g = ctx.createRadialGradient(W / 2, top, 0, W / 2, top, 26);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.2, '#fff6d8');
    g.addColorStop(1, '#fff6d800');
    ctx.fillStyle = g;
    if (hidden < flame) ctx.fillRect(W / 2 - 26, top - 26, 52, 52);
    ctx.restore();
    ctx.fillStyle = '#12304a';
    ctx.fillRect(0, sea, W, 18);
    // From the side: the sea as an arc, the boat to the left and the lighthouse to the right.
    ctx.fillStyle = '#17324b';
    ctx.fillRect(0, sea + 18, W, H - sea - 18);
    const R = 330;
    const cy = H - 34 + R;
    const at = (nm, height) => {
      const a = (nm / FAR) * 0.78 - 0.39;
      return [W / 2 + Math.sin(a) * (R + height), cy - Math.cos(a) * (R + height)];
    };
    ctx.fillStyle = '#2f86b5';
    ctx.beginPath();
    ctx.arc(W / 2, cy, R, 0, Math.PI * 2);
    ctx.fill();
    // Heights are drawn so that the line of sight touches the sea just when the light comes up.
    const rise = (nm) => R * (1 / Math.cos((nm / FAR) * 0.78) - 1);
    const boat = at(FAR - d, rise(horizonNm(eye)));
    const light = at(FAR, rise(horizonNm(flame)));
    const seen = d <= answer;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(...at(FAR, 0));
    ctx.lineTo(...light);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(...at(FAR - d, 0));
    ctx.lineTo(...boat);
    ctx.stroke();
    ctx.setLineDash(seen ? [] : [4, 5]);
    ctx.strokeStyle = seen ? '#ffe38a' : '#8aa0b4';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(...boat);
    ctx.lineTo(...light);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#e63946';
    ctx.beginPath();
    ctx.arc(...boat, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffe38a';
    ctx.beginPath();
    ctx.arc(...light, 4, 0, Math.PI * 2);
    ctx.fill();
    words.textContent = t('horizon.distance', { nm: formatNumber(d, 1) });
  }
  slider.addEventListener('input', draw);
  slider.addEventListener('change', () => {
    const off = distance() - answer;
    card.state = Math.abs(off) <= 0.35 ? 'right' : off > 0 ? 'under' : 'over';
    if (card.state === 'right') card.solve();
    onChange(card.solved);
  });
  /** Puts the light just on the horizon. */
  card.solve = () => {
    card.solved = true;
    slider.value = (FAR - answer).toFixed(1);
    slider.disabled = true;
    draw();
  };
  draw();
  return card;
}
