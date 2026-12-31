// Søkort and minikort: a 2D nautical chart drawn from the same height map as the 3D world.
// The terrain is drawn once into a raster; soundings, marks, landmarks and the boat are drawn
// on top at a fixed screen size every time the chart is shown.

import { mulberry32 } from './noise.js';
import { lightsFor, lightRange } from './lights.js';
import { laneEdges } from './marks.js';

// Text size on the chart (names, lights, bearings), as chosen in the menu; soundings keep their size.
let textScale = 1;
export function setChartTextScale(scale) { textScale = scale; }
const sized = (font) => font.replace(/(\d+)px/, (_, px) => `${Math.round(px * textScale)}px`);

// Chart colours: land, then water from shallow to deep (deep water is white, as on paper charts).
const LAND = [243, 230, 180];
const DEPTH_BANDS = [
  { max: 2, rgb: [140, 190, 232] },
  { max: 5, rgb: [178, 214, 242] },
  { max: 10, rgb: [214, 234, 249] },
  { max: 20, rgb: [238, 246, 252] },
  { max: Infinity, rgb: [255, 255, 255] },
];
const COAST = [60, 58, 48];
const LAND_CONTOUR = [190, 160, 110];
const LAND_HIGH = [232, 214, 160]; // land above 15 m is a little darker
const LAND_LEVELS = [5, 10, 20, 30]; // m, height contours on land
const CONTOUR = [110, 145, 180];

const SOUNDING_SPACING = 60; // m, finest grid of depth figures

function bandOf(depth) {
  if (depth < 0) return 0;
  for (let i = 0; i < DEPTH_BANDS.length; i++) if (depth < DEPTH_BANDS[i].max) return i + 1;
  return DEPTH_BANDS.length;
}

