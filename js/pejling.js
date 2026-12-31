// Pejling med håndkompas: a sighting view with a hand bearing compass, a list of bearings taken,
// pejlelinjer the student plots on the chart, and facit.
//
// The hand compass has no deviation, only variation: reading = true bearing − variation (East +),
// plus a small hand shake of about ±1–2°. The student converts the reading to true (rv) and plots it.

import { t, formatNumber } from './i18n.js';
import { norm360, trueBearing } from './nav.js';

const TURN_RATE = 40; // degrees per second with the arrow keys
const DRAG = 0.15; // degrees per pixel dragged
const TARGET_CONE = 4; // degrees either side of the sight line an object counts as the one sighted

const pad3 = (n) => `${String(n).padStart(3, '0')}°`;

function clock(date) {
  return date.toLocaleTimeString('da-DK', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

/** Draws the hand compass as a tape around the reading, with the reading in the middle. */
function drawTape(ctx, w, h, reading) {
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = 'rgba(12, 18, 26, 0.8)';
  ctx.fillRect(0, 0, w, h);
  const pxPerDeg = w / 50;
  ctx.strokeStyle = '#eef3f7';
  ctx.fillStyle = '#eef3f7';
  ctx.textAlign = 'center';
  ctx.font = '600 13px system-ui, sans-serif';
  for (let d = Math.floor(reading) - 26; d <= reading + 26; d++) {
    const x = w / 2 + (d - reading) * pxPerDeg;
    const big = d % 10 === 0;
    const mid = d % 5 === 0;
    ctx.lineWidth = big ? 2 : 1;
    ctx.beginPath();
    ctx.moveTo(x, h);
    ctx.lineTo(x, h - (big ? 16 : mid ? 11 : 6));
    ctx.stroke();
    if (big) ctx.fillText(pad3(norm360(d)).replace('°', ''), x, h - 22);
  }
  ctx.strokeStyle = '#e63946';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(w / 2, 0);
  ctx.lineTo(w / 2, h);
  ctx.stroke();
}

/**
 * opts: { boat, getVariation, items (marks, landmarks, beacons), chartView, chartData, input, onChange }
 * Returns { active, yaw, fov, toggle(), update(dt, now) }.
 */
export function createPejling({ boat, getVariation, getSelfCalc = () => false, items, chartView, chartData }) {
  // The hand compass reading is misvisende (mv); the chart needs retvisende (rv): rv = mv + E (v−, ø+).
  const $ = (id) => document.getElementById(id);
  const sightEl = $('sight');
  const tape = $('sight-tape');
  const tapeCtx = tape.getContext('2d');
  const readoutEl = $('sight-readout');
  const listEl = $('bearings-list');
  const panelEl = $('bearings');
  const facitBtn = $('btn-facit');
  const plotBtn = $('btn-plot');
  const bannerEl = $('chart-banner');
  const dialogEl = $('plot-dialog');
  const dialogInput = $('plot-bearing');
  const dialogTarget = $('plot-target');
  const sourceEl = $('plot-source');
  const schemaEl = $('plot-schema');
  const kindInputs = [...document.querySelectorAll('input[name="plot-kind"]')];
  const kind = () => kindInputs.find((r) => r.checked).value;
  const parseBearing = () => {
    const v = Number(String(dialogInput.value).replace(',', '.'));
    return dialogInput.value.trim() !== '' && Number.isFinite(v) ? norm360(v) : null;
  };
  /** The true bearing to plot, from what is entered (mv is converted with the variation). */
  function trueFromInput() {
    const v = parseBearing();
    if (v === null) return null;
    return kind() === 'mv' ? norm360(v + getVariation()) : v;
  }
  let selectedReading = null; // the reading of the bearing picked from the list
  function renderSchema() {
    const selfCalc = getSelfCalc();
    // The student works out Pejl.rv: the input is the true bearing, and the schema shows "?".
    document.querySelector('#plot-form .radios').closest('.field').classList.toggle('hidden', selfCalc);
    if (selfCalc) kindInputs.find((r) => r.value === 'rv').checked = true;
    if (selfCalc) {
      schemaEl.classList.remove('hidden');
      $('plot-input-label').textContent = t('plotSelfCalc');
      const variation = getVariation();
      const w = t('west').toLowerCase();
      const e = t('east').toLowerCase();
      $('ps-rule').textContent = `(${w}−, ${e}+)`;
      $('ps-var').textContent = variation === 0 ? '0°' : `${Math.abs(variation)}° ${variation > 0 ? t('east') : t('west')}`;
      $('ps-mv').textContent = selectedReading === null ? '–' : pad3(selectedReading);
      $('ps-rv').textContent = '?';
      return;
    }
    const mvMode = kind() === 'mv';
    $('plot-input-label').textContent = mvMode ? 'Pejl.mv' : 'Pejl.rv';
    schemaEl.classList.toggle('hidden', !mvMode);
    const v = parseBearing();
    const variation = getVariation();
    const w = t('west').toLowerCase();
    const e = t('east').toLowerCase();
    $('ps-rule').textContent = `(${w}−, ${e}+)`;
    $('ps-var').textContent = variation === 0 ? '0°' : `${Math.abs(variation)}° ${variation > 0 ? t('east') : t('west')}`;
    $('ps-mv').textContent = v === null ? '–' : pad3(Math.round(v) % 360);
    $('ps-rv').textContent = v === null ? '–' : pad3(Math.round(norm360(v + variation)) % 360);
  }
  dialogInput.addEventListener('input', renderSchema);
  kindInputs.forEach((r) => r.addEventListener('change', renderSchema));
  sourceEl.addEventListener('change', () => {
    const b = bearings.find((x) => String(x.n) === sourceEl.value);
    selectedReading = b ? b.reading : null;
    if (b && !getSelfCalc()) {
      kindInputs.find((r) => r.value === 'mv').checked = true;
      dialogInput.value = String(b.reading);
    }
    renderSchema();
  });

  const state = { active: false, yaw: 0, fov: 55, reading: 0 };
  const bearings = [];
  chartData.plots = [];
  chartData.facit = null;
  const keys = new Set();
  let showFacit = false;
  let plotTarget = null;

  // ----- Sighting view -----
  function setActive(on) {
    state.active = on;
    document.body.classList.toggle('sighting', on);
    sightEl.classList.toggle('hidden', !on);
    if (on) {
      state.yaw = boat.heading;
      state.fov = 55;
      renderPanel();
    }
    panelEl.classList.toggle('hidden', !on && !chartView.isOpen);
  }

  window.addEventListener('keydown', (e) => {
    if (e.target.closest && e.target.closest('input, select, form')) return;
    if (e.code === 'KeyP') setActive(!state.active);
    if (!state.active) return;
    if (e.code === 'Enter') take();
    if (e.code === 'Escape') setActive(false);
    if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') keys.add(e.code);
  });
  window.addEventListener('keyup', (e) => keys.delete(e.code));

  // Drag anywhere on the sighting view (it covers the screen) to turn the sight; buttons keep their clicks.
  const dragArea = sightEl;
  let drag = null;
  dragArea.addEventListener('pointerdown', (e) => {
    if (!state.active || e.target.closest('button')) return;
    drag = { id: e.pointerId, x: e.clientX };
    try { dragArea.setPointerCapture(e.pointerId); } catch { /* synthetic pointer */ }
  });
  dragArea.addEventListener('pointermove', (e) => {
    if (!state.active || !drag || drag.id !== e.pointerId) return;
    state.yaw = norm360(state.yaw - (e.clientX - drag.x) * DRAG * (state.fov / 55));
    drag.x = e.clientX;
  });
  const endDrag = () => { drag = null; };
  dragArea.addEventListener('pointerup', endDrag);
  dragArea.addEventListener('pointercancel', endDrag);
  dragArea.addEventListener('wheel', (e) => {
    if (!state.active) return;
    state.fov = Math.min(55, Math.max(12, state.fov * (e.deltaY > 0 ? 1.12 : 0.89)));
  }, { passive: true });

  $('btn-sight').addEventListener('click', () => setActive(!state.active));
  $('btn-sight-close').addEventListener('click', () => setActive(false));
  $('btn-take').addEventListener('click', () => take());
  $('btn-zoom-in').addEventListener('click', () => { state.fov = Math.max(12, state.fov * 0.7); });
  $('btn-zoom-out').addEventListener('click', () => { state.fov = Math.min(55, state.fov / 0.7); });

  /** The object nearest the sight line, if any (the student is not told which one it was). */
  function sightedObject() {
    let best = null;
    let bestOff = TARGET_CONE;
    for (const it of items) {
      const b = trueBearing(boat.x, boat.z, it.x, it.z);
      const off = Math.abs(((b - state.yaw + 540) % 360) - 180);
      if (off < bestOff) { bestOff = off; best = it; }
    }
    return best;
  }

  function take() {
    const target = sightedObject();
    bearings.push({
      n: bearings.length + 1,
      reading: state.reading,
      time: clock(new Date()),
      log: boat.logNm,
      x: boat.x,
      z: boat.z,
      target,
      trueToTarget: target ? trueBearing(boat.x, boat.z, target.x, target.z) : state.yaw,
    });
    readoutEl.classList.add('flash');
    setTimeout(() => readoutEl.classList.remove('flash'), 300);
    renderPanel();
    updateFacit();
  }

  // ----- List of bearings -----
  function renderPanel() {
    listEl.replaceChildren(...bearings.map((b) => {
      const li = document.createElement('li');
      li.textContent = t('bearingLine', {
        n: b.n,
        reading: pad3(b.reading),
        time: b.time,
        log: formatNumber(b.log, 2),
      });
      return li;
    }));
    if (!bearings.length) {
      const li = document.createElement('li');
      li.className = 'muted';
      li.textContent = t('noBearings');
      listEl.append(li);
    }
    facitBtn.textContent = t(showFacit ? 'hideFacit' : 'showFacit');
  }

  function updateFacit() {
    chartData.facit = bearings.filter((b) => b.target);
    chartData.facitOn = showFacit; // also shows the track and, in bestiksejlads, the boat
    chartView.render();
  }

  facitBtn.addEventListener('click', () => {
    showFacit = !showFacit;
    renderPanel();
    updateFacit();
  });
  $('btn-clear-bearings').addEventListener('click', () => {
    bearings.length = 0;
    chartData.plots.length = 0;
    showFacit = false;
    renderPanel();
    updateFacit();
  });

  // ----- Plotting a pejlelinje on the chart -----
  function setBanner(key) {
    bannerEl.textContent = key ? t(key) : '';
    bannerEl.classList.toggle('hidden', !key);
  }
  plotBtn.addEventListener('click', () => {
    if (!chartView.isOpen) chartView.open();
    setBanner('plotPick');
    chartView.setPickHandler((item) => {
      chartView.setPickHandler(null);
      setBanner(null);
      plotTarget = item;
      dialogTarget.textContent = item.name;
      dialogInput.value = '';
      // Pick one of the bearings taken, or type one in.
      sourceEl.replaceChildren(
        new Option(t('plotOwn'), ''),
        ...bearings.map((b) => new Option(t('bearingLine', { n: b.n, reading: pad3(b.reading), time: b.time, log: formatNumber(b.log, 2) }), String(b.n))),
      );
      kindInputs.find((r) => r.value === 'mv').checked = true;
      selectedReading = null;
      renderSchema();
      dialogEl.classList.remove('hidden');
      dialogInput.focus();
    });
  });
  $('plot-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const rv = trueFromInput();
    if (plotTarget && rv !== null) chartData.plots.push({ target: plotTarget, bearing: rv });
    dialogEl.classList.add('hidden');
    plotTarget = null;
    chartView.render();
  });
  $('btn-plot-cancel').addEventListener('click', () => {
    dialogEl.classList.add('hidden');
    plotTarget = null;
  });
  $('btn-clear-plots').addEventListener('click', () => {
    chartData.plots.length = 0;
    chartView.render();
  });

  renderPanel();

  return {
    state,
    bearings,
    close: () => { if (state.active) setActive(false); },
    /** A new part of a lesson begins with an empty list and chart. */
    clear() { $('btn-clear-bearings').click(); },
    toggle: () => setActive(!state.active),
    /** Show the list next to the chart too. */
    chartOpened(open) {
      panelEl.classList.toggle('hidden', !open && !state.active);
      if (!open) {
        chartView.setPickHandler(null);
        setBanner(null);
      }
    },
    refresh: renderPanel,
    update(dt, now) {
      if (!state.active) return;
      const turn = (keys.has('ArrowRight') ? 1 : 0) - (keys.has('ArrowLeft') ? 1 : 0);
      state.yaw = norm360(state.yaw + turn * TURN_RATE * dt * (state.fov / 55));
      // Hand shake: two slow waves, together about ±1.5°.
      const shake = Math.sin(now / 700) * 0.9 + Math.sin(now / 263 + 1.3) * 0.6;
      state.reading = Math.round(norm360(state.yaw - getVariation() + shake)) % 360;
      const w = tape.clientWidth;
      const h = tape.clientHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (tape.width !== Math.round(w * dpr)) { tape.width = Math.round(w * dpr); tape.height = Math.round(h * dpr); }
      tapeCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      drawTape(tapeCtx, w, h, norm360(state.yaw - getVariation() + shake));
      readoutEl.textContent = `${pad3(state.reading)} ${t('magneticShort')}`;
    },
  };
}
