// The full-screen søkort (always north up) and the minikort (north up or course up).

import { drawChart, drawChartFurniture, drawGraticule, pickAt, unproject } from './chart.js';
import { t, formatNumber } from './i18n.js';

/** Bearing in chart style, e.g. 020,6° (decimal comma in Danish). */
export const formatBearing = (deg) => `${formatNumber(deg, 1).padStart(5, '0')}°`;

const furnitureLabels = {
  formatScale: (nm) => `${formatNumber(nm, nm < 0.1 ? 2 : nm < 1 ? 1 : 0)} ${t('scaleUnit')}`,
};

function fitCanvas(canvas) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
  }
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { ctx, w, h };
}

/**
 * Draws the whole map as a chart for printing (north up, with soundings, names, graticule, compass
 * rose and scale bar) and opens it in a new window ready to print.
 */
export function printChart(data, bounds, geoFns, extraOpts = {}) {
  const W = 2400;
  const scale = W / (bounds.maxX - bounds.minX);
  const H = Math.round((bounds.maxZ - bounds.minZ) * scale);
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  const view = { cx: (bounds.minX + bounds.maxX) / 2, cz: (bounds.minZ + bounds.maxZ) / 2, scale, rot: 0, w: W, h: H };
  drawChart(ctx, view, data, null, { soundings: true, names: true, formatBearing, labels: { cable: t('chart.cable'), firing: t('chart.firing'), facit: t('facitLabel'), bridge: (b) => t('chart.bridge', { name: b.name, m: b.clearance }), harbourSpeed: (h) => t('harbourChart', { kn: h.speedKn }) }, ...extraOpts });
  if (geoFns) drawGraticule(ctx, { ...view, geo: geoFns.geo }, geoFns);
  drawChartFurniture(ctx, view, furnitureLabels);
  const url = canvas.toDataURL('image/png');
  const win = window.open('', '_blank');
  if (!win) return;
  win.document.write(`<!doctype html><title>${t('printTitle')}</title><style>body{margin:0}img{width:100%}@page{margin:8mm}</style><img src="${url}" onload="setTimeout(() => print(), 300)">`);
  win.document.close();
}

/** Full-screen chart: drag to pan, wheel or pinch to zoom, tap a mark for info. */
/**
 * onContext(x, z, sx, sy): right click, or a long press on a touch screen, at world (x, z) and screen
 * point (sx, sy) within the canvas; used for "Teleportér hertil".
 * onDraw(ctx, view) draws on top; onTap(view, sx, sy) returns true when it has used the tap (js/debug.js).
 */
