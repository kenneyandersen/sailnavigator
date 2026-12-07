// The kursretteskema panel: always visible, in the format used in the teaching material.
// Read from the chart (top) to the compass (bottom).

import { t, getLang } from './i18n.js';

const pad = (n) => `${String(n).padStart(3, '0')}°`;

/** A correction with its side, e.g. "3° V" / "3° W"; East positive. Strøm/afdrift: BB/SB. */
function correction(value, kind) {
  if (value === 0) return '0°';
  const abs = `${Math.abs(value)}°`;
  if (kind === 'var') return `${abs} ${value > 0 ? t('east') : t('west')}`;
  return `${abs} ${value > 0 ? t('sb') : t('bb')}`;
}

export function createSchemaPanel(el) {
  const body = el.querySelector('.schema-rows');
  const toggle = el.querySelector('.schema-toggle');
  let last = '';

  toggle.addEventListener('click', () => {
    el.classList.toggle('collapsed');
    toggle.setAttribute('aria-expanded', String(!el.classList.contains('collapsed')));
  });

  /** s: result of courseSchema(). Rows: [label, value, sign rule, emphasised]. */
  function update(s) {
    const rows = [
      ['beh.K.rv', pad(s.behKrv), t('schemaChart'), true],
      [t('schemaCurrent'), correction(s.current, 'side'), t('schemaSideRule'), false],
      ['sejl.K.rv', pad(s.sejlKrv), '', true],
      [t('schemaLeeway'), correction(s.leeway, 'side'), t('schemaSideRule'), false],
      ['st.K.rv', pad(s.stKrv), '', true],
      ['mv', correction(s.mv, 'var'), `(${t('west').toLowerCase()}+, ${t('east').toLowerCase()}−)`, false],
      ['st.K.mv', pad(s.stKmv), '', true],
      ['dv', correction(s.dv, 'var'), `(${t('west').toLowerCase()}+, ${t('east').toLowerCase()}−)`, false],
      ['st.K.dv', pad(s.stKdv), t('schemaCompass'), true],
    ];
    const key = getLang() + JSON.stringify(rows);
    if (key === last) return;
    last = key;
    body.replaceChildren(...rows.map(([label, value, note, course]) => {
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
