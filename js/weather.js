// Dynamic weather (skiftende vejr): lows (lavtryk) with fronts pass over the area from the west.
// Pure logic: no graphics, so it can be tested with Node.
//
// The weather map is in km with the sailing area at (0, 0), x east and y north (as on a weather map).
// Pressure: a background plus a dip for each low. The wind follows the isobars with the low on its
// left (counter-clockwise round a low, Buys Ballot), computed from the pressure gradient like the
// real geostrophic wind; at the surface over the sea it is about 70 % of that and turned about 20°
// in towards the low. Each low has a warm front ahead of it and a cold front behind; the weather in
// the area (cloud, rain, fog) comes from where the area lies relative to them.
//
// The weather runs PACE times faster than the game clock, so a low passes in about two hours
// instead of a day or two: weather time in hours = game hours × PACE.

import { mulberry32 } from './noise.js';

export const PACE = 12;
const SPACING = 36; // weather hours between lows
const RHO_F = 1.25 * 1.2e-4; // air density × Coriolis parameter at 56° N
const SURFACE = 0.7; // surface wind over the sea / geostrophic wind
const INFLOW = 20; // degrees the surface wind turns in towards low pressure
const WARM_ANGLE = -35; // warm front: from the centre, ahead and to the right of the track (degrees)
const COLD_ANGLE = -115; // cold front: behind and to the right

const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

export function createWeather(seed = 1) {
  const cache = new Map();
  /** Low number n (any integer): when it passes, where, how deep and how big. */
  function low(n) {
    if (cache.has(n)) return cache.get(n);
    const r = mulberry32((seed * 7919 + n * 104729) >>> 0);
    const heading = 65 + r() * 35; // degrees true it moves towards
    const h = (heading * Math.PI) / 180;
    const L = {
      n,
      tPass: n * SPACING + (r() - 0.5) * 10, // weather hours: closest to the area
      speed: 35 + r() * 25, // km/h
      dir: { x: Math.sin(h), y: Math.cos(h) },
      offset: -350 + r() * 900, // km: how far left (north) of the area it passes; mostly north
      depth: 8 + r() * 14, // hPa
      radius: 380 + r() * 260, // km
      humid: r() < 0.4, // fog in the warm sector
      showerPhase: r(),
    };
    cache.set(n, L);
    return L;
  }
  /** Centre of a low at weather time t (km). */
  function centre(L, t) {
    const left = { x: -L.dir.y, y: L.dir.x };
    const s = (t - L.tPass) * L.speed;
    return { x: left.x * L.offset + L.dir.x * s, y: left.y * L.offset + L.dir.y * s };
  }
  function lowsAround(t) {
    const n0 = Math.round(t / SPACING);
    const list = [];
    for (let n = n0 - 2; n <= n0 + 2; n++) {
      const L = low(n);
      const c = centre(L, t);
      if (Math.hypot(c.x, c.y) < 4000) list.push({ ...L, x: c.x, y: c.y });
    }
    return list;
  }
  /** Pressure in hPa at (x, y) km. */
  function pressure(t, x, y, lows = lowsAround(t)) {
    let p = 1016 - 0.004 * y; // background: a little higher to the south (weak westerly)
    for (const L of lows) {
      const d2 = ((x - L.x) ** 2 + (y - L.y) ** 2) / L.radius ** 2;
      p -= L.depth * Math.exp(-d2);
    }
    return p;
  }
  /** The fronts of a low as two lines from near its centre: [{ kind, points: [[x, y], ...] }]. */
  function fronts(L) {
    const base = Math.atan2(L.dir.y, L.dir.x);
    const line = (deg, len) => {
      const pts = [];
      for (let i = 0; i <= 8; i++) {
        const s = L.radius * (0.15 + (len - 0.15) * (i / 8));
        // A little curve: the fronts bend back as they reach out from the centre.
        const a = base + ((deg - 12 * (i / 8) * Math.sign(deg)) * Math.PI) / 180;
        pts.push([L.x + Math.cos(a) * s, L.y + Math.sin(a) * s]);
      }
      return pts;
    };
    return [
      { kind: 'warm', points: line(WARM_ANGLE, 2.2) },
      { kind: 'cold', points: line(COLD_ANGLE, 2.6) },
    ];
  }
  /** The weather in the area at weather time t. */
  function at(t) {
    const lows = lowsAround(t);
    // Wind from the pressure gradient (Pa per m), by finite differences over 20 km.
    const e = 10;
    const dpdx = ((pressure(t, e, 0, lows) - pressure(t, -e, 0, lows)) * 100) / (2 * e * 1000);
    const dpdy = ((pressure(t, 0, e, lows) - pressure(t, 0, -e, lows)) * 100) / (2 * e * 1000);
    // Geostrophic wind (towards): low pressure on the left in the northern hemisphere.
    let u = -dpdy / RHO_F;
    let v = dpdx / RHO_F;
    // Surface: weaker, and turned in towards low pressure (counter-clockwise on the map).
    const a = (INFLOW * Math.PI) / 180;
    [u, v] = [SURFACE * (u * Math.cos(a) - v * Math.sin(a)), SURFACE * (u * Math.sin(a) + v * Math.cos(a))];
    const ms = Math.min(16, Math.hypot(u, v));
    const to = (Math.atan2(u, v) * 180) / Math.PI;
    const from = (to + 180 + 360) % 360;

    // Cloud, rain and fog from where the area lies relative to each low's fronts.
    let cloud = 0.1;
    let rain = 0;
    let fog = 0; // 0 none, 1 light, 2 thick
    let zone = 'fair';
    for (const L of lows) {
      const base = Math.atan2(L.dir.y, L.dir.x);
      const qx = -L.x;
      const qy = -L.y;
      const r = Math.hypot(qx, qy);
      const th = Math.atan2(qy, qx) - base; // angle of the area seen from the low, 0 = straight ahead
      const dist = (deg) => r * Math.sin(th - (deg * Math.PI) / 180); // + on the counter-clockwise side
      const along = (deg) => r * Math.cos(th - (deg * Math.PI) / 180);
      const dW = dist(WARM_ANGLE); // > 0: ahead of the warm front
      const dC = dist(COLD_ANGLE); // > 0: in front of the cold front (warm sector side)
      const inWarm = along(WARM_ANGLE) > 0 && along(WARM_ANGLE) < L.radius * 2.4;
      const inCold = along(COLD_ANGLE) > 0 && along(COLD_ANGLE) < L.radius * 2.8;
      // Ahead of the warm front: cloud thickens over 600 km, steady rain in the last 200 km.
      if (inWarm && dW > 0 && dW < 600) {
        const c = 1 - dW / 600;
        if (c > cloud) { cloud = c; zone = dW < 200 ? 'warmFront' : 'warmAhead'; }
        rain = Math.max(rain, 0.65 * smooth(200, 30, dW));
      }
      // Warm sector: low cloud (stratus), drizzle, often fog.
      if (dW <= 0 && dC > 40 && r < L.radius * 2.4) {
        cloud = Math.max(cloud, 0.9);
        rain = Math.max(rain, 0.12);
        if (L.humid) fog = Math.max(fog, r < L.radius * 0.7 ? 2 : 1);
        zone = 'warmSector';
      }
      // Cold front: a band of heavy rain.
      if (inCold && Math.abs(dC) <= 40) {
        cloud = 1;
        rain = Math.max(rain, 1 - Math.abs(dC) / 80);
        zone = 'coldFront';
      }
      // Behind the cold front: cumulus and showers now and then, clear air between them.
      if (inCold && dC < -40 && dC > -600) {
        const fade = 1 - (-dC - 40) / 560;
        cloud = Math.max(cloud, 0.45 * fade);
        const ph = (t / 1.6 + L.showerPhase) % 1;
        const shower = smooth(0, 0.08, ph) * smooth(0.32, 0.22, ph);
        rain = Math.max(rain, 0.75 * shower * fade);
        if (zone === 'fair') zone = shower > 0.3 ? 'shower' : 'behindCold';
      }
    }
    return { windFrom: from, windMs: ms, pressure: pressure(t, 0, 0, lows), cloud, rain, fog, zone, lows };
  }
  return { at, pressure, fronts, lowsAround };
}

