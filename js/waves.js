// The waves, as numbers shared by the water shader (js/scene.js) and the things floating on it.
// Pure logic, no graphics, so it can be tested with Node.
//
// Six Gerstner waves spread a little around the wind direction. Only the four longest move the water
// surface up and down (VERTEX_WAVES); the short ones only shade it. So a boat that follows the same
// four waves rides exactly on the surface that is drawn.

export const WAVES = {
  ang: [0.0, 0.3, -0.35, 0.55, -0.6, 0.85], // radians off the wind direction
  len: [40.0, 26.0, 17.0, 11.0, 7.0, 4.5],  // wave length, m
  amp: [1.0, 0.6, 0.4, 0.26, 0.15, 0.08],   // height relative to the first wave
  q: 0.55,                                  // steepness: sharper crests, broader troughs
};
export const VERTEX_WAVES = 4;

/** Height (m) of the first wave for a wind speed in m/s. */
export function waveAmp(windMs) {
  return Math.min(0.6, 0.08 + 0.04 * windMs);
}

/**
 * The water surface for a given moment: height(x, z) in metres at a world point.
 * dir: the direction the waves travel, as a unit vector {x, z}.
 */
export function waveField(time, amp, dir) {
  const waves = [];
  for (let i = 0; i < VERTEX_WAVES; i++) {
    const c = Math.cos(WAVES.ang[i]);
    const s = Math.sin(WAVES.ang[i]);
    let dx = dir.x * c - dir.z * s;
    let dz = dir.x * s + dir.z * c;
    const n = Math.hypot(dx, dz) || 1;
    dx /= n;
    dz /= n;
    const k = (2 * Math.PI) / WAVES.len[i];
    waves.push({ dx, dz, k, w: Math.sqrt(9.81 * k), A: amp * WAVES.amp[i], off: i * 1.7 });
  }
  const phase = (wv, x, z) => wv.k * (wv.dx * x + wv.dz * z) - wv.w * time + wv.off;
  return {
    height(x, z) {
      // Gerstner waves move the water sideways too: find where the water at (x, z) came from
      // (one step is plenty for these gentle waves) and take the height there.
      let px = x;
      let pz = z;
      for (const wv of waves) {
        const c = Math.cos(phase(wv, x, z));
        px -= WAVES.q * wv.A * wv.dx * c;
        pz -= WAVES.q * wv.A * wv.dz * c;
      }
      let h = 0;
      for (const wv of waves) h += wv.A * Math.sin(phase(wv, px, pz));
      return h;
    },
  };
}

/**
 * How a floating hull lies on the surface: heave (m), pitch and roll (radians; pitch > 0 bow up,
 * roll > 0 starboard up). heading in degrees true; length and beam in metres.
 */
export function floatPose(field, x, z, heading, length, beam) {
  const r = (heading * Math.PI) / 180;
  const fx = Math.sin(r);
  const fz = -Math.cos(r);
  const sx = -fz; // starboard
  const sz = fx;
  const L = length * 0.4;
  const B = beam * 0.5;
  const bow = field.height(x + fx * L, z + fz * L);
  const stern = field.height(x - fx * L, z - fz * L);
  const stb = field.height(x + sx * B, z + sz * B);
  const port = field.height(x - sx * B, z - sz * B);
  const mid = field.height(x, z);
  // A ship much longer than the waves hardly feels them: they lift it in many places at once. 10 m: nearly all, 60 m: a third, 300 m: almost nothing.
  const feels = 1 / (1 + (length / 40) ** 2);
  return {
    heave: (feels * (bow + stern + stb + port + 2 * mid)) / 6,
    pitch: feels * Math.atan2(bow - stern, 2 * L),
    roll: feels * Math.atan2(stb - port, 2 * B),
  };
}
