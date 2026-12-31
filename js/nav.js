// Course corrections: misvisning (variation) and deviation, as in the kursretteskema.
// Pure logic, no graphics. Angles in degrees. East is positive, West negative.
//
// The schema is read from the chart (top) to the compass (bottom), signs v+ ø−:
//   st.K.rv  -> mv -> st.K.mv -> dv -> st.K.dv
//   st.K.mv = st.K.rv + W mv (− E mv)      st.K.dv = st.K.mv + W dv (− E dv)
// With East positive that is: next = previous − correction.

/**
 * Deviation table from the teaching material (docs/beslutninger.md).
 * [Kurs dv, deviation (E +, W −), Kurs mv]. Every row satisfies Kurs mv = Kurs dv + deviation.
 */
export const DEVIATION_TABLE = [
  [0, -2, 358], [10, -3, 7], [20, -3, 17], [30, -4, 26], [40, -4, 36], [50, -4, 46],
  [60, -4, 56], [70, -4, 66], [80, -4, 76], [90, -3, 87], [100, -3, 97], [110, -2, 108],
  [120, -1, 119], [130, 0, 130], [140, 1, 141], [150, 2, 152], [160, 3, 163], [170, 3, 173],
  [180, 4, 184], [190, 4, 194], [200, 5, 205], [210, 5, 215], [220, 5, 225], [230, 5, 235],
  [240, 4, 244], [250, 4, 254], [260, 4, 264], [270, 3, 273], [280, 3, 283], [290, 2, 292],
  [300, 2, 302], [310, 1, 311], [320, 1, 321], [330, 0, 330], [340, -1, 339], [350, -2, 348],
  [360, -2, 358],
];

export function norm360(a) {
  return ((a % 360) + 360) % 360;
}

/** Signed difference b − a in (−180, 180]. */
function diff(a, b) {
  let d = norm360(b) - norm360(a);
  if (d > 180) d -= 360;
  if (d <= -180) d += 360;
  return d;
}

/** Deviation (E +) for a compass course (Kurs dv), interpolated between the table rows. */
export function deviationForCompass(course) {
  const c = norm360(course);
  const i = Math.min(35, Math.floor(c / 10));
  const [c0, d0] = DEVIATION_TABLE[i];
  const [, d1] = DEVIATION_TABLE[i + 1];
  return d0 + ((d1 - d0) * (c - c0)) / 10;
}

/** Deviation (E +) for a magnetic course (Kurs mv), interpolated in the Kurs mv column. */
export function deviationForMagnetic(course) {
  const m = norm360(course);
  for (let i = 0; i < DEVIATION_TABLE.length - 1; i++) {
    const [, d0, m0] = DEVIATION_TABLE[i];
    const [, d1, m1] = DEVIATION_TABLE[i + 1];
    const span = diff(m0, m1);
    const off = diff(m0, m);
    if (off >= 0 && off <= span) return span === 0 ? d0 : d0 + ((d1 - d0) * off) / span;
  }
  return deviationForCompass(m); // not reached: the column covers the whole circle
}

/**
 * The kursretteskema for the boat's true heading, in whole degrees as in the teaching material.
 * Each line follows from the line above, so the numbers always add up.
 * current and leeway: how far they set the boat to starboard (+) or port (−). What sets it to starboard comes in
 * from port, so the panel shows + as BB (js/schema-ui.js).
 */
export function courseSchema({ trueHeading, variation, current = 0, leeway = 0 }) {
  const stKrv = Math.round(norm360(trueHeading)) % 360;
  const sejlKrv = norm360(stKrv + leeway);
  const behKrv = norm360(sejlKrv + current);
  const mv = Math.round(variation);
  const stKmv = norm360(stKrv - mv);
  const dv = Math.round(deviationForMagnetic(stKmv));
  const stKdv = norm360(stKmv - dv);
  return { behKrv, current, sejlKrv, leeway, stKrv, mv, stKmv, dv, stKdv };
}

