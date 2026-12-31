// Chart work: the boat's track, the student's own marks on the chart (waypoint, observed position,
// dead-reckoning position) and bestiksejlads (no GPS: the boat is not shown until facit).
//
// "Afsæt bestik" sets off a course and a distance from the last position and marks the gisset sted there.
//
// Symbols as in the teaching material: square = waypoint, circle = observed position (observeret sted),
// triangle = dead-reckoning position (gisset sted). Observed and DR positions note time and log.

import { t } from './i18n.js';

const TRACK_STEP = 15; // m between recorded track points
const TRACK_MAX = 6000;

function clock(date) {
  return date.toLocaleTimeString('da-DK', { hour: '2-digit', minute: '2-digit' });
}

/**
 * opts: { boat, chartView, chartData, getClock() -> 'hh:mm' (game time), isBestik() }
 */
export function createPlotting({ boat, chartView, chartData, getClock, isBestik }) {
  const $ = (id) => document.getElementById(id);
  const bannerEl = $('chart-banner');
  chartData.track = [[boat.x, boat.z]];
  chartData.userMarks = [];
  chartData.facitOn = false;
  let tool = null;

  const toolButtons = {
    wp: $('btn-tool-wp'),
    obs: $('btn-tool-obs'),
    dr: $('btn-tool-dr'),
  };

  function setTool(next) {
    tool = tool === next ? null : next;
    for (const [k, btn] of Object.entries(toolButtons)) btn.classList.toggle('active', k === tool);
    if (tool) {
      bannerEl.textContent = t(`tool.${tool}.hint`);
      bannerEl.classList.remove('hidden');
      chartView.setPlaceHandler((x, z) => {
        chartData.userMarks.push({
          type: tool,
          x,
          z,
          time: tool === 'wp' ? null : getClock() || clock(new Date()),
          log: tool === 'wp' ? null : boat.logNm,
          n: chartData.userMarks.filter((m) => m.type === tool).length + 1,
        });
        chartView.render();
      });
    } else {
      bannerEl.classList.add('hidden');
      chartView.setPlaceHandler(null);
    }
  }

  const note = () => ({ time: getClock() || clock(new Date()), log: boat.logNm });
  // Afsæt bestik: beh.K.rv and distance from the last observed or gisset sted give the next gisset sted.
  const legDialog = $('leg-dialog');
  const legInputs = [$('leg-course'), $('leg-distance')];
  const lastPlace = () => [...chartData.userMarks].reverse().find((m) => m.type !== 'wp');
  const closeLeg = () => legDialog.classList.add('hidden');
  $('btn-leg').addEventListener('click', () => {
    if (tool) setTool(tool);
    const from = lastPlace();
    if (!from) {
      setTool('obs');
      bannerEl.textContent = t('leg.first');
      return;
    }
    $('leg-from').textContent = `${t(`tool.${from.type}`)}${from.time ? ` ${from.time}` : ''}`;
    for (const input of legInputs) { input.value = ''; input.classList.remove('wrong'); }
    legDialog.classList.remove('hidden');
    legInputs[0].focus();
  });
  $('btn-leg-cancel').addEventListener('click', closeLeg);
  $('leg-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const [course, nm] = legInputs.map((input) => (input.value.trim() === '' ? NaN : Number(input.value.trim().replace(',', '.'))));
    const wrong = [!(course >= 0 && course <= 360), !(nm > 0 && nm < 100)];
    legInputs.forEach((input, i) => input.classList.toggle('wrong', wrong[i]));
    if (wrong.includes(true)) { legInputs[wrong.indexOf(true)].focus(); return; }
    const from = lastPlace();
    const r = (course * Math.PI) / 180;
    chartData.userMarks.push({
      type: 'dr', x: from.x + Math.sin(r) * nm * 1852, z: from.z - Math.cos(r) * nm * 1852, ...note(),
      from: { x: from.x, z: from.z }, course, nm, n: chartData.userMarks.filter((m) => m.type === 'dr').length + 1,
    });
    closeLeg();
    chartView.render();
  });

  for (const [k, btn] of Object.entries(toolButtons)) btn.addEventListener('click', () => setTool(k));
  $('btn-tool-undo').addEventListener('click', () => {
    if (!chartData.userMarks.at(-1)?.fixed) chartData.userMarks.pop();
    chartView.render();
  });
  $('btn-tool-clear').addEventListener('click', () => {
    chartData.userMarks.splice(0, Infinity, ...chartData.userMarks.filter((m) => m.fixed));
    chartData.plots.length = 0;
    chartView.render();
  });

  return {
    /** Marks the boat's place as an observed position. fixed: the student cannot remove it. */
    markPlace(fixed) {
      chartData.userMarks.push({ type: 'obs', x: boat.x, z: boat.z, ...note(), fixed, n: chartData.userMarks.filter((m) => m.type === 'obs').length + 1 });
    },
    /** Called when the chart closes: stop placing marks. */
    chartOpened(open) {
      if (!open && tool) setTool(tool);
      if (!open) closeLeg();
    },
    /** Facit shows the track (and in bestiksejlads the boat) together with the student's marks. */
    setFacit(on) {
      chartData.facitOn = on;
    },
    /** Whether the boat may be shown on the chart and minimap right now. */
    boatVisible() {
      return !isBestik() || chartData.facitOn;
    },
    /** Where the minimap centres when the boat may not be shown: the student's latest marked position. */
    minimapCentre() {
      const placed = [...chartData.userMarks].reverse().find((m) => m.type !== 'wp');
      return placed || chartData.userMarks[chartData.userMarks.length - 1] || chartData.track[0] && { x: chartData.track[0][0], z: chartData.track[0][1] };
    },
    update() {
      const last = chartData.track[chartData.track.length - 1];
      if (Math.hypot(boat.x - last[0], boat.z - last[1]) >= TRACK_STEP) {
        chartData.track.push([boat.x, boat.z]);
        if (chartData.track.length > TRACK_MAX) chartData.track.shift();
      }
    },
    /** A jump (Gå til) starts a new track. */
    resetTrack() {
      chartData.track = [[boat.x, boat.z]];
    },
  };
}
