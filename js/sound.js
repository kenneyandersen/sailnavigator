// Sound made in the browser (Web Audio), no sound files: engine, wind and water, and the sound
// signals of ships (lydsignaler, regel 34 and 35).
// Browsers only allow sound after the user has clicked or pressed a key, so it starts then.

const SPEED_OF_SOUND = 343; // m/s: a far ship's signal is heard a little after it is given

/**
 * Seconds a sign lasts: s short blast (kort tone) about 1 s, l prolonged (lang tone) 4–6 s, b rapid ringing of
 * the bell and g of the gong about 5 s, k one stroke on the bell. Distress: x a shot, c a horn without a break (9 s of it),
 * and the dots and lines of Morse, '.' and '-'.
 */
const BLAST = { s: 1.0, l: 4.5, b: 5, g: 5, k: 0.4, x: 1.4, c: 9, '.': 0.35, '-': 1.05 };
const GAP = 1.0; // s between blasts in a signal

/**
 * The whistle's pitch by the vessel's length (COLREG annex III): big ships deep, small boats high.
 * Two notes a fifth apart, as many ship whistles have.
 */
function whistleNotes(length) {
  if (length > 200) return [73, 110];
  if (length >= 75) return [98, 147];
  if (length >= 20) return [196, 294];
  return [392, 523];
}

/** When each sign of a signal sounds: { signs: [{ sign, from, length }], total } in seconds. */
export function signalTimes(pattern) {
  let at = 0;
  const gap = pattern === 'll' ? 2 : /[.-]/.test(pattern) ? 0.35 : GAP;
  const signs = [...pattern].map((sign) => {
    const s = { sign, from: at, length: BLAST[sign] ?? 1 };
    // Two prolonged blasts in fog have about 2 s between them (regel 35 b).
    at += s.length + gap;
    return s;
  });
  return { signs, total: at - gap };
}

/** One stroke on a bell or gong at time t: partials that are not in tune with each other, dying away. */
function strike(ctx, out, t, vol, gong) {
  const [base, last] = gong ? [150, 2.5] : [820, 0.9];
  for (const [ratio, part] of [[1, 1], [2.02, 0.5], [2.76, 0.4], [5.4, 0.2]]) {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.frequency.value = base * ratio;
    g.gain.setValueAtTime(vol * part, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + last / Math.sqrt(ratio));
    o.connect(g);
    g.connect(out);
    o.start(t);
    o.stop(t + last);
  }
}

/** A shot: a short burst of noise that dies away. */
function shot(ctx, out, t, vol) {
  const n = Math.round(ctx.sampleRate * 1.3);
  const buffer = ctx.createBuffer(1, n, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < n; i++) data[i] = (Math.random() * 2 - 1) * Math.exp((-7 * i) / n);
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const f = ctx.createBiquadFilter();
  f.type = 'lowpass';
  f.frequency.setValueAtTime(1800, t);
  f.frequency.exponentialRampToValueAtTime(120, t + 0.6);
  const g = ctx.createGain();
  g.gain.value = vol * 3;
  source.connect(f);
  f.connect(g);
  g.connect(out);
  source.start(t);
}

/** Plans a signal in ctx, sent to out, beginning at time t. */
function sound(ctx, out, pattern, t, vol, length, cutoff) {
  const { signs, total } = signalTimes(pattern);
  for (const { sign, from } of signs) {
    if (sign === 'x') shot(ctx, out, t + from, vol);
    if (sign === 'k') strike(ctx, out, t + from, vol, false);
    if (sign === 'b') for (let s = 0; s < 5; s += 0.22) strike(ctx, out, t + from + s, vol * 0.7, false);
    if (sign === 'g') for (let s = 0; s < 5; s += 0.4) strike(ctx, out, t + from + s, vol * 0.8, true);
  }
  const blasts = signs.filter((s) => 'slc.-'.includes(s.sign));
  if (!blasts.length) return;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0, ctx.currentTime);
  for (const b of blasts) {
    const at = t + b.from;
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(vol, at + 0.06);
    g.gain.setValueAtTime(vol, at + b.length - 0.08);
    g.gain.linearRampToValueAtTime(0, at + b.length);
  }
  whistle(ctx, g, length, cutoff, t, t + total);
  g.connect(out);
}

/** The whistle itself, into out, from one time to another (none: until stopped). */
function whistle(ctx, out, length, cutoff, from, to) {
  const f = ctx.createBiquadFilter();
  f.type = 'lowpass';
  f.frequency.value = cutoff;
  f.connect(out);
  return whistleNotes(length).map((hz) => {
    const o = ctx.createOscillator();
    o.type = 'sawtooth';
    o.frequency.value = hz;
    o.connect(f);
    o.start(from);
    if (to !== undefined) o.stop(to);
    return o;
  });
}

export function createSound() {
  // The signals the student asks to hear on a card, and the student's own horn. They have their own output, since they
  // also sound when the sound of the game is off.
  let demo = null;
  let demoOut = null; // the signal being played
  let horn = null;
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

  function openDemo() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    demo ??= new AC();
    if (demo.state === 'suspended') demo.resume();
    return true;
  }
  function hush() {
    demoOut?.disconnect();
    demoOut = null;
  }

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
      // Far away the high notes are lost: a darker sound.
      sound(ctx, master, pattern, ctx.currentTime + 0.05 + distance / SPEED_OF_SOUND, vol, length, Math.max(500, 2200 - distance));
    },

    /** A signal the student asks to hear; it stops the one before. Also with the sound of the game off. */
    play(pattern, length = 45) {
      if (!openDemo()) return;
      hush();
      demoOut = demo.createGain();
      demoOut.connect(demo.destination);
      sound(demo, demoOut, pattern, demo.currentTime + 0.05, 0.2, length, 2000);
    },
    hush,

    /** The student's own horn, as long as it is held. */
    horn(on) {
      if (!openDemo()) return;
      if (horn) {
        const { gain, notes } = horn;
        gain.gain.setTargetAtTime(0, demo.currentTime, 0.02);
        for (const o of notes) o.stop(demo.currentTime + 0.2);
        horn = null;
      }
      if (!on) return;
      hush();
      const gain = demo.createGain();
      gain.gain.setValueAtTime(0, demo.currentTime);
      gain.gain.linearRampToValueAtTime(0.16, demo.currentTime + 0.05);
      gain.connect(demo.destination);
      horn = { gain, notes: whistle(demo, gain, 12, 2200, demo.currentTime) };
    },
  };
}
