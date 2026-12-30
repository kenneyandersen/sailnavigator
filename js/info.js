// Information about marks, beacons and landmarks (mærkeinfo), shown in a small panel.

import { t, formatNumber } from './i18n.js';
import { lightsFor, lightRange } from './lights.js';

const ON_LINE = 3; // m from a båkelinje that counts as "over et"
const bearingText = (deg) => `${formatNumber(deg, 1).padStart(5, '0')}°`;

function compassDir(x, z) {
  // x east, z south -> bearing clockwise from north, as one of eight directions
  const deg = ((Math.atan2(x, -z) * 180) / Math.PI + 360) % 360;
  return t('dirs')[Math.round(deg / 45) % 8];
}

/** Title, subtitle and lines, with the fyrkarakter added for lit objects. */
export function describe(item) {
  const d = describeBase(item);
  const lights = item.kind === 'leading' || item.kind === 'encounter' || item.kind === 'ship' ? [] : lightsFor(item);
  if (lights.length) d.lines = [...d.lines, t('lightLine', { light: `${lights.join(' / ')} ${lightRange(item)}M` }), t('lightRangeLine', { nm: lightRange(item) })];
  return d;
}

function describeBase(item) {
  if (item.kind === 'bridge') {
    const s = item.signal();
    const now = s.count === 1 ? t('bridge.closedNow') : t(s.flashing ? 'bridge.preparingNow' : 'bridge.openNow', { from: t(`bridge.from.${item.from}`) });
    return {
      title: item.name,
      subtitle: t('bridge.subtitle', { m: item.clearance }),
      lines: [now, ...t('bridge.lines')],
    };
  }
  if (item.kind === 'ship') {
    return {
      title: item.name,
      subtitle: t(`ship.${item.type}`),
      lines: [t('shipLength', { m: item.length }), t(`shipLights.${item.lights}`)],
    };
  }
  if (item.kind === 'encounter') {
    const e = item.encounter;
    const secs = Math.max(0, Math.round(e.cpa.time));
    return {
      title: t('colregs.title'),
      subtitle: `${e.ship.name} · ${t(`ship.${e.ship.type}`)}`,
      lines: [
        t(`colregs.${e.situation}`),
        t(`colregs.role.${e.role}`),
        t('colregs.cpa', { m: Math.round(e.cpa.distance / 10) * 10, min: Math.floor(secs / 60), s: String(secs % 60).padStart(2, '0') }),
      ],
    };
  }
  if (item.kind === 'sector') {
    return { title: t('sector.title'), subtitle: item.name, lines: [...t('sector.lines'), t('leading.bearing', { bearing: bearingText(item.bearing) })] };
  }
  if (item.kind === 'landmark' && item.type.startsWith('molelight')) {
    return { title: item.name, subtitle: `${t(`landmark.${item.type}`)} · ${item.light}`, lines: [t(item.type), t(item.canal ? 'canalSpeed' : 'harbourSpeed', { kn: item.speedKn })] };
  }
  if (item.kind === 'landmark') {
    return { title: item.name, subtitle: t(`landmark.${item.type}`), lines: [t('landmarkLine')] };
  }
  if (item.kind === 'beacon') {
    const role = t(`beacon.${item.role}`).toLowerCase();
    const litLine = t(item.line.lit === false ? 'beaconUnlit' : 'beaconLit');
    if (item.type === 'cable') {
      return { title: `${t('cable.title')} (${role})`, subtitle: item.name, lines: [...t('cable.lines'), litLine] };
    }
    if (item.type === 'firing') {
      return {
        title: `${t('firing.title')} (${role})`,
        subtitle: item.name,
        lines: [...t('firing.lines'), t(`firing.${item.line.side}`), litLine],
      };
    }
    if (item.light) {
      return {
        title: t(`leadingLight.${item.role}`),
        subtitle: `${item.name} ${item.number} · ${item.light}`,
        lines: [...t('leadingLight.lines'), t('leading.bearing', { bearing: bearingText(item.line.bearing) })],
      };
    }
    return {
      title: t(`beacon.${item.role}`),
      subtitle: `${item.name} ${item.number}`,
      lines: [...t('beacon.leading.lines'), t('leading.bearing', { bearing: bearingText(item.line.bearing) }), litLine],
    };
  }
  if (item.kind === 'leading') {
    // item: { kind: 'leading', line, cross } where cross > 0 is right of the line looking at the beacons
    const m = Math.round(Math.abs(item.cross));
    const status = Math.abs(item.cross) < ON_LINE
      ? t('leading.onLine')
      : t(item.cross > 0 ? 'leading.right' : 'leading.left', { m });
    return {
      title: t('leading.title'),
      subtitle: `${item.line.name} ${item.line.number}`,
      lines: [status, t('leading.bearing', { bearing: bearingText(item.line.bearing) })],
    };
  }
  const key = item.kind === 'cardinal' ? `mark.${item.quadrant}` : `mark.${item.type}`;
  const lines = [...t(`${key}.lines`)];
  if (item.size === 'small') lines.push(t('markSmall'));
  if (item.lit === false) lines.push(t('markUnlit'));
  if (item.buoyage) lines.push(t('buoyageDir', { dir: compassDir(item.buoyage.x, item.buoyage.z) }));
  const name = item.number ? `${item.name} ${item.number}` : item.name;
  return { title: t(`${key}.title`), subtitle: name, lines };
}

/** The info item for an encounter (vigeregler), keyed so the panel only redraws when the text changes. */
export function encounterItem(e) {
  return { kind: 'encounter', encounter: e, key: `enc:${e.ship.id}:${e.situation}:${Math.round(e.cpa.time / 5)}:${Math.round(e.cpa.distance / 10)}` };
}

/** The status item for a båkelinje, with a key that only changes when the shown text would. */
export function leadingItem(line, cross) {
  const side = Math.abs(cross) < ON_LINE ? 'on' : cross > 0 ? 'right' : 'left';
  return { kind: 'leading', line, cross, key: `${line.id}:${side}:${Math.round(Math.abs(cross))}` };
}

/** Short label for messages, e.g. "Kalvegrund (nordkardinal)". */
export function shortName(item) {
  const d = describe(item);
  return `${d.subtitle} (${d.title.toLowerCase()})`;
}

/**
 * The panel. pin(item) shows a clicked item for a while; follow(item) is called every frame with
 * what is nearby and only redraws when the item's key (or id) changes.
 */
export function createInfoPanel(el) {
  const title = el.querySelector('.info-title');
  const subtitle = el.querySelector('.info-subtitle');
  const list = el.querySelector('.info-lines');
  const closeBtn = el.querySelector('.info-close');
  let current = null;
  let currentKey = null;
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

  function clear() {
    current = null;
    currentKey = null;
    pinnedUntil = 0;
    render();
  }
  closeBtn.addEventListener('click', clear);

  return {
    /** A clicked item: shown for 8 seconds or until closed. */
    pin(item, now) {
      current = item;
      currentKey = null;
      pinnedUntil = now + 8000;
      render();
    },
    follow(item, now) {
      if (now < pinnedUntil) return;
      const key = item ? item.key ?? item.id : null;
      if (key !== currentKey) {
        current = item;
        currentKey = key;
        render();
      }
    },
    clear,
    refresh: render,
  };
}