/** Draws the terrain once. Returns { canvas, size, half }. mPerPx sets the detail. */
export function buildChartRaster(terrain, mPerPx = 1.5) {
  const pw = Math.round(terrain.width / mPerPx);
  const ph = Math.round(terrain.height / mPerPx);
  const px = pw; // row length
  const canvas = document.createElement('canvas');
  canvas.width = pw;
  canvas.height = ph;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(pw, ph);
  const band = new Uint8Array(pw * ph);
  const landStep = new Uint8Array(pw * ph);
  for (let y = 0; y < ph; y++) {
    const z = terrain.minZ + (y + 0.5) * mPerPx;
    for (let x = 0; x < pw; x++) {
      const depth = terrain.depthAt(terrain.minX + (x + 0.5) * mPerPx, z);
      band[y * px + x] = bandOf(depth);
      // Land height step for contours: 0 below 5 m, 1 for 5–10 m, and so on.
      if (depth < 0) landStep[y * px + x] = LAND_LEVELS.filter((h) => -depth >= h).length;
    }
  }
  const d = img.data;
  for (let y = 0; y < ph; y++) {
    for (let x = 0; x < pw; x++) {
      const i = y * px + x;
      const b = band[i];
      let rgb = b === 0 ? (landStep[i] >= 2 ? LAND_HIGH : LAND) : DEPTH_BANDS[b - 1].rgb;
      if (b === 0) {
        const r2 = x + 1 < px ? landStep[i + 1] : landStep[i];
        const b2 = y + 1 < ph ? landStep[i + px] : landStep[i];
        if ((r2 !== landStep[i] && band[i + 1] === 0) || (b2 !== landStep[i] && band[i + px] === 0)) rgb = LAND_CONTOUR;
      }
      const right = x + 1 < px ? band[i + 1] : b;
      const below = y + 1 < ph ? band[i + px] : b;
      if (right !== b || below !== b) {
        const coast = b === 0 || right === 0 || below === 0;
        rgb = coast ? COAST : CONTOUR;
      }
      d[i * 4] = rgb[0];
      d[i * 4 + 1] = rgb[1];
      d[i * 4 + 2] = rgb[2];
      d[i * 4 + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return { canvas, minX: terrain.minX, minZ: terrain.minZ, width: terrain.width, height: terrain.height };
}

/**
 * Depth figures (dybdetal) on a jittered grid. Each has a level: 0 = every 240 m,
 * 1 = every 120 m, 2 = every 60 m. Fewer are shown when zoomed out.
 */
export function buildSoundings(terrain, marks, seed) {
  const rand = mulberry32(seed ^ 0x5bd1e995);
  const out = [];
  const nI = Math.floor(terrain.width / SOUNDING_SPACING);
  const nJ = Math.floor(terrain.height / SOUNDING_SPACING);
  for (let j = 0; j < nJ; j++) {
    for (let i = 0; i < nI; i++) {
      const x = terrain.minX + (i + 0.5) * SOUNDING_SPACING + (rand() - 0.5) * 30;
      const z = terrain.minZ + (j + 0.5) * SOUNDING_SPACING + (rand() - 0.5) * 30;
      const depth = terrain.depthAt(x, z);
      if (depth < 0.3) continue;
      if (marks.some((m) => (m.x - x) ** 2 + (m.z - z) ** 2 < 40 * 40)) continue;
      const level = i % 4 === 0 && j % 4 === 0 ? 0 : i % 2 === 0 && j % 2 === 0 ? 1 : 2;
      // Chart style: metres, with the decimal as a small figure for depths under 10 m.
      const whole = depth < 10 ? Math.floor(depth * 10) / 10 : Math.round(depth);
      const main = String(Math.floor(whole));
      const dec = depth < 10 ? String(Math.round((whole - Math.floor(whole)) * 10)) : '';
      out.push({ x, z, level, main, dec: dec === '0' ? '' : dec });
    }
  }
  return out;
}

// ---------- Drawing ----------

/** View: centre (cx, cz) in metres, scale in px per metre, rot in radians (0 = north up). */
function project(view, x, z) {
  const dx = (x - view.cx) * view.scale;
  const dz = (z - view.cz) * view.scale;
  const c = Math.cos(view.rot);
  const s = Math.sin(view.rot);
  return [view.w / 2 + dx * c - dz * s, view.h / 2 + dx * s + dz * c];
}

/** Inverse of project: screen pixel to world metres. */
export function unproject(view, sx, sy) {
  const dx = sx - view.w / 2;
  const dz = sy - view.h / 2;
  const c = Math.cos(-view.rot);
  const s = Math.sin(-view.rot);
  return [view.cx + (dx * c - dz * s) / view.scale, view.cz + (dx * s + dz * c) / view.scale];
}

function drawCardinalSymbol(ctx, x, y, q, k) {
  const bands = { N: ['#111', '#f2c200'], S: ['#f2c200', '#111'], E: ['#111', '#f2c200', '#111'], W: ['#f2c200', '#111', '#f2c200'] }[q];
  const w = 6 * k;
  const h = 14 * k;
  const bh = h / bands.length;
  bands.forEach((c, i) => {
    ctx.fillStyle = c;
    ctx.fillRect(x - w / 2, y - h + i * bh, w, bh);
  });
  ctx.strokeStyle = '#111';
  ctx.lineWidth = 1;
  ctx.strokeRect(x - w / 2, y - h, w, h);
  // Topmark: two triangles
  const tri = (cy, up) => {
    ctx.beginPath();
    ctx.moveTo(x - 4 * k, cy + (up ? 3 : -3) * k);
    ctx.lineTo(x + 4 * k, cy + (up ? 3 : -3) * k);
    ctx.lineTo(x, cy + (up ? -3 : 3) * k);
    ctx.closePath();
    ctx.fillStyle = '#111';
    ctx.fill();
  };
  const top = y - h - 4 * k;
  const pairs = { N: [true, true], S: [false, false], E: [true, false], W: [false, true] }[q];
  tri(top - 7 * k, pairs[0]);
  tri(top, pairs[1]);
  ctx.beginPath();
  ctx.arc(x, y, 2 * k, 0, Math.PI * 2);
  ctx.fillStyle = '#111';
  ctx.fill();
}

/** Lateral mark: red can or green cone. band: for an afgreningsmærke, one broad band of the other colour. */
function drawLateralSymbol(ctx, x, y, port, k, band = false) {
  const red = '#d1122f';
  const green = '#0b8a3a';
  ctx.fillStyle = port ? red : green;
  ctx.strokeStyle = '#111';
  ctx.lineWidth = 1;
  ctx.beginPath();
  const h = port ? 12 * k : 13 * k;
  if (port) {
    ctx.rect(x - 4.5 * k, y - 12 * k, 9 * k, 12 * k);
  } else {
    ctx.moveTo(x - 5 * k, y);
    ctx.lineTo(x + 5 * k, y);
    ctx.lineTo(x, y - 13 * k);
    ctx.closePath();
  }
  ctx.fill();
  if (band) {
    ctx.save();
    ctx.clip();
    ctx.fillStyle = port ? green : red;
    ctx.fillRect(x - 6 * k, y - h * 0.68, 12 * k, h * 0.32);
    ctx.restore();
  }
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x, y, 2 * k, 0, Math.PI * 2);
  ctx.fillStyle = '#111';
  ctx.fill();
}

/** A dangerous wreck: a hull line with three masts inside a dotted circle. */
function drawWreckSymbol(ctx, x, y, k) {
  ctx.save();
  ctx.strokeStyle = '#111';
  ctx.lineWidth = 1.3;
  ctx.setLineDash([1.5 * k, 1.5 * k]);
  ctx.beginPath();
  ctx.ellipse(x, y, 11 * k, 6 * k, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.beginPath();
  ctx.moveTo(x - 7 * k, y);
  ctx.lineTo(x + 7 * k, y);
  for (const dx of [-3.5, 0, 3.5]) {
    ctx.moveTo(x + dx * k, y - 3 * k);
    ctx.lineTo(x + dx * k, y + 3 * k);
  }
  ctx.stroke();
  ctx.restore();
}

/** Isolated danger, safe water, special and wreck marks: a pillar with the right colours and topmark. */
function drawOtherMarkSymbol(ctx, x, y, kind, k) {
  const w = 6 * k;
  const h = 14 * k;
  ctx.save();
  if (kind === 'isolated') {
    ['#111', '#d1122f', '#111'].forEach((c, i) => { ctx.fillStyle = c; ctx.fillRect(x - w / 2, y - h + (i * h) / 3, w, h / 3); });
  } else if (kind === 'wreck') {
    ['#1f4fbf', '#f2c200', '#1f4fbf', '#f2c200'].forEach((c, i) => { ctx.fillStyle = c; ctx.fillRect(x - w / 2 + (i * w) / 4, y - h, w / 4, h); });
  } else if (kind === 'safewater') {
    ctx.fillStyle = '#fff';
    ctx.fillRect(x - w / 2, y - h, w, h);
    ctx.fillStyle = '#d1122f';
    ctx.fillRect(x - w / 2, y - h, w / 3, h);
    ctx.fillRect(x + w / 6, y - h, w / 3, h);
  } else {
    ctx.fillStyle = '#f2c200';
    ctx.fillRect(x - w / 2, y - h, w, h);
  }
  ctx.strokeStyle = '#111';
  ctx.lineWidth = 1;
  ctx.strokeRect(x - w / 2, y - h, w, h);
  const ty = y - h - 6 * k;
  if (kind === 'isolated') {
    ctx.fillStyle = '#111';
    for (const dy of [0, -6 * k]) { ctx.beginPath(); ctx.arc(x, ty + dy, 2.6 * k, 0, Math.PI * 2); ctx.fill(); }
  } else if (kind === 'safewater') {
    ctx.fillStyle = '#d1122f';
    ctx.beginPath(); ctx.arc(x, ty, 3 * k, 0, Math.PI * 2); ctx.fill();
  } else if (kind === 'wreck') {
    ctx.strokeStyle = '#c99a00';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, ty - 4 * k); ctx.lineTo(x, ty + 4 * k);
    ctx.moveTo(x - 4 * k, ty); ctx.lineTo(x + 4 * k, ty);
    ctx.stroke();
  } else {
    ctx.strokeStyle = '#c99a00';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x - 3.5 * k, ty - 3.5 * k); ctx.lineTo(x + 3.5 * k, ty + 3.5 * k);
    ctx.moveTo(x + 3.5 * k, ty - 3.5 * k); ctx.lineTo(x - 3.5 * k, ty + 3.5 * k);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(x, y, 2 * k, 0, Math.PI * 2);
  ctx.fillStyle = '#111';
  ctx.fill();
  ctx.restore();
}

function drawLandmarkSymbol(ctx, x, y, type, k) {
  ctx.strokeStyle = '#2a2a2a';
  ctx.fillStyle = '#2a2a2a';
  ctx.lineWidth = 1.5;
  if (type === 'molelightR' || type === 'molelightG') {
    // Light on a mole head: a dot with a flare in the light's colour.
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = type === 'molelightR' ? 'rgba(210, 20, 40, 0.8)' : 'rgba(20, 150, 60, 0.8)';
    ctx.beginPath();
    ctx.ellipse(6 * k, -6 * k, 2.6 * k, 7 * k, Math.PI / 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2a2a2a';
    ctx.beginPath();
    ctx.arc(0, 0, 2.2 * k, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else if (type === 'lighthouse') {
    // Star with a magenta light flare
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = 'rgba(200, 30, 160, 0.75)';
    ctx.beginPath();
    ctx.ellipse(9 * k, -9 * k, 4 * k, 10 * k, Math.PI / 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2a2a2a';
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = (i % 2 ? 2.5 : 7) * k;
      const a = (i * Math.PI) / 5 - Math.PI / 2;
      ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  } else if (type === 'church') {
    ctx.beginPath();
    ctx.arc(x, y, 5 * k, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x, y - 9 * k);
    ctx.lineTo(x, y + 9 * k);
    ctx.moveTo(x - 6 * k, y - 3 * k);
    ctx.lineTo(x + 6 * k, y - 3 * k);
    ctx.stroke();
  } else if (type === 'mill') {
    ctx.beginPath();
    ctx.arc(x, y, 3 * k, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x - 7 * k, y - 7 * k);
    ctx.lineTo(x + 7 * k, y + 7 * k);
    ctx.moveTo(x + 7 * k, y - 7 * k);
    ctx.lineTo(x - 7 * k, y + 7 * k);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.arc(x, y, 4 * k, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillRect(x - 1.5 * k, y - 12 * k, 3 * k, 12 * k);
  }
}

/** The boat as a pointed shape along its heading. */
function drawBoat(ctx, x, y, angle, k) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.beginPath();
  ctx.moveTo(0, -11 * k);
  ctx.lineTo(6 * k, 8 * k);
  ctx.lineTo(0, 4 * k);
  ctx.lineTo(-6 * k, 8 * k);
  ctx.closePath();
  ctx.fillStyle = '#e63946';
  ctx.fill();
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  // Heading line
  ctx.beginPath();
  ctx.moveTo(0, -11 * k);
  ctx.lineTo(0, -60 * k);
  ctx.strokeStyle = 'rgba(230, 57, 70, 0.8)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.restore();
}

/**
 * Draws the chart into ctx for the given view.
 * data: { raster, soundings, marks, landmarks }, boat: {x, z, heading} or null.
 * opts: { soundings: bool, names: bool, symbolScale }
 */
export function drawChart(ctx, view, data, boat, opts = {}) {
  const k = opts.symbolScale || 1;
  ctx.save();
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, view.w, view.h);

  // Terrain raster
  ctx.save();
  ctx.translate(view.w / 2, view.h / 2);
  ctx.rotate(view.rot);
  ctx.scale(view.scale, view.scale);
  ctx.translate(-view.cx, -view.cz);
  ctx.imageSmoothingEnabled = view.scale < 1.2;
  const r = data.raster;
  ctx.drawImage(r.canvas, r.minX, r.minZ, r.width, r.height);
  ctx.restore();

  const margin = 40;
  const visible = ([sx, sy]) => sx > -margin && sy > -margin && sx < view.w + margin && sy < view.h + margin;

  // Depth figures: show the levels whose spacing is at least ~34 px on screen.
  if (opts.soundings !== false) {
    const maxLevel = SOUNDING_SPACING * view.scale >= 34 ? 2
      : SOUNDING_SPACING * 2 * view.scale >= 34 ? 1
      : SOUNDING_SPACING * 4 * view.scale >= 34 ? 0 : -1;
    ctx.fillStyle = '#2d3e50';
    ctx.textBaseline = 'middle';
    for (const s of data.soundings) {
      if (s.level > maxLevel) continue;
      const p = project(view, s.x, s.z);
      if (!visible(p)) continue;
      ctx.font = 'italic 12px Georgia, serif';
      ctx.textAlign = 'right';
      ctx.fillText(s.main, p[0] + (s.dec ? 1 : 3), p[1]);
      if (s.dec) {
        ctx.font = 'italic 9px Georgia, serif';
        ctx.textAlign = 'left';
        ctx.fillText(s.dec, p[0] + 1, p[1] + 4);
      }
    }
  }

  // Båkelinjer: a solid line from the rear beacon back along the leg, with its bearing.
  // Firing ranges: dashed magenta outline with the name.
  ctx.save();
  ctx.strokeStyle = 'rgba(190, 30, 150, 0.85)';
  ctx.fillStyle = 'rgba(190, 30, 150, 0.06)';
  ctx.lineWidth = 1.5;
  ctx.setLineDash([8, 5]);
  for (const area of data.areas || []) {
    ctx.beginPath();
    area.polygon.forEach(([x, z], i) => {
      const p = project(view, x, z);
      if (i === 0) ctx.moveTo(p[0], p[1]); else ctx.lineTo(p[0], p[1]);
    });
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  ctx.setLineDash([]);
  if (opts.names !== false) {
    ctx.font = sized('italic 13px Georgia, serif');
    ctx.fillStyle = 'rgb(160, 20, 125)';
    ctx.textAlign = 'center';
    for (const area of data.areas || []) {
      const cx = area.polygon.reduce((a, p) => a + p[0], 0) / area.polygon.length;
      const cz = area.polygon.reduce((a, p) => a + p[1], 0) / area.polygon.length;
      const p = project(view, cx, cz);
      ctx.fillText(area.name, p[0], p[1]);
    }
  }
  ctx.restore();

  // Cables: a magenta wavy line, as on paper charts.
  ctx.save();
  ctx.strokeStyle = 'rgb(190, 30, 150)';
  ctx.lineWidth = 1.5;
  for (const cable of data.cables || []) {
    ctx.beginPath();
    for (let i = 0; i < cable.points.length - 1; i++) {
      const a = project(view, ...cable.points[i]);
      const b = project(view, ...cable.points[i + 1]);
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const nx = -(b[1] - a[1]) / len;
      const ny = (b[0] - a[0]) / len;
      const steps = Math.max(2, Math.round(len / 4));
      for (let k = 0; k <= steps; k++) {
        const f = k / steps;
        const w = Math.sin(f * len * 0.35) * 3;
        const x = a[0] + (b[0] - a[0]) * f + nx * w;
        const y = a[1] + (b[1] - a[1]) * f + ny * w;
        if (i === 0 && k === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
    }
    ctx.stroke();
    if (opts.names !== false && opts.labels) {
      const mid = cable.points[Math.floor(cable.points.length / 2)];
      const p = project(view, ...mid);
      ctx.font = sized('italic 12px Georgia, serif');
      ctx.fillStyle = 'rgb(160, 20, 125)';
      ctx.textAlign = 'center';
      ctx.fillText(`${cable.name} (${opts.labels.cable})`, p[0], p[1] - 9);
    }
  }
  ctx.restore();

  for (const line of data.lines || []) {
    if (line.type !== 'leading') continue;
    const a = project(view, line.rear.x, line.rear.z);
    const b = project(view, line.start.x, line.start.z);
    ctx.strokeStyle = "#1b1b1b";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(a[0], a[1]);
    ctx.lineTo(b[0], b[1]);
    ctx.stroke();
    if (opts.formatBearing) {
      const m = project(view, (line.start.x + line.end.x) / 2, (line.start.z + line.end.z) / 2);
      let ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
      if (ang > Math.PI / 2) ang -= Math.PI;
      if (ang < -Math.PI / 2) ang += Math.PI;
      ctx.save();
      ctx.translate(m[0], m[1]);
      ctx.rotate(ang);
      ctx.font = sized("italic 12px Georgia, serif");
      ctx.fillStyle = "#1b1b1b";
      ctx.textAlign = "center";
      ctx.fillText(opts.formatBearing(line.bearing), 0, -7);
      ctx.restore();
    }
  }
  for (const bc of data.beacons || []) {
    const p = project(view, bc.x, bc.z);
    if (!visible(p)) continue;
    const up = bc.role === "front";
    if (bc.type === "cable") {
      ctx.beginPath();
      ctx.arc(p[0], p[1] - 5 * k, 4.5 * k, 0, Math.PI * 2);
      ctx.fillStyle = "#fff";
      ctx.fill();
      ctx.strokeStyle = "rgb(190, 30, 150)";
      ctx.lineWidth = 1.5;
      ctx.stroke();
      continue;
    }
    ctx.beginPath();
    ctx.moveTo(p[0] - 5 * k, p[1] + (up ? 0 : -9) * k);
    ctx.lineTo(p[0] + 5 * k, p[1] + (up ? 0 : -9) * k);
    ctx.lineTo(p[0], p[1] + (up ? -9 : 0) * k);
    ctx.closePath();
    ctx.fillStyle = bc.type === "firing" ? "#f2c200" : "#1b1b1b";
    ctx.fill();
    ctx.strokeStyle = "#1b1b1b";
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  // Tutorial route: a green dashed line through the waypoints; the next one is filled.
  if (data.route && data.route.points.length) {
    const pts = data.route.points.map((p) => project(view, p.x, p.z));
    const rgb = data.route.colour || '21, 128, 61';
    ctx.save();
    ctx.strokeStyle = `rgba(${rgb}, 0.85)`;
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p[0], p[1]) : ctx.lineTo(p[0], p[1])));
    ctx.stroke();
    ctx.setLineDash([]);
    pts.forEach((p, i) => {
      ctx.beginPath();
      ctx.arc(p[0], p[1], 7 * k, 0, Math.PI * 2);
      ctx.fillStyle = i === data.route.current ? `rgb(${rgb})` : i < data.route.current ? `rgba(${rgb}, 0.35)` : '#fff';
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = i === data.route.current ? '#fff' : `rgb(${rgb})`;
      ctx.font = sized(`600 ${Math.round(9 * k)}px system-ui, sans-serif`);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(data.route.label ?? i + 1), p[0], p[1] + 0.5);
    });
    ctx.restore();
  }

  // Traffic separation scheme: separation zone tinted magenta, lane limits dashed, open arrows for the
  // direction of traffic in each lane.
  for (const s of data.tss || []) {
    ctx.save();
    const path = (pts) => {
      ctx.beginPath();
      pts.forEach(([x, z], i) => { const p = project(view, x, z); i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]); });
    };
    ctx.fillStyle = 'rgba(190, 30, 150, 0.16)';
    for (const zone of s.zones) { path(zone); ctx.closePath(); ctx.fill(); }
    ctx.strokeStyle = 'rgba(190, 30, 150, 0.8)';
    ctx.setLineDash([10, 6]);
    ctx.lineWidth = 1.5;
    for (const l of s.lanes) for (const edge of laneEdges(l)) { path(edge); ctx.stroke(); }
    ctx.setLineDash([]);
    ctx.strokeStyle = 'rgba(190, 30, 150, 0.85)';
    ctx.lineWidth = 2;
    // Open arrows along each lane's centre line, about every 260 m, pointing with the traffic.
    for (const l of s.lanes) {
      let next = 120;
      let walked = 0;
      for (let i = 0; i < l.points.length - 1; i++) {
        const [ax, az] = l.points[i];
        const [bx, bz] = l.points[i + 1];
        const segLen = Math.hypot(bx - ax, bz - az);
        const tx = (bx - ax) / segLen;
        const tz = (bz - az) / segLen;
        for (; next + 80 <= walked + segLen; next += 260) {
        const d = next - walked;
        const p = project(view, ax + tx * d, az + tz * d);
        const q = project(view, ax + tx * (d + 80), az + tz * (d + 80));
        if (!visible(p) && !visible(q)) continue;
        ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]); ctx.stroke();
        const hx = q[0] - p[0];
        const hy = q[1] - p[1];
        const len = Math.hypot(hx, hy) || 1;
        const ux = hx / len, uy = hy / len;
        ctx.beginPath();
        ctx.moveTo(q[0] - ux * 9 - uy * 6, q[1] - uy * 9 + ux * 6);
        ctx.lineTo(q[0], q[1]);
        ctx.lineTo(q[0] - ux * 9 + uy * 6, q[1] - uy * 9 - ux * 6);
        ctx.stroke();
        }
        walked += segLen;
        next = Math.max(next, walked);
      }
    }
    if (opts.names !== false) {
      const p = project(view, ...(s.label || [-800, 1270]));
      ctx.font = sized('italic 12px Georgia, serif');
      ctx.fillStyle = 'rgb(160, 20, 125)';
      ctx.textAlign = 'center';
      ctx.fillText(s.name, p[0], p[1] - 4);
    }
    ctx.restore();
  }

  // Bridges: the deck as a thick line, the opening marked, with the clearance.
  for (const b of data.bridges || []) {
    const a = project(view, b.x1, b.z);
    const c = project(view, b.x2, b.z);
    const o1 = project(view, b.openFrom, b.z);
    const o2 = project(view, b.openTo, b.z);
    ctx.save();
    ctx.strokeStyle = '#3a3a3a';
    ctx.lineWidth = Math.max(2, 9 * view.scale);
    ctx.beginPath();
    ctx.moveTo(a[0], a[1]); ctx.lineTo(o1[0], o1[1]);
    ctx.moveTo(o2[0], o2[1]); ctx.lineTo(c[0], c[1]);
    ctx.stroke();
    ctx.strokeStyle = '#a63d2a';
    ctx.setLineDash([4, 3]);
    ctx.beginPath(); ctx.moveTo(o1[0], o1[1]); ctx.lineTo(o2[0], o2[1]); ctx.stroke();
    ctx.setLineDash([]);
    if (opts.names !== false && opts.labels?.bridge) {
      ctx.font = sized('italic 12px Georgia, serif');
      ctx.fillStyle = '#1b1b1b';
      ctx.textAlign = 'left';
      ctx.fillText(opts.labels.bridge(b), c[0] + 8, c[1] + 4);
    }
    ctx.restore();
  }

  // Current and wind as arrows (they are the same all over the map).
  if (opts.flow) drawFlow(ctx, view, opts.flow, k, opts.flowLabels, opts.flowCompact);

  // Harbours: quays and moles drawn dark over the land colour, the name and the speed limit.
  for (const hb of data.harbours || []) {
    ctx.save();
    ctx.strokeStyle = '#3a3a3a';
    ctx.lineCap = 'round';
    for (const e of hb.edges) {
      if (e.kind === 'o') continue;
      // The wall lies outside the outline; draw it along its middle, as wide as it is.
      const off = hb.wall / 2;
      const a = project(view, e.a[0] + e.out.x * off, e.a[1] + e.out.z * off);
      const b = project(view, e.b[0] + e.out.x * off, e.b[1] + e.out.z * off);
      ctx.lineWidth = Math.max(1.5, hb.wall * view.scale * (e.kind === 'm' ? 0.75 : 0.35));
      ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
    }
    ctx.restore();
    if (opts.names !== false && view.scale > 0.35) {
      const cx = hb.ring.reduce((s, p) => s + p[0], 0) / hb.ring.length;
      const cz = hb.ring.reduce((s, p) => s + p[1], 0) / hb.ring.length;
      const p = project(view, cx, cz);
      if (visible(p)) {
        ctx.save();
        ctx.font = sized('italic 12px Georgia, serif');
        ctx.fillStyle = '#1b1b1b';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(hb.name, p[0], p[1] - 8);
        if (opts.labels?.harbourSpeed) {
          ctx.fillStyle = '#a3001b';
          ctx.font = sized('bold 11px Arial, sans-serif');
          ctx.fillText(opts.labels.harbourSpeed(hb), p[0], p[1] + 7);
        }
        ctx.restore();
      }
    }
  }

  // Landmarks
  for (const lm of data.landmarks) {
    const p = project(view, lm.x, lm.z);
    if (!visible(p)) continue;
    drawLandmarkSymbol(ctx, p[0], p[1], lm.type, k);
    if (opts.names !== false && !lm.type.startsWith('molelight')) {
      ctx.font = sized('italic 12px Georgia, serif');
      ctx.fillStyle = '#2a2a2a';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(lm.name, p[0] + 12 * k, p[1] + 10 * k);
    }
  }

  // Marks
  for (const m of data.marks) {
    const p = project(view, m.x, m.z);
    if (!visible(p)) continue;
    if (m.kind === 'cardinal') drawCardinalSymbol(ctx, p[0], p[1], m.quadrant, k);
    else if (m.kind === 'lateral') drawLateralSymbol(ctx, p[0], p[1], m.type === 'port', k);
    else if (m.kind === 'preferred') drawLateralSymbol(ctx, p[0], p[1], m.type === 'preferredStarboard', k, true);
    else if (m.kind === 'wreck') {
      const w = project(view, m.danger.x, m.danger.z);
      drawWreckSymbol(ctx, w[0], w[1], k);
      drawOtherMarkSymbol(ctx, p[0], p[1], m.kind, k);
    }
    else drawOtherMarkSymbol(ctx, p[0], p[1], m.kind, k);
  }

  // Vinkelfyr: the sector edges, with W, R and G written in each sector.
  for (const sl of data.sectorLights || []) {
    const p = project(view, sl.x, sl.z);
    const edge = (deg, len) => {
      const r = ((deg + 180) * Math.PI) / 180; // from the light out towards the sea
      return project(view, sl.x + Math.sin(r) * len, sl.z - Math.cos(r) * len);
    };
    const len = 700;
    ctx.save();
    ctx.lineWidth = 1;
    ctx.setLineDash([5, 4]);
    for (const [deg, colour] of [[sl.bearing - sl.white, '#555'], [sl.bearing + sl.white, '#555'], [sl.bearing - sl.outer, '#15803d'], [sl.bearing + sl.outer, '#c1121f']]) {
      const e = edge(deg, len);
      ctx.strokeStyle = colour;
      ctx.beginPath();
      ctx.moveTo(p[0], p[1]);
      ctx.lineTo(e[0], e[1]);
      ctx.stroke();
    }
    ctx.setLineDash([]);
    ctx.font = sized('600 12px system-ui, sans-serif');
    ctx.textAlign = 'center';
    for (const [deg, letter, colour] of [[sl.bearing, 'W', '#333'], [sl.bearing + (sl.white + sl.outer) / 2, 'R', '#c1121f'], [sl.bearing - (sl.white + sl.outer) / 2, 'G', '#15803d']]) {
      const e = edge(deg, len * 0.75);
      ctx.fillStyle = colour;
      ctx.fillText(letter, e[0], e[1]);
    }
    ctx.restore();
    ctx.beginPath();
    ctx.arc(p[0], p[1], 3.5 * k, 0, Math.PI * 2);
    ctx.fillStyle = '#2a2a2a';
    ctx.fill();
  }

  // Lights: a magenta flare and the fyrkarakter next to lit objects, as on paper charts.
  if (opts.names !== false && view.scale > 0.45) {
    ctx.save();
    ctx.font = sized('italic 11px Georgia, serif');
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    for (const it of [...data.marks, ...(data.beacons || []), ...(data.sectorLights || []), ...data.landmarks]) {
      const lights = lightsFor(it);
      if (!lights.length) continue;
      const p = project(view, it.x, it.z);
      if (!visible(p)) continue;
      ctx.fillStyle = 'rgba(200, 30, 160, 0.7)';
      ctx.beginPath();
      ctx.ellipse(p[0] + 7 * k, p[1] - 7 * k, 2.5 * k, 6 * k, Math.PI / 4, 0, Math.PI * 2);
      ctx.fill();
      // The text only when zoomed in, so it does not crowd the chart.
      if (view.scale > 1.3) {
        ctx.fillStyle = 'rgb(150, 20, 115)';
        // A landmark has its name there already, so the light goes on the line below it.
        const named = it.kind === 'landmark' && !it.type.startsWith('molelight');
        ctx.fillText(`${lights.join(' / ')} ${lightRange(it)}M`, p[0] + (named ? 12 : 10) * k, p[1] + (named ? 10 * k + 14 : 9 * k));
      }
    }
    ctx.restore();
  }

  if (opts.names !== false) {
    // Names of shoals and channels, once each, to the right of their marks so the symbols stay clear.
    const named = new Set();
    ctx.font = sized('italic 13px Georgia, serif');
    ctx.fillStyle = '#1d3557';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    for (const m of data.marks) {
      if (named.has(m.name)) continue;
      named.add(m.name);
      const pts = data.marks.filter((o) => o.name === m.name).map((o) => project(view, o.x, o.z));
      const right = Math.max(...pts.map((p) => p[0]));
      const midY = pts.reduce((a, p) => a + p[1], 0) / pts.length;
      // The name of a single mark is lifted a little, clear of its fyrkarakter below.
      if (visible([right, midY])) ctx.fillText(m.name, right + 12, midY - (pts.length === 1 ? 6 : 0));
    }
  }

  // The boat's track (hidden in bestiksejlads until facit).
  if (opts.showTrack && data.track && data.track.length > 1) {
    ctx.save();
    ctx.strokeStyle = 'rgba(193, 18, 31, 0.75)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([2, 3]);
    ctx.beginPath();
    data.track.forEach(([x, z], i) => {
      const p = project(view, x, z);
      if (i === 0) ctx.moveTo(p[0], p[1]); else ctx.lineTo(p[0], p[1]);
    });
    if (opts.trackTo) {
      const p = project(view, opts.trackTo.x, opts.trackTo.z);
      ctx.lineTo(p[0], p[1]);
    }
    ctx.stroke();
    ctx.restore();
  }

  // The student's marks: square = waypoint, circle = observed position, triangle = DR position.
  if (data.userMarks && data.userMarks.length) {
    const blue = '#1d4ed8';
    const wps = data.userMarks.filter((m) => m.type === 'wp');
    if (wps.length > 1) {
      ctx.save();
      ctx.strokeStyle = blue;
      ctx.lineWidth = 1.2;
      ctx.setLineDash([8, 5]);
      ctx.beginPath();
      wps.forEach((m, i) => {
        const p = project(view, m.x, m.z);
        if (i === 0) ctx.moveTo(p[0], p[1]); else ctx.lineTo(p[0], p[1]);
      });
      ctx.stroke();
      ctx.restore();
    }
    ctx.save();
    ctx.strokeStyle = blue;
    ctx.fillStyle = blue;
    ctx.lineWidth = 2;
    for (const m of data.userMarks) {
      const p = project(view, m.x, m.z);
      if (m.from) {
        // A leg set off by course and distance, with both written along it.
        const a = project(view, m.from.x, m.from.z);
        ctx.save();
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(a[0], a[1]);
        ctx.lineTo(p[0], p[1]);
        ctx.stroke();
        if (opts.legLabel && Math.hypot(p[0] - a[0], p[1] - a[1]) > 70) {
          let turn = Math.atan2(p[1] - a[1], p[0] - a[0]);
          if (Math.abs(turn) > Math.PI / 2) turn += Math.PI;
          ctx.translate((a[0] + p[0]) / 2, (a[1] + p[1]) / 2);
          ctx.rotate(turn);
          ctx.font = sized('600 12px system-ui, sans-serif');
          ctx.textAlign = 'center';
          ctx.fillText(opts.legLabel(m), 0, 15 * k);
        }
        ctx.restore();
      }
      if (!visible(p)) continue;
      const r = 6 * k;
      ctx.beginPath();
      if (m.type === 'wp') ctx.rect(p[0] - r, p[1] - r, 2 * r, 2 * r);
      else if (m.type === 'obs') ctx.arc(p[0], p[1], r, 0, Math.PI * 2);
      else {
        ctx.moveTo(p[0], p[1] - r * 1.2);
        ctx.lineTo(p[0] + r * 1.1, p[1] + r * 0.8);
        ctx.lineTo(p[0] - r * 1.1, p[1] + r * 0.8);
        ctx.closePath();
      }
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(p[0], p[1], 1.5, 0, Math.PI * 2);
      ctx.fill();
      if (opts.markLabel && opts.names !== false) {
        ctx.font = sized('600 11px system-ui, sans-serif');
        ctx.textAlign = 'left';
        ctx.fillText(opts.markLabel(m), p[0] + r + 4, p[1] - r);
      }
    }
    ctx.restore();
  }

  // Pejlelinjer: the student's in blue, facit dashed in green with the boat's real position.
  const towardsObserver = (x, z, bearing, len) => {
    const r = ((bearing + 180) * Math.PI) / 180;
    return [x + Math.sin(r) * len, z - Math.cos(r) * len];
  };
  // side: +1 puts the label right of the line, −1 left, so the student's and facit labels do not overlap.
  const drawRay = (x, z, bearing, colour, dashed, label, side = 1) => {
    const a = project(view, x, z);
    const b = project(view, ...towardsObserver(x, z, bearing, 3000));
    ctx.save();
    ctx.strokeStyle = colour;
    ctx.lineWidth = 1.8;
    if (dashed) ctx.setLineDash([7, 5]);
    ctx.beginPath();
    ctx.moveTo(a[0], a[1]);
    ctx.lineTo(b[0], b[1]);
    ctx.stroke();
    if (label) {
      const c = project(view, ...towardsObserver(x, z, bearing, 60 / view.scale));
      ctx.setLineDash([]);
      ctx.font = sized('600 12px system-ui, sans-serif');
      ctx.fillStyle = colour;
      ctx.textAlign = side > 0 ? 'left' : 'right';
      ctx.fillText(label, c[0] + side * 8, c[1] - 4);
    }
    ctx.restore();
  };
  for (const p of data.plots || []) {
    drawRay(p.target.x, p.target.z, p.bearing, '#1d4ed8', false, opts.formatBearing ? opts.formatBearing(p.bearing) : '');
  }
  for (const f of (data.facitOn && data.facit) || []) {
    const lab = opts.formatBearing ? `${opts.labels?.facit || ''} ${opts.formatBearing(f.trueToTarget)}` : '';
    drawRay(f.target.x, f.target.z, f.trueToTarget, '#15803d', true, lab, -1);
    const p = project(view, f.x, f.z);
    ctx.beginPath();
    ctx.arc(p[0], p[1], 6, 0, Math.PI * 2);
    ctx.strokeStyle = '#15803d';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.font = sized('600 11px system-ui, sans-serif');
    ctx.fillStyle = '#15803d';
    ctx.textAlign = 'left';
    ctx.fillText(String(f.n), p[0] + 8, p[1] + 4);
  }

  // Other vessels, as AIS targets on a plotter: a grey triangle along the heading and the name.
  for (const s of data.ships || []) {
    const p = project(view, s.x, s.z);
    if (!visible(p)) continue;
    ctx.save();
    ctx.translate(p[0], p[1]);
    ctx.rotate((s.heading * Math.PI) / 180 + view.rot);
    const r = (s.length > 30 ? 9 : 6) * k;
    ctx.beginPath();
    ctx.moveTo(0, -r * 1.4);
    ctx.lineTo(r * 0.8, r);
    ctx.lineTo(-r * 0.8, r);
    ctx.closePath();
    ctx.fillStyle = 'rgba(90, 100, 110, 0.85)';
    ctx.fill();
    ctx.strokeStyle = '#1b1b1b';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, -r * 1.4);
    ctx.lineTo(0, -r * 1.4 - s.speed * 6 * k);
    ctx.stroke();
    ctx.restore();
    if (opts.names !== false) {
      ctx.font = sized('11px system-ui, sans-serif');
      ctx.fillStyle = '#333';
      ctx.textAlign = 'left';
      ctx.fillText(s.name, p[0] + 10 * k, p[1] + 4);
    }
  }

  if (boat) {
    const p = project(view, boat.x, boat.z);
    drawBoat(ctx, p[0], p[1], (boat.heading * Math.PI) / 180 + view.rot, k);
  }
  ctx.restore();
}

