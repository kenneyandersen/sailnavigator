// Sound made in the browser (Web Audio), no sound files: the engine and fog signals.
// Browsers only allow sound after the user has clicked or pressed a key, so it starts then.

export function createSound() {
  let ctx = null;
  let engine = null;
  let enabled = false;

  function start() {
    if (ctx || !enabled) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    // Engine: two low saw waves through a low-pass filter; pitch and volume follow the throttle.
    const gain = ctx.createGain();
    gain.gain.value = 0;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 260;
    const o1 = ctx.createOscillator();
    const o2 = ctx.createOscillator();
    o1.type = 'sawtooth';
    o2.type = 'sawtooth';
    o1.frequency.value = 38;
    o2.frequency.value = 38.7;
    o1.connect(filter);
    o2.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    o1.start();
    o2.start();
    engine = { gain, filter, o1, o2 };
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
      const vol = running ? 0.05 + load * 0.09 : 0;
      engine.gain.gain.setTargetAtTime(vol, t, 0.2);
      const f = 36 + load * 40;
      engine.o1.frequency.setTargetAtTime(f, t, 0.3);
      engine.o2.frequency.setTargetAtTime(f * 1.018, t, 0.3);
      engine.filter.frequency.setTargetAtTime(220 + load * 500, t, 0.3);
    },
    /** Five short blasts (regel 34 d: "I doubt you are taking enough action to avoid me"). */
    doubt(distance) {
      if (!ctx) return;
      const t0 = ctx.currentTime;
      const vol = Math.max(0, 0.3 * (1 - distance / 1500));
      if (vol <= 0.01) return;
      const f = ctx.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.value = 900;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0, t0);
      for (let i = 0; i < 5; i++) {
        const a = t0 + i * 0.6;
        g.gain.setValueAtTime(0, a);
        g.gain.linearRampToValueAtTime(vol, a + 0.04);
        g.gain.setValueAtTime(vol, a + 0.3);
        g.gain.linearRampToValueAtTime(0, a + 0.36);
      }
      for (const hz of [130, 196]) {
        const o = ctx.createOscillator();
        o.type = 'sawtooth';
        o.frequency.value = hz;
        o.connect(f);
        o.start(t0);
        o.stop(t0 + 3.2);
      }
      f.connect(g);
      g.connect(ctx.destination);
    },
    /** A ship's fog signal: one prolonged blast (4–6 s), quieter the further away (m). */
    horn(distance) {
      if (!ctx) return;
      const t = ctx.currentTime;
      const vol = Math.max(0, 0.25 * (1 - distance / 1500));
      if (vol <= 0.01) return;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(vol, t + 0.25);
      g.gain.setValueAtTime(vol, t + 4.5);
      g.gain.linearRampToValueAtTime(0, t + 5);
      const f = ctx.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.value = 900;
      for (const hz of [130, 196]) {
        const o = ctx.createOscillator();
        o.type = 'sawtooth';
        o.frequency.value = hz;
        o.connect(f);
        o.start(t);
        o.stop(t + 5.1);
      }
      f.connect(g);
      g.connect(ctx.destination);
    },
  };
}
