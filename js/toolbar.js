// Toolbar and menu: quick on/off switches as icons in the top bar, and the same switches with text in
// the menu (☰), plus the menu's own buttons. DOM only; the actions come from main.js.

// Small line icons (20 × 20, drawn with the text colour), so no image files are needed.
const PATHS = {
  menu: 'M3 5h14M3 10h14M3 15h14',
  chart: 'M3 5.5l4.5-2 5 2 4.5-2v11l-4.5 2-5-2-4.5 2zM7.5 3.5v11M12.5 5.5v11',
  weather: 'M7 6.2A3.2 3.2 0 0 1 12.6 5M5.5 16h9a3.1 3.1 0 0 0 .3-6.2 4.6 4.6 0 0 0-8.9.6A2.8 2.8 0 0 0 5.5 16zM4.6 4.2l.9.9M7.5 2.5v1.2M2.8 7.2H4',
  sun: 'M10 10m-3.3 0a3.3 3.3 0 1 0 6.6 0a3.3 3.3 0 1 0 -6.6 0M10 2.5v1.8M10 15.7v1.8M2.5 10h1.8M15.7 10h1.8M4.7 4.7l1.3 1.3M14 14l1.3 1.3M4.7 15.3L6 14M14 6l1.3-1.3',
  cloud: 'M5 15.5h9.5a3.2 3.2 0 0 0 .3-6.4A4.8 4.8 0 0 0 5.5 9.6 3 3 0 0 0 5 15.5z',
  overcast: 'M4 12.5h8a2.7 2.7 0 0 0 .3-5.4 4 4 0 0 0-7.8.6A2.4 2.4 0 0 0 4 12.5zM8 16.5h8a2.7 2.7 0 0 0 .4-5.4',
  storm: 'M5 12.5h9.5a3.1 3.1 0 0 0 .3-6.2 4.7 4.7 0 0 0-9.2.6A2.8 2.8 0 0 0 5 12.5zM10.5 12.5l-2 3h3l-2 3',
  weatherMap: 'M10 10m-2.5 0a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0 -5 0M10 10m-6.5 0a6.5 6.5 0 1 0 13 0a6.5 6.5 0 1 0 -13 0',
  markInfo: 'M10 10m-7.5 0a7.5 7.5 0 1 0 15 0a7.5 7.5 0 1 0 -15 0M10 9v5.5M10 5.8v.4',
  night: 'M15.5 12.5A6.5 6.5 0 0 1 7.5 4.5a6.5 6.5 0 1 0 8 8z',
  seeBottom: 'M2 10s3-5.5 8-5.5S18 10 18 10s-3 5.5-8 5.5S2 10 2 10zM10 10m-2.5 0a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0 -5 0',
  current: 'M2.5 8.5c1.8-1.6 3.4 1.6 5.2 0s3.4 1.6 5.2 0M2.5 13c1.8-1.6 3.4 1.6 5.2 0s3.4 1.6 5.2 0M14.5 6l3 4.5-3 4.5',
  wind: 'M2.5 10h14M13.5 7l3 3-3 3M2.5 10l-1.5-2.5M5 10L3.5 7.5M2.5 10L1 12.5M5 10l-1.5 2.5',
  schema: 'M3.5 3.5h13v13h-13zM3.5 8h13M3.5 12.5h13M9 3.5v13',
  sound: 'M3 8h3l4-3.5v11L6 12H3zM13 7.5a3.5 3.5 0 0 1 0 5M15.3 5.3a6.5 6.5 0 0 1 0 9.4',
  soundOff: 'M3 8h3l4-3.5v11L6 12H3zM13 8l4 4M17 8l-4 4',
  fullscreen: 'M3 7.5V3h4.5M12.5 3H17v4.5M17 12.5V17h-4.5M7.5 17H3v-4.5',
  help: 'M10 10m-7.5 0a7.5 7.5 0 1 0 15 0a7.5 7.5 0 1 0 -15 0M7.8 7.8a2.3 2.3 0 1 1 3.2 2.1c-.7.3-1 .8-1 1.5v.6M10 14.3v.4',
  settings: 'M10 10m-2.8 0a2.8 2.8 0 1 0 5.6 0a2.8 2.8 0 1 0 -5.6 0M10 2.5v2.5M10 15v2.5M2.5 10H5M15 10h2.5M4.7 4.7l1.8 1.8M13.5 13.5l1.8 1.8M4.7 15.3l1.8-1.8M13.5 6.5l1.8-1.8',
  lang: 'M10 10m-7.5 0a7.5 7.5 0 1 0 15 0a7.5 7.5 0 1 0 -15 0M2.5 10h15M10 2.5c-2.5 2.2-2.5 12.8 0 15M10 2.5c2.5 2.2 2.5 12.8 0 15',
  link: 'M8.5 11.5a3 3 0 0 0 4.2 0l2.6-2.6a3 3 0 0 0-4.2-4.2l-1 1M11.5 8.5a3 3 0 0 0-4.2 0L4.7 11.1a3 3 0 0 0 4.2 4.2l1-1',
  close: 'M5 5l10 10M15 5L5 15',
  back: 'M12.5 4.5L7 10l5.5 5.5',
  home: 'M3 9.5L10 3.5l7 6M5 8.2V16.5h10V8.2M8.5 16.5v-4.5h3v4.5',
  restart: 'M4 10a6 6 0 1 0 2-4.5M6.2 2.5v3.2h3.2',
  calc: 'M5 2.5h10v15H5zM7.5 5.5h5M7.5 9.5h.01M10 9.5h.01M12.5 9.5h.01M7.5 12.2h.01M10 12.2h.01M12.5 12.2h.01M7.5 14.9h.01M10 14.9h.01M12.5 14.9h.01',
  play: 'M6.5 4.5v11l9-5.5z',
  lessons: 'M10 5.5C8 4 5 3.8 2.5 4.3v11c2.5-.5 5.5-.3 7.5 1.2 2-1.5 5-1.7 7.5-1.2v-11C15 3.8 12 4 10 5.5zM10 5.5v11',
  tasks: 'M5 17.5V3M5 3.8c3-1.5 5 1.5 9.5 0v7.4c-4.5 1.5-6.5-1.5-9.5 0',
  sail: 'M10.5 2.5v11M10.5 3.5c3 2.5 4.5 5.5 4.8 9h-4.8M8.5 5.5L4.5 12.5h4M2.5 14.5h15l-2 3h-11z',
};

