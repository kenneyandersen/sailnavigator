// Runs a lesson from js/lessons.js: the cards (explanations and questions) and the goal at the top.
// The game stands still while a card is shown. DOM only; the 3D and the boat belong to main.js.

import { t, getLang, onLangChange, formatNumber } from './i18n.js';
import { createSignalPicture, createHorn } from './signals.js';
import { createSchemaCard } from './lesson-schema.js';
import { schemaRows, trueBearing } from './nav.js';
import { createHorizon } from './lesson-horizon.js';
import { createLightPicture, createDrawing } from './light-picture.js';

/**
 * lesson: an entry of LESSONS. picture(kind) => a canvas with a picture of that mark.
 * shipView(id) => a canvas with that ship seen through binoculars, or null; main.js keeps it alive.
 * shipName(id) => its name. onStudy(on) when the student starts or stops sailing round a ship to look at it.
 * placeShip(id) puts that ship in front of the boat, for a card with `meet`; true if the boat had to be moved to open water first.
 * lightClock(id) => the seconds that light on the map counts its pattern in.
 * lineBearing(id) => the direction (degrees) in which that båkelinje is sailed.
 * offLine(id, boat) => metres to the right (+) or left (−) of that båkelinje, for steps with `line`.
 * pastLine(id, boat) => metres past the end of that båkelinje (negative before it).
 * inView(at) => true if the marker at `at` can be seen on the screen; if not, a big arrow shows which way to turn.
 * onWrong(text) when the boat takes the wrong way (a step's `wrong`).
 * getNext(lesson) => the part that follows it, or null. When a part is done the boat sails on to a yellow
 * marker at the start of the next one, which begins there; onPart(lesson) is called when it does.
 * getNextLesson(lesson) => the first part of the next lesson, or null; onLesson(id) opens it.
 * place(id) => where that mark or landmark stands. moveBoat({ x, z, heading }) for a card with `move`.
 * askBridge(id) asks that bridge to open, after a card with `callBridge`.
 * onArrive() when the boat reaches the place it sails to, or has done what the step asks.
 * onDone(lesson) when the last card is reached, onMenu() to go to the main menu.
 * blocked() => true while a menu or dialog lies over the card (it then keeps the keys).
 */
