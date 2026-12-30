// Diagnostics for development, loaded only with ?debug=1 (never shown to students).
// window.sn answers what the state of the game is and controls it during tests; tools/probe.mjs calls
// it from outside the browser. It also adds comments on the chart ("Kommentér her"), so the teacher
// can point at a spot that needs changing. Comments are kept in this browser (localStorage).
//
// In the browser console: sn.help()

import { cpa, KNOT } from './colregs.js';
import { projectPoint } from './chart.js';
import { t, onLangChange } from './i18n.js';

const NOTES_KEY = 'sailnavigator.notes';
const COLOUR = '#7c3aed';
const LOG_MAX = 200;

const round = (v, d = 1) => (Number.isFinite(v) ? Number(v.toFixed(d)) : null);
const bearingTo = (dx, dz) => ((Math.atan2(dx, -dz) * 180) / Math.PI + 360) % 360;
const signed = (deg) => ((deg + 540) % 360) - 180;

function distToLine(x, z, points) {
  let best = Infinity;
  for (let i = 0; i < points.length; i++) {
    const [ax, az] = points[i];
    const [bx, bz] = points[Math.min(i + 1, points.length - 1)];
    const len2 = (bx - ax) ** 2 + (bz - az) ** 2;
    const k = len2 ? Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / len2)) : 0;
    best = Math.min(best, Math.hypot(x - ax - k * (bx - ax), z - az - k * (bz - az)));
  }
  return best;
}

