// Danish first, English as an option. All visible text lives here.

const STRINGS = {
  da: {
    title: 'Sail Navigator',
    help: 'Hjælp',
    switchLang: 'English',
    stw: 'Sejlet fart',
    sog: 'Beholden fart',
    log: 'Log',
    depth: 'Dybde',
    compassLabel: 'Styrekompas (rv)',
    throttle: 'Gas',
    rudder: 'Ror',
    ahead: 'Frem',
    astern: 'Bak',
    aground: 'Grundstødning! Bak fri.',
    edge: 'Kanten af kortet. Drej om.',
    unitKn: 'kn',
    unitNm: 'sm',
    unitM: 'm',
    helpTitle: 'Sådan sejler du',
    helpLines: [
      '↑ / W: mere gas frem',
      '↓ / S: mindre gas, og bak',
      '← → / A D: ror (slip for midtskibs)',
      'Mellemrum: gas i neutral',
      'Musehjul: zoom',
      'Mobil og tablet: brug skyderne for gas og ror',
      'Går du på grund, stopper båden. Bak fri.',
    ],
    helpNote: 'Version 1: kompasset viser retvisende kurs. Misvisning, deviation og kursretteskema kommer i version 3.',
    close: 'Luk',
    cardinals: ['N', 'Ø', 'S', 'V'],
  },
  en: {
    title: 'Sail Navigator',
    help: 'Help',
    switchLang: 'Dansk',
    stw: 'Speed through water',
    sog: 'Speed over ground',
    log: 'Log',
    depth: 'Depth',
    compassLabel: 'Steering compass (true)',
    throttle: 'Throttle',
    rudder: 'Rudder',
    ahead: 'Ahead',
    astern: 'Astern',
    aground: 'Aground! Reverse to get free.',
    edge: 'Edge of the map. Turn around.',
    unitKn: 'kn',
    unitNm: 'NM',
    unitM: 'm',
    helpTitle: 'How to steer',
    helpLines: [
      '↑ / W: more throttle ahead',
      '↓ / S: less throttle, then astern',
      '← → / A D: rudder (release to centre)',
      'Space: throttle to neutral',
      'Mouse wheel: zoom',
      'Phone and tablet: use the sliders for throttle and rudder',
      'If you run aground, the boat stops. Reverse to get free.',
    ],
    helpNote: 'Version 1: the compass shows true heading. Variation, deviation and the course correction table come in version 3.',
    close: 'Close',
    cardinals: ['N', 'E', 'S', 'W'],
  },
};

const STORAGE_KEY = 'sailnavigator.lang';
let lang = 'da';
const listeners = [];

function readStored() {
  try { return localStorage.getItem(STORAGE_KEY); } catch { return null; }
}
function writeStored(value) {
  try { localStorage.setItem(STORAGE_KEY, value); } catch { /* storage unavailable */ }
}

/** Picks the language: URL (?lang=en), then the last choice, else Danish. */
export function initI18n(urlLang) {
  const wanted = urlLang || readStored() || 'da';
  lang = STRINGS[wanted] ? wanted : 'da';
  applyI18n();
}

export function getLang() {
  return lang;
}

export function t(key) {
  const value = STRINGS[lang][key];
  return value !== undefined ? value : STRINGS.da[key] ?? key;
}

export function setLang(next) {
  if (!STRINGS[next] || next === lang) return;
  lang = next;
  writeStored(next);
  applyI18n();
  listeners.forEach((fn) => fn(lang));
}

export function toggleLang() {
  setLang(lang === 'da' ? 'en' : 'da');
}

export function onLangChange(fn) {
  listeners.push(fn);
}

/** Fills every element that has data-i18n="key" with the text for the current language. */
export function applyI18n(root = document) {
  document.documentElement.lang = lang;
  document.title = t('title');
  root.querySelectorAll('[data-i18n]').forEach((el) => {
    el.textContent = t(el.dataset.i18n);
  });
  // Lists: data-i18n-list="key" where the text is an array of lines.
  root.querySelectorAll('[data-i18n-list]').forEach((el) => {
    el.replaceChildren(...t(el.dataset.i18nList).map((line) => {
      const li = document.createElement('li');
      li.textContent = line;
      return li;
    }));
  });
}
