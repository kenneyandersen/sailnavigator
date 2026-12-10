// Vigeregler (the Collision Regulations, søvejsreglerne): who gives way in an encounter.
// Pure logic, no graphics. Used to explain the situation to the student, not to steer anything.
//
// Rules used (same numbers in Danish and English):
//   9  narrow channel: a small vessel shall not impede a vessel that can only navigate in the channel
//   10 traffic separation scheme: a small vessel shall not impede a vessel following a traffic lane
//   12 sailing vessels: wind on different sides -> the one with the wind on port gives way;
//      same side -> the windward one gives way
//   13 overtaking: the overtaking vessel keeps out of the way
//   14 head-on: both alter course to starboard
//   15 crossing: the vessel that has the other on her own starboard side keeps out of the way
//   16 give-way vessel: act early and substantially
//   17 stand-on vessel: keep course and speed
//   18 responsibilities: a power-driven vessel keeps out of the way of a sailing vessel; power-driven
//      and sailing vessels keep out of the way of a vessel engaged in fishing

const KNOT = 1852 / 3600;

function bearing(dx, dz) {
  return ((Math.atan2(dx, -dz) * 180) / Math.PI + 360) % 360;
}
function signedDiff(a, b) {
  return ((b - a + 540) % 360) - 180;
}
function velocity(course, speed) {
  const r = (course * Math.PI) / 180;
  return { x: Math.sin(r) * speed, z: -Math.cos(r) * speed };
}

/** Closest point of approach: distance (m) and time to it (s, negative if already past). */
export function cpa(own, other) {
  const vo = velocity(own.course, own.speed);
  const vt = velocity(other.course, other.speed);
  const rx = other.x - own.x;
  const rz = other.z - own.z;
  const vx = vt.x - vo.x;
  const vz = vt.z - vo.z;
  const v2 = vx * vx + vz * vz;
  const t = v2 < 1e-6 ? 0 : -(rx * vx + rz * vz) / v2;
  return { distance: Math.hypot(rx + vx * t, rz + vz * t), time: t, range: Math.hypot(rx, rz) };
}

const RISK_DISTANCE = 80; // m: passing closer than this is a risk of collision
const RISK_TIME = 240; // s: only encounters within the next four minutes
const LOOK_RANGE = 900; // m

/**
 * The encounter that matters most for own boat, or null.
 * own: { x, z, course (over ground), speed (m/s), sailing?, windSide? (+1 wind from starboard, −1 port) }
 * ships: [{ x, z, heading, speed, length, sailing, name, ... }]
 * inNarrowChannel(ship) -> true if that ship can only navigate in a narrow channel it is in.
 * Returns { ship, rule, role: 'giveway' | 'standon' | 'both', situation, cpa }.
 */
export function assess(own, ships, inNarrowChannel = () => false, windFrom = 0) {
  const wf = (windFrom * Math.PI) / 180;
  const up = { x: Math.sin(wf), z: -Math.cos(wf) }; // towards where the wind comes from
  let best = null;
  for (const s of ships) {
    const other = { x: s.x, z: s.z, course: s.heading, speed: s.speed };
    const c = cpa(own, other);
    if (c.range > LOOK_RANGE || c.time < 0 || c.time > RISK_TIME || c.distance > RISK_DISTANCE) continue;

    // Relative bearing of the other ship from own bow, and of own boat from the other's bow.
    const rel = signedDiff(own.course, bearing(s.x - own.x, s.z - own.z));
    const aspect = signedDiff(s.heading, bearing(own.x - s.x, own.z - s.z));
    let situation;
    let role;
    let rule;
    if (Math.abs(aspect) > 112.5 && own.speed > s.speed) {
      situation = 'overtaking'; role = 'giveway'; rule = 13; // own boat comes up from abaft the other's beam
    } else if (Math.abs(rel) > 112.5 && s.speed > own.speed) {
      situation = 'overtaken'; role = 'standon'; rule = 13;
    } else if (Math.abs(rel) < 8 && Math.abs(aspect) < 8) {
      situation = 'headon'; role = 'both'; rule = 14;
    } else if (rel > 0) {
      situation = 'crossingStarboard'; role = 'giveway'; rule = 15; // the other is on own starboard side
    } else {
      situation = 'crossingPort'; role = 'standon'; rule = 17;
    }
    const overtakingCase = situation === 'overtaking' || situation === 'overtaken';
    if (!overtakingCase && s.fishing) {
      // A vessel engaged in fishing: power-driven and sailing vessels keep out of its way (regel 18).
      situation = s.lights === 'trawler' ? 'fishingTrawl' : 'fishing'; role = 'giveway'; rule = 18;
    } else if (!overtakingCase && own.sailing && s.sailing) {
      // Two sailing vessels (regel 12).
      const otherSide = signedDiff(s.heading, windFrom) >= 0 ? 1 : -1;
      if (otherSide !== own.windSide) {
        situation = 'sail12port';
        role = own.windSide < 0 ? 'giveway' : 'standon';
      } else {
        // Same side: the one further to windward gives way.
        const ownUp = own.x * up.x + own.z * up.z;
        const otherUp = s.x * up.x + s.z * up.z;
        situation = 'sail12same';
        role = ownUp > otherUp ? 'giveway' : 'standon';
      }
      rule = 12;
    } else if (!overtakingCase && own.sailing && !s.sailing) {
      // Own boat under sail, the other power-driven: the other gives way (regel 18).
      situation = 'ownSailing'; role = 'standon'; rule = 18;
    } else if (!overtakingCase && s.sailing) {
      // A sailing vessel has right of way over a power-driven vessel (regel 18).
      situation = 'sailing'; role = 'giveway'; rule = 18;
    }
    // A small vessel must not impede a ship that can only navigate in the narrow channel.
    const restricted = s.length >= 20 && situation !== 'overtaken' ? inNarrowChannel(s) : false;
    if (restricted === 'tss') {
      situation = 'tss'; role = 'giveway'; rule = 10;
    } else if (restricted) {
      situation = 'narrowChannel'; role = 'giveway'; rule = 9;
    }
    const score = c.time + c.distance; // soonest and closest first
    if (!best || score < best.score) best = { ship: s, situation, role, rule, cpa: c, score };
  }
  return best;
}

export { KNOT };
