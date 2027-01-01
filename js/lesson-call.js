// Calling for help, on the cards of the lesson about distress signals: the DISTRESS button of a VHF radio with DSC,
// and a message whose lines the student puts in the right order. DOM only.
// Both work like the card about kiming (js/lesson-horizon.js), so js/lesson.js treats them alike:
// { el, solved, state: the reply to show, solve() }. below: it stands under the text, not beside it.

import { t } from './i18n.js';

const HOLD = 5; // s

/** Held down for 5 seconds it sends the alarm. state: 'short' (let go too soon) or 'right'. */
export function createDistressButton(onChange) {
  const el = document.createElement('div');
  el.className = 'vhf';
  const screen = document.createElement('div');
  screen.className = 'vhf-screen';
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'vhf-distress hold-btn';
  button.textContent = 'DISTRESS';
  const label = document.createElement('div');
  label.className = 'vhf-hold';
  el.append(screen, button, label);
  const card = { el, below: true, solved: false, state: '', solve() { card.solved = true; show(); } };
  let from = null;
  function show(seconds = 0) {
    screen.textContent = card.solved ? t('vhf.sent') : seconds ? t('vhf.sending', { s: Math.max(1, Math.ceil(HOLD - seconds)) }) : t('vhf.ready');
    label.textContent = card.solved ? '' : t('vhf.hold');
    button.disabled = card.solved;
    button.style.setProperty('--done', card.solved ? 1 : seconds / HOLD);
    el.classList.toggle('sent', card.solved);
  }
  const tick = () => {
    if (from === null) return;
    const s = (performance.now() - from) / 1000;
    if (s < HOLD) { show(Math.max(0.01, s)); requestAnimationFrame(tick); return; }
    from = null;
    card.solve();
    card.state = 'right';
    onChange();
  };
  const down = () => { if (from === null && !card.solved) { from = performance.now(); tick(); } };
  const up = () => {
    if (from === null) return;
    from = null;
    show();
    card.state = 'short';
    onChange();
  };
  button.addEventListener('pointerdown', (e) => { button.setPointerCapture(e.pointerId); down(); });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture', 'blur']) button.addEventListener(type, up);
  button.addEventListener('contextmenu', (e) => e.preventDefault()); // a long press on a phone
  const key = (e) => e.key === ' ' || e.key === 'Enter';
  button.addEventListener('keydown', (e) => { e.stopPropagation(); if (key(e)) { e.preventDefault(); if (!e.repeat) down(); } });
  button.addEventListener('keyup', (e) => { if (key(e)) { e.preventDefault(); up(); } });
  show();
  return card;
}

/** lines: in the right order. The student presses them one by one. state: 'wrong' or 'right'. */
export function createOrder(lines, onChange) {
  const el = document.createElement('div');
  el.className = 'order';
  const done = document.createElement('ol');
  const left = document.createElement('div');
  left.className = 'order-left';
  el.append(done, left);
  let n = 0;
  const put = () => {
    const li = document.createElement('li');
    li.textContent = lines[n++];
    done.append(li);
  };
  const card = { el, below: true, solved: false, state: '', solve() { while (n < lines.length) put(); left.replaceChildren(); card.solved = true; } };
  // Mixed, but the same every time: every third line, and so on.
  const mixed = [2, 0, 1].flatMap((k) => lines.map((line, i) => ({ line, i })).filter(({ i }) => i % 3 === k));
  for (const { line, i } of mixed) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'btn';
    b.textContent = line;
    b.addEventListener('click', () => {
      if (i !== n) {
        for (const other of left.children) other.classList.toggle('wrong', other === b);
        card.state = 'wrong';
      } else {
        put();
        b.remove();
        for (const other of left.children) other.classList.remove('wrong');
        card.state = '';
        if (n === lines.length) { card.solved = true; card.state = 'right'; }
      }
      onChange();
    });
    left.append(b);
  }
  return card;
}