/** Nearest mark or landmark to a screen point, within maxPx. */
export function pickAt(view, data, sx, sy, maxPx = 22) {
  let best = null;
  let bestD = maxPx * maxPx;
  for (const item of [...data.marks, ...data.landmarks, ...(data.beacons || []), ...(data.sectorLights || [])]) {
    const [x, y] = project(view, item.x, item.z);
    // Symbols are drawn above their position; test a point a little above it.
    const d = Math.min((x - sx) ** 2 + (y - sy) ** 2, (x - sx) ** 2 + (y - 8 - sy) ** 2);
    if (d < bestD) { bestD = d; best = item; }
  }
  return best;
}

/** Draws a true compass rose and a scale bar in screen space (full chart). */
export function drawChartFurniture(ctx, view, labels) {
  // Compass rose, bottom left
  const R = Math.min(70, Math.min(view.w, view.h) * 0.12);
  const cx = R + 18;
  const cy = view.h - R - 50;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = 'rgba(160, 30, 120, 0.85)';
  ctx.fillStyle = 'rgba(160, 30, 120, 0.9)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(0, 0, R, 0, Math.PI * 2);
  ctx.stroke();
  for (let d = 0; d < 360; d += 5) {
    const a = (d * Math.PI) / 180;
    const len = d % 30 === 0 ? 9 : d % 10 === 0 ? 6 : 3;
    ctx.beginPath();
    ctx.moveTo(Math.sin(a) * R, -Math.cos(a) * R);
    ctx.lineTo(Math.sin(a) * (R - len), -Math.cos(a) * (R - len));
    ctx.stroke();
  }
  ctx.font = sized('10px system-ui, sans-serif');
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let d = 0; d < 360; d += 30) {
    const a = (d * Math.PI) / 180;
    ctx.fillText(String(d), Math.sin(a) * (R - 17), -Math.cos(a) * (R - 17));
  }
  ctx.beginPath();
  ctx.moveTo(0, -R + 22);
  ctx.lineTo(5, 0);
  ctx.lineTo(0, 6);
  ctx.lineTo(-5, 0);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Scale bar, bottom right: a round length in nautical miles that is 60–180 px long
  const NM = 1852;
  const choices = [0.02, 0.05, 0.1, 0.2, 0.5, 1];
  let len = choices[0];
  for (const c of choices) if (c * NM * view.scale <= 180) len = c;
  const px = len * NM * view.scale;
  const x0 = view.w - px - 20;
  const y0 = view.h - 30;
  ctx.save();
  ctx.fillStyle = '#222';
  ctx.fillRect(x0, y0, px / 2, 5);
  ctx.strokeStyle = '#222';
  ctx.strokeRect(x0, y0, px, 5);
  ctx.font = sized('12px system-ui, sans-serif');
  ctx.textAlign = 'center';
  ctx.fillText(labels.formatScale(len), x0 + px / 2, y0 - 8);
  ctx.restore();
}

