// Weather map (vejrkort): isobars, lows and fronts round the sailing area, drawn on a canvas from the
// weather model in weather.js. North is up; the sailing area is in the middle.

const SPAN = 1600; // km from the middle to the edge of the map
const GRID = 64; // pressure samples across the map
const STEP = 4; // hPa between isobars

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

  ctx.fillStyle = '#f4f1e8';
  ctx.fillRect(0, 0, size, size);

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

  // The sailing area with the wind arrow (flying with the wind, from where it comes).
  const [ax, ay] = px(0, 0);
  ctx.fillStyle = '#111';
  ctx.beginPath();
  ctx.arc(ax, ay, 4, 0, Math.PI * 2);
  ctx.fill();
  if (wind.ms > 0.4) {
    const to = ((wind.from + 180) * Math.PI) / 180;
    const len = 14 + wind.ms * 2.2;
    const ex = ax + Math.sin(to) * len;
    const ey = ay - Math.cos(to) * len;
    ctx.strokeStyle = '#111';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(ax, ay);
    ctx.lineTo(ex, ey);
    ctx.stroke();
    const hx = Math.sin(to);
    const hy = -Math.cos(to);
    ctx.beginPath();
    ctx.moveTo(ex, ey);
    ctx.lineTo(ex - hx * 8 - hy * 5, ey - hy * 8 + hx * 5);
    ctx.lineTo(ex - hx * 8 + hy * 5, ey - hy * 8 - hx * 5);
    ctx.closePath();
    ctx.fillStyle = '#111';
    ctx.fill();
  }
  ctx.fillStyle = '#111';
  ctx.font = '12px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(labels.area, ax + 8, ay + 16);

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
