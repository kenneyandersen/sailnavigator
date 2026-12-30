// Instruments on screen: steering compass, log, echo sounder, throttle and rudder.

import { t, onLangChange, formatNumber } from './i18n.js';

/** Draws a steering compass seen from the helm: the card turns, the lubber line stays at the top. */
function drawCompass(ctx, w, heading, cardinals) {
  const cx = w / 2;
  const cy = w / 2;
  const R = w / 2 - 2;
  const cr = R * 0.86;
  ctx.clearRect(0, 0, w, w);

  // Bowl
  const bowl = ctx.createRadialGradient(cx, cy - R * 0.3, R * 0.1, cx, cy, R);
  bowl.addColorStop(0, '#2c3642');
  bowl.addColorStop(1, '#0c1016');
  ctx.fillStyle = bowl;
  ctx.beginPath();
  ctx.arc(cx, cy, R, 0, Math.PI * 2);
  ctx.fill();

  // Card
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate((-heading * Math.PI) / 180);
  ctx.fillStyle = '#f3eedf';
  ctx.beginPath();
  ctx.arc(0, 0, cr, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#1b1b1b';
  for (let d = 0; d < 360; d += 5) {
    const len = d % 30 === 0 ? cr * 0.16 : d % 10 === 0 ? cr * 0.1 : cr * 0.055;
    ctx.save();
    ctx.rotate((d * Math.PI) / 180);
    ctx.lineWidth = d % 10 === 0 ? Math.max(1.5, w / 90) : 1;
    ctx.beginPath();
    ctx.moveTo(0, -cr);
    ctx.lineTo(0, -cr + len);
    ctx.stroke();
    ctx.restore();
  }

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let d = 0; d < 360; d += 30) {
    const cardinal = d % 90 === 0;
    const label = cardinal ? cardinals[d / 90] : String(d);
    ctx.save();
    ctx.rotate((d * Math.PI) / 180);
    ctx.translate(0, -cr * 0.66);
    ctx.fillStyle = d === 0 ? '#c1121f' : '#1b1b1b';
    ctx.font = `${cardinal ? 700 : 600} ${Math.round(w * (cardinal ? 0.11 : 0.075))}px system-ui, sans-serif`;
    ctx.fillText(label, 0, 0);
    ctx.restore();
  }

  // Pivot
  ctx.fillStyle = '#1b1b1b';
  ctx.beginPath();
  ctx.arc(0, 0, w * 0.025, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Lubber line (styrestreg), fixed at the top = the bow
  ctx.strokeStyle = '#e63946';
  ctx.lineWidth = Math.max(2, w / 55);
  ctx.beginPath();
  ctx.moveTo(cx, cy - R + 1);
  ctx.lineTo(cx, cy - cr * 0.45);
  ctx.stroke();

  // Glass reflection
  const glass = ctx.createLinearGradient(0, cy - R, 0, cy);
  glass.addColorStop(0, 'rgba(255,255,255,0.16)');
  glass.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = glass;
  ctx.beginPath();
  ctx.ellipse(cx, cy - R * 0.45, R * 0.7, R * 0.4, 0, 0, Math.PI * 2);
  ctx.fill();
}

// Half the inner width of a slider track: the knob stops here, so it never covers the texts at the ends.
const SLIDER_INSET = 21;

/** CSS position of a slider knob; f runs from 0 to 1 along the track. */
function knobPosition(f) {
  return `calc(${SLIDER_INSET}px + (100% - ${2 * SLIDER_INSET}px) * ${f})`;
}

export function createHud() {
  const $ = (id) => document.getElementById(id);
  const el = {
    stw: $('val-stw'),
    sog: $('val-sog'),
    log: $('val-log'),
    depth: $('val-depth'),
    heading: $('val-heading'),
    throttleText: $('val-throttle'),
    throttleKnob: document.querySelector('#throttle .knob'),
    rudderKnob: document.querySelector('#rudder .knob'),
    message: $('message'),
    compass: $('compass'),
    speedo: $('speedo'),
    speedoKn: document.querySelector('.speedo-kn'),
    speedoNow: document.querySelector('.speedo-now'),
  };
  const ctx = el.compass.getContext('2d');
  let compassSize = 0;
  let lastText = 0;
  let lastHeading = null;
  let messageKey = null;

  function sizeCompass() {
    const css = el.compass.clientWidth;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    el.compass.width = Math.round(css * dpr);
    el.compass.height = Math.round(css * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    compassSize = css;
    lastHeading = null;
  }
  sizeCompass();
  window.addEventListener('resize', sizeCompass);
  onLangChange(() => {
    lastHeading = null;
    messageKey = null;
  });

  function setMessage(key) {
    if (key === messageKey) return;
    messageKey = key;
    el.message.textContent = key ? t(key) : '';
    el.message.classList.toggle('hidden', !key);
  }

  /** compass: { card: compass course for the card (degrees), readout: st.K.dv in whole degrees } */
  function update(now, boat, depth, input, compass) {
    // Knobs follow the controls every frame.
    el.throttleKnob.style.top = knobPosition((1 - input.throttle) / 2);
    el.rudderKnob.style.left = knobPosition((input.rudder + 1) / 2);

    const h = compass.card;
    // The compass is hidden in the sighting view; redraw at the right size when it is shown again.
    if (el.compass.clientWidth !== compassSize) sizeCompass();
    if (compassSize >= 20 && (lastHeading === null || Math.abs(h - lastHeading) > 0.05)) {
      drawCompass(ctx, compassSize, h, t('cardinals'));
      lastHeading = h;
    }

    // Numbers update ten times a second; easier to read than every frame.
    if (now - lastText > 100) {
      lastText = now;
      el.stw.textContent = boat.speedKn.toFixed(1);
      const kn = Math.abs(boat.speedKn);
      const part = Math.min(100, (kn / compass.topKn) * 100);
      el.speedoKn.textContent = formatNumber(kn, 1);
      // The round end of a line of no length would still show as a dot.
      el.speedoNow.style.strokeDasharray = `${part} 200`;
      el.speedoNow.style.visibility = part < 1 ? 'hidden' : '';
      el.speedo.classList.toggle('astern', boat.speedKn < -0.05);
      // Speed over ground comes from GPS, so it is hidden in bestiksejlads.
      el.sog.textContent = compass.hideSog ? '–' : boat.speedOverGroundKn.toFixed(1);
      el.log.textContent = boat.logNm.toFixed(2);
      el.depth.textContent = Math.max(0, depth).toFixed(1);
      el.heading.textContent = `${String(compass.readout).padStart(3, '0')}°`;
      const pct = Math.round(input.throttle * 100);
      el.throttleText.textContent = compass.sailing
        ? compass.sailLabel
        : pct === 0 ? 'N' : `${pct > 0 ? t('ahead') : t('astern')} ${Math.abs(pct)}%`;
    }

    setMessage(boat.grounded ? (boat.hitWall ? 'hitWall' : 'aground') : boat.atEdge ? 'edge' : null);
  }

  return { update };
}