export function icon(name) {
  return `<svg class="icon" viewBox="0 0 20 20" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="${PATHS[name] || ''}"/></svg>`;
}

/**
 * items: [{ id, icon, label: () => text, isOn?: () => bool (a switch), onClick, visible?: () => bool,
 * phone?: true (also in the top bar on a phone), menuOnly?: true (not in the top bar),
 * iconOff?: the icon while the switch is off }].
 * bar: element for the icon buttons; list: element in the menu for the rows with text.
 */
export function createToolbar(bar, list, items) {
  const buttons = items.map((item) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = `icon-btn${item.phone ? ' phone' : ''}`;
    b.innerHTML = icon(item.icon);
    b.addEventListener('click', () => { item.onClick(); refresh(); });
    if (!item.menuOnly) bar.append(b);
    const row = document.createElement('button');
    row.type = 'button';
    row.className = 'menu-row';
    row.innerHTML = `${icon(item.icon)}<span class="menu-label"></span><span class="menu-state"></span>`;
    row.addEventListener('click', () => { item.onClick(); refresh(); });
    list.append(row);
    return { item, b, row };
  });
  function refresh() {
    for (const { item, b, row } of buttons) {
      const label = item.label();
      const shown = !item.visible || item.visible();
      b.classList.toggle('hidden', !shown);
      row.classList.toggle('hidden', !shown);
      b.title = label;
      b.setAttribute('aria-label', label);
      row.querySelector('.menu-label').textContent = label;
      if (item.isOn) {
        const on = item.isOn();
        if (item.iconOff) for (const el of [b, row]) el.querySelector('.icon').outerHTML = icon(on ? item.icon : item.iconOff);
        b.classList.toggle('on', on);
        b.setAttribute('aria-pressed', String(on));
        row.classList.toggle('on', on);
        row.setAttribute('aria-pressed', String(on));
      }
    }
  }
  refresh();
  return { refresh };
}
