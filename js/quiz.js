// The quiz in the main menu: questions of knowledge as in the theory exam online, but our own (js/quiz-questions.js).
// Mixed, one topic, or a practice exam: 43 questions in 30 minutes with the answers at the end. Loaded when it is opened.
// For the teacher there is a page with all the questions and answers, where each can be approved or commented on
// (?debug=1, or ?view=quizcheck). The comments stay in this browser; window.sn.quizNotes() reads them.

import { QUESTIONS, QUIZ_TOPICS } from './quiz-questions.js';
import { createQuizPictures } from './quiz-picture.js';
import { icon } from './toolbar.js';
import { t, getLang, onLangChange } from './i18n.js';

const SEEN_KEY = 'sailnavigator.quiz'; // { id: 1 answered right last time, 0 wrong }
export const CHECK_KEY = 'sailnavigator.quizcheck'; // { id: { ok: true, text } }
const ROUND = 15; // questions in a mixed round
const TOPIC_ROUND = 10;
const EXAM_MINUTES = 30;
const EXAM_PASS = 35;
const LETTERS = 'ABCD';

const load = (key) => { try { return JSON.parse(localStorage.getItem(key) || '{}'); } catch { return {}; } };
const save = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* storage unavailable */ } };
function shuffle(list) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
function el(tag, className = '', text = '') {
  const e = document.createElement(tag);
  if (className) e.className = className;
  if (text) e.textContent = text;
  return e;
}
function button(className, text, onClick) {
  const b = el('button', className, text);
  b.type = 'button';
  b.addEventListener('click', onClick);
  return b;
}

