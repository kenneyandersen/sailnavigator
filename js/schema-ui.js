// The kursretteskema panel, in the format used in the teaching material.
// Two directions:
//   'chartToCompass': from the chart (top) to the compass (bottom), signs v+ ø− and BB− SB+
//   'compassToChart': from the compass (top) to the chart (bottom), signs reversed: v− ø+ and BB+ SB−
// The numbers are the same; only the order and the sign rules change.

import { t, getLang } from './i18n.js';

const pad = (n) => `${String(n).padStart(3, '0')}°`;

/** A correction with its side, e.g. "3° V" / "3° W"; East positive. Strøm/afdrift: BB/SB. */
function correction(value, kind) {
  if (value === 0) return '0°';
  const abs = `${Math.abs(value)}°`;
  if (kind === 'var') return `${abs} ${value > 0 ? t('east') : t('west')}`;
  return `${abs} ${value > 0 ? t('bb') : t('sb')}`; // the side it comes in from, not the side it sets the boat to
}

/**
 * el: the panel. onFlip(): called when the ⇅ button is pressed (the caller stores the direction).
 */
export function createSchemaPanel(el, { onFlip } = {}) {
  const body = el.querySelector('.schema-rows');
  const toggle = el.querySelector('.schema-toggle');
  const flip = el.querySelector('.schema-flip');
  let last = '';

  toggle.addEventListener('click', () => {
    el.classList.toggle('collapsed');
    toggle.setAttribute('aria-expanded', String(!el.classList.contains('collapsed')));
  });
  flip.addEventListener('click', () => onFlip && onFlip());
  if (window.matchMedia('(max-width: 600px), (max-height: 500px)').matches) toggle.click(); // folded up on a phone, where it covers the view

  /** s: result of courseSchema(). direction: 'chartToCompass' or 'compassToChart'. */
  function update(s, direction = 'chartToCompass') {
    const down = direction !== 'compassToChart';
    const w = t('west').toLowerCase();
    const e = t('east').toLowerCase();
    const varRule = down ? `(${w}+, ${e}−)` : `(${w}−, ${e}+)`;
    const sideRule = t(down ? 'schemaSideRule' : 'schemaSideRuleRev');
    // Rows: [note, label, value, is a course line]
    let rows = [
      [t('schemaChart'), 'beh.K.rv', pad(s.behKrv), true],
      [sideRule, t('schemaCurrent'), correction(s.current, 'side'), false],
      ['', 'sejl.K.rv', pad(s.sejlKrv), true],
      [sideRule, t('schemaLeeway'), correction(s.leeway, 'side'), false],
      ['', 'st.K.rv', pad(s.stKrv), true],
      [varRule, 'mv', correction(s.mv, 'var'), false],
      ['', 'st.K.mv', pad(s.stKmv), true],
      [varRule, 'dv', correction(s.dv, 'var'), false],
      [t('schemaCompass'), 'st.K.dv', pad(s.stKdv), true],
    ];
    if (!down) rows = rows.reverse();
    const key = getLang() + direction + JSON.stringify(rows);
    if (key === last) return;
    last = key;
    flip.title = t(down ? 'schemaToReverse' : 'schemaToForward');
    flip.setAttribute('aria-label', flip.title);
    body.replaceChildren(...rows.map(([note, label, value, course]) => {
      const tr = document.createElement('tr');
      if (course) tr.className = 'course';
      for (const text of [note, label, value]) {
        const td = document.createElement('td');
        td.textContent = text;
        tr.append(td);
      }
      return tr;
    }));
  }

  return { update };
}
