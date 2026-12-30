// Fyrkarakterer (light characteristics) written as on the chart, e.g. "Q(3)10s", "Fl.R.4s",
// "Q(6)+LFl.15s", "Fl(2+1)G.10s" (composite group: two flashes, a longer pause, one flash),
// "Iso.WRG.4s", "F.R", "Al.Bu.Y.3s" (alternating colours, as on an emergency wreck mark). The text is turned into on/off times. Pure logic.

const COLOURS = { W: 0xfff6d8, R: 0xff2a2a, G: 0x22ff66, Y: 0xffd21a, Bu: 0x3d6dff };

// Durations in seconds, roughly as in IALA: Q about 60 and VQ about 120 flashes a minute.
const RHYTHM = {
  Q: { on: 0.3, cycle: 1.0 },
  VQ: { on: 0.15, cycle: 0.5 },
  Fl: { on: 0.6, cycle: 1.6 },
  LFl: { on: 2.0, cycle: 3.0 },
};

/**
 * Parses a characteristic. Returns { text, colours: ['W', ...], period, intervals: [[on, off], ...] | 'fixed' }.
 * Intervals are the times within the period when the light is on.
 */
export function parseLight(text) {
  const s = text.replace(/\s+/g, '');
  const periodMatch = /(\d+(?:\.\d+)?)s$/.exec(s);
  const period = periodMatch ? Number(periodMatch[1]) : null;
  if (s.startsWith('Al.')) {
    // Alternating: each colour 1 s on, then 0.5 s dark (the emergency wreck mark: Bu 1 s, Y 1 s).
    const colours = s.slice(3).split('.').filter((p) => /^(Bu|W|R|G|Y)$/.test(p));
    const intervals = colours.map((_, i) => [i * 1.5, i * 1.5 + 1]);
    return { text, colours, period: Math.max(period || 0, colours.length * 1.5), intervals, intervalColours: colours };
  }
  const colourMatch = /\.?([WRGY]+)\.?(?:\d|$)/.exec(s.replace(/^[A-Za-z]+(\(\d+(\+\d+)?\))?(\+[A-Za-z]+)?/, ''));
  const colours = colourMatch ? colourMatch[1].split('') : ['W'];
  const head = /^(VQ|LFl|Fl|Q|Iso|Oc|F)(?:\((\d+)(?:\+(\d+))?\))?(?:\+(LFl))?/.exec(s);
  if (!head) return { text, colours, period: 1, intervals: 'fixed' };
  const [, kind, groupText, secondText, plus] = head;
  const second = secondText ? Number(secondText) : 0; // the "1" in Fl(2+1)
  const group = groupText ? Number(groupText) : 1;

  if (kind === 'F') return { text, colours, period: 1, intervals: 'fixed' };
  if (kind === 'Iso') {
    const p = period || 4;
    return { text, colours, period: p, intervals: [[0, p / 2]] };
  }
  if (kind === 'Oc') {
    const p = period || 4;
    // On most of the time, with `group` short eclipses at the end of the period.
    const intervals = [];
    let t = 0;
    const eclipse = 0.8;
    const gap = 1.0;
    const darkStart = p - group * eclipse - (group - 1) * gap;
    intervals.push([0, darkStart]);
    t = darkStart + eclipse;
    for (let i = 1; i < group; i++) {
      intervals.push([t, t + gap]);
      t += gap + eclipse;
    }
    return { text, colours, period: p, intervals };
  }

  const r = RHYTHM[kind];
  if (!period && !plus && !second && group === 1) {
    // Continuous quick flashes, or a single flash every period.
    return { text, colours, period: r.cycle, intervals: [[0, r.on]] };
  }
  const intervals = [];
  let t = 0;
  for (let i = 0; i < group; i++) {
    intervals.push([t, t + r.on]);
    t += r.cycle;
  }
  if (second) {
    t += r.cycle; // a longer eclipse between the two groups
    for (let i = 0; i < second; i++) {
      intervals.push([t, t + r.on]);
      t += r.cycle;
    }
  }
  if (plus) {
    const l = RHYTHM[plus];
    intervals.push([t, t + l.on]);
    t += l.cycle;
  }
  return { text, colours, period: Math.max(period || 0, t + 0.5), intervals };
}

/** Is the light on at time `time` (seconds)? `phase` shifts lights so neighbours do not blink together. */
export function isOn(light, time, phase = 0) {
  if (light.intervals === 'fixed') return true;
  const t = (((time + phase) % light.period) + light.period) % light.period;
  return light.intervals.some(([a, b]) => t >= a && t < b);
}

/** The colour letter showing now for an alternating light (or its only colour), null when dark. */
export function colourAt(light, time, phase = 0) {
  if (light.intervals === 'fixed') return light.colours[0];
  const t = (((time + phase) % light.period) + light.period) % light.period;
  const i = light.intervals.findIndex(([a, b]) => t >= a && t < b);
  if (i < 0) return null;
  return light.intervalColours ? light.intervalColours[i] : light.colours[0];
}

