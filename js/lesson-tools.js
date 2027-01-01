// What a student has at hand when reckoning in a lesson: the whole deviation table, the signs, the formulas for fart,
// tid and distance, and a small calculator; and on the way also the schema filled in, the numbers found and the last
// card. Shown beside the sum on a card, and in the window the help button opens. DOM only.

import { t, formatNumber } from './i18n.js';
import { DEVIATION_TABLE } from './nav.js';
import { createSchemaCard } from './lesson-schema.js';

const node = (tag, className, text) => {
  const e = document.createElement(tag);
  if (className) e.className = className;
  if (text !== undefined) e.textContent = text;
  return e;
};
const pad = (n) => String(n).padStart(3, '0');
/** What the student has unfolded (true) or folded up (false) stays so on the next card. */
const unfolded = {};
const small = () => window.matchMedia('(max-width: 700px)').matches;

/** A sum typed or keyed in ("0,2×60÷1,4") => its value, or null while it is not a whole sum. */
export function reckon(text) {
  const s = text.replace(/\s/g, '').replace(/,/g, '.').replace(/[×x]/g, '*').replace(/[÷:]/g, '/').replace(/−/g, '-');
  const tokens = s.match(/\d+\.?\d*|\.\d+|[-+*/]/g) || [];
  if (!tokens.length || tokens.join('') !== s) return null;
  let i = 0;
  const factor = () => {
    if (tokens[i] === '-') { i++; return -factor(); }
    const n = Number(tokens[i++]);
    return Number.isFinite(n) ? n : NaN;
  };
  const term = () => {
    let v = factor();
    while (tokens[i] === '*' || tokens[i] === '/') v = tokens[i++] === '*' ? v * factor() : v / factor();
    return v;
  };
  let v = term();
  while (tokens[i] === '+' || tokens[i] === '-') v = tokens[i++] === '+' ? v + term() : v - term();
  return i === tokens.length && Number.isFinite(v) ? v : null;
}

/** The deviation table in two columns, so all of it can be seen at once. A line is marked by pressing it. */
function deviationTable() {
  const el = node('div', 'dev-table');
  const half = Math.ceil(DEVIATION_TABLE.length / 2);
  let marked = null;
  for (const lines of [DEVIATION_TABLE.slice(0, half), DEVIATION_TABLE.slice(half)]) {
    const table = node('table');
    const head = table.createTHead().insertRow();
    for (const word of ['Kurs dv', 'dv', 'Kurs mv']) head.append(node('th', '', word));
    const body = table.createTBody();
    for (const [dv, d, mv] of lines) {
      const tr = body.insertRow();
      for (const word of [pad(dv), d ? `${Math.abs(d)}° ${t(d > 0 ? 'east' : 'west')}` : '0°', pad(mv)]) tr.append(node('td', '', word));
      tr.addEventListener('click', () => {
        marked?.classList.remove('marked');
        marked = marked === tr ? null : tr;
        marked?.classList.add('marked');
      });
    }
    el.append(table);
  }
  return [el, node('p', 'tool-note', t('tools.devNote'))];
}

/** Add or subtract? up: the way the schema at hand goes (undefined: none). */
function signTable(sides, up) {
  const table = node('table', 'sign-table');
  const head = table.createTHead().insertRow();
  for (const word of ['', t('east'), t('west'), ...(sides ? [t('bb'), t('sb')] : [])]) head.append(node('th', '', word));
  const body = table.createTBody();
  for (const back of [false, true]) {
    const tr = body.insertRow();
    tr.classList.toggle('now', up === back);
    tr.append(node('td', '', t(back ? 'tools.up' : 'tools.down')));
    for (const plus of [back, !back, ...(sides ? [back, !back] : [])]) {
      const td = node('td', plus ? 'plus' : 'minus', plus ? '+' : '−');
      td.title = t(plus ? 'tools.add' : 'tools.subtract');
      tr.append(td);
    }
  }
  return [table, node('p', 'tool-note', t(sides ? 'tools.signNoteSides' : 'tools.signNote'))];
}