export function createChartView({ overlay, canvas, data, getBoat, getCentre, onPick, onOpenChange, drawOpts, geoFns, onPointer, onContext, onDraw, onTap, getSpan }) {
  const view = { cx: 0, cz: 0, scale: 0.6, rot: 0, w: 1, h: 1 };
  let open = false;
  let pickHandler = null; // set while the student picks the object for a pejlelinje
  let placeHandler = null; // set while the student places a mark (waypoint, observed or DR position)
  const pointers = new Map();
  let pinchStart = null;
  let downAt = null;
  let pressTimer = null; // long press (touch) opens the context menu
  const cancelPress = () => { clearTimeout(pressTimer); pressTimer = null; };

  function clampScale(s) {
    return Math.min(8, Math.max(0.15, s));
  }

  function render() {
    if (!open) return;
    const { ctx, w, h } = fitCanvas(canvas);
    view.w = w;
    view.h = h;
    drawChart(ctx, view, data, getBoat(), { soundings: true, names: true, formatBearing, labels: { cable: t('chart.cable'), firing: t('chart.firing'), facit: t('facitLabel'), bridge: (b) => t('chart.bridge', { name: b.name, m: b.clearance }), harbourSpeed: (h) => t('harbourChart', { kn: h.speedKn }) }, ...(drawOpts ? drawOpts() : {}) });
    if (geoFns) drawGraticule(ctx, { ...view, geo: geoFns.geo }, geoFns);
    drawChartFurniture(ctx, view, furnitureLabels);
    if (onDraw) onDraw(ctx, view);
  }

  function zoomAt(sx, sy, factor) {
    const [wx, wz] = unproject(view, sx, sy);
    view.scale = clampScale(view.scale * factor);
    const [nx, nz] = unproject(view, sx, sy);
    view.cx += wx - nx;
    view.cz += wz - nz;
  }

  function local(e) {
    const r = canvas.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top];
  }

  canvas.addEventListener('pointerdown', (e) => {
    try { canvas.setPointerCapture(e.pointerId); } catch { /* synthetic or already released pointer */ }
    pointers.set(e.pointerId, local(e));
    downAt = pointers.size === 1 ? local(e) : null;
    cancelPress();
    if (onContext && e.pointerType !== 'mouse' && pointers.size === 1) {
      const at = local(e);
      pressTimer = setTimeout(() => {
        pressTimer = null;
        downAt = null; // the press is not also a tap
        onContext(...unproject(view, at[0], at[1]), at[0], at[1]);
      }, 600);
    }
    if (pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      pinchStart = { dist: Math.hypot(a[0] - b[0], a[1] - b[1]), scale: view.scale };
    }
  });
  canvas.addEventListener('pointermove', (e) => {
    if (onPointer) onPointer(...unproject(view, ...local(e)));
    if (!pointers.has(e.pointerId)) return;
    const prev = pointers.get(e.pointerId);
    const cur = local(e);
    pointers.set(e.pointerId, cur);
    if (pointers.size === 1) {
      view.cx -= (cur[0] - prev[0]) / view.scale;
      view.cz -= (cur[1] - prev[1]) / view.scale;
      if (downAt && Math.hypot(cur[0] - downAt[0], cur[1] - downAt[1]) > 6) { downAt = null; cancelPress(); }
    } else if (pointers.size === 2 && pinchStart) {
      const [a, b] = [...pointers.values()];
      const dist = Math.hypot(a[0] - b[0], a[1] - b[1]);
      const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      zoomAt(mid[0], mid[1], clampScale((pinchStart.scale * dist) / pinchStart.dist) / view.scale);
    }
  });
  const up = (e) => {
    if (!pointers.has(e.pointerId)) return;
    pointers.delete(e.pointerId);
    if (pointers.size < 2) pinchStart = null;
    cancelPress();
    if (downAt && pointers.size === 0) {
      const item = pickAt(view, data, downAt[0], downAt[1]);
      if (placeHandler) placeHandler(...unproject(view, downAt[0], downAt[1]));
      else if (!pickHandler && onTap?.(view, downAt[0], downAt[1])) { /* used */ } else if (item) (pickHandler || onPick)(item);
    }
    downAt = null;
  };
  canvas.addEventListener('contextmenu', (e) => {
    e.preventDefault();
    if (!onContext) return;
    const at = local(e);
    onContext(...unproject(view, at[0], at[1]), at[0], at[1]);
  });
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('wheel', (e) => {
    const [sx, sy] = local(e);
    zoomAt(sx, sy, e.deltaY > 0 ? 0.88 : 1.14);
    e.preventDefault();
  }, { passive: false });

  function centreOnBoat() {
    const b = getBoat() || (getCentre && getCentre());
    if (b) {
      view.cx = b.x;
      view.cz = b.z;
    }
  }

  return {
    get isOpen() { return open; },
    /** World [x, z] at a point in the canvas. */
    worldAt: (sx, sy) => unproject(view, sx, sy),
    open() {
      open = true;
      overlay.classList.remove('hidden');
      const { w, h } = fitCanvas(canvas);
      const span = getSpan?.(); // { x, z, w, h }: show this much of the map instead, in metres
      view.scale = clampScale(span ? Math.min(w / span.w, h / span.h) : Math.min(w, h) / 900);
      if (span) { view.cx = span.x; view.cz = span.z; } else centreOnBoat();
      render();
      if (onOpenChange) onOpenChange(true);
    },
    close() {
      open = false;
      overlay.classList.add('hidden');
      if (onOpenChange) onOpenChange(false);
    },
    setPickHandler(fn) {
      pickHandler = fn;
      overlay.classList.toggle('picking', !!fn);
    },
    setPlaceHandler(fn) {
      placeHandler = fn;
      overlay.classList.toggle('picking', !!fn);
    },
    toggle() {
      if (open) this.close(); else this.open();
    },
    centreOnBoat() {
      centreOnBoat();
      render();
    },
    render,
  };
}

const MINIMAP_RANGE = 380; // m from the boat to the edge of the minimap

/** Small chart around the boat. mode 'north' (north up) or 'course' (course up). */
export function createMinimap({ canvas, data, getBoat, getCentre, getHeading, drawOpts, onTap }) {
  let mode = 'north';
  let last = 0;

  canvas.addEventListener('click', () => onTap && onTap());

  function render(now, force) {
    if (!force && now - last < 66) return; // about 15 times a second is plenty
    last = now;
    // In bestiksejlads the boat is not shown and the map follows the student's own marks instead.
    const boat = getBoat();
    const centre = boat || getCentre() || { x: 0, z: 0 };
    const { ctx, w, h } = fitCanvas(canvas);
    const view = {
      cx: centre.x,
      cz: centre.z,
      scale: Math.min(w, h) / 2 / MINIMAP_RANGE,
      rot: mode === 'course' ? (-getHeading() * Math.PI) / 180 : 0,
      w,
      h,
    };
    drawChart(ctx, view, data, boat, { soundings: false, names: false, symbolScale: 0.75, ...(drawOpts ? drawOpts() : {}) });
    // North arrow, useful when the map turns with the course.
    ctx.save();
    ctx.translate(16, 16);
    ctx.rotate(view.rot);
    ctx.fillStyle = '#c1121f';
    ctx.beginPath();
    ctx.moveTo(0, -10);
    ctx.lineTo(5, 6);
    ctx.lineTo(0, 3);
    ctx.lineTo(-5, 6);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  return {
    get mode() { return mode; },
    toggleMode() {
      mode = mode === 'north' ? 'course' : 'north';
      render(0, true);
      return mode;
    },
    render,
  };
}
