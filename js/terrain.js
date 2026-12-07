// Procedural archipelago ("skærgård") generated from a fixed seed.
// Coordinates are metres. x = east, z = south (so north is -z). Height 0 = sea level.

import { mulberry32, createNoise2D } from './noise.js';

const MAX_DEPTH = 30;   // m, deepest water
const MAX_HEIGHT = 40;  // m, highest land
const LAND_LEVEL = 0.08;// noise value where land starts

function smoothstep(a, b, x) {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

/**
 * Builds the height grid for the whole map.
 * Returns an object with the grid and helpers to sample height and depth anywhere.
 */
/** Shortest distance from (x, z) to a polyline given as [[x, z], ...]. */
export function distToPolyline(x, z, pts) {
  let best = Infinity;
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, az] = pts[i];
    const [bx, bz] = pts[i + 1];
    const dx = bx - ax;
    const dz = bz - az;
    const len2 = dx * dx + dz * dz;
    const t = len2 ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / len2)) : 0;
    const d = Math.hypot(x - (ax + t * dx), z - (az + t * dz));
    if (d < best) best = d;
  }
  return best;
}

const CHANNEL_BANK = 30; // m over which a dug channel blends into the natural bottom

/** Adjusts the generated heights around hand-placed features: raises shoals, digs out channels. */
function applyFeatures(heights, n, cell, half, { shoals = [], channels = [] }) {
  for (let iz = 0; iz < n; iz++) {
    for (let ix = 0; ix < n; ix++) {
      const i = iz * n + ix;
      const x = -half + ix * cell;
      const z = -half + iz * cell;
      let h = heights[i];
      for (const s of shoals) {
        const d = Math.hypot(x - s.x, z - s.z);
        if (d < s.radius) {
          const target = -s.depth + (h + s.depth) * smoothstep(s.radius * (s.core ?? 0.35), s.radius, d);
          h = Math.max(h, target);
        }
      }
      for (const c of channels) {
        const edge = c.width / 2;
        const bank = c.bank ?? CHANNEL_BANK;
        const d = distToPolyline(x, z, c.points);
        if (d < edge + bank) {
          const target = d <= edge ? -c.depth : -c.depth + (h + c.depth) * smoothstep(edge, edge + bank, d);
          h = Math.min(h, target);
        }
      }
      heights[i] = h;
    }
  }
}

export function generateTerrain({ seed, size, resolution, features = null }) {
  const rand = mulberry32(seed);
  const base = createNoise2D(rand);
  const warpX = createNoise2D(rand);
  const warpZ = createNoise2D(rand);
  const half = size / 2;

  // Several layers of noise: large islands plus small islets and shoals.
  function fbm(x, z) {
    let amp = 1, freq = 1, sum = 0, norm = 0;
    for (let o = 0; o < 5; o++) {
      sum += amp * base(x * freq, z * freq);
      norm += amp;
      amp *= 0.5;
      freq *= 2.03;
    }
    return sum / norm;
  }

  function elevation(x, z) {
    // Domain warp bends the coastlines into bays and sounds.
    const wx = warpX(x / 900, z / 900) * 120;
    const wz = warpZ(x / 900 + 31.7, z / 900 - 12.3) * 120;
    let e = fbm((x + wx) / 480, (z + wz) / 480);
    // Open, deep sea towards the edge of the map.
    const r = Math.max(Math.abs(x), Math.abs(z)) / half;
    e -= smoothstep(0.72, 0.97, r) * 0.6;
    return e;
  }

  function toMetres(e) {
    const d = e - LAND_LEVEL;
    if (d >= 0) return Math.min(MAX_HEIGHT, d * 110);
    // A wide band of shallow water along the coasts, then it drops off.
    const u = -d;
    const depth = u < 0.06 ? u * 40 : 2.4 + (u - 0.06) * 75;
    return -Math.min(MAX_DEPTH, depth);
  }

  const n = resolution;
  const cell = size / (n - 1);
  const heights = new Float32Array(n * n);
  for (let iz = 0; iz < n; iz++) {
    for (let ix = 0; ix < n; ix++) {
      heights[iz * n + ix] = toMetres(elevation(-half + ix * cell, -half + iz * cell));
    }
  }
  if (features) applyFeatures(heights, n, cell, half, features);

  /** Height above sea level at (x, z); negative under water. Bilinear between grid points. */
  function heightAt(x, z) {
    const fx = (x + half) / cell;
    const fz = (z + half) / cell;
    if (fx < 0 || fz < 0 || fx > n - 1 || fz > n - 1) return -MAX_DEPTH;
    const ix = Math.min(n - 2, Math.floor(fx));
    const iz = Math.min(n - 2, Math.floor(fz));
    const tx = fx - ix;
    const tz = fz - iz;
    const i = iz * n + ix;
    const h00 = heights[i], h10 = heights[i + 1];
    const h01 = heights[i + n], h11 = heights[i + n + 1];
    return (h00 * (1 - tx) + h10 * tx) * (1 - tz) + (h01 * (1 - tx) + h11 * tx) * tz;
  }

  /** Water depth at (x, z) in metres; negative means land. */
  function depthAt(x, z) {
    return -heightAt(x, z);
  }

  return { seed, size, half, resolution: n, cell, heights, heightAt, depthAt, maxDepth: MAX_DEPTH };
}

/** Distance (m) one can go from (x, z) along a heading before the water gets shallower than minDepth. */
function freeRun(terrain, x, z, headingDeg, minDepth, maxDist) {
  const rad = (headingDeg * Math.PI) / 180;
  const dx = Math.sin(rad);
  const dz = -Math.cos(rad);
  for (let d = 0; d <= maxDist; d += 10) {
    if (terrain.depthAt(x + dx * d, z + dz * d) < minDepth) return d;
  }
  return maxDist;
}

/** Finds a safe start in deep water near the centre, pointing towards the most open water. */
export function findStart(terrain) {
  const step = 20;
  const limit = terrain.half * 0.8;
  for (let r = 0; r <= limit; r += step) {
    const count = Math.max(1, Math.round((2 * Math.PI * r) / step));
    for (let k = 0; k < count; k++) {
      const a = (k / count) * Math.PI * 2;
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r;
      if (terrain.depthAt(x, z) < 8) continue;
      let ok = true;
      for (let j = 0; j < 8 && ok; j++) {
        const b = (j / 8) * Math.PI * 2;
        if (terrain.depthAt(x + Math.cos(b) * 60, z + Math.sin(b) * 60) < 4) ok = false;
      }
      if (!ok) continue;
      let best = 0, bestRun = -1;
      for (let h = 0; h < 360; h += 10) {
        const run = freeRun(terrain, x, z, h, 3, 1000);
        if (run > bestRun) { bestRun = run; best = h; }
      }
      return { x, z, heading: best };
    }
  }
  return { x: 0, z: 0, heading: 0 };
}