/** root: the element to fill. title: its heading. play(pattern): sounds a signal. check: show the teacher's page. */
export function createQuiz({ root, title, renderer, play, check, scrollUp }) {
  const picture = createQuizPictures(renderer, play);
  const seen = load(SEEN_KEY);
  let page = 'start'; // start, ask, result, look (one answer again), check
  let round = null; // { name, exam, list: [{ q, order, chosen }], at, ends }
  let timer = 0;
  let checkTopic = QUIZ_TOPICS[0].id;

  const words = (o) => o[getLang()] || o.da;
  const ofTopic = (id) => QUESTIONS.filter((q) => q.topic === id);
  const topicName = (id) => words(QUIZ_TOPICS.find((x) => x.id === id));
  const right = (item) => item.chosen === 0; // the right answer is the first one in the bank
  /** Those not answered right come first, in random order. */
  const pick = (list, n) => shuffle(shuffle(list).sort((a, b) => (seen[a.id] || 0) - (seen[b.id] || 0)).slice(0, n));

  function row(name, help, done, picText, onClick, primary = false) {
    const b = button(`mm-row${primary ? ' mm-primary' : ''}`, '', onClick);
    if (picText) { const i = el('span', 'mm-icon'); i.innerHTML = icon(picText); b.append(i); }
    const text = el('span', 'mm-text');
    text.append(el('b', '', name), el('small', '', help));
    b.append(text, el('span', 'mm-done', done));
    return b;
  }

  function begin(name, questions, exam = false) {
    round = {
      name,
      exam,
      at: 0,
      ends: exam ? Date.now() + EXAM_MINUTES * 60000 : 0,
      list: questions.map((q) => ({ q, order: shuffle((q.pics || q.da.a).map((_, i) => i)), chosen: null })),
    };
    clearInterval(timer);
    if (exam) timer = setInterval(tick, 500);
    show('ask');
  }
  const mixed = () => begin(t('quiz.mixed'), mixedList(ROUND));
  /** Spread over all the topics. */
  function mixedList(n) {
    const piles = shuffle(QUIZ_TOPICS).map((x) => pick(ofTopic(x.id), n));
    const list = [];
    for (let i = 0; list.length < n; i++) { const q = piles[i % piles.length].pop(); if (q) list.push(q); }
    return shuffle(list);
  }
  const exam = () => begin(t('quiz.exam'), shuffle(QUIZ_TOPICS.flatMap((x) => shuffle(ofTopic(x.id)).slice(0, x.exam))), true);

  function tick() {
    const left = Math.max(0, round.ends - Date.now());
    const s = Math.ceil(left / 1000);
    const clock = root.querySelector('.quiz-clock');
    if (clock) clock.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
    if (!left) finish();
  }
  function finish() {
    clearInterval(timer);
    if (round.exam) for (const item of round.list) seen[item.q.id] = right(item) ? 1 : 0;
    save(SEEN_KEY, seen);
    show('result');
  }

  // ---------- The pages ----------
  function renderStart() {
    title.textContent = t('quiz.title');
    const count = (list) => `${list.filter((q) => seen[q.id]).length}/${list.length}`;
    const label = el('div', 'mm-label', t('quiz.orTopic'));
    root.replaceChildren(
      row(t('quiz.mixed'), t('quiz.mixedHelp', { n: ROUND }), '', 'play', mixed, true),
      row(t('quiz.exam'), t('quiz.examHelp', { n: 43, min: EXAM_MINUTES, pass: EXAM_PASS }), '', 'tasks', exam),
      label,
      ...QUIZ_TOPICS.map((x) => row(words(x), t(x.exam ? 'quiz.rightOnce' : 'quiz.notInExam', { n: count(ofTopic(x.id)) }), '', '', () => begin(words(x), pick(ofTopic(x.id), TOPIC_ROUND)))),
      el('p', 'note', t('quiz.own')),
      ...(check ? [row(t('quiz.check'), t('quiz.checkHelp'), '', 'settings', () => show('check'))] : []),
    );
  }

  /** The picture, the question and the answers. mode: 'ask' (may be answered) or 'told' (the right one is marked). */
  function question(item, mode, onChoose) {
    const { q, order, chosen } = item;
    const told = mode === 'told';
    const box = el('div', 'quiz-question');
    if (q.pic) {
      const pic = el('div', 'quiz-pic');
      pic.append(picture(q.pic, told));
      if (q.pic.startsWith('signal:')) pic.append(el('div', 'quiz-hear', t('lesson.hear')));
      box.append(pic);
    }
    box.append(el('p', 'quiz-text', words(q).q));
    const options = el('div', q.pics ? 'quiz-options quiz-picks' : 'quiz-options');
    order.forEach((n, i) => {
      const b = button('btn quiz-option', '', () => onChoose(n));
      b.append(el('b', '', LETTERS[i]), el('span', '', q.pics ? '' : words(q).a[n]));
      if (told) {
        b.disabled = true;
        if (n === 0) b.classList.add('right');
        else if (n === chosen) b.classList.add('wrong');
        if (n === 0 || n === chosen) b.append(el('i', '', n === 0 ? '✓' : '✗'));
      } else if (n === chosen) b.classList.add('chosen');
      if (!q.pics) { options.append(b); return; }
      const fig = el('div', 'quiz-pick');
      const pic = picture(q.pics[n], told);
      if (!q.pics[n].startsWith('signal:') && !told) pic.addEventListener('click', () => onChoose(n));
      fig.append(pic, b);
      options.append(fig);
    });
    box.append(options);
    const why = el('p', 'quiz-why');
    why.setAttribute('aria-live', 'polite');
    if (told) {
      if (chosen !== undefined) why.append(el('b', right(item) ? 'yes' : 'no', `${t(right(item) ? 'quiz.right' : chosen === null ? 'quiz.noAnswer' : 'quiz.wrong')} `));
      why.append(words(q).why);
    }
    box.append(why);
    return box;
  }

  function renderAsk(keep = false) {
    const item = round.list[round.at];
    const told = !round.exam && item.chosen !== null;
    const last = round.at === round.list.length - 1;
    title.textContent = round.name;
    const top = el('div', 'quiz-top');
    top.append(el('span', '', t('quiz.count', { n: round.at + 1, of: round.list.length })));
    if (round.exam) top.append(el('span', 'quiz-clock'));
    const bar = el('div', 'quiz-bar');
    const fill = el('i');
    fill.style.width = `${((round.at + (told ? 1 : 0)) / round.list.length) * 100}%`;
    bar.append(fill);
    const go = (d) => { round.at += d; renderAsk(); scrollUp(); };
    const foot = el('div', 'quiz-foot');
    const next = button('btn primary', t(last ? (round.exam ? 'quiz.handIn' : 'quiz.toResult') : 'quiz.next'), () => (last ? handIn() : go(1)));
    next.disabled = !round.exam && !told;
    if (round.exam) { const prev = button('btn', t('quiz.previous'), () => go(-1)); prev.disabled = !round.at; foot.append(prev); }
    foot.append(next);
    root.replaceChildren(top, bar, question(item, told ? 'told' : 'ask', (n) => {
      item.chosen = n;
      if (!round.exam) { seen[item.q.id] = right(item) ? 1 : 0; save(SEEN_KEY, seen); }
      renderAsk(true);
    }), foot);
    if (round.exam) tick();
    if (!keep) return;
    if (told) { root.querySelector('.quiz-why').scrollIntoView({ block: 'nearest' }); next.focus({ preventScroll: true }); } else root.querySelector('.chosen')?.focus({ preventScroll: true });
  }
  function handIn() {
    const open = round.list.filter((i) => i.chosen === null);
    if (round.exam && open.length && !round.warned) {
      // Once: go back to the first one left open.
      round.warned = true;
      round.at = round.list.indexOf(open[0]);
      renderAsk();
      root.querySelector('.quiz-why').textContent = t('quiz.open', { n: open.length });
      return;
    }
    finish();
  }

  function renderResult() {
    const { list } = round;
    const good = list.filter(right).length;
    title.textContent = round.name;
    const head = el('div', 'quiz-score');
    head.append(el('b', '', t('quiz.score', { n: good, of: list.length })));
    if (round.exam) head.append(el('span', good >= EXAM_PASS ? 'yes' : 'no', t(good >= EXAM_PASS ? 'quiz.passed' : 'quiz.failed', { pass: EXAM_PASS })));
    const parts = [head];
    const topics = QUIZ_TOPICS.filter((x) => list.some((i) => i.q.topic === x.id));
    if (topics.length > 1) {
      const table = el('div', 'quiz-topics');
      for (const x of topics) {
        const of = list.filter((i) => i.q.topic === x.id);
        const n = of.filter(right).length;
        table.append(el('span', '', words(x)), el('b', n === of.length ? 'yes' : '', `${n}/${of.length}`));
      }
      parts.push(table);
    }
    const wrong = list.filter((i) => !right(i));
    parts.push(wrong.length
      ? row(t('quiz.again'), t('quiz.againHelp', { n: wrong.length }), '', 'restart', () => begin(t('quiz.again'), shuffle(wrong.map((i) => i.q))), true)
      : row(t('quiz.more'), '', '', 'play', () => show('start'), true));
    if (wrong.length) {
      parts.push(el('div', 'mm-label', t('quiz.seeWrong')));
      for (const i of wrong) { const r = row(words(i.q).q, topicName(i.q.topic), '✗', '', () => show('look', i)); r.classList.add('quiz-wrong'); parts.push(r); }
    }
    root.replaceChildren(...parts);
  }

  // ---------- The teacher's page ----------
  function renderCheck() {
    title.textContent = t('quiz.check');
    const notes = load(CHECK_KEY);
    const keep = (id, change) => { notes[id] = { ...notes[id], ...change }; if (!notes[id].ok && !notes[id].text) delete notes[id]; save(CHECK_KEY, notes); counts(); };
    const choose = el('select', 'quiz-select');
    choose.setAttribute('aria-label', t('quiz.orTopic'));
    for (const x of QUIZ_TOPICS) choose.append(new Option('', x.id, false, x.id === checkTopic));
    choose.addEventListener('change', () => { checkTopic = choose.value; renderCheck(); scrollUp(); });
    const total = el('p', 'note');
    function counts() {
      [...choose.options].forEach((o) => { const of = ofTopic(o.value); o.textContent = `${topicName(o.value)} (${of.filter((q) => notes[q.id]?.ok).length}/${of.length})`; });
      total.textContent = t('quiz.checked', { n: QUESTIONS.filter((q) => notes[q.id]?.ok).length, of: QUESTIONS.length, notes: Object.values(notes).filter((n) => n.text).length });
    }
    counts();
    const copyBtn = button('btn', t('quiz.copyNotes'), async () => {
      try { await navigator.clipboard.writeText(quizNotes().map((n) => `${n.id}: ${n.text}`).join('\n')); copyBtn.textContent = t('quiz.copied'); } catch { /* not allowed */ }
    });
    // Pictures are drawn when they come near, as there are many.
    const watcher = new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting) { watcher.unobserve(e.target); e.target.fill(); }
    }, { root: root.closest('.mm-panel'), rootMargin: '400px' });
    const cards = ofTopic(checkTopic).map((q) => {
      const card = el('div', 'quiz-check');
      card.dataset.id = q.id;
      card.style.minHeight = '320px';
      card.fill = () => {
        card.style.minHeight = '';
        const item = { q, order: (q.pics || q.da.a).map((_, i) => i), chosen: undefined };
        const ok = button('btn', '', () => { keep(q.id, { ok: !notes[q.id]?.ok }); mark(); });
        const mark = () => { const on = !!notes[q.id]?.ok; ok.textContent = on ? `✓ ${t('quiz.approved')}` : t('quiz.approve'); ok.classList.toggle('active', on); ok.setAttribute('aria-pressed', String(on)); };
        mark();
        const text = el('textarea', 'quiz-note');
        text.rows = 2;
        text.placeholder = t('quiz.comment');
        text.value = notes[q.id]?.text || '';
        text.addEventListener('input', () => keep(q.id, { text: text.value.trim() }));
        const box = question(item, 'told');
        // A ship at night: first as the student sees it.
        if (/,night$/.test(q.pic)) box.querySelector('.quiz-pic').prepend(picture(q.pic));
        card.replaceChildren(el('div', 'quiz-id', `${q.id} · ${t('quiz.source')}: ${q.src}`), box, ok, text);
      };
      watcher.observe(card);
      return card;
    });
    const tools = el('div', 'quiz-tools');
    tools.append(choose, copyBtn);
    root.replaceChildren(tools, total, ...cards);
  }

  function show(next, item = null) {
    page = next;
    round && (round.look = item);
    root.closest('.mm-panel').classList.toggle('quiz-open', page !== 'start');
    if (page === 'start') renderStart();
    else if (page === 'ask') renderAsk();
    else if (page === 'result') renderResult();
    else if (page === 'check') renderCheck();
    else { title.textContent = topicName(item.q.topic); root.replaceChildren(question(item, 'told')); }
    scrollUp();
  }
  onLangChange(() => show(page, round?.look));

  return {
    /** at: 'check' opens the teacher's page. */
    open(at = 'start') { if (at === 'check' || page !== 'ask') show(at); else show('ask'); },
    /** One step back. False when the quiz itself is to be left. */
    back() {
      if (page === 'start') return false;
      if (page === 'ask') clearInterval(timer);
      show(page === 'look' ? 'result' : 'start');
      return true;
    },
  };
}

/** The teacher's comments: [{ id, text, question }]. */
export function quizNotes() {
  return Object.entries(load(CHECK_KEY)).filter(([, n]) => n.text).map(([id, n]) => ({ id, text: n.text, ok: !!n.ok, question: QUESTIONS.find((q) => q.id === id)?.da.q }));
}