/** Display colour (hex) for a colour letter. */
export function lightColour(letter) {
  return COLOURS[letter] ?? COLOURS.W;
}

// ---------- Which lights things carry (IALA region A) ----------

const CARDINAL_LIGHTS = { N: 'Q', E: 'Q(3)10s', S: 'Q(6)+LFl.15s', W: 'Q(9)15s' };

/**
 * Nominal range (lysvidde) in nautical miles: how far the light is seen on a clear night. A lighthouse is
 * seen far, a buoy only a few miles. Data can give its own (range: 12). Typical Danish values.
 */
const RANGE_NM = {
  lighthouse: 12, molelightR: 4, molelightG: 4, sector: 7,
  cardinal: 4, lateral: 3, preferred: 3, isolated: 4, safewater: 5, special: 3, wreck: 4,
};
export const NM = 1852;
export function lightRange(item) {
  if (item.range) return item.range;
  if (item.size === 'small') return 2;
  return RANGE_NM[item.kind === 'landmark' ? item.type : item.kind] ?? 3;
}

/**
 * Lanterns' ranges after the size of the vessel (søvejsreglerne regel 22), nautical miles.
 * arc: 'masthead', 'port', 'starboard', 'stern' or 'all'.
 */
export function lanternRange(length, arc) {
  const side = arc === 'port' || arc === 'starboard';
  if (length >= 50) return arc === 'masthead' ? 6 : 3;
  if (length >= 12) return arc === 'masthead' ? (length >= 20 ? 5 : 3) : side ? 2 : 2;
  return arc === 'masthead' ? 2 : side ? 1 : 2;
}

/**
 * How a light looks from distance d (m), with nominal range rangeNm and the visibility (sigt, m) in fog
 * and rain. Returns { brightness 0..1, size factor }. The light that reaches the eye follows the strength of
 * the lamp (which grows steeply with the nominal range: a 12 M lighthouse is a couple of hundred times
 * stronger than a 3 M buoy) divided by the distance squared, and the eye takes it in on a logarithmic scale.
 * So a buoy is bright close by and a faint point half a mile off, while a lighthouse still stands out.
 * At the edge of its range it fades away; fog shortens the range (a strong light reaches a little further
 * through fog than a weak one).
 */
export function lightLook(d, rangeNm, visibility = Infinity) {
  const nominal = rangeNm * NM;
  const reach = Math.min(nominal, visibility * (1.2 + rangeNm * 0.08));
  const q = d / reach;
  const fade = q >= 1.1 ? 0 : q <= 0.85 ? 1 : 1 - (q - 0.85) / 0.25;
  const strength = rangeNm ** 2 * Math.exp(0.3 * rangeNm); // Allard's law for ordinary clear weather
  const eye = 1 + 0.38 * (Math.log10(strength / Math.max(d, 1) ** 2) + 2.7); // full at about 100 m for a 3 M buoy
  const level = Math.min(1, Math.max(0.1, eye));
  // In fog the light also weakens on the way, not only at the edge.
  const haze = reach < nominal ? 1 - 0.5 * Math.min(1, q) : 1;
  return { brightness: level * haze * fade, size: 0.35 + 0.85 * level + (d < 100 ? 0.4 * (1 - d / 100) : 0) };
}

/**
 * The lights a mark or landmark carries, top light first, or [] if it has none.
 */
export function lightsFor(item) {
  if (item.lit === false) return []; // an unlit mark (often the small ones)
  if (item.light) return [item.light];
  if (item.kind === 'cardinal') return [CARDINAL_LIGHTS[item.quadrant]];
  if (item.kind === 'lateral') return [item.type === 'port' ? 'Fl.R.4s' : 'Fl.G.4s'];
  if (item.kind === 'preferred') return [item.type === 'preferredStarboard' ? 'Fl(2+1)R.10s' : 'Fl(2+1)G.10s'];
  if (item.kind === 'isolated') return ['Fl(2)W.5s'];
  if (item.kind === 'wreck') return ['Al.Bu.Y.3s'];
  if (item.kind === 'safewater') return ['LFl.W.10s'];
  if (item.kind === 'special') return ['Fl.Y.4s'];
  if (item.kind === 'sector') return [item.text];
  // Båker carry no lights unless they have `light` (ledefyr, above); a lit båke only means its daymark can be seen at night.
  return [];
}

/**
 * Sector light (vinkelfyr): the colour seen from (x, z). The white sector is `white` degrees either side
 * of the line; seen from the sea, red is on the port side of the channel and green on the starboard side.
 * line: bearing (true) from the channel towards the light. Returns 'W', 'R', 'G' or null (not visible).
 */
export function sectorColour(sector, x, z) {
  const bearingToLight = ((Math.atan2(sector.x - x, -(sector.z - z)) * 180) / Math.PI + 360) % 360;
  let off = bearingToLight - sector.bearing;
  off = ((off + 540) % 360) - 180; // > 0: the observer is left (port side) of the line
  if (Math.abs(off) <= sector.white) return 'W';
  if (Math.abs(off) <= sector.outer) return off > 0 ? 'R' : 'G';
  return null;
}