// ---------- Flow arrows and graticule ----------

function arrow(ctx, x, y, angle, len, colour, width = 2) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.strokeStyle = colour;
  ctx.fillStyle = colour;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(0, len / 2);
  ctx.lineTo(0, -len / 2 + 6);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(0, -len / 2);
  ctx.lineTo(5, -len / 2 + 9);
  ctx.lineTo(-5, -len / 2 + 9);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/**
 * flow: { currentTo, currentKn, windFrom, windMs }. Current: blue arrows across the view, longer with
 * more current. Wind: one grey arrow in a corner box, pointing the way the wind blows.
 */
/** A grey wind arrow with two feathers at its tail, centred on (x, y), pointing along ang. */
function windArrow(ctx, x, y, ang, len) {
  const ux = Math.sin(ang);
  const uy = -Math.cos(ang);
  const tx = x - (ux * len) / 2;
  const ty = y - (uy * len) / 2;
  arrow(ctx, x, y, ang, len, '#5b6470', 1.6);
  ctx.save();
  ctx.strokeStyle = '#5b6470';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  for (const d of [0, 5]) {
    const bx = tx + ux * d;
    const by = ty + uy * d;
    ctx.moveTo(bx, by);
    ctx.lineTo(bx - ux * 5 - uy * 5, by - uy * 5 + ux * 5);
  }
  ctx.stroke();
  ctx.restore();
}

