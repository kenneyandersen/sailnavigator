// Chart work: the boat's track, the student's own marks on the chart (waypoint, observed position,
// dead-reckoning position) and bestiksejlads (no GPS: the boat is not shown until facit).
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

  for (const [k, btn] of Object.entries(toolButtons)) btn.addEventListener('click', () => setTool(k));
  $('btn-tool-undo').addEventListener('click', () => {
    chartData.userMarks.pop();
    chartView.render();
  });
  $('btn-tool-clear').addEventListener('click', () => {
    chartData.userMarks.length = 0;
    chartData.plots.length = 0;
    chartView.render();
  });

  return {
    /** Called when the chart closes: stop placing marks. */
    chartOpened(open) {
      if (!open && tool) setTool(tool);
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