/** Compass course (Kurs dv, not rounded) for a true heading: what the steering compass shows. */
export function compassFromTrue(trueHeading, variation) {
  const m = norm360(trueHeading - variation);
  return norm360(m - deviationForMagnetic(m));
}

/** True bearing (rv) from (x1, z1) to (x2, z2). x east, z south. */
export function trueBearing(x1, z1, x2, z2) {
  return norm360((Math.atan2(x2 - x1, -(z2 - z1)) * 180) / Math.PI);
}

// ---------- Latitude and longitude ----------

const M_PER_MINUTE = 1852; // one minute of latitude is one nautical mile

/** Latitude and longitude (decimal degrees) of (x, z) metres, with geo = { lat, lon } at x = 0, z = 0. */
export function toLatLon(x, z, geo) {
  const lat = geo.lat - z / M_PER_MINUTE / 60;
  const lon = geo.lon + x / (M_PER_MINUTE * Math.cos((geo.lat * Math.PI) / 180)) / 60;
  return { lat, lon };
}

/** Inverse of toLatLon. */
export function fromLatLon(lat, lon, geo) {
  return {
    x: (lon - geo.lon) * 60 * M_PER_MINUTE * Math.cos((geo.lat * Math.PI) / 180),
    z: -(lat - geo.lat) * 60 * M_PER_MINUTE,
  };
}

/** Degrees and minutes with decimals, e.g. 56°10,25' ; hemisphere letters are added by the caller. */
export function degMin(value, degDigits, decimals = 2, comma = ',') {
  const v = Math.abs(value);
  let d = Math.floor(v);
  let m = (v - d) * 60;
  if (Number(m.toFixed(decimals)) >= 60) { d += 1; m = 0; }
  return `${String(d).padStart(degDigits, '0')}°${m.toFixed(decimals).padStart(decimals + 3, '0').replace('.', comma)}'`;
}

/** The deviation (whole degrees, E +) on the nearest line of the table: column 'mv' (Kurs mv) or 'dv' (Kurs dv). */
export function nearestDeviation(course, column) {
  const at = column === 'mv' ? 2 : 0;
  let best = DEVIATION_TABLE[0];
  for (const line of DEVIATION_TABLE) if (Math.abs(diff(line[at], course)) < Math.abs(diff(best[at], course))) best = line;
  return best[1];
}

/**
 * The lines of a kursretteskema worked out by hand, as in the lessons: from the chart down to the compass, or
 * up: from the compass to the chart. start: the course it begins with. mv: E +. current and leeway: the side they
 * come in from, SB + and BB −; without them the schema only has the lines from st.K.rv to st.K.dv.
 * Returns [{ id, label, kind: 'course' | 'var' | 'side', value }].
 */
export function schemaRows({ up = false, start, mv, current, leeway }) {
  const whole = current !== undefined;
  const course = (label, value) => ({ id: label, label, kind: 'course', value: norm360(value) });
  const step = (id, kind, value) => ({ id, label: id, kind, value });
  const rows = [];
  let k = start;
  const add = (label) => rows.push(course(label, k));
  if (up) {
    add('st.K.dv');
    const dv = nearestDeviation(k, 'dv');
    rows.push(step('dv', 'var', dv)); k += dv; add('st.K.mv');
    rows.push(step('mv', 'var', mv)); k += mv; add('st.K.rv');
    if (whole) {
      rows.push(step('leeway', 'side', leeway)); k -= leeway; add('sejl.K.rv');
      rows.push(step('current', 'side', current)); k -= current; add('beh.K.rv');
    }
    return rows;
  }
  if (whole) {
    add('beh.K.rv');
    rows.push(step('current', 'side', current)); k += current; add('sejl.K.rv');
    rows.push(step('leeway', 'side', leeway)); k += leeway;
  }
  add('st.K.rv');
  rows.push(step('mv', 'var', mv)); k -= mv; add('st.K.mv');
  const dv = nearestDeviation(norm360(k), 'mv');
  rows.push(step('dv', 'var', dv)); k -= dv; add('st.K.dv');
  return rows;
}