function drawFlow(ctx, view, flow, k, labels = {}, compact = false) {
  if (compact) {
    // Minimap: one small arrow for each, in the top right corner.
    // Minimap: wind, and the current where the boat is, as small arrows in the top right corner.
    if (flow.windMs > 0) windArrow(ctx, view.w - 14, 16, ((flow.windFrom + 180) * Math.PI) / 180 + view.rot, 18);
    if (flow.currentKn > 0) {
      const c = flow.currentAt && flow.here ? flow.currentAt(flow.here.x, flow.here.z) : { to: flow.currentTo, kn: flow.currentKn };
      if (c.kn > 0.03) arrow(ctx, view.w - 32, 16, (c.to * Math.PI) / 180 + view.rot, 18, '#1d4ed8', 2);
    }
    return;
  }
  // Arrows stand on grids fixed to the chart (they move with it when panning). Current: blue, about
  // 150 px apart, following the water, longer where it runs faster, with its speed in knots.
  // Wind: grey with feathers, on a grid twice as wide and shifted, so they do not mix.
  const nice = [50, 100, 200, 250, 500, 1000, 2000];
  const corners = [[0, 0], [view.w, 0], [0, view.h], [view.w, view.h]].map(([x, y]) => unproject(view, x, y));
  const eachPoint = (grid, offset, fn) => {
    const minX = Math.min(...corners.map((c) => c[0])) - grid;
    const maxX = Math.max(...corners.map((c) => c[0])) + grid;
    const minZ = Math.min(...corners.map((c) => c[1])) - grid;
    const maxZ = Math.max(...corners.map((c) => c[1])) + grid;
    for (let z = Math.floor(minZ / grid) * grid + offset; z <= maxZ; z += grid) {
      const shift = (Math.round((z - offset) / grid) % 2) * (grid / 2);
      for (let x = Math.floor(minX / grid) * grid + shift + offset; x <= maxX; x += grid) {
        const p = project(view, x, z);
        if (p[0] > -40 && p[1] > -40 && p[0] < view.w + 40 && p[1] < view.h + 40) fn(x, z, p);
      }
    }
  };
  if (flow.currentKn > 0) {
    const grid = nice.find((g) => g * view.scale >= 150) || 2000;
    ctx.save();
    ctx.font = sized(`${Math.round(10 * k)}px system-ui, sans-serif`);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    eachPoint(grid, 0, (x, z, p) => {
      const c = flow.currentAt ? flow.currentAt(x, z) : { to: flow.currentTo, kn: flow.currentKn };
      if (!(c.kn > 0.05)) return;
      const len = Math.min(56, 14 + c.kn * 18) * k;
      // Only where the whole arrow is on water (not across a coast).
      if (flow.isWater) {
        const r = (c.to * Math.PI) / 180;
        const half = len / 2 / view.scale;
        if (!flow.isWater(x + Math.sin(r) * half, z - Math.cos(r) * half) || !flow.isWater(x - Math.sin(r) * half, z + Math.cos(r) * half)) return;
      }
      ctx.globalAlpha = 0.75;
      arrow(ctx, p[0], p[1], (c.to * Math.PI) / 180 + view.rot, len, '#1d4ed8', 2);
      if (labels.knots) {
        ctx.globalAlpha = 0.8;
        ctx.fillStyle = '#1d4ed8';
        ctx.fillText(labels.knots(c.kn), p[0] + 6 * k, p[1] + 9 * k);
      }
    });
    ctx.restore();
  }
  if (flow.windMs > 0) {
    const grid = 2 * (nice.find((g) => g * view.scale >= 150) || 2000);
    ctx.save();
    ctx.globalAlpha = 0.55;
    const ang = ((flow.windFrom + 180) * Math.PI) / 180 + view.rot;
    const len = Math.min(56, 22 + flow.windMs * 2.2) * k;
    eachPoint(grid, grid / 4, (x, z, p) => windArrow(ctx, p[0], p[1], ang, len));
    ctx.restore();
  }
  // Corner box with wind and current
  const box = { x: 10 * k, y: view.h - 64 * k, w: 210 * k, h: 54 * k };
  if (!(flow.windMs > 0) && !(flow.currentKn > 0)) return;
  ctx.save();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.25)';
  ctx.fillRect(box.x, box.y, box.w, box.h);
  ctx.strokeRect(box.x, box.y, box.w, box.h);
  ctx.font = sized(`${Math.round(11 * k)}px system-ui, sans-serif`);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  if (flow.windMs > 0) {
    windArrow(ctx, box.x + 16 * k, box.y + 16 * k, ((flow.windFrom + 180) * Math.PI) / 180 + view.rot, 24 * k);
    ctx.fillStyle = '#222';
    ctx.fillText(labels.wind || '', box.x + 32 * k, box.y + 16 * k);
  }
  if (flow.currentKn > 0) {
    arrow(ctx, box.x + 16 * k, box.y + 39 * k, (flow.currentTo * Math.PI) / 180 + view.rot, 22 * k, '#1d4ed8', 2);
    ctx.fillStyle = '#1d4ed8';
    ctx.fillText(labels.current || '', box.x + 32 * k, box.y + 39 * k);
  }
  ctx.restore();
}

