// Runs a lesson from js/lessons.js: the cards (explanations and questions) and the goal at the top.
// The game stands still while a card is shown. DOM only; the 3D and the boat belong to main.js.

import { t, getLang, onLangChange, formatNumber } from './i18n.js';

/**
 * lesson: an entry of LESSONS. picture(kind) => a canvas with a picture of that mark.
 * onWrong(text) when the boat takes the wrong way (a step's `wrong`).
 * onDone() when the last card is reached, onMenu() to go to the main menu.
 * blocked() => true while a menu or dialog lies over the card (it then keeps the keys).
 */
export function createLesson({ lesson, picture, onWrong, onDone, onMenu, blocked }) {
  const cardEl = document.getElementById('lesson-card');
  const goalEl = document.getElementById('lesson-goal');
  const $ = (sel) => cardEl.querySelector(sel);
  const { steps } = lesson;
  const text = (o) => o[getLang()] || o.da;
  let step = 0; // the step the boat is on its way to, or whose cards are shown
  let card = -1; // the card shown, −1 while sailing
  let chosen = null; // the option last chosen in a question
  let finished = false;
  let astray = false; // the boat is where the step says is wrong (told once per visit)

  const cards = () => steps[step]?.cards || [];
  const solved = () => cards()[card].answer === undefined || chosen === cards()[card].answer;
  const isLast = () => step === steps.length - 1 && card === cards().length - 1;

  function button(label, onClick, primary) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = `btn${primary ? ' primary' : ''}`;
    b.textContent = label;
    b.addEventListener('click', onClick);
    return b;
  }

  function render(focus) {
    goalEl.classList.toggle('hidden', card >= 0 || finished);
    cardEl.classList.toggle('hidden', card < 0);
    if (card < 0) {
      if (!finished) goalEl.querySelector('.lesson-goal-text').textContent = text(steps[step]).goal;
      return;
    }
    const c = cards()[card];
    const words = text(c);
    $('.lesson-title').textContent = words.title;
    $('.lesson-pics').replaceChildren(...(c.marks || []).map(picture));
    $('.lesson-text').replaceChildren(...words.text.map((line) => {
      const p = document.createElement('p');
      p.textContent = line;
      return p;
    }));
    const optionsEl = $('.lesson-options');
    optionsEl.replaceChildren(...(words.options || []).map((label, i) => {
      const b = button(label, () => { chosen = i; render(true); });
      if (i === chosen) b.classList.add(i === c.answer ? 'right' : 'wrong');
      b.disabled = solved();
      return b;
    }));
    const reply = $('.lesson-reply');
    reply.textContent = chosen === null ? '' : words.why[chosen];
    reply.classList.toggle('right', chosen !== null && solved());
    const buttons = [];
    if (isLast()) {
      buttons.push(button(t('lesson.stay'), next), button(t('lesson.menu'), () => { next(); onMenu(); }, true));
    } else if (solved()) {
      if (card > 0) buttons.push(button(t('lesson.back'), back));
      const sailing = card === cards().length - 1;
      buttons.push(button(t(sailing ? 'lesson.sail' : 'lesson.next'), next, true));
    }
    $('.lesson-buttons').replaceChildren(...buttons);
    if (focus) {
      cardEl.scrollTop = 0;
      // The keyboard goes on from the main button; a question has none until it is answered right.
      ($('.lesson-buttons .primary') || cardEl).focus({ preventScroll: true });
      if (chosen !== null) reply.scrollIntoView({ block: 'nearest' });
    }
  }

  function show(i) {
    card = i;
    // Going back to a question that has been answered shows the answer.
    chosen = null;
    if (isLast() && !finished) onDone();
    render(true);
  }
  function back() {
    show(card - 1);
    if (cards()[card].answer !== undefined) { chosen = cards()[card].answer; render(true); }
  }
  function next() {
    if (card < cards().length - 1) { show(card + 1); return; }
    leave();
  }
  function leave() {
    card = -1;
    chosen = null;
    astray = false;
    if (step < steps.length - 1) step++;
    else finished = true;
    document.activeElement?.blur(); // the arrow keys steer again
    render();
  }
  function arrive() {
    if (cards().length) show(0);
    else leave();
  }

  // While a card is shown the keys belong to it: no steering, and Enter and Space press the button.
  window.addEventListener('keydown', (e) => {
    if (card < 0 || blocked()) return;
    e.stopPropagation();
    if (e.repeat && (e.code === 'Enter' || e.code === 'Space')) e.preventDefault(); // a key held down from steering
  }, true);
  onLangChange(() => render());

  const arrow = goalEl.querySelector('.lesson-arrow');
  const distEl = goalEl.querySelector('.lesson-dist');
  if (!steps[0].at) arrive();
  else render();

  return {
    get paused() { return card >= 0; },
    get state() { return { id: lesson.id, step, steps: steps.length, card, finished }; },
    /** Where to sail now: { x, z, r }, or null. */
    get target() { return finished || card >= 0 ? null : steps[step].at; },
    update(boat) {
      const at = this.target;
      if (!at) return;
      const dx = at.x - boat.x;
      const dz = at.z - boat.z;
      const d = Math.hypot(dx, dz);
      if (d < at.r) { arrive(); return; }
      const { wrong } = steps[step];
      if (wrong) {
        const inside = Math.hypot(wrong.at.x - boat.x, wrong.at.z - boat.z) < wrong.at.r;
        if (inside && !astray) onWrong(text(wrong));
        astray = inside;
      }
      arrow.style.transform = `rotate(${Math.round((Math.atan2(dx, -dz) * 180) / Math.PI - boat.heading)}deg)`;
      distEl.textContent = `${formatNumber(Math.round(d / 10) * 10, 0)} m`;
    },
  };
}
