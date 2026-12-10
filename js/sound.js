// Sound made in the browser (Web Audio), no sound files: engine, wind and water, and the sound
// signals of ships (lydsignaler, regel 34 and 35).
// Browsers only allow sound after the user has clicked or pressed a key, so it starts then.

const SPEED_OF_SOUND = 343; // m/s: a far ship's signal is heard a little after it is given

/** Seconds a blast lasts: short (kort tone-stød) about 1 s, prolonged (langt tone-stød) 4–6 s. */
const BLAST = { s: 1.0, l: 4.5 };
const GAP = 1.0; // s between blasts in a signal

/**
 * The whistle's pitch by the vessel's length (COLREG annex III): big ships deep, small boats high.
 * Two notes a fifth apart, as many ship whistles have.
 */
function whistleNotes(length) {
  if (length >= 75) return [98, 147];
  if (length >= 20) return [196, 294];
  return [392, 523];
}

export function createSound() {
  let ctx = null;
  let master = null;
  let engine = null;
  let ambient = null;
  let enabled = false;

  function noiseBuffer(seconds) {
    const n = Math.round(ctx.sampleRate * seconds);
    const buf = ctx.createBuffer(1, n, ctx.sampleRate);
    const data = buf.getChannelData(0);
    // Brown-ish noise: softer than white, like wind and water.
    let last = 0;
    for (let i = 0; i < n; i++) {
      last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02;
      data[i] = last * 3.5;
    }
    return buf;
  }

  function start() {
    if (ctx || !enabled) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.9;
    master.connect(ctx.destination);

    // Engine: a soft low hum (sine with a little of its octave) that pulses with the cylinders,
    // through a low-pass filter. Pitch, pulse and volume follow the throttle.
    const gain = ctx.createGain();
    gain.gain.value = 0;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 300;
    filter.Q.value = 0.3;
    const pulse = ctx.createGain(); // amplitude pulsed by the LFO
    pulse.gain.value = 0.7;
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 9;
    const lfoDepth = ctx.createGain();
    lfoDepth.gain.value = 0.3;
    lfo.connect(lfoDepth);
    lfoDepth.connect(pulse.gain);
    const o1 = ctx.createOscillator();
    o1.type = 'sine';
    o1.frequency.value = 45;
    const o2 = ctx.createOscillator();
    o2.type = 'triangle';
    o2.frequency.value = 90;
    const o2gain = ctx.createGain();
    o2gain.gain.value = 0.25;
    o1.connect(pulse);
    o2.connect(o2gain);
    o2gain.connect(pulse);
    pulse.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    o1.start();
    o2.start();
    lfo.start();
    engine = { gain, filter, o1, o2, lfo };

    // Wind and water: looped soft noise, one band for the wind and a lower one for the bow wave.
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer(4);
    src.loop = true;
    const windFilter = ctx.createBiquadFilter();
    windFilter.type = 'bandpass';
    windFilter.frequency.value = 500;
    windFilter.Q.value = 0.6;
    const windGain = ctx.createGain();
    windGain.gain.value = 0;
    const washFilter = ctx.createBiquadFilter();
    washFilter.type = 'lowpass';
    washFilter.frequency.value = 450;
    const washGain = ctx.createGain();
    washGain.gain.value = 0;
    src.connect(windFilter);
    windFilter.connect(windGain);
    windGain.connect(master);
    src.connect(washFilter);
    washFilter.connect(washGain);
    washGain.connect(master);
    src.start();
    ambient = { windFilter, windGain, washGain };
  }

  // Start on the first click or key press after sound has been switched on.
  // Only while sound is on: otherwise the next click anywhere would wake the sound again.
  const unlock = () => {
    if (!enabled) return;
    start();
    if (ctx && ctx.state === 'suspended') ctx.resume();
  };
  window.addEventListener('pointerdown', unlock);
  window.addEventListener('keydown', unlock);

  const live = () => ctx && enabled && ctx.state === 'running';

  return {
    setEnabled(on) {
      enabled = on;
      if (on) unlock();
      if (ctx) (on ? ctx.resume() : ctx.suspend());
    },

    /** load 0..1 (throttle), running: engine on. */
    engine(load, running) {
      if (!ctx || !engine) return;
      const t = ctx.currentTime;
      const vol = running ? 0.035 + load * 0.05 : 0;
      engine.gain.gain.setTargetAtTime(vol, t, 0.25);
      const f = 42 + load * 30;
      engine.o1.frequency.setTargetAtTime(f, t, 0.4);
      engine.o2.frequency.setTargetAtTime(f * 2, t, 0.4);
      engine.lfo.frequency.setTargetAtTime(7 + load * 9, t, 0.4);
      engine.filter.frequency.setTargetAtTime(240 + load * 260, t, 0.4);
    },

    /** Wind (m/s) in the rigging and water along the hull (boat speed in knots). */
    ambient(windMs, speedKn) {
      if (!ctx || !ambient) return;
      const t = ctx.currentTime;
      // A slow rise and fall, like gusts.
      const gust = 0.8 + 0.2 * Math.sin(t * 0.7) * Math.sin(t * 0.23);
      ambient.windGain.gain.setTargetAtTime(Math.min(0.06, windMs * 0.004) * gust, t, 0.5);
      ambient.windFilter.frequency.setTargetAtTime(350 + windMs * 40, t, 0.5);
      ambient.washGain.gain.setTargetAtTime(Math.min(0.05, Math.abs(speedKn) * 0.004), t, 0.4);
    },

    /**
     * A sound signal from a vessel: pattern of 's' (short, about 1 s) and 'l' (prolonged, 4–6 s),
     * e.g. 's' (I am altering my course to starboard), 'sssss' (I doubt you are taking enough action),
     * 'l' (power-driven vessel in fog), 'lss' (sailing vessel in fog). Heard later and quieter the
     * further away (m). length: the vessel's length, which sets the pitch.
     */
    signal(pattern, distance, length) {
      if (!live()) return;
      const vol = 0.28 / (1 + distance / 250);
      if (vol < 0.01) return;
      let t = ctx.currentTime + 0.05 + distance / SPEED_OF_SOUND;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0, t);
      const start = t;
      for (const c of pattern) {
        const len = BLAST[c] ?? 1;
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(vol, t + 0.06);
        g.gain.setValueAtTime(vol, t + len - 0.08);
        g.gain.linearRampToValueAtTime(0, t + len);
        t += len + GAP;
      }
      // Far away the high notes are lost: a darker sound.
      const f = ctx.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.value = Math.max(500, 2200 - distance);
      for (const hz of whistleNotes(length)) {
        const o = ctx.createOscillator();
        o.type = 'sawtooth';
        o.frequency.value = hz;
        o.connect(f);
        o.start(start);
        o.stop(t);
      }
      f.connect(g);
      g.connect(master);
    },
  };
}