/**
 * Latitude and longitude lines with labels at the left and top edges (north up only).
 * toLatLon(x, z) and fromLatLon(lat, lon) convert; fmtLat / fmtLon format a value for a label.
 */
export function drawGraticule(ctx, view, geoFns) {
  const { toLatLon, fromLatLon, fmtLat, fmtLon } = geoFns;
  const [x0, z0] = unproject(view, 0, 0);
  const [x1, z1] = unproject(view, view.w, view.h);
  const nw = toLatLon(x0, z0);
  const se = toLatLon(x1, z1);
  // Line spacing in minutes, so lines are at least ~110 px apart.
  const pxPerMinute = 1852 * view.scale;
  const steps = [0.1, 0.2, 0.5, 1, 2, 5];
  const stepLat = steps.find((s) => s * pxPerMinute >= 110) || 5;
  const pxPerMinuteLon = pxPerMinute * Math.cos((nw.lat * Math.PI) / 180);
  const stepLon = steps.find((s) => s * pxPerMinuteLon >= 110) || 5;
  ctx.save();
  ctx.strokeStyle = 'rgba(40, 60, 80, 0.35)';
  ctx.lineWidth = 1;
  ctx.fillStyle = '#1b2a38';
  ctx.font = sized('11px system-ui, sans-serif');
  const latStart = Math.floor((se.lat * 60) / stepLat) * stepLat;
  for (let m = latStart; m <= nw.lat * 60 + stepLat; m += stepLat) {
    const { z } = fromLatLon(m / 60, nw.lon, view.geo);
    const [, y] = projectPoint(view, 0, z);
    if (y < 0 || y > view.h) continue;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(view.w, y);
    ctx.stroke();
    ctx.textAlign = 'left';
    ctx.fillText(fmtLat(m / 60), 4, y - 4);
  }
  const lonStart = Math.floor((nw.lon * 60) / stepLon) * stepLon;
  for (let m = lonStart; m <= se.lon * 60 + stepLon; m += stepLon) {
    const { x } = fromLatLon(nw.lat, m / 60, view.geo);
    const [sx] = projectPoint(view, x, 0);
    if (sx < 0 || sx > view.w) continue;
    ctx.beginPath();
    ctx.moveTo(sx, 0);
    ctx.lineTo(sx, view.h);
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.save();
    ctx.translate(sx + 4, view.h * 0.5);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText(fmtLon(m / 60), 0, 0);
    ctx.restore();
  }
  ctx.restore();
}

/** Exported projection for chart-ui (screen position of a world point). */
export function projectPoint(view, x, z) {
  return project(view, x, z);
}