/** The triangle: press the one to be found, and its formula is marked. */
function formulas() {
  const [d, f, h] = t('ftd.letters').split('|');
  const words = t('ftd.words').split('|');
  const el = node('div', 'ftd');
  const triangle = node('div', 'ftd-triangle');
  const list = node('ul', 'ftd-list');
  const lines = [`${d} = ${f} × ${h}`, `${f} = ${d} ÷ ${h}`, `${h} = ${d} ÷ ${f}`].map((formula, i) => {
    const li = node('li');
    li.append(node('b', '', formula), node('span', '', words[i]));
    return li;
  });
  list.append(...lines);
  const buttons = [d, f, h].map((letter, i) => {
    const b = node('button', `ftd-${i}`, letter);
    b.type = 'button';
    b.setAttribute('aria-label', words[i]);
    b.setAttribute('aria-pressed', 'false');
    b.addEventListener('click', () => {
      const on = b.getAttribute('aria-pressed') !== 'true';
      buttons.forEach((other, j) => { other.setAttribute('aria-pressed', String(on && i === j)); lines[j].classList.toggle('on', on && i === j); });
    });
    return b;
  });
  triangle.append(...buttons);
  el.append(triangle, list);
  return [el, node('p', 'tool-note', t('tools.ftdNote')), node('p', 'tool-note', t('tools.minutes'))];
}

/** onUse(text): puts the result in the answer field; without it there is no button for that. */
function calculator(onUse) {
  const el = node('div', 'calc');
  const row = node('div', 'calc-row');
  const input = node('input');
  Object.assign(input, { type: 'text', autocomplete: 'off', inputMode: window.matchMedia('(pointer: coarse)').matches ? 'none' : 'text' });
  input.setAttribute('aria-label', t('tools.calc'));
  const result = node('output');
  const use = node('button', 'btn', t('tools.use'));
  use.type = 'button';
  const shown = () => { const v = reckon(input.value); return v === null ? '' : String(Number(v.toFixed(3))); };
  const update = () => {
    const v = shown();
    result.textContent = v ? `= ${formatNumber(Number(v), (v.split('.')[1] || '').length)}` : '=';
    use.disabled = !v;
  };
  use.addEventListener('click', () => onUse(result.textContent.slice(2)));
  input.addEventListener('input', update);
  const keys = node('div', 'calc-keys');
  const comma = formatNumber(0.5, 1)[1];
  for (const key of ['7', '8', '9', '÷', '4', '5', '6', '×', '1', '2', '3', '−', '0', comma, '⌫', '+']) {
    const b = node('button', /\d/.test(key) || key === comma ? '' : 'op', key);
    b.type = 'button';
    if (key === '⌫') b.setAttribute('aria-label', t('tools.delete'));
    b.addEventListener('click', () => { input.value = key === '⌫' ? input.value.slice(0, -1) : input.value + key; update(); });
    keys.append(b);
  }
  row.append(input, result);
  el.append(row, keys);
  if (onUse) el.append(use);
  update();
  return [el];
}

/**
 * kinds: of 'mine', 'schema', 'last', 'dev', 'signs', 'sides' (the signs with BB and SB as well), 'ftd' and 'calc', in the order to show them.
 * has: { schema: the definition of the schema filled in, up: the way the schema on the card goes, mine: [[what, number]],
 * last: { title, text: [] }, onUse }. What there is nothing to show for is left out.
 */
export function createTools(kinds, has = {}) {
  const el = node('div', 'tools');
  const make = {
    mine: () => has.mine?.length && [node('ul', 'mine-list')].map((ul) => {
      ul.append(...has.mine.map(([what, number]) => { const li = node('li'); li.append(node('span', '', what), node('b', '', number)); return li; }));
      return ul;
    }),
    schema: () => has.schema && [createSchemaCard({ ...has.schema, ask: false }).el],
    last: () => has.last && has.last.text.map((line) => node('p', '', line)),
    dev: deviationTable,
    signs: () => signTable(false, has.up),
    sides: () => signTable(true, has.up),
    ftd: formulas,
    calc: () => calculator(has.onUse),
  };
  for (const kind of kinds) {
    const parts = make[kind]();
    if (!parts) continue;
    const box = node('details', `tool tool-${kind}`);
    const head = node('summary', '', kind === 'last' ? t('tools.last', { title: has.last.title }) : t(`tools.${kind === 'sides' ? 'signs' : kind}`));
    // On a phone only what is short stands open; on a larger screen there is room for it all.
    box.open = unfolded[kind] ?? (small() ? ['mine', 'schema', 'ftd'].includes(kind) : true);
    head.addEventListener('click', () => { unfolded[kind] = !box.open; });
    box.addEventListener('toggle', () => { if (box.open && unfolded[kind] && small()) box.scrollIntoView({ block: 'nearest' }); });
    box.append(head, ...parts);
    el.append(box);
  }
  return el;
}