/** The skies to choose from with fixed weather: how much of each kind of cloud. */
export const SKIES = {
  sun: { cu: 0.06, cb: 0, st: 0, ci: 0.12 }, // sol: nearly clear
  cloudy: { cu: 0.4, cb: 0, st: 0, ci: 0.25 }, // let skyet: fair-weather cumulus
  overcast: { cu: 0.2, cb: 0, st: 1, ci: 0 }, // overskyet: a grey layer
  storm: { cu: 0.5, cb: 1, st: 0.7, ci: 0 }, // uvejr: shower towers under a greyish sky
};

/**
 * Which clouds the sky has, from the weather at the area: amounts 0..1 of
 * cu (cumulus), cb (cumulonimbus with showers), st (a low grey layer: stratus / nimbostratus) and
 * ci (cirrus, high and thin). wx: the result of weather.at(), or null for fixed weather (rain: 0..1).
 */
export function cloudMix(wx, rain = 0, sky = 'cloudy') {
  if (!wx) {
    // Fixed weather: the chosen sky; rain needs a grey layer (except showers from a storm's towers).
    const mix = { ...(SKIES[sky] || SKIES.cloudy) };
    if (sky !== 'storm') {
      if (rain > 0.6) return { cu: 0, cb: 0, st: 1, ci: 0 };
      if (rain > 0) mix.st = Math.max(mix.st, 0.65);
    }
    return mix;
  }
  const c = wx.cloud;
  switch (wx.zone) {
    case 'warmAhead': // cirrus first, then a thickening grey layer (altostratus)
      return { cu: 0, cb: 0, st: Math.max(0, (c - 0.35) * 1.4), ci: 1 - Math.max(0, c - 0.5) };
    case 'warmFront':
      return { cu: 0, cb: 0, st: 1, ci: 0 };
    case 'warmSector':
      return { cu: 0.15, cb: 0, st: 0.85, ci: 0 };
    case 'coldFront':
      return { cu: 0.3, cb: 1, st: 0.6, ci: 0 };
    case 'shower':
    case 'behindCold':
      return { cu: 0.4 + c * 0.6, cb: Math.min(1, c * 1.6), st: 0, ci: 0.15 };
    default: // fair weather: a few small cumulus, some cirrus
      return { cu: 0.3, cb: 0, st: 0, ci: 0.3 };
  }
}