/** game: getters and actions from main.js (see the call there). */
export function createDebug(game) {
  const { boat, traffic, terrain, marks, features, settings, sound } = game;

  // ---------- Log: remarks, sound signals and errors ----------
  const events = [];
  const errors = [];
  const push = (list, entry) => { list.push(entry); if (list.length > LOG_MAX) list.shift(); };
  const event = (type, data) => push(events, { s: round(game.elapsed()), type, ...data });
  window.addEventListener('error', (e) => push(errors, `${e.message} (${e.filename}:${e.lineno})`));
  window.addEventListener('unhandledrejection', (e) => push(errors, `Promise: ${e.reason?.stack || e.reason}`));
  for (const level of ['error', 'warn']) {
    const original = console[level].bind(console);
    console[level] = (...args) => { push(errors, `${level}: ${args.map(String).join(' ')}`); original(...args); };
  }
  let skipping = false;
  const playSignal = sound.signal.bind(sound);
  sound.signal = (pattern, distance, length) => {
    event('signal', { pattern, distance: round(distance, 0), shipLength: length });
    if (!skipping) playSignal(pattern, distance, length);
  };

  // Frames per second, over about a second.
  let fps = null;
  let frames = 0;
  let since = performance.now();
  (function count(now = performance.now()) {
    frames++;
    if (now - since > 1000) { fps = (frames * 1000) / (now - since); frames = 0; since = now; }
    requestAnimationFrame(count);
  }());

  // ---------- What is near a point ----------
  function near(x, z, max = 150, count = 4) {
    const list = [];
    const add = (id, name, d) => { if (d <= max) list.push({ id, name, distance: Math.round(d) }); };
    for (const m of marks) add(m.id, m.name, Math.hypot(m.x - x, m.z - z));
    for (const key of ['shoals', 'landmarks']) for (const f of features?.[key] || []) add(f.id, f.name, Math.max(0, Math.hypot(f.x - x, f.z - z) - (f.radius || 0)));
    for (const key of ['channels', 'cables']) for (const f of features?.[key] || []) if (f.points) add(f.id, f.name, Math.max(0, distToLine(x, z, f.points) - (f.width || 0) / 2));
    for (const h of features?.harbours || []) add(h.id, h.name, distToLine(x, z, [...h.outline, h.outline[0]]));
    for (const b of features?.bridges || []) add(b.id, b.name, distToLine(x, z, [[b.x1, b.z], [b.x2, b.z]]));
    return list.sort((a, b) => a.distance - b.distance).slice(0, count);
  }

  // ---------- Status ----------
  function ships() {
    const own = { x: boat.x, z: boat.z, course: boat.courseOverGround ?? boat.heading, speed: Math.hypot(boat.groundVel.x, boat.groundVel.z) };
    return traffic.ships.map((s) => {
      const dx = s.x - boat.x;
      const dz = s.z - boat.z;
      const c = cpa(own, { x: s.x, z: s.z, course: s.heading, speed: s.speed });
      return {
        id: s.id,
        name: s.name,
        type: s.type,
        length: s.length,
        x: round(s.x),
        z: round(s.z),
        heading: round(s.heading),
        speedKn: round(s.speed / KNOT),
        distance: round(Math.hypot(dx, dz), 0),
        bearing: round(bearingTo(dx, dz), 0),
        boatOffShipsBow: round(signed(bearingTo(-dx, -dz) - s.heading), 0), // − port, + starboard
        cpa: round(c.distance, 0),
        tcpa: round(c.time, 0),
        warnsBoat: !!s.warnPlayer,
        avoiding: round(s.avoid || 0, 0),
      };
    }).sort((a, b) => a.distance - b.distance);
  }
  function status() {
    const info = game.renderer.info;
    return {
      url: location.search,
      elapsed: round(game.elapsed()),
      paused: game.paused(),
      frozen: game.frozen,
      boat: {
        kind: settings.boat,
        x: round(boat.x),
        z: round(boat.z),
        heading: round(boat.heading),
        speedKn: round(boat.speed / KNOT),
        speedOverGroundKn: round(boat.speedOverGroundKn),
        course: round(boat.courseOverGround),
        throttle: round(boat.throttle, 2),
        rudder: round(boat.rudder, 2),
        depth: round(terrain.depthAt(boat.x, boat.z)),
        draft: boat.spec.draft,
        grounded: boat.grounded,
        logNm: round(boat.logNm, 2),
      },
      time: round(game.hours, 2),
      weather: { mode: settings.weather, sky: settings.sky, fog: settings.fog, rain: settings.rain, zone: game.wx()?.zone, wind: { from: round(game.wind.from, 0), ms: round(game.wind.ms) }, current: { mode: settings.currentMode, to: settings.currentTo, kn: settings.currentKn } },
      near: near(boat.x, boat.z),
      ships: ships().slice(0, 5),
      task: game.task?.id || null,
      lesson: game.lesson?.state,
      performance: { fps: round(fps), calls: info.render.calls, triangles: info.render.triangles, geometries: info.memory.geometries, textures: info.memory.textures, pixelRatio: game.renderer.getPixelRatio() },
      notes: notes.length,
      errors: errors.slice(-5),
    };
  }

  // ---------- Comments on the chart ----------
  // { id, shape: 'point' | 'circle' | 'line', x, z, r (circle), x2, z2 (line), text, at }
  // Each belongs to a map: map: 'lesson' on the lesson map, none on the main map.
  let notes = [];
  const here = (n) => (n.map === 'lesson') === !!game.lesson;
  try { notes = JSON.parse(localStorage.getItem(NOTES_KEY) || '[]'); } catch { /* ignore */ }
  function saveNotes() {
    try { localStorage.setItem(NOTES_KEY, JSON.stringify(notes)); } catch { /* storage unavailable */ }
    renderBar();
  }
  const fullNotes = () => notes.map((n) => {
    const [x, z] = n.shape === 'line' ? [(n.x + n.x2) / 2, (n.z + n.z2) / 2] : [n.x, n.z];
    return here(n) ? { ...n, depth: round(terrain.depthAt(x, z)), near: near(x, z, 200 + (n.r || 0)) } : { ...n, near: [] };
  });
  const notesText = () => fullNotes().map((n) => {
    const where = n.shape === 'circle' ? `cirkel x=${n.x} z=${n.z} r=${n.r} m`
      : n.shape === 'line' ? `linje x=${n.x} z=${n.z} → x=${n.x2} z=${n.z2} (${Math.round(Math.hypot(n.x2 - n.x, n.z2 - n.z))} m)`
        : `x=${n.x} z=${n.z}`;
    const by = n.near.map((f) => `${f.name || ''} (${f.id}) ${f.distance} m`).join(', ');
    return `${n.id}. ${n.text} [${n.map === 'lesson' ? 'lektionskort, ' : ''}${where}${by ? `; nær: ${by}` : ''}]`;
  }).join('\n');

  const chartEl = document.getElementById('chart');
  const canvas = document.getElementById('chart-canvas');
  const button = (key, onClick) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'btn';
    b.dataset.key = key;
    b.addEventListener('click', onClick);
    return b;
  };

  // The right-click menu gets three more choices.
  const menu = document.getElementById('chart-ctx');
  let menuAt = [0, 0];
  menu.append(...['point', 'circle', 'line'].map((shape) => button(`dbg.${shape}`, () => {
    game.closeChartMenu();
    if (shape === 'point') edit({ shape, x: Math.round(menuAt[0]), z: Math.round(menuAt[1]), text: '' });
    else { closeForm(); drawing = { shape, note: null }; banner(t(shape === 'circle' ? 'dbg.dragCircle' : 'dbg.dragLine')); }
  })));

  // Bar with the number of comments, "copy" and the text form.
  const bar = document.createElement('div');
  bar.className = 'dbg-bar panel';
  const count = document.createElement('span');
  const copyBtn = button('dbg.copy', async () => {
    const text = notesText();
    try { await navigator.clipboard.writeText(text); banner(t('dbg.copied'), 2500); } catch { window.prompt(t('dbg.copy'), text); }
  });
  const clearBtn = button('dbg.clear', () => {
    if (window.confirm(t('dbg.clearAsk'))) { notes = []; closeForm(); saveNotes(); }
  });
  bar.append(count, copyBtn, clearBtn);

  const form = document.createElement('form');
  form.className = 'dbg-form panel hidden';
  const area = document.createElement('textarea');
  area.rows = 3;
  const saveBtn = button('dbg.save', () => form.requestSubmit());
  saveBtn.classList.add('primary');
  const cancelBtn = button('dbg.cancel', () => closeForm());
  const deleteBtn = button('dbg.delete', () => { notes = notes.filter((n) => n.id !== editing.id); closeForm(); saveNotes(); });
  const buttons = document.createElement('div');
  buttons.className = 'dbg-buttons';
  buttons.append(saveBtn, cancelBtn, deleteBtn);
  form.append(area, buttons);
  chartEl.append(bar, form);

  let editing = null;
  let drawing = null; // { shape, note } while a circle or line is dragged
  function edit(note) {
    editing = note;
    area.value = note.text;
    deleteBtn.classList.toggle('hidden', !note.id);
    form.classList.remove('hidden');
    area.focus();
  }
  function closeForm() { editing = null; form.classList.add('hidden'); }
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const text = area.value.trim();
    if (!text) { area.focus(); return; }
    if (editing.id) notes.find((n) => n.id === editing.id).text = text;
    else notes.push({ id: Math.max(0, ...notes.map((n) => n.id)) + 1, ...editing, ...(game.lesson && { map: 'lesson' }), text, at: new Date().toISOString() });
    closeForm();
    saveNotes();
  });
  // Typing must not steer the boat. Enter saves, Shift+Enter gives a new line, Escape cancels.
  form.addEventListener('keydown', (e) => {
    e.stopPropagation();
    if (e.key === 'Escape') closeForm();
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); form.requestSubmit(); }
  });
  window.addEventListener('keydown', (e) => {
    if (!drawing || e.key !== 'Escape') return;
    e.stopImmediatePropagation();
    stopDrawing();
  }, true);

  const bannerEl = document.getElementById('chart-banner');
  function banner(text, ms) {
    bannerEl.textContent = text;
    bannerEl.classList.remove('hidden');
    if (ms) setTimeout(() => { if (bannerEl.textContent === text) bannerEl.classList.add('hidden'); }, ms);
  }
  function stopDrawing() { if (drawing) { drawing = null; bannerEl.classList.add('hidden'); } }

  // While drawing, a drag makes the shape instead of moving the chart (caught before the chart sees it).
  const at = (e) => {
    const r = canvas.getBoundingClientRect();
    return game.chartPoint(e.clientX - r.left, e.clientY - r.top).map(Math.round);
  };
  function onDrag(e) {
    if (!drawing || e.target !== canvas) return;
    e.stopPropagation();
    const [x, z] = at(e);
    if (e.type === 'pointerdown') {
      try { canvas.setPointerCapture(e.pointerId); } catch { /* synthetic pointer */ }
      drawing.note = drawing.shape === 'circle' ? { shape: 'circle', x, z, r: 0 } : { shape: 'line', x, z, x2: x, z2: z };
      return;
    }
    const n = drawing.note;
    if (!n) return;
    if (n.shape === 'circle') n.r = Math.round(Math.hypot(x - n.x, z - n.z));
    else { n.x2 = x; n.z2 = z; }
    if (e.type !== 'pointerup') return;
    if ((n.r ?? Math.hypot(n.x2 - n.x, n.z2 - n.z)) < 3) { drawing.note = null; return; } // only a tap: try again
    stopDrawing();
    edit({ ...n, text: '' });
  }
  for (const type of ['pointerdown', 'pointermove', 'pointerup']) chartEl.addEventListener(type, onDrag, true);

  function drawNote(ctx, view, n, label) {
    const [sx, sy] = projectPoint(view, n.x, n.z);
    ctx.strokeStyle = COLOUR;
    ctx.fillStyle = COLOUR;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    if (n.shape === 'circle') ctx.arc(sx, sy, n.r * view.scale, 0, Math.PI * 2);
    if (n.shape === 'line') { ctx.moveTo(sx, sy); ctx.lineTo(...projectPoint(view, n.x2, n.z2)); }
    ctx.stroke();
    // The pin: its point is at the place (for a circle, the centre; for a line, its start).
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx - 7, sy - 14);
    ctx.lineTo(sx + 7, sy - 14);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(sx, sy - 21, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, sx, sy - 21);
  }

  function renderBar() {
    count.textContent = t('dbg.count', { n: notes.length });
    copyBtn.disabled = clearBtn.disabled = !notes.length;
    for (const b of chartEl.querySelectorAll('[data-key]')) b.textContent = t(b.dataset.key);
    area.placeholder = t('dbg.placeholder');
  }
  renderBar();
  onLangChange(renderBar);

  // ---------- Speedboat: the same boat, but very fast, to get around the map while testing ----------
  const normalSpec = boat.spec;
  const fastSpec = { ...normalSpec, maxSpeedKn: 80, reverseMaxKn: 25, accelKn: 40, turnRate: 50 };
  const fastBtn = document.createElement('button');
  fastBtn.type = 'button';
  fastBtn.className = 'btn dbg-fast';
  document.getElementById('throttle').prepend(fastBtn);
  function setFast(on) {
    boat.spec = on ? fastSpec : normalSpec;
    if (on && boat.isSailing) game.toggleMotor();
    const max = boat.spec.maxSpeedKn * 0.5144;
    boat.speed = Math.max(-max, Math.min(max, boat.speed)); // back to normal at once, not a long glide
    fastBtn.classList.toggle('active', on);
    fastBtn.setAttribute('aria-pressed', String(on));
    return on;
  }
  const toggleFast = () => setFast(boat.spec !== fastSpec);
  fastBtn.addEventListener('click', () => { toggleFast(); fastBtn.blur(); });
  window.addEventListener('keydown', (e) => {
    if (e.code !== 'KeyT' || e.repeat || e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.('input, select, textarea, form')) return;
    toggleFast();
  });
  // In a lesson: to the end of the part, to see how it leads on to the next one.
  const endBtn = document.createElement('button');
  endBtn.type = 'button';
  endBtn.className = 'btn dbg-fast';
  const toEnd = () => { game.teleport(game.lesson.toEnd()); return game.lesson.state; };
  endBtn.addEventListener('click', () => toEnd());
  if (game.lesson) document.getElementById('throttle').prepend(endBtn);

  const renderFast = () => {
    fastBtn.textContent = t('dbg.fast');
    fastBtn.title = t('dbg.fastHelp');
    endBtn.textContent = t('dbg.toEnd');
    endBtn.title = t('dbg.toEndHelp');
  };
  renderFast();
  onLangChange(renderFast);

  // ---------- window.sn ----------
  const reload = (params) => { location.search = new URLSearchParams({ ...params, debug: '1' }).toString(); return 'reloading'; };
  const sn = {
    help: () => Object.keys(sn).join(', '),
    status,
    ships,
    events: (n = 50) => events.slice(-n),
    errors: () => [...errors],
    marks: (x = boat.x, z = boat.z, max = 300) => marks.filter((m) => Math.hypot(m.x - x, m.z - z) < max).map(({ id, kind, name, x: mx, z: mz, size, lit }) => ({ id, kind, name, x: round(mx), z: round(mz), size, lit })),
    near,
    depth: (x, z) => round(terrain.depthAt(x, z), 2),
    /** teleport(x, z, heading) or teleport('broen') (an id from viewpoints). */
    teleport(x, z, heading = boat.heading) {
      const p = typeof x === 'string' ? features?.viewpoints.find((v) => v.id === x) : { x, z, heading };
      if (!p) return `unknown place: ${x}`;
      if (game.paused()) game.closeMainMenu();
      game.teleport(p);
      return status().boat;
    },
    /** Throttle −1..1 and rudder −1..1; leave one out to keep it. */
    steer(throttle, rudder) {
      if (throttle !== undefined) game.input.throttle = throttle;
      if (rudder !== undefined) game.input.rudder = rudder;
    },
    /** To the last card of the part of the lesson; the same as the "Til slut" button. */
    toEnd: () => (game.lesson ? toEnd() : 'not in a lesson'),
    /** The speedboat (80 knots) on or off; the same as the Turbo button and the T key. */
    fast: (on = true) => setFast(on),
    /** 'sun' | 'cloudy' | 'overcast' | 'storm' | 'dynamic' */
    weather: (id) => game.chooseWeather(id),
    wind(from, ms) { settings.weather = 'static'; settings.windFrom = from; settings.windMs = ms; },
    /** Any setting for this visit, e.g. set({ fog: 'thick', timeSpeed: 10 }); not saved. */
    set: (values) => { Object.assign(settings, values); },
    time: (hours) => { game.hours = hours; },
    /** Stops all movement, so a picture can be taken at a chosen moment; skip() still works. */
    freeze: (on = true) => { game.frozen = on; },
    /** Look to the side: degrees from the bow, + to starboard. Stays until look(0). */
    look: (yaw = 0) => game.look(yaw),
    /** Runs the game this many seconds ahead without drawing (at most an hour at a time). */
    skip(seconds) {
      if (game.paused()) return 'the main menu is open: sn.play() first';
      if (game.lesson?.paused) return 'a lesson card is open: sn.card() first';
      const n = Math.round(Math.min(3600, seconds) / 0.05);
      skipping = true;
      try { for (let i = 0; i < n; i++) game.step(0.05); } finally { skipping = false; }
      return { elapsed: round(game.elapsed()), time: round(game.hours, 2) };
    },
    /** Closes the main menu. */
    play: () => game.closeMainMenu(),
    chart: (open = true) => game.openChart(open),
    /** Lessons: presses the main button of the card, or option n (from 0) of a question. */
    card(n) {
      const sel = n === undefined ? '#lesson-card .lesson-buttons .primary' : `#lesson-card .lesson-options button:nth-child(${n + 1})`;
      const b = document.querySelector(sel);
      if (!b) return 'no such button';
      b.click();
      return game.lesson.state;
    },
    // These load the page again:
    boat: (kind) => reload({ ...Object.fromEntries(new URLSearchParams(location.search)), boat: /^sail/.test(kind) ? 'sail' : 'motor' }),
    task: (id) => reload({ task: id }),
    lesson: (id) => reload({ lesson: id }),
    place: (id) => reload({ place: id }),
    notes: fullNotes,
    notesText,
    /** Removes one comment, when it has been dealt with. */
    removeNote(id) { notes = notes.filter((n) => n.id !== id); saveNotes(); return notes.length; },
  };
  window.sn = sn;

  return {
    remark: (text) => event('remark', { text }),
    chartMenuAt: (x, z) => { menuAt = [x, z]; },
    chartClosed() { stopDrawing(); closeForm(); },
    drawChart(ctx, view) {
      ctx.save();
      for (const n of notes.filter(here)) drawNote(ctx, view, n, String(n.id));
      const draft = editing && !editing.id ? editing : drawing?.note;
      if (draft) drawNote(ctx, view, draft, '…');
      ctx.restore();
    },
    /** A tap on a pin opens the comment. Returns true when the tap was used. */
    chartTap(view, sx, sy) {
      const hit = notes.filter(here).find((n) => { const [px, py] = projectPoint(view, n.x, n.z); return Math.abs(sx - px) < 14 && sy < py + 4 && sy > py - 36; });
      if (hit) edit({ ...hit });
      return !!hit;
    },
  };
}