export function createLesson({ lesson: first, picture, shipView, shipName, onStudy, placeShip, sound, lightClock, offLine, pastLine, lineBearing, inView, getNext, getNextLesson, onPart, onLesson, onWrong, onArrive, onDone, onMenu, blocked, place, moveBoat, askBridge }) {
  const cardEl = document.getElementById('lesson-card');
  const goalEl = document.getElementById('lesson-goal');
  const sumEl = document.getElementById('lesson-sum');
  const $ = (sel) => cardEl.querySelector(sel);
  let lesson = first; // the part under way
  let { steps } = lesson;
  let again = null; // a meeting went wrong: { t, steady, heading } until the ship comes again
  const text = (o) => o[getLang()] || o.da;
  const deg3 = (n) => String(Math.round(n + 360) % 360).padStart(3, '0');
  /** Puts in what the student has found: {pmv}, {prv} the last bearing, {off} metres from the boat. */
  const filled = (s) => s.replace('{pmv}', lastTaken ? deg3(lastTaken.reading) : '–').replace('{prv}', lastTaken ? deg3(lastTaken.prv) : '–').replace('{off}', String(offBy));
  let step = 0; // the step the boat is on its way to, or whose cards are shown
  let card = -1; // the card shown, −1 while sailing
  let chosen = null; // the option last chosen in a question
  let blown = false; // the signal the card asks for has been given on the horn
  let fill = null; // the kursretteskema on the card shown (js/lesson-schema.js)
  let sum = null; // the last kursretteskema the student filled in (its definition), to sail by
  let rise = null; // the light over the horizon on the card shown (js/lesson-horizon.js)
  let taken = {}; // the last good bearing of each thing in this part: id => { reading, x, z }
  let lastTaken = null; // the last of them: { reading, prv }
  let offBy = 0; // metres from the boat to the observed place the student has marked
  let seenCount = null; // how many bearings and marks there were when the step began
  let badFor = 0; // seconds the boat has been on the wrong side, or on the wrong course in a traffic lane
  let bridgeSide = null; // the side of the bridge the boat came from, for a step with `until.bridge`
  let bridgeMoved = false; // and that it has begun to open
  let warned = false; // and has been told so
  let blocking = null; // the ship the boat was in the way of last
  let ready = false; // the work on the chart is right; the step goes on when the chart is closed
  let spotted = false; // the boat has come near a place that is hidden until then (at.near)
  let nearest = Infinity; // how near the boat has been to such a place
  let finished = false; // the part is done
  let astray = false; // the boat is where the step says is wrong (told once per visit)
  let slipFor = 0; // seconds a course from the step's `until.wrong` has been held
  let held = 0; // seconds the boat has done what the step's `until` asks for
  let chartSeen = false; // the chart has been opened (`until: { chart: true }`)
  let found = false; // the boat has been on the step's båkelinje (no remark before that)
  let study = null; // sailing round a ship before going on: { id, card (to go on from) }
  let sky = null; // the student's own choice of night (true) or day (false), until the next card
  let skyFree = false; // the lesson has shown the ships both by day and by night, so the student may choose
  let turned = false; // the bow has pointed along the step's båkelinje (no big arrow after that)

  const cards = () => steps[step]?.cards || [];
  const solved = () => (fill ? fill.solved : rise ? rise.solved : cards()[card].blow ? blown : solvedQuestion());
  const solvedQuestion = () => cards()[card].answer === undefined || chosen === cards()[card].answer;
  const following = () => (finished ? getNext(lesson) : null);
  /** The ship to sail round from this card: offered on the last card of the step that shows one. */
  const studyShip = () => {
    const c = cards()[card];
    if (!c.view || c.study === false || cards().slice(card + 1).some((n) => n.view)) return null;
    return c.study || c.view;
  };
  const isLast = () => step === steps.length - 1 && card === cards().length - 1;

  function button(label, onClick, primary) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = `btn${primary ? ' primary' : ''}`;
    b.textContent = label;
    b.addEventListener('click', onClick);
    return b;
  }

  function render(focus) {
    goalEl.classList.toggle('hidden', card >= 0 || (finished && !following()));
    goalEl.classList.toggle('to-next', finished);
    sumEl.classList.add('hidden');
    cardEl.classList.toggle('hidden', card < 0);
    goalEl.classList.toggle('studying', !!study);
    goalEl.querySelector('.lesson-study').classList.toggle('hidden', !study);
    if (study) {
      goalEl.querySelector('.lesson-goal-text').textContent = t('lesson.studyGoal', { name: shipName(study.id) });
      document.getElementById('btn-study-light').textContent = t(isNight() ? 'lesson.studyDay' : 'lesson.studyNight');
      return;
    }
    if (card >= 0) document.getElementById('lesson-turn').classList.add('hidden');
    if (card < 0) {
      const next = following();
      if (next) goalEl.querySelector('.lesson-goal-text').textContent = t('lesson.toNext', { n: next.part, title: text(next).title });
      else if (!finished) {
        // {dv} in a goal: the student's own result, so it need not be remembered while sailing.
        const { goal } = text(steps[step]);
        const useSum = !!sum && goal.includes('{dv}');
        goalEl.querySelector('.lesson-goal-text').textContent = useSum ? goal.replace('{dv}', String(schemaRows(sum).at(-1).value).padStart(3, '0')) : goal;
        sumEl.classList.toggle('hidden', !useSum);
        if (useSum) sumEl.replaceChildren(createSchemaCard({ ...sum, ask: false }).el);
      }
      return;
    }
    const c = cards()[card];
    const words = text(c);
    $('.lesson-title').textContent = words.title;
    const pics = [...(c.view ? [shipView(c.view)] : []), ...(c.marks || []).map((kind) => picture(kind)), ...(c.lights || []).map((light) => createLightPicture(light, { strip: c.strip !== false, buoy: c.buoy, clock: c.inStepWith && (() => lightClock(c.inStepWith)) })),
      ...(c.drawings || []).map(createDrawing),
      ...(c.signals || []).map((s) => createSignalPicture(s, (p) => sound.play(p)))];
    $('.lesson-pics').replaceChildren(...pics.map((pic, i) => {
      const fig = document.createElement('figure');
      fig.append(pic);
      if (words.captions) {
        const cap = document.createElement('figcaption');
        cap.textContent = words.captions[i];
        fig.append(cap);
      }
      return fig;
    }));
    if (fill) {
      const fig = document.createElement('figure');
      fig.className = 'fill-figure';
      fig.append(fill.el);
      $('.lesson-pics').prepend(fig);
    }
    if (rise) {
      const fig = document.createElement('figure');
      fig.append(rise.el);
      $('.lesson-pics').prepend(fig);
    }
    cardEl.classList.toggle('with-schema', !!fill || !!rise);
    $('.lesson-pics').classList.toggle('wide', !!c.view);
    cardEl.classList.toggle('with-view', !!c.view);
    $('.lesson-text').replaceChildren(...words.text.map((line) => {
      const p = document.createElement('p');
      p.textContent = filled(line);
      return p;
    }));
    const optionsEl = $('.lesson-options');
    optionsEl.replaceChildren(...(words.options || []).map((label, i) => {
      const b = button(label, () => { chosen = i; render(true); });
      if (i === chosen) b.classList.add(i === c.answer ? 'right' : 'wrong');
      b.disabled = solved();
      return b;
    }));
    const reply = $('.lesson-reply');
    reply.textContent = chosen === null ? '' : words.why[chosen];
    if (c.blow) {
      reply.textContent = blown ? words.right : '';
      if (!blown) optionsEl.replaceChildren(createHorn((on) => { if (on) reply.textContent = ''; sound.horn(on); }, (given) => {
        // Five short blasts are the fewest: more is right too.
        blown = c.blow === 'sssss' ? /^s{5,}$/.test(given) : given === c.blow;
        if (blown) {
          render(true);
          if (c.reply) setTimeout(() => sound.signal(c.reply, 350, 45), 1500); // the answer from a ship further away
        }
        else reply.textContent = given.includes('?') ? t('lesson.hornBetween') : t('lesson.hornWrong', { given: [...given].map((g) => t(g === 'l' ? 'lesson.long' : 'lesson.short')).join(', ') });
      }));
    }
    if (c.schema?.ask) reply.textContent = fill.reply || '';
    if (rise) reply.textContent = rise.state ? words[rise.state] : '';
    reply.classList.toggle('right', c.schema?.ask ? fill.solved : rise ? rise.solved : c.blow ? blown : chosen !== null && solved());
    const buttons = [];
    if (c.schema?.ask && !fill.solved) {
      if (card > 0) buttons.push(button(t('lesson.back'), back));
      if (fill.canShow) buttons.push(button(t('fill.show'), () => { fill.reveal(); fill.reply = t('fill.shown'); render(true); }));
      buttons.push(button(t('fill.check'), checkFill, true));
    } else if (isLast()) {
      const toMenu = () => { next(); onMenu(); };
      const part = getNext(lesson);
      if (part) buttons.push(button(t('lesson.menu'), toMenu), button(t('lesson.nextPart'), next, true));
      else {
        const after = getNextLesson(lesson);
        buttons.push(button(t('lesson.stay'), next), button(t('lesson.menu'), toMenu, !after));
        if (after) buttons.push(button(t('lesson.nextLesson'), () => onLesson(after.id), true));
      }
    } else if (solved()) {
      if (card > 0) buttons.push(button(t('lesson.back'), back));
      const ship = studyShip();
      if (ship) buttons.push(button(t('lesson.study', { name: shipName(ship) }), () => startStudy(ship)));
      const sailing = card === cards().length - 1;
      buttons.push(button(t(sailing ? 'lesson.sail' : 'lesson.next'), next, true));
    }
    $('.lesson-buttons').replaceChildren(...buttons);
    if (focus) {
      cardEl.scrollTop = 0;
      // The keyboard goes on from the main button; a question has none until it is answered right.
      ($('.lesson-buttons .primary') || cardEl).focus({ preventScroll: true });
      if (chosen !== null) reply.scrollIntoView({ block: 'nearest' });
    }
  }

  function checkFill() {
    fill.reply = fill.check() || t('fill.right');
    render(fill.solved);
    $('.lesson-reply').scrollIntoView({ block: 'nearest' });
  }

  function show(i) {
    card = i;
    newFill();
    if (cards()[card].move) moveBoat(cards()[card].move);
    sky = null;
    if (steps.slice(0, step + 1).some((s, j) => (s.cards || []).some((c, k) => (j < step || k <= i) && c.night !== undefined && c.night !== !!lesson.night))) skyFree = true;
    if (cards()[card].meet && placeShip(cards()[card].meet)) onWrong(t('lesson.movedBack'));
    // Going back to a question that has been answered shows the answer.
    chosen = null;
    blown = false;
    sound.hush();
    if (isLast() && !finished) onDone(lesson);
    render(true);
  }
  function newFill() {
    const { schema, horizon } = cards()[card];
    rise = horizon ? createHorizon(horizon, () => { render(rise.solved); $('.lesson-reply').scrollIntoView({ block: 'nearest' }); }) : null;
    fill = schema ? createSchemaCard(schema) : null;
    fill?.el.addEventListener('done', checkFill);
  }
  function back() {
    show(card - 1);
    if (cards()[card].schema?.ask) { fill.reveal(); render(true); }
    if (rise) { rise.solve(); rise.state = 'right'; render(true); }
    if (cards()[card].answer !== undefined) { chosen = cards()[card].answer; render(true); }
    if (cards()[card].blow) { blown = true; render(true); }
  }
  function next() {
    if (card < cards().length - 1) { show(card + 1); return; }
    leave();
  }
  // The card is put away, and the boat can sail freely with the ship in view until the student goes on.
  function startStudy(id) {
    sky = isNight();
    study = { id, card };
    card = -1;
    document.activeElement?.blur();
    render();
    onStudy(true);
  }
  function endStudy() {
    card = study.card;
    study = null;
    onStudy(false);
    next();
  }
  document.getElementById('btn-study-done').addEventListener('click', endStudy);
  document.getElementById('btn-study-light').addEventListener('click', (e) => { turnSky(); e.currentTarget.blur(); });
  const isNight = () => sky ?? nightAt(card);
  function turnSky() {
    sky = !isNight();
    if (study) render();
  }
  /** Is it night when card number `at` of this step is shown (−1: before the first)? */
  function nightAt(at) {
    let dark = !!lesson.night;
    steps.slice(0, step + 1).forEach((s, i) => (s.cards || []).forEach((c, j) => {
      if ((i < step || finished || j <= at) && c.night !== undefined) dark = c.night;
    }));
    return dark;
  }
  /** The fog now: what the last card that says something about it has brought. */
  function fogNow() {
    let fog = lesson.fog || 'none';
    steps.slice(0, step + 1).forEach((s, i) => (s.cards || []).forEach((c, j) => {
      if ((i < step || finished || j <= card) && c.fog) ({ fog } = c);
    }));
    return fog;
  }
  function leave() {
    sound.hush();
    const { callBridge } = cards().find((c) => c.callBridge) || {};
    if (callBridge) askBridge(callBridge);
    sum = cards().filter((c) => c.schema?.ask).at(-1)?.schema || sum;
    card = -1;
    chosen = null;
    astray = false;
    found = false;
    turned = false;
    held = 0;
    slipFor = 0;
    chartSeen = false;
    again = null;
    fill = null;
    rise = null;
    seenCount = null;
    ready = false;
    badFor = 0;
    bridgeSide = null;
    bridgeMoved = false;
    warned = false;
    spotted = false;
    nearest = Infinity;
    if (step < steps.length - 1) step++;
    else finished = true;
    document.activeElement?.blur(); // the arrow keys steer again
    render();
  }
  function arrive() {
    onArrive();
    if (finished) { begin(getNext(lesson)); return; }
    if (cards().length) show(0);
    else leave();
  }

  /** Starts a part: at the beginning, or when the boat reaches its yellow marker. */
  function begin(part) {
    lesson = part;
    ({ steps } = part);
    sky = null;
    step = 0;
    card = -1;
    finished = false;
    taken = {};
    onPart(part);
    if (steps[0].at) render();
    else arrive();
  }

  /** Diagnostics: jumps to the last card of the part under way. Returns where the boat should be: { x, z, heading }. */
  function toEnd() {
    if (study) { study = null; onStudy(false); }
    step = steps.length - 1;
    finished = false;
    astray = false;
    // A step without a place (until) ends near the start of the next part.
    const at = steps[step].at || getNext(lesson)?.start || lesson.start;
    const from = steps[step - 1]?.at || lesson.start;
    show(cards().length - 1);
    return { x: at.x, z: at.z, heading: ((Math.atan2(at.x - from.x, from.z - at.z) * 180) / Math.PI + 360) % 360 };
  }

  // While a card is shown the keys belong to it: no steering, and Enter and Space press the button.
  window.addEventListener('keydown', (e) => {
    if (card < 0 || blocked()) return;
    if (e.target.closest?.('.fill')) return; // so do the fields of the kursretteskema (js/lesson-schema.js)
    if (e.target.classList?.contains('horn-btn')) return; // it handles its own keys (js/signals.js)
    e.stopPropagation();
    if (e.repeat && (e.code === 'Enter' || e.code === 'Space')) e.preventDefault(); // a key held down from steering
  }, true);
  onLangChange(() => { if (card >= 0) newFill(); render(); });

  const arrow = goalEl.querySelector('.lesson-arrow');
  const distEl = goalEl.querySelector('.lesson-dist');
  const turnEl = document.getElementById('lesson-turn');
  const turnArrow = turnEl.querySelector('.lesson-turn-arrow');
  const turnText = turnEl.querySelector('.lesson-turn-text');
  let turnSide = 1; // 1 = right, −1 = left

  /** The big arrow at the side of the screen while the marker is out of sight. rel: degrees from the bow, −180..180. */
  function showTurn(at, rel, dist) {
    // Without a column (hidden) the student finds the way alone, and only gets the arrow after sailing past.
    const on = at.hidden || at.chartOnly ? Math.abs(rel) > 100 : !inView(at);
    turnEl.classList.toggle('hidden', !on);
    if (!on) return;
    // Right astern the side would flicker, so it stays until the marker is clearly on the other side.
    if (Math.abs(rel) < 165) turnSide = rel < 0 ? -1 : 1;
    turnEl.classList.toggle('left', turnSide < 0);
    turnEl.classList.toggle('to-next', finished);
    turnArrow.style.transform = `rotate(${Math.round(rel)}deg)`;
    turnText.textContent = Math.abs(rel) > 120 ? `${t('lesson.behind')} ${dist}` : dist;
  }
  /** The big arrow while the boat turns on to a båkelinje. rel: degrees from the bow to the line's direction. */
  function showLineTurn(rel) {
    turnEl.classList.remove('hidden', 'to-next');
    turnEl.classList.toggle('left', rel < 0);
    turnArrow.style.transform = `rotate(${Math.round(rel)}deg)`;
    turnText.textContent = t(rel < 0 ? 'lesson.turnPort' : 'lesson.turnStarboard');
  }
  /** A step with `until`: is the boat doing it? Shows the speed or course, and the seconds left to hold it. */
  function watch(u, boat, dt, { compass, chartOpen, sectorAt, deviation, meeting, noRoom, variation, bearings, chart, bridge }) {
    arrow.classList.add('hidden');
    turnEl.classList.add('hidden');
    if (u.transit) {
      // Two things in line (overét): the angle between them, seen from the boat, has to close.
      const [a, b] = u.transit.map((id) => trueBearing(boat.x, boat.z, place(id).x, place(id).z));
      const gap = Math.abs(((a - b + 540) % 360) - 180);
      distEl.textContent = `${formatNumber(gap, 0)}°`;
      if (gap < 0.8) arrive();
      return;
    }
    if (u.bearing || u.plot || u.fix) { chartWork(u, boat, { chartOpen, variation, bearings, chart }); return; }
    if (u.bridge) {
      const b = bridge(u.bridge);
      const side = b.sideOf(boat.z);
      bridgeSide ??= side;
      if (b.state !== 'closed') bridgeMoved = true;
      else if (bridgeMoved && side === bridgeSide) { bridgeMoved = false; onWrong(t('lesson.bridgeClosed')); }
      distEl.textContent = '';
      if (side !== bridgeSide && Math.abs(boat.z - b.z) > 25) arrive();
      return;
    }
    if (u.chart) {
      distEl.textContent = '';
      if (chartOpen) chartSeen = true;
      else if (chartSeen) arrive();
      return;
    }
    if (u.sector) {
      held = sectorAt(u.sector) === u.colour ? held + dt : 0;
      distEl.textContent = held ? `${Math.max(1, Math.ceil(u.hold - held))} s` : ''; // the student looks at the light, not here
      if (held >= u.hold) arrive();
      return;
    }
    if (u.meet) {
      if (again) {
        // The ship comes again when the boat has stopped turning, so it is placed ahead of the course that is sailed.
        again.t += dt;
        again.steady = Math.abs(((boat.heading - again.heading + 540) % 360) - 180) < 2 * dt ? again.steady + dt : 0;
        again.heading = boat.heading;
        distEl.textContent = '';
        if (again.steady < 1 && again.t < 10) return;
        again = null;
        if (placeShip(u.meet)) onWrong(t('lesson.movedBack'));
        return;
      }
      const { result, bearing, range } = meeting(u.meet);
      // Taken with the hand compass, so it is misvisende.
      distEl.textContent = t('lesson.bearing', { bearing: String(Math.round(bearing - variation + 360) % 360).padStart(3, '0'), range: Math.round(range / 10) * 10 });
      if (result === 'ok') arrive();
      else if (!result && noRoom) { placeShip(u.meet); onWrong(t('lesson.movedBack')); }
      else if (result) { onWrong(t(`lesson.meet.${result}`)); again = { t: 0, steady: 0, heading: boat.heading }; }
      return;
    }
    if (u.onLine) {
      const turn = ((lineBearing(u.onLine) - boat.heading + 540) % 360 + 360) % 360 - 180;
      const m = offLine(u.onLine, boat);
      const past = pastLine(u.onLine, boat) > 20;
      if (past && !astray) onWrong(t('lesson.linePast'));
      else if (!past && turned && Math.abs(m) > 16 && !astray) onWrong(t(m > 0 ? 'lesson.offRight' : 'lesson.offLeft'));
      astray = past || (turned && Math.abs(m) > (astray ? 8 : 16));
      if (Math.abs(turn) < 12) turned = true;
      if (!turned) showLineTurn(turn);
      held = !past && Math.abs(m) < 6 && Math.abs(turn) < 2.5 && boat.speedKn > 1 ? held + dt : 0;
      distEl.textContent = held ? `${Math.max(1, Math.ceil(u.hold - held))} s` : '';
      if (held >= u.hold) arrive();
      return;
    }
    // Another course held steady, which shows how the student has reckoned.
    const slip = (u.wrong || []).find((w) => Math.abs(((compass - w.course + 540) % 360) - 180) < 1.5 && boat.speedKn > 1);
    slipFor = slip ? slipFor + dt : 0;
    if (!slip) astray = false;
    else if (slipFor > 4 && !astray) { astray = true; onWrong(text(slip)); }
    const off = Math.abs(((compass - u.course + 540) % 360) - 180);
    const over = boat.courseOverGround ?? boat.heading;
    const doing = u.over !== undefined ? Math.abs(((over - u.over + 540) % 360) - 180) <= u.within && boat.speedKn > 6 : u.kn ? boat.speedKn >= u.kn[0] && boat.speedKn <= u.kn[1] : off <= u.within && boat.speedKn > 1;
    held = doing ? held + dt : 0;
    const now = u.kn ? `${formatNumber(Math.abs(boat.speedKn), 1)} kn` : `${String(Math.round(compass) % 360).padStart(3, '0')}°${u.dv ? ` · dv ${Math.abs(Math.round(deviation))}° ${deviation > 0.5 ? t('east') : deviation < -0.5 ? t('west') : ''}` : ''}${u.track ? ` · ${t('lesson.over', { course: String(Math.round(over) % 360).padStart(3, '0') })}` : ''}`;
    distEl.textContent = doing ? `${now} · ${Math.max(1, Math.ceil(u.hold - held))} s` : now;
    if (held >= u.hold) arrive();
  }

  /** Taking bearings (u.bearing: ids), drawing them on the chart (u.plot: ids) and marking the observed place (u.fix: metres). */
  function chartWork(u, boat, { chartOpen, variation, bearings, chart }) {
    const marked = () => chart.userMarks.filter((m) => m.type === 'obs');
    seenCount ??= { bearings: bearings.length, marks: marked().length };
    const near = (a, b) => Math.abs(((a - b + 540) % 360 + 360) % 360 - 180);
    if (ready) {
      if (!chartOpen) arrive();
      return;
    }
    if (bearings.length < seenCount.bearings) seenCount.bearings = bearings.length; // cleared
    for (const b of bearings.slice(seenCount.bearings)) {
      seenCount.bearings++;
      const ids = u.bearing || [];
      const prv = b.reading + variation;
      const id = ids.find((n) => near(prv, trueBearing(b.x, b.z, place(n).x, place(n).z)) <= 3);
      if (!id) { if (u.bearing) onWrong(t('lesson.aim', { name: place(ids.find((n) => !taken[n]) || ids[0]).name })); continue; }
      lastTaken = { reading: b.reading, prv };
      taken[id] = { ...lastTaken, x: b.x, z: b.z };
      if (ids.some((n) => !taken[n])) onWrong(t('lesson.bearingNext', { name: place(ids.find((n) => !taken[n])).name }));
    }
    if (u.bearing) {
      const done = u.bearing.filter((id) => taken[id]).length;
      distEl.textContent = u.bearing.length > 1 ? t('lesson.count', { n: done, of: u.bearing.length }) : '';
      if (done === u.bearing.length) arrive();
      return;
    }
    if (u.plot) {
      for (const p of [...chart.plots]) {
        const want = u.plot.includes(p.target.id) && taken[p.target.id];
        const off = want ? near(p.bearing, want.prv) : 999;
        if (off <= 1.5) continue;
        // The line is taken away again, and a remark tells why.
        chart.plots.splice(chart.plots.indexOf(p), 1);
        onWrong(t(!want ? 'lesson.plotOther' : near(p.bearing, want.reading) < 0.6 ? 'lesson.plotForgot' : near(p.bearing, want.reading - variation) < 0.6 ? 'lesson.plotSign' : 'lesson.plotSum', { name: p.target.name }));
      }
      const done = u.plot.filter((id) => chart.plots.some((p) => p.target.id === id)).length;
      distEl.textContent = u.plot.length > 1 ? t('lesson.count', { n: done, of: u.plot.length }) : '';
      if (done === u.plot.length) { ready = true; onWrong(t(done > 1 ? 'lesson.plotsRight' : 'lesson.plotRight')); }
      return;
    }
    distEl.textContent = '';
    const marks = marked();
    if (marks.length < seenCount.marks) seenCount.marks = marks.length;
    if (marks.length === seenCount.marks) return;
    seenCount.marks = marks.length;
    const m = marks.at(-1);
    offBy = Math.round(Math.hypot(m.x - boat.x, m.z - boat.z));
    if (offBy <= u.fix) { ready = true; onWrong(t('lesson.fixRight', { m: offBy })); } else onWrong(t('lesson.fixWrong', { m: Math.round(offBy / 10) * 10 }));
  }

  /** Rules that are watched while the boat sails to a step: `keep` and never being in the way of a ship. */
  function rules(boat, dt, { fromMiddle, tssAt, impeded }) {
    const ship = impeded(boat);
    if (ship && ship !== blocking) onWrong(t('lesson.impede', { name: ship.name }));
    blocking = ship;
    const { keep } = steps[step];
    if (!keep || finished) return;
    let wrong = null;
    if (keep.starboard) {
      // Metres to starboard of the middle of the channel, for a boat going the way this one does.
      const off = fromMiddle(keep.starboard, boat);
      if (off !== null && off < -2) wrong = 'lesson.keepStarboard';
    } else {
      const at = tssAt(boat.x, boat.z);
      if (at?.lane && boat.speedKn > 1) {
        const turn = Math.abs(((boat.heading - at.lane.dir + 540) % 360) - 180);
        if ((keep.lane === 'cross' || (keep.lane === 'leave' && at.lane.dir === 270)) && Math.abs(turn - 90) > 20) wrong = 'lesson.crossSquare';
        if (keep.lane === 'follow' && at.lane.dir === 90 && turn > 30) wrong = 'lesson.followLane';
      }
    }
    badFor = wrong ? badFor + dt : 0;
    if (!wrong) warned = false;
    else if (badFor > 1.5 && !warned) { warned = true; onWrong(t(wrong)); }
  }

  if (!steps[0].at) arrive();
  else render();

  return {
    toEnd,
    /** Day or night as the student likes, once `skyFree`; the next card sets it back to what it tells about. */
    turnSky,
    get skyFree() { return skyFree; },
    get paused() { return card >= 0; },
    get state() { return { id: lesson.id, step, steps: steps.length, card, finished }; },
    /**
     * What to mark on the chart: the target, and for a chartOnly step also while the last card before it is
     * shown, so the mark is there when the card tells about it.
     */
    get chartTarget() {
      const next = steps[step + 1]?.at;
      if (card >= 0 && card === cards().length - 1 && next?.chartOnly) return next;
      return this.target;
    },
    /**
     * What to look at: the id of something on the map, a place { x, z }, or null. While a card is shown it is what
     * the card tells about; while sailing it is what the eye button keeps in view.
     */
    get focus() {
      if (study) return study.id;
      if (card >= 0) { const c = cards()[card]; return c.look ?? c.view ?? c.inStepWith ?? null; }
      const next = following();
      if (next) return { x: next.start.x, z: next.start.z };
      if (finished) return null;
      const s = steps[step];
      if (s.look === false) return null;
      const place = s.at && !s.at.hidden && !s.at.chartOnly ? { x: s.at.x, z: s.at.z } : null;
      return s.look ?? s.until?.meet ?? s.sector ?? s.until?.sector ?? ((s.line || s.until?.onLine) && `${s.line || s.until.onLine}-front`) ?? (s.cards || []).find((c) => c.inStepWith)?.inStepWith ?? place;
    },
    /** The id of what the card tells about, once its question (if any) is answered; otherwise null. */
    get fog() { return fogNow(); },
    /** The current and wind now: { current: [towards, kn], wind: [from, m/s] }, as the last card that has `drift` says. */
    get drift() {
      let drift = null;
      if (finished) return drift;
      steps.slice(0, step + 1).forEach((s, i) => (s.cards || []).forEach((c, j) => {
        if ((i < step || j <= card) && c.drift) ({ drift } = c);
      }));
      return drift;
    },
    /** The boat is not shown on the chart: the last card with `blind` says so (true or false). */
    get blind() {
      let blind = false;
      steps.slice(0, step + 1).forEach((s, i) => (s.cards || []).forEach((c, j) => {
        if ((i < step || finished || j <= card) && c.blind !== undefined) ({ blind } = c);
      }));
      return blind;
    },
    /** The student has learned to call the bridge, so the button for it may show. */
    get mayCallBridge() { return steps.slice(0, finished ? steps.length : step).some((s) => (s.cards || []).some((c) => c.callBridge)); },
    /** The most the boat can do in this part, or null for no limit. */
    get maxKn() { return (!finished && lesson.maxKn) || null; },
    get told() { return card >= 0 && solved() ? this.focus : null; },
    /**
     * Is it night? As the part says, until a card changes it (`night`: true or false); then it stays so.
     * Worked out from the card shown, so it is also right after "Tilbage" and after a jump.
     */
    get night() {
      return isNight();
    },
    /** The ids of the parts to be seen: this one, and the next one too when the boat is on its way to it. */
    get partsInSight() {
      const next = following();
      return next ? [lesson.id, next.id] : [lesson.id];
    },
    /** Where to sail now: { x, z, r }, or null; part: the number of the next part, if it is its marker. */
    get target() {
      if (card >= 0 || study) return null;
      const next = following();
      if (next) return { x: next.start.x, z: next.start.z, r: 25, part: next.part };
      const at = (!finished && steps[step].at) || null;
      return at?.near ? { ...at, hidden: !spotted } : at;
    },
    /** The student is meeting another ship, or is about to. */
    get meeting() { return !finished && !!steps[step].until?.meet; },
    /** dt: seconds since the last time; env: { compass: the course it shows, chartOpen, sectorAt(id) => the colour of that vinkelfyr }. */
    update(boat, dt, env) {
      if (study) { turnEl.classList.add('hidden'); return; }
      if (card < 0 && !finished && steps[step].until) { watch(steps[step].until, boat, dt, env); return; }
      const at = this.target;
      if (!at) { turnEl.classList.add('hidden'); return; }
      const dx = at.x - boat.x;
      const dz = at.z - boat.z;
      const d = Math.hypot(dx, dz);
      if (d < at.r && (!at.inLine || Math.abs(offLine(at.inLine, boat)) < 5)) { arrive(); return; }
      if (at.near && !finished) {
        // Hidden until the boat is near it. A course that is wrong goes past, and then a remark says so.
        if (d < at.near) spotted = true;
        nearest = Math.min(nearest, d);
        if (!spotted && !astray && nearest < 250 && d > nearest + 40) { astray = true; spotted = true; onWrong(text(steps[step]).miss); }
      }
      rules(boat, dt, env);
      const { wrong } = steps[step];
      if (wrong && !finished) {
        const inside = [].concat(wrong).find((w) => Math.hypot(w.at.x - boat.x, w.at.z - boat.z) < w.at.r);
        if (inside && !astray) onWrong(text(inside));
        astray = !!inside;
      }
      const { sector } = steps[step];
      if (sector && !finished) {
        const c = env.sectorAt(sector);
        if (c === 'W') { found = true; astray = false; }
        else if (found && !astray) { astray = true; onWrong(t(c === 'R' ? 'lesson.sectorRed' : c === 'G' ? 'lesson.sectorGreen' : 'lesson.sectorNone')); }
      }
      const { line } = steps[step];
      if (line && !finished) {
        const m = offLine(line, boat);
        if (turned && Math.abs(m) < 8) { found = true; astray = false; }
        else if (found && Math.abs(m) > 16 && !astray) { astray = true; onWrong(t(`${m > 0 ? 'lesson.offRight' : 'lesson.offLeft'}${lesson.night ? 'Night' : ''}`)); }
      }
      arrow.classList.toggle('hidden', !!(at.hidden || at.chartOnly));
      const rel = ((((Math.atan2(dx, -dz) * 180) / Math.PI - boat.heading + 180) % 360) + 360) % 360 - 180;
      arrow.style.transform = `rotate(${Math.round(rel)}deg)`;
      const dist = `${formatNumber(Math.round(d / 10) * 10, 0)} m`;
      distEl.textContent = dist;
      const alongLine = line && !finished ? ((lineBearing(line) - boat.heading + 540) % 360 + 360) % 360 - 180 : 0;
      if (Math.abs(alongLine) < 12) turned = true;
      if (line && !turned) showLineTurn(alongLine);
      else showTurn(at, rel, dist);
    },
  };
}
