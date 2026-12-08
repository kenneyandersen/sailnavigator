// Weather map (vejrkort): isobars, lows and fronts round the sailing area, drawn on a canvas from the
// weather model in weather.js. North is up; the sailing area is in the middle.

const SPAN = 1200; // km from the middle to the edge of the map
const GRID = 64; // pressure samples across the map
const STEP = 4; // hPa between isobars

// Rough coastlines (longitude, latitude) round the North Sea and the Baltic, so the weather map shows
// where Denmark is. The sailing area lies at ORIGIN (as in world-data.js geo), in the southern Kattegat.
const ORIGIN = { lat: 56 + 10 / 60, lon: 11 + 30 / 60 };
const LAND = [
  // The Continent with Jutland, round to the Gulf of Finland
  [[-4.5, 48.4], [-1.6, 49.6], [0.1, 49.5], [1.9, 51], [2.9, 51.2], [4.1, 52], [4.75, 52.95], [6.8, 53.45], [8.1, 53.6], [8.7, 53.9],
    [8.6, 54.9], [8.45, 55.45], [8.1, 56], [8.2, 56.7], [8.6, 57.1], [9.95, 57.6], [10.6, 57.75], [10.55, 57.45], [10.3, 57], [10.35, 56.6],
    [10.9, 56.4], [10.2, 56.15], [10, 55.75], [9.75, 55.55], [9.6, 55.2], [9.4, 54.8], [10.15, 54.35], [10.9, 53.95], [12.1, 54.15],
    [13.6, 54.6], [14.25, 53.9], [16.5, 54.5], [18.6, 54.4], [20, 54.95], [21.1, 55.7], [21, 56.5], [21.55, 57.4], [22.6, 57.75],
    [24.1, 57], [24.3, 58.3], [23.5, 58.9], [24.7, 59.45], [28, 59.5], [30.3, 59.9], [40, 60], [40, 40], [-4.5, 40]],
  // Funen, Zealand, Lolland-Falster, Bornholm
  [[9.7, 55.5], [10.4, 55.6], [10.85, 55.3], [10.7, 55.05], [10, 55.1]],
  [[10.9, 55.7], [11.2, 56], [11.8, 55.95], [12.3, 56.1], [12.6, 55.7], [12.4, 55.25], [11.8, 55.0], [11.2, 55.2]],
  [[11, 54.8], [11.9, 54.95], [12.1, 54.6], [11.3, 54.65]],
  [[14.7, 55.1], [15.15, 55.15], [15.1, 55.3], [14.75, 55.3]],
  // Norway, Sweden and Finland
  [[5.3, 60.4], [5.6, 59], [7, 58], [8, 58.15], [9.6, 59], [10.5, 59], [10.75, 59.9], [11.2, 58.9], [11.9, 57.7], [12.25, 57.1],
    [12.85, 56.65], [12.45, 56.3], [12.7, 56.05], [13, 55.6], [13.15, 55.35], [13.8, 55.43], [14.35, 55.55], [15.6, 56.15],
    [16.35, 56.65], [16.65, 57.75], [16.8, 58.6], [18.9, 59.3], [18.3, 60.4], [17.2, 60.7], [17.4, 62.4], [20.3, 63.8], [22.2, 65.6],
    [25.4, 65], [21.6, 63.1], [21.5, 61.5], [22.2, 60.4], [25, 60.15], [28.7, 60.7], [40, 61], [40, 75], [25.8, 71.1], [18.9, 69.6],
    [14.4, 67.3], [10.4, 63.4], [6.15, 62.5]],
  // Gotland
  [[18.1, 57.25], [18.7, 56.95], [19.1, 57.85], [18.7, 57.9]],
  // Great Britain and Ireland
  [[-5.7, 50.05], [-3.5, 50.4], [1.4, 51.1], [1.75, 52.5], [0.3, 53.4], [-0.1, 54.3], [-1.6, 55.6], [-2.1, 57.1], [-1.8, 57.6],
    [-4, 57.7], [-3, 58.6], [-5, 58.6], [-5.7, 57.5], [-5.6, 56.3], [-4.9, 55.7], [-5, 54.8], [-3.2, 54], [-3, 53.4], [-4.6, 53.3],
    [-4.2, 52.3], [-5.3, 51.7], [-3.2, 51.4], [-4.5, 51.2]],
  [[-6, 52.2], [-6.2, 53.4], [-5.6, 54.6], [-7.3, 55.3], [-8.5, 54.4], [-10, 53.5], [-9.9, 51.7], [-8.3, 51.8]],
];
const toKm = ([lon, lat]) => [(lon - ORIGIN.lon) * 111.32 * Math.cos((ORIGIN.lat * Math.PI) / 180), (lat - ORIGIN.lat) * 111.2];

