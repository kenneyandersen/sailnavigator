// Keyboard and touch/mouse input for throttle and rudder.

const THROTTLE_RATE = 0.6; // per second while a key is held
const RUDDER_RATE = 2.5;
const RUDDER_RETURN = 2.0; // rudder goes back to midships when released

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

/** Makes a slider element draggable. axis 'y': top = +1. axis 'x': right = +1. */
function makeSlider(el, axis, onValue, onRelease) {
  const track = el.querySelector('.track');
  let active = null;

  function valueFrom(e) {
    const r = track.getBoundingClientRect();
    // The knob stays inside the track (see SLIDER_INSET in hud.js), so full travel ends half a track width from each end.
    const inset = Math.min(r.width, r.height) / 2;
    if (axis === 'y') return clamp(1 - (2 * (e.clientY - r.top - inset)) / (r.height - 2 * inset), -1, 1);
    return clamp((2 * (e.clientX - r.left - inset)) / (r.width - 2 * inset) - 1, -1, 1);
  }

  track.addEventListener('pointerdown', (e) => {
    active = e.pointerId;
    track.setPointerCapture(e.pointerId);
    onValue(valueFrom(e));
    e.preventDefault();
  });
  track.addEventListener('pointermove', (e) => {
    if (e.pointerId === active) onValue(valueFrom(e));
  });
  const end = (e) => {
    if (e.pointerId !== active) return;
    active = null;
    if (onRelease) onRelease();
  };
  track.addEventListener('pointerup', end);
  track.addEventListener('pointercancel', end);

  return { get dragging() { return active !== null; } };
}

export function createInput({ throttleEl, rudderEl, onHelp }) {
  const state = { throttle: 0, rudder: 0 };
  const keys = new Set();
  // Going from ahead to astern with a held key stops at neutral first, like a real gear lever.
  let throttleLocked = false;

  const steerKeys = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'];
  window.addEventListener('keydown', (e) => {
    if (e.target.closest && e.target.closest('input, select, form')) return; // typing in a field
    if (e.code === 'Space') state.throttle = 0;
    if (e.code === 'KeyH' && onHelp) onHelp();
    if (steerKeys.includes(e.code)) e.preventDefault();
    keys.add(e.code);
  });
  window.addEventListener('keyup', (e) => {
    keys.delete(e.code);
    if (['ArrowUp', 'KeyW', 'ArrowDown', 'KeyS'].includes(e.code)) throttleLocked = false;
  });
  window.addEventListener('blur', () => keys.clear());

  const throttleSlider = makeSlider(throttleEl, 'y', (v) => {
    state.throttle = Math.abs(v) < 0.07 ? 0 : v; // small dead zone at neutral
  });
  const rudderSlider = makeSlider(rudderEl, 'x', (v) => {
    state.rudder = v;
  });

  /** opts.arrowsForSight: the arrow keys turn the sight (pejling), so only A and D steer. */
  function update(dt, opts = {}) {
    const up = keys.has('ArrowUp') || keys.has('KeyW');
    const down = keys.has('ArrowDown') || keys.has('KeyS');
    if ((up || down) && !throttleLocked) {
      const before = state.throttle;
      const after = clamp(before + (up ? 1 : -1) * THROTTLE_RATE * dt, -1, 1);
      if ((before > 0 && after < 0) || (before < 0 && after > 0)) {
        state.throttle = 0;
        throttleLocked = true;
      } else {
        state.throttle = after;
      }
    }

    const arrows = !opts.arrowsForSight;
    const left = (arrows && keys.has('ArrowLeft')) || keys.has('KeyA');
    const right = (arrows && keys.has('ArrowRight')) || keys.has('KeyD');
    if (left !== right) {
      state.rudder = clamp(state.rudder + (right ? 1 : -1) * RUDDER_RATE * dt, -1, 1);
    } else if (!rudderSlider.dragging) {
      const step = RUDDER_RETURN * dt;
      state.rudder = Math.abs(state.rudder) <= step ? 0 : state.rudder - Math.sign(state.rudder) * step;
    }
  }

  return { state, update, throttleSlider };
}
