// Hovedmenu: the first thing you see. From here you open a lesson, an exercise or free sailing
// (Sejl frit), where you pick a boat and a place. DOM only; the actions come from main.js.
// The game is paused while the menu is open, with the sea still moving behind it.

import { drawChart, projectPoint as project, unproject } from './chart.js';
import { icon } from './toolbar.js';
import { lessonIcon } from './lesson-icons.js';
import { t, getLang, onLangChange } from './i18n.js';

const MAP_MARGIN = 170; // m around the outermost places on the small chart

/**
 * maps: the ids of the maps for free sailing (js/maps.js), mapId: the one to begin with. getMap(id) => a promise of
 * { places: [{ id, label, x, z }] (its viewpoints), chart() => its chart data, asked for when the small chart is drawn }.
 * tasks: TASKS from js/tasks.js
 * (kind: 'lesson' puts one under Lektioner, the rest are under Opgaver).
 * loadLessons() => js/lessons.js (or a promise of it). It is big, so it is not loaded before the menu is open.
 * loadQuiz({ root, title, scrollUp }) => a promise of the quiz (js/quiz.js), asked for when it is opened.
 * isSolved(id), getBoatKind() => 'motorboat' | 'sailboat', canContinue() => a game is under way.
 */
export function createMainMenu({ root, maps, mapId, getMap, tasks, loadLessons, loadQuiz, isSolved, getBoatKind, canContinue, onTask, onLesson, onSail, onOpen, onClose }) {
  const $ = (sel) => root.querySelector(sel);
  const pages = [...root.querySelectorAll('.mm-page')];
  const canvas = $('#mm-map');
  let page = 'home';
  let lessons = null; // LESSONS and LESSON_TITLES, once loaded
  let lessonTitles = null;
  let lessonNo = null; // the lesson shown on the page 'lesson'
  let places = []; // of the map picked
  let placeId = null;
  const loaded = {}; // id => { places, chart(), data }
  let boatKind = 'motorboat';
  let view = null;

  for (const el of root.querySelectorAll('[data-icon]')) el.innerHTML = icon(el.dataset.icon);

  function show(next) {
    page = next;
    for (const p of pages) p.classList.toggle('hidden', p.dataset.page !== page);
    $('.mm-panel').classList.toggle('wide', page === 'free');
    $('.mm-panel').scrollTop = 0;
    if (page === 'free') renderFree();
    if (page === 'lessons') needLessons(); // again, if the network failed the first time
    if (page === 'quiz') openQuiz();
    else $('.mm-panel').classList.remove('quiz-open');
    $('.mm-panel').focus({ preventScroll: true }); // Tab goes on from here
  }

  // ---------- Lektioner and Opgaver ----------
  const words = (o) => o[getLang()] || o.da;
  /** picture: SVG text for the left end of the row. */
  function row(id, title, help, onClick, picture = '') {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'mm-row';
    b.innerHTML = '<span class="mm-icon"></span><span class="mm-text"><b></b><small></small></span><span class="mm-done"></span>';
    if (picture) b.querySelector('.mm-icon').innerHTML = picture;
    else b.querySelector('.mm-icon').remove();
    b.querySelector('b').textContent = title;
    b.querySelector('small').textContent = help;
    b.querySelector('.mm-done').textContent = isSolved(id) ? `✓ ${t('mm.solved')}` : '';
    b.addEventListener('click', () => onClick(id));
    return b;
  }
  const taskRow = (task) => row(task.id, words(task).title, words(task).text[0], onTask, icon('tasks'));
  let asking = false;
  async function needLessons() {
    if (lessons || asking) return;
    asking = true;
    try {
      const code = await loadLessons();
      lessons = code.LESSONS;
      lessonTitles = code.LESSON_TITLES;
      lessonNo ??= Object.keys(lessonTitles)[0];
      renderTasks();
    } catch (e) { console.warn('The lessons could not be loaded', e); }
    asking = false;
  }
  const partsOf = (n) => lessons.filter((l) => l.lesson === n);
  // A row for each lesson; it opens a page where the lesson is started, or one of its parts is picked.
  function lessonRows() {
    return Object.entries(lessonTitles).map(([n, title]) => {
      const parts = partsOf(n);
      const done = parts.filter((l) => isSolved(l.id)).length;
      const b = row(null, words(title), `${title.text ? `${words(title.text)} ` : ''}${t('mm.partsDone', { done, n: parts.length })}`, () => { lessonNo = n; renderLesson(); show('lesson'); }, lessonIcon(n));
      if (done === parts.length) b.querySelector('.mm-done').textContent = '✓';
      return b;
    });
  }
  function renderLesson() {
    const parts = partsOf(lessonNo);
    $('#mm-lesson-title').textContent = words(lessonTitles[lessonNo]);
    $('#mm-more-parts').classList.toggle('hidden', !lessonTitles[lessonNo].more);
    const next = parts.find((l) => !isSolved(l.id));
    const from = next || parts[0];
    const title = next && next !== parts[0] ? t('mm.lessonGoOn', { n: next.part, title: words(next).title }) : t(next ? 'mm.lessonStart' : 'mm.lessonAgain');
    const start = row(null, title, t('mm.lessonStartHelp'), () => onLesson(from.id), icon('play'));
    start.classList.add('mm-primary');
    const pick = document.createElement('div');
    pick.className = 'mm-label';
    pick.textContent = t('mm.pickPart');
    $('#mm-lesson').replaceChildren(start, pick, ...parts.map((l) => row(l.id, `${l.part}. ${words(l).title}`, words(l).text, onLesson, lessonIcon(l.id))));
  }
  function loadingNote() {
    const p = document.createElement('p');
    p.className = 'note';
    p.textContent = t('mm.loading');
    return p;
  }
  function renderTasks() {
    if (lessons) renderLesson();
    const review = document.createElement('div');
    review.className = 'mm-label';
    review.textContent = t('mm.review');
    $('#mm-lessons').replaceChildren(...(lessons ? lessonRows() : [loadingNote()]), review, ...tasks.filter((k) => k.kind === 'lesson').map(taskRow));
    $('#mm-tasks').replaceChildren(...tasks.filter((k) => k.kind !== 'lesson').map(taskRow));
  }

  // ---------- Quiz ----------
  let quiz = null;
  async function openQuiz(at) {
    try {
      if (!quiz) $('#mm-quiz').replaceChildren(loadingNote());
      quiz ??= await loadQuiz({ root: $('#mm-quiz'), title: $('#mm-quiz-title'), scrollUp: () => { $('.mm-panel').scrollTop = 0; } });
      if (page === 'quiz') quiz.open(at);
    } catch (e) { console.warn('The quiz could not be loaded', e); }
  }
  const quizBack = () => { if (!quiz?.back()) show('home'); };
  $('#mm-quiz-back').addEventListener('click', quizBack);

  // ---------- Sejl frit ----------
  const mapButtons = maps.map((id) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'btn';
    b.addEventListener('click', () => pickMap(id));
    return b;
  });
  $('#mm-maps').append(...mapButtons);
  function renderMaps() {
    mapButtons.forEach((b, i) => {
      b.textContent = t(`map.${maps[i]}`);
      b.classList.toggle('active', maps[i] === mapId);
      b.setAttribute('aria-pressed', String(maps[i] === mapId));
    });
    $('#mm-map-help').textContent = t(`map.${mapId}Help`);
  }
  async function pickMap(id) {
    if (id === mapId && places.length) return;
    mapId = id;
    renderMaps();
    try { loaded[id] ??= await getMap(id); } catch (e) { console.warn('The map could not be loaded', e); return; }
    if (mapId !== id) return; // another one was picked meanwhile
    ({ places } = loaded[id]);
    placeId = places[0].id;
    renderPlaces();
    $('#mm-places').scrollTop = 0;
    drawMap();
  }
  function renderPlaces() {
    $('#mm-places').replaceChildren(...places.map((p) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'mm-place';
      b.dataset.id = p.id;
      b.textContent = t(p.label);
      b.addEventListener('click', () => select(p.id));
      return b;
    }));
    renderSelected();
  }
  function renderSelected() {
    for (const b of root.querySelectorAll('.mm-place')) {
      b.classList.toggle('active', b.dataset.id === placeId);
      b.setAttribute('aria-pressed', String(b.dataset.id === placeId));
    }
    for (const b of root.querySelectorAll('[data-boat]')) {
      b.classList.toggle('active', b.dataset.boat === boatKind);
      b.setAttribute('aria-pressed', String(b.dataset.boat === boatKind));
    }
  }
  function select(id) {
    placeId = id;
    renderSelected();
    drawMap();
  }
  function renderFree() {
    if (!places.length) { pickMap(mapId); return; }
    renderSelected();
    drawMap();
  }

  // A small søkort with a dot for each place; tapping it picks the nearest place.
  function drawMap() {
    if (page !== 'free' || root.classList.contains('hidden') || !places.length) return;
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!w || !h) return;
    const chartData = (loaded[mapId].data ??= loaded[mapId].chart());
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const xs = places.map((p) => p.x);
    const zs = places.map((p) => p.z);
    const [x0, x1, z0, z1] = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)];
    view = {
      cx: (x0 + x1) / 2,
      cz: (z0 + z1) / 2,
      scale: Math.min(w / (x1 - x0 + 2 * MAP_MARGIN), h / (z1 - z0 + 2 * MAP_MARGIN)),
      rot: 0,
      w,
      h,
    };
    drawChart(ctx, view, { ...chartData, marks: [], sectorLights: [], ships: [], route: null, plots: [], track: null }, null, { names: false, soundings: false, symbolScale: 0.45 });
    const dot = (p, r, fill) => {
      const [sx, sy] = project(view, p.x, p.z);
      ctx.beginPath();
      ctx.arc(sx, sy, r, 0, Math.PI * 2);
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#fff';
      ctx.stroke();
    };
    for (const p of places) if (p.id !== placeId) dot(p, 5, '#2a6f97');
    const chosen = places.find((p) => p.id === placeId);
    if (chosen) dot(chosen, 9, '#e63946');
  }
  canvas.addEventListener('click', (e) => {
    if (!view) return;
    const r = canvas.getBoundingClientRect();
    const [x, z] = unproject(view, e.clientX - r.left, e.clientY - r.top);
    let best = null;
    for (const p of places) {
      const d = Math.hypot(p.x - x, p.z - z);
      if (!best || d < best.d) best = { d, id: p.id };
    }
    select(best.id);
    root.querySelector('.mm-place.active')?.scrollIntoView({ block: 'nearest' });
  });
  window.addEventListener('resize', drawMap);

  for (const b of root.querySelectorAll('[data-goto]')) b.addEventListener('click', () => show(b.dataset.goto));
  for (const b of root.querySelectorAll('[data-boat]')) b.addEventListener('click', () => { boatKind = b.dataset.boat; renderSelected(); });
  $('#mm-sail').addEventListener('click', () => places.length && onSail(places.find((p) => p.id === placeId), boatKind, mapId));
  $('#mm-continue').addEventListener('click', close);

  /** at: the page to open; n: the lesson, for the page 'lesson'. */
  function open(at = 'home', n = lessonNo) {
    lessonNo = n;
    boatKind = getBoatKind();
    $('#mm-continue').classList.toggle('hidden', !canContinue());
    renderTasks();
    root.classList.remove('hidden');
    document.body.classList.add('in-mainmenu');
    show(at);
    needLessons();
    onOpen();
  }
  function close() {
    root.classList.add('hidden');
    document.body.classList.remove('in-mainmenu');
    document.activeElement?.blur();
    onClose();
  }

  // Keys belong to the menu while it is open: the boat must not react, and Space and the arrows must
  // work on buttons and lists. Escape goes one step back.
  window.addEventListener('keydown', (e) => {
    if (root.classList.contains('hidden')) return;
    e.stopPropagation();
    if (e.code !== 'Escape') return;
    const dialog = [...document.querySelectorAll('.overlay:not(.hidden)')].find((d) => d !== root);
    if (dialog) dialog.classList.add('hidden');
    else if (page === 'quiz') quizBack();
    else if (page !== 'home') show(page === 'lesson' ? 'lessons' : 'home');
    else if (canContinue()) close();
  }, true);

  renderMaps();
  onLangChange(() => { renderTasks(); renderMaps(); renderPlaces(); });

  return { open, close, openQuiz, get isOpen() { return !root.classList.contains('hidden'); } };
}
