// A sum on a lesson card: the student types one number. DOM only. It works like the kursretteskema card
// (js/lesson-schema.js), so js/lesson.js treats the two alike.

import { t, formatNumber } from './i18n.js';

const TRIES = 3; // after so many wrong tries the answer can be seen

/**
 * def: { value, tol, unit, decimals } (see `ask` in js/lessons.js).
 * traps: [[number, reply], ...] the usual mistakes, each with its own reply.
 */
export function createNumberCard({ value, tol = 0.001, unit = '', decimals = 0 }, traps = []) {
  const el = document.createElement('label');
  el.className = 'fill number';
  for (const type of ['keydown', 'keyup']) el.addEventListener(type, (e) => e.stopPropagation());
  const input = document.createElement('input');
  Object.assign(input, { type: 'text', inputMode: 'decimal', maxLength: 7, autocomplete: 'off' });
  input.setAttribute('aria-label', t('number.label'));
  input.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter') return;
    e.preventDefault();
    el.dispatchEvent(new CustomEvent('done'));
  });
  input.addEventListener('input', () => el.classList.remove('wrong'));
  el.append(input, ` ${unit === 'sm' ? t('unitNm') : unit === 't' ? t('number.hours') : unit}`);
  const near = (a, b, within) => Math.abs(a - b) <= within + 1e-9;
  const card = {
    el,
    solved: false,
    tries: 0,
    /** Returns a reply when the number is wrong, otherwise ''. */
    check() {
      const given = Number(input.value.trim().replace(',', '.'));
      if (input.value.trim() === '' || !Number.isFinite(given)) return t('number.empty');
      if (near(given, value, tol)) { card.solved = true; input.disabled = true; el.classList.remove('wrong'); el.classList.add('right'); return ''; }
      card.tries++;
      el.classList.add('wrong');
      return traps.find(([n]) => near(given, n, tol))?.[1] || t('number.wrong');
    },
    /** Puts in a result from the calculator. */
    fill(text) {
      if (card.solved) return;
      input.value = text;
      el.classList.remove('wrong');
    },
    /** Shows the answer. */
    reveal() {
      input.value = formatNumber(value, decimals);
      card.check();
    },
    get canShow() { return card.tries >= TRIES; },
  };
  return card;
}