/**
 * draw(canvas, weather, t, wind, labels): weather is from createWeather, t the weather time,
 * wind { from, ms } in the area now, labels { area, low } texts.
 */
export function drawWeatherMap(canvas, weather, t, wind, labels) {
  const dpr = window.devicePixelRatio || 1;
  const size = canvas.clientWidth || 360;
  canvas.width = Math.round(size * dpr);
  canvas.height = Math.round(size * dpr);
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const k = size / (2 * SPAN); // px per km
  const px = (x, y) => [size / 2 + x * k, size / 2 - y * k];

  // Sea and land underneath the isobars.
  ctx.fillStyle = '#dde9f1';
  ctx.fillRect(0, 0, size, size);
  ctx.fillStyle = '#eee6cf';
  ctx.strokeStyle = '#b9ad8b';
  ctx.lineWidth = 0.8;
  for (const poly of LAND) {
    ctx.beginPath();
    poly.forEach((p, i) => { const [x, y] = px(...toKm(p)); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); });
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Pressure on a grid, then isobars by marching squares.
  const lows = weather.lowsAround(t);
  const n = GRID;
  const cell = (2 * SPAN) / n;
  const p = [];
  for (let j = 0; j <= n; j++) {
    const row = [];
    for (let i = 0; i <= n; i++) row.push(weather.pressure(t, -SPAN + i * cell, SPAN - j * cell, lows));
    p.push(row);
  }
  let lo = Infinity;
  let hi = -Infinity;
  for (const row of p) for (const v of row) { lo = Math.min(lo, v); hi = Math.max(hi, v); }
  ctx.strokeStyle = '#5a6470';
  ctx.lineWidth = 1;
  ctx.font = '10px system-ui, sans-serif';
  ctx.fillStyle = '#5a6470';
  for (let level = Math.ceil(lo / STEP) * STEP; level <= hi; level += STEP) {
    ctx.beginPath();
    let labelAt = null;
    for (let j = 0; j < n; j++) {
      for (let i = 0; i < n; i++) {
        const a = p[j][i];
        const b = p[j][i + 1];
        const c = p[j + 1][i + 1];
        const d = p[j + 1][i];
        // Edge crossings (in grid units), corners a (top left), b (top right), c, d clockwise.
        const pts = [];
        const cross = (v1, v2, x1, y1, x2, y2) => {
          if ((v1 < level) === (v2 < level)) return;
          const f = (level - v1) / (v2 - v1);
          pts.push([x1 + (x2 - x1) * f, y1 + (y2 - y1) * f]);
        };
        cross(a, b, i, j, i + 1, j);
        cross(b, c, i + 1, j, i + 1, j + 1);
        cross(c, d, i + 1, j + 1, i, j + 1);
        cross(d, a, i, j + 1, i, j);
        for (let q = 0; q + 1 < pts.length; q += 2) {
          const s0 = pts[q].map((v) => (v / n) * size);
          const s1 = pts[q + 1].map((v) => (v / n) * size);
          ctx.moveTo(s0[0], s0[1]);
          ctx.lineTo(s1[0], s1[1]);
          if (!labelAt && i > n * 0.08 && i < n * 0.3 && j > n * 0.1) labelAt = s0;
        }
      }
    }
    ctx.stroke();
    if (labelAt) ctx.fillText(String(level), labelAt[0] + 2, labelAt[1] - 2);
  }

  // Fronts: warm red with semicircles, cold blue with triangles, on the side they move towards.
  for (const L of lows) {
    for (const f of weather.fronts(L)) {
      const pts = f.points.map(([x, y]) => px(x, y));
      const color = f.kind === 'warm' ? '#d0342c' : '#1f5fbf';
      ctx.strokeStyle = color;
      ctx.fillStyle = color;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      ctx.stroke();
      // Symbols every ~26 px along the line, on its left side (going out from the low).
      let next = 10;
      let walked = 0;
      for (let i = 0; i < pts.length - 1; i++) {
        const [x0, y0] = pts[i];
        const [x1, y1] = pts[i + 1];
        const len = Math.hypot(x1 - x0, y1 - y0);
        if (len < 0.01) continue;
        const ux = (x1 - x0) / len;
        const uy = (y1 - y0) / len;
        // Left of the direction on screen (y down): (uy, -ux).
        const nx = uy;
        const ny = -ux;
        for (; next < walked + len; next += 26) {
          const cx = x0 + ux * (next - walked);
          const cy = y0 + uy * (next - walked);
          ctx.beginPath();
          if (f.kind === 'warm') {
            const ang = Math.atan2(ny, nx);
            ctx.arc(cx, cy, 5, ang - Math.PI / 2, ang + Math.PI / 2);
          } else {
            ctx.moveTo(cx - ux * 5, cy - uy * 5);
            ctx.lineTo(cx + nx * 8, cy + ny * 8);
            ctx.lineTo(cx + ux * 5, cy + uy * 5);
          }
          ctx.closePath();
          ctx.fill();
        }
        walked += len;
      }
    }
  }

  // Lows: a big L with the pressure in the centre, and an arrow for where it is going.
  for (const L of lows) {
    const [x, y] = px(L.x, L.y);
    if (x < -20 || y < -20 || x > size + 20 || y > size + 20) continue;
    ctx.fillStyle = '#c0182a';
    ctx.font = 'bold 22px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(labels.low, x, y);
    ctx.font = '11px system-ui, sans-serif';
    ctx.fillText(String(Math.round(weather.pressure(t, L.x, L.y, lows))), x, y + 16);
    ctx.strokeStyle = 'rgba(192, 24, 42, 0.6)';
    ctx.setLineDash([4, 4]);
    ctx.lineWidth = 1.5;
    const [tx, ty] = px(L.x + L.dir.x * 350, L.y + L.dir.y * 350);
    ctx.beginPath();
    ctx.moveTo(x + (tx - x) * 0.25, y + (ty - y) * 0.25);
    ctx.lineTo(tx, ty);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // The sailing area: a red ring round a dot, and the wind as an arrow blowing into it from where the
  // wind comes from (longer the stronger), with the wind written beside it.
  const [ax, ay] = px(0, 0);
  if (wind.ms > 0.4) {
    const from = (wind.from * Math.PI) / 180;
    const len = 18 + wind.ms * 2.5;
    const sx = ax + Math.sin(from) * len;
    const sy = ay - Math.cos(from) * len;
    const hx = -Math.sin(from); // direction the wind blows, on screen
    const hy = Math.cos(from);
    const ex = ax - hx * 9;
    const ey = ay - hy * 9;
    ctx.strokeStyle = '#0b3c8c';
    ctx.fillStyle = '#0b3c8c';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(ex, ey);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(ex + hx * 2, ey + hy * 2);
    ctx.lineTo(ex - hx * 8 - hy * 5, ey - hy * 8 + hx * 5);
    ctx.lineTo(ex - hx * 8 + hy * 5, ey - hy * 8 - hx * 5);
    ctx.closePath();
    ctx.fill();
  }
  ctx.strokeStyle = '#d0142a';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(ax, ay, 7, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#d0142a';
  ctx.beginPath();
  ctx.arc(ax, ay, 2.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  const label = labels.area;
  const tx = ax + 11;
  const ty = ay + 20;
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
  ctx.strokeText(label, tx, ty);
  ctx.fillStyle = '#d0142a';
  ctx.fillText(label, tx, ty);

  // Scale: 500 km, and north.
  ctx.strokeStyle = '#333';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(12, size - 14);
  ctx.lineTo(12 + 500 * k, size - 14);
  ctx.stroke();
  ctx.fillStyle = '#333';
  ctx.font = '11px system-ui, sans-serif';
  ctx.fillText('500 km', 14, size - 20);
  ctx.textAlign = 'center';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.fillText('N ↑', size - 20, 18);
}
