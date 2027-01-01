// The kursretteskema on a lesson card: filled in to look at, or for the student to fill in. DOM only; the
// numbers come from schemaRows in js/nav.js.

import { t } from './i18n.js';
import { norm360, schemaRows } from './nav.js';

const pad = (n) => String(n).padStart(3, '0');
const TRIES = 3; // after so many wrong tries the answer can be seen

/**
 * def: { up, start, mv, current, leeway, ask } (see js/lessons.js). ask: true for the student to fill it in.
 * Returns { el, solved, tries, check() => a reply to show, reveal() }.
 */
export function createSchemaCard(def) {
  const rows = schemaRows(def);
  const el = document.createElement('table');
  el.className = 'fill';
  // The keys belong to the fields, not to the game.
  for (const type of ['keydown', 'keyup']) el.addEventListener(type, (e) => e.stopPropagation());
  const down = !def.up;
  const sidesOf = (kind) => (kind === 'var' ? [[1, t('east')], [-1, t('west')]] : [[-1, t('bb')], [1, t('sb')]]);
  const nameOf = (r) => (r.id === 'current' ? t('schemaCurrent') : r.id === 'leeway' ? t('schemaLeeway') : r.label);
  const ruleOf = (kind) => (kind === 'side' ? t(down ? 'schemaSideRule' : 'schemaSideRuleRev') : t(down ? 'fill.varRule' : 'fill.varRuleRev'));
  const cells = rows.map((r, i) => {
    const tr = document.createElement('tr');
    if (r.kind === 'course') tr.className = 'course';
    const [name, rule, value] = [0, 1, 2].map(() => tr.appendChild(document.createElement('td')));
    name.textContent = nameOf(r);
    rule.textContent = r.kind === 'course' ? (i === 0 || i === rows.length - 1 ? t((i === 0) === down ? 'schemaChart' : 'schemaCompass') : '') : ruleOf(r.kind);
    el.append(tr);
    const cell = { row: r, tr, input: null, side: 0, asked: !!def.ask && i > 0 };
    const write = () => {
      if (r.kind === 'course') { value.textContent = `${pad(r.value)}°`; return; }
      value.textContent = r.value ? `${Math.abs(r.value)}° ${sidesOf(r.kind).find(([s]) => s === Math.sign(r.value))[1]}` : '0°';
    };
    if (!cell.asked) { write(); return cell; }
    const input = document.createElement('input');
    Object.assign(input, { type: 'text', inputMode: 'numeric', maxLength: 3, autocomplete: 'off' });
    input.setAttribute('aria-label', name.textContent);
    input.addEventListener('input', () => { input.value = input.value.replace(/\D/g, ''); tr.classList.remove('right', 'wrong'); });
    cell.input = input;
    value.append(input, '°');
    if (r.kind !== 'course') {
      const buttons = sidesOf(r.kind).map(([s, word]) => {
        const b = document.createElement('button');
        Object.assign(b, { type: 'button', textContent: word, className: 'fill-side' });
        b.setAttribute('aria-pressed', 'false');
        b.addEventListener('click', () => {
          cell.side = s;
          for (const other of buttons) other.setAttribute('aria-pressed', String(other === b));
          tr.classList.remove('right', 'wrong');
        });
        return b;
      });
      value.append(...buttons);
    }
    cell.write = write;
    return cell;
  });
  // Each course says how it is found from the lines above it, with the student's own numbers: "270° − 4° =".
  const courseAt = (i) => (cells[i].input ? (cells[i].input.value === '' ? null : Number(cells[i].input.value)) : rows[i].value);
  const showSums = () => cells.forEach((c, i) => {
    if (!c.asked || c.row.kind !== 'course') return;
    const [from, step] = [courseAt(i - 2), cells[i - 1]];
    const n = step.input ? (step.input.value === '' ? null : Number(step.input.value)) : Math.abs(step.row.value);
    const side = step.input ? step.side : Math.sign(step.row.value);
    const ready = from !== null && n !== null && (side || n === 0);
    const plus = (step.row.kind === 'side') === down ? side > 0 : side < 0;
    const rule = c.tr.children[1];
    c.note ??= rule.textContent;
    rule.textContent = ready ? `${pad(from)}° ${plus ? '+' : '−'} ${n}° =` : c.note;
    rule.classList.toggle('sum', ready);
  });
  el.addEventListener('input', showSums);
  el.addEventListener('click', showSums);
  showSums();
  // Enter goes to the next field, and presses "Tjek" from the last one.
  const inputs = cells.filter((c) => c.input).map((c) => c.input);
  inputs.forEach((input, i) => input.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter') return;
    e.preventDefault();
    if (inputs[i + 1]) inputs[i + 1].focus();
    else el.dispatchEvent(new CustomEvent('done'));
  }));

  const card = {
    el,
    solved: !def.ask,
    tries: 0,
    /** Marks the lines, and tells about the first one that is wrong. */
    check() {
      let reply = '';
      cells.forEach((c, i) => {
        if (!c.asked) return;
        c.tr.classList.remove('right', 'wrong');
        if (reply) return; // the lines after the first mistake follow from it
        const { row } = c;
        const label = nameOf(row);
        const given = c.input.value === '' ? null : Number(c.input.value);
        const course = row.kind === 'course';
        if (given !== null && (course ? norm360(given) === row.value : given === Math.abs(row.value) && c.side === Math.sign(row.value))) { c.tr.classList.add('right'); return; }
        c.tr.classList.add('wrong');
        if (given === null || (!course && !c.side)) { reply = t(given === null ? 'fill.empty' : 'fill.pickSide', { label }); return; }
        if (course) {
          const [before, step] = [rows[i - 2], rows[i - 1]];
          // The same number the other way: the sign was turned round.
          const turned = norm360(2 * before.value - row.value);
          reply = norm360(given) === turned ? t('fill.sign', { label, rule: `${nameOf(step)} ${ruleOf(step.kind)}` }) : t('fill.sum', { label, from: before.label, step: nameOf(step) });
        } else if (row.id === 'dv') reply = t('fill.table', { course: pad(rows[i - 1].value), column: down ? 'mv' : 'dv' });
        else if (row.kind === 'side' && given === Math.abs(row.value)) reply = t('fill.side', { label });
        else reply = t('fill.given', { label });
      });
      if (reply) card.tries++;
      else card.reveal();
      return reply;
    },
    /** Shows the whole schema filled in. */
    reveal() {
      card.solved = true;
      for (const c of cells) {
        if (!c.asked) continue;
        c.write();
        c.tr.classList.remove('wrong');
        c.tr.classList.add('right');
      }
    },
    get canShow() { return card.tries >= TRIES; },
  };
  return card;
}
