// Information about marks and landmarks (mærkeinfo), shown in a small panel.

import { t } from './i18n.js';

function compassDir(x, z) {
  // x east, z south -> bearing clockwise from north, as one of eight directions
  const deg = ((Math.atan2(x, -z) * 180) / Math.PI + 360) % 360;
  return t('dirs')[Math.round(deg / 45) % 8];
}

/** Title, subtitle and lines for a mark or landmark in the current language. */
export function describe(item) {
  if (item.kind === 'landmark') {
    return { title: item.name, subtitle: t(`landmark.${item.type}`), lines: [t('landmarkLine')] };
  }
  const key = item.kind === 'cardinal' ? `mark.${item.quadrant}` : `mark.${item.type}`;
  const lines = [...t(`${key}.lines`)];
  if (item.buoyage) lines.push(t('buoyageDir', { dir: compassDir(item.buoyage.x, item.buoyage.z) }));
  const name = item.number ? `${item.name} ${item.number}` : item.name;
  return { title: t(`${key}.title`), subtitle: name, lines };
}

/** Short label for messages, e.g. "Kalvegrund (Nordkardinal)". */
export function shortName(item) {
  const d = describe(item);
  return `${d.subtitle} (${d.title.toLowerCase()})`;
}

/**
 * The panel. show(item, pinned) shows info; a pinned item (clicked) stays for a while,
 * otherwise the panel follows the nearest mark.
 */
export function createInfoPanel(el) {
  const title = el.querySelector('.info-title');
  const subtitle = el.querySelector('.info-subtitle');
  const list = el.querySelector('.info-lines');
  const closeBtn = el.querySelector('.info-close');
  let current = null;
  let pinnedUntil = 0;

  function render() {
    if (!current) {
      el.classList.add('hidden');
      return;
    }
    const d = describe(current);
    title.textContent = d.title;
    subtitle.textContent = d.subtitle;
    list.replaceChildren(...d.lines.map((line) => {
      const li = document.createElement('li');
      li.textContent = line;
      return li;
    }));
    el.classList.remove('hidden');
  }

  closeBtn.addEventListener('click', () => {
    current = null;
    pinnedUntil = 0;
    render();
  });

  return {
    /** A clicked item: shown for 8 seconds or until closed. */
    pin(item, now) {
      current = item;
      pinnedUntil = now + 8000;
      render();
    },
    /** Called every frame with the nearest mark (or null). */
    follow(item, now) {
      if (now < pinnedUntil) return;
      if (item !== current) {
        current = item;
        render();
      }
    },
    clear() {
      current = null;
      pinnedUntil = 0;
      render();
    },
    refresh: render,
  };
}
