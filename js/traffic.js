// Other vessels (trafik). Each follows a fixed route from js/world-data.js, round and round.
// Pure logic, no graphics. x = east, z = south, headings in degrees true.

const KNOT = 1852 / 3600;

/**
 * Kinds of vessel: size, draft, which lanterns they carry (see js/night.js) and how they handle:
 * turnRate (largest rate of turn, °/s), rotAccel (how fast the rate of turn changes, °/s²),
 * accel and decel (m/s²). Big ships take a long time to change speed and to start or stop a turn.
 */
export const VESSEL_TYPES = {
  coaster: { length: 60, beam: 11, draft: 3.5, airDraft: 16, turnRate: 3.5, rotAccel: 0.6, accel: 0.04, decel: 0.06, lights: 'ship' },
  cargo: { length: 110, beam: 18, draft: 7, airDraft: 32, turnRate: 2.5, rotAccel: 0.35, accel: 0.025, decel: 0.04, lights: 'ship' },
  // A loaded tanker: very long and deep, it needs kilometres to stop and turns very slowly.
  tanker: { length: 180, beam: 30, draft: 10.5, airDraft: 38, turnRate: 1.5, rotAccel: 0.15, accel: 0.012, decel: 0.02, lights: 'ship' },
  // The largest: a container ship and a cruise ship. A route can make a tanker this big too (size).
  container: { length: 300, beam: 42, draft: 13, airDraft: 58, turnRate: 1.2, rotAccel: 0.1, accel: 0.012, decel: 0.02, lights: 'ship' },
  cruise: { length: 290, beam: 36, draft: 8.3, airDraft: 60, turnRate: 1.6, rotAccel: 0.15, accel: 0.02, decel: 0.03, lights: 'ship' },
  // Fishing vessels (regel 18 and 26): a trawler drags its trawl and cannot turn or stop quickly; a
  // garnbåd (other fishing) works its nets slowly. Other vessels keep out of their way.
  trawler: { length: 22, beam: 6.5, draft: 3, airDraft: 12, turnRate: 5, rotAccel: 2, accel: 0.08, decel: 0.1, lights: 'trawler', fishing: true },
  netter: { length: 12, beam: 4, draft: 1.5, airDraft: 7, turnRate: 8, rotAccel: 5, accel: 0.2, decel: 0.3, lights: 'fishing', fishing: true },
  motorboat: { length: 8, beam: 2.8, draft: 1, airDraft: 3.5, turnRate: 20, rotAccel: 30, accel: 0.5, decel: 0.8, lights: 'power' },
  sailboat: { length: 10, beam: 3.2, draft: 1.6, airDraft: 14.5, turnRate: 12, rotAccel: 10, accel: 0.2, decel: 0.3, lights: 'sail', sailing: true },
};

function bearing(dx, dz) {
  return ((Math.atan2(dx, -dz) * 180) / Math.PI + 360) % 360;
}
/** Does the ship's route cross the bridge within the next `ahead` metres? */
function routeCrossesBridge(s, b, ahead = 650) {
  let px = s.x;
  let pz = s.z;
  let left = ahead;
  for (let i = 0; i < s.route.length && left > 0; i++) {
    const [qx, qz] = s.route[(s.next + i) % s.route.length];
    const len = Math.hypot(qx - px, qz - pz);
    if ((pz - b.z) * (qz - b.z) <= 0 && pz !== qz) {
      const t = (b.z - pz) / (qz - pz);
      const x = px + (qx - px) * t;
      if (x > b.x1 && x < b.x2 && len * t <= left) return true;
    }
    left -= len;
    px = qx;
    pz = qz;
  }
  return false;
}

/**
 * Is the crossing from route point c.from to c.to clear of lane traffic for the time ship s needs to
 * cross it, starting dFrom metres before the waiting point? Every lane ship's track is crossed at
 * some point; the two must not be near that point at the same time.
 */
function crossingClear(s, c, dFrom, ships) {
  const [ax, az] = s.route[c.from];
  const [bx, bz] = s.route[c.to];
  const L = Math.hypot(bx - ax, bz - az);
  const ux = (bx - ax) / L;
  const uz = (bz - az) / L;
  // From standing still the ship needs a while to get up to speed: plan with a lower average speed.
  const v = s.speed > s.cruise * 0.6 ? s.cruise : s.cruise * 0.6;
  for (const o of ships) {
    if (!o.tss) continue;
    const ho = (o.heading * Math.PI) / 180;
    const ofx = Math.sin(ho);
    const ofz = -Math.cos(ho);
    const den = ux * ofz - uz * ofx;
    if (Math.abs(den) < 0.2) continue; // along the crossing, not across it
    const dx = o.x - ax;
    const dz = o.z - az;
    const a = (dx * ofz - dz * ofx) / den; // along the crossing
    const b = (dx * uz - dz * ux) / den;   // along the lane ship's track (negative: passed)
    if (a < -60 || a > L + 60) continue;
    const oMargin = o.length / 2 + s.beam / 2 + 100;
    if (b < -oMargin) continue; // already past
    const ov = Math.max(1, o.speed, o.cruise * 0.5);
    const oWin = [(b - oMargin) / ov, (b + oMargin) / ov];
    const sMargin = s.length / 2 + o.beam / 2 + 60;
    const sWin = [(dFrom + a - sMargin) / v, (dFrom + a + sMargin) / v];
    if (sWin[1] > oWin[0] && sWin[0] < oWin[1]) return false;
  }
  return true;
}

function signedDiff(a, b) {
  return ((b - a + 540) % 360) - 180;
}

export function createTraffic(routes = []) {
  const ships = routes.map((r, i) => {
    // A route can give its own size (e.g. a bigger coaster) over the type's.
    const type = { ...VESSEL_TYPES[r.type], ...(r.size || {}) };
    const [x, z] = r.points[0];
    const [nx, nz] = r.points[1];
    return {
      id: r.id,
      kind: 'ship',
      name: r.name,
      type: r.type,
      ...type,
      route: r.points,
      // Crossings of the traffic separation scheme: [from, to] indexes of route points.
      crossings: (r.crossings || []).map(([from, to]) => ({ from, to })),
      cleared: null,
      next: 1,
      x,
      z,
      heading: bearing(nx - x, nz - z),
      cruise: r.speedKn * KNOT,
      speed: r.speedKn * KNOT,
      rot: 0, // rate of turn, °/s
      tss: !!r.tss, // follows a lane in the traffic separation scheme
      phase: i,
    };
  });

  /**
   * Moves every ship along its route. Ships change speed and rate of turn slowly (big ships most
   * slowly), slow down before sharp turns, keep their distance to a ship ahead going the same way,
   * stop in time before a closed bridge, and slow down when the player's boat is close ahead.
   */
  function update(dt, player, bridges = [], now = 0) {
    for (const s of ships) {
      s.warnPlayer = false;
      const [tx, tz] = s.route[s.next];
      const [ax, az] = s.route[(s.next + 1) % s.route.length];
      const want = bearing(tx - s.x, tz - s.z);
      const distT = Math.hypot(tx - s.x, tz - s.z);
      const turnAngle = Math.abs(signedDiff(want, bearing(ax - tx, az - tz)));
      // Rate of turn: towards a rate in proportion to the heading error, changed slowly.
      // While avoiding another vessel (see below), the ship steers a little to starboard.
      const diff = signedDiff(s.heading, (want + (s.avoid || 0)) % 360);
      const wantRot = Math.max(-s.turnRate, Math.min(s.turnRate, diff * 0.35));
      s.rot += Math.max(-s.rotAccel * dt, Math.min(s.rotAccel * dt, wantRot - s.rot));
      s.heading = (s.heading + s.rot * dt + 360) % 360;

      let target = s.cruise;
      // Slow down before a sharp turn, and while far off the course to the next waypoint.
      if (turnAngle > 25) {
        const slowTo = s.cruise * Math.max(0.35, 1 - turnAngle / 150);
        target = Math.min(target, Math.sqrt(slowTo ** 2 + 2 * s.decel * Math.max(0, distT - s.length * 0.5)));
      }
      if (Math.abs(diff) > 50 && !s.avoid) target = Math.min(target, s.cruise * 0.5);
      let avoid = 0;
      // Keep clear of a ship ahead going the same way.
      for (const o of ships) {
        if (o === s) continue;
        const dx = o.x - s.x;
        const dz = o.z - s.z;
        const dist = Math.hypot(dx, dz);
        const gap = (s.length + o.length) / 2;
        if (dist > gap + 250) continue;
        if (Math.abs(signedDiff(s.heading, bearing(dx, dz))) > 25 || Math.abs(signedDiff(s.heading, o.heading)) > 60) continue;
        if (dist < gap + 40) target = 0;
        else if (dist < gap + 250) target = Math.min(target, o.speed * 0.95);
      }
      // Regel 10: a ship crossing the traffic separation scheme must not impede the ships following the
      // lanes. Its route marks each crossing (from a waiting point before the scheme to a point beyond
      // it). Before the waiting point it checks that the whole crossing is clear of lane traffic for
      // the time it needs; if not, it stops at the waiting point and waits. Once started, it crosses
      // in one go at full speed.
      for (const c of s.crossings) {
        const [fx, fz] = s.route[c.from];
        if (s.next === c.from) {
          if (s.cleared === c) continue;
          const dFrom = Math.hypot(fx - s.x, fz - s.z);
          if (dFrom > 1500) continue;
          if (crossingClear(s, c, dFrom, ships)) s.cleared = c;
          else target = Math.min(target, Math.sqrt(2 * s.decel * Math.max(0, dFrom - 20)));
        } else if (s.next === c.to && s.cleared === c) {
          target = Math.max(target, s.cruise);
        } else if (s.cleared === c) {
          s.cleared = null;
        }
      }
      // Avoid collisions: if another ship will pass too close within 2.5 minutes, the give-way vessel
      // acts: the one with the other on its starboard side (regel 15), the one overtaking (regel 13),
      // and a small boat for a big ship (regel 9). A big ship slows down or stops; a small boat and
      // both ships meeting head-on (regel 14) turn to starboard.
      for (const o of ships) {
        if (o === s) continue;
        const dx = o.x - s.x;
        const dz = o.z - s.z;
        if (Math.hypot(dx, dz) > 900) continue;
        const hs = (s.heading * Math.PI) / 180;
        const ho = (o.heading * Math.PI) / 180;
        const rvx = Math.sin(ho) * o.speed - Math.sin(hs) * s.speed;
        const rvz = -Math.cos(ho) * o.speed + Math.cos(hs) * s.speed;
        const rv2 = rvx * rvx + rvz * rvz;
        if (rv2 < 1e-6) continue;
        const tcpa = -(dx * rvx + dz * rvz) / rv2;
        if (tcpa < 0 || tcpa > 150) continue;
        const cpa = Math.hypot(dx + rvx * tcpa, dz + rvz * tcpa);
        // Room needed: the beams on parallel courses, and the lengths too the more the courses cross.
        const crossing = Math.abs(Math.sin(hs - ho));
        if (cpa > (s.beam + o.beam) / 2 + 30 + crossing * (s.length + o.length) / 2) continue;
        const otherRel = signedDiff(s.heading, bearing(dx, dz)); // where the other is, seen from s
        const selfRel = signedDiff(o.heading, bearing(-dx, -dz)); // where s is, seen from the other
        const sOvertakes = Math.abs(selfRel) > 112.5;
        const oOvertakes = Math.abs(otherRel) > 112.5;
        const sSmall = s.length * 3 < o.length;
        const oSmall = o.length * 3 < s.length;
        const headOn = Math.abs(otherRel) < 15 && Math.abs(selfRel) < 15;
        // Regel 10: a vessel crossing the traffic separation scheme must not impede one following a lane.
        // (crossing the lanes is handled above)
        if (s.tss !== o.tss) continue;
        // Ships in opposite lanes are kept apart by the separation zone: no need to turn away.
        if (s.tss && Math.abs(signedDiff(s.heading, o.heading)) > 140) continue;
        // Regel 18: a vessel engaged in fishing keeps its course; others keep out of its way.
        if (s.fishing && !o.fishing && !sOvertakes) continue;
        const giveWay = (o.fishing && !s.fishing) || sOvertakes || sSmall || (!oSmall && !oOvertakes && otherRel > -15 && otherRel < 112.5);
        if (!giveWay) continue;
        // Already in the other's path? Then get clear of it at full speed instead of stopping there.
        const ofx = Math.sin(ho);
        const ofz = -Math.cos(ho);
        const ahead = -dx * ofx - dz * ofz;
        const off = Math.abs(-dx * ofz + dz * ofx);
        const inPath = ahead > 0 && off < (s.beam + o.beam) / 2 + 20 + s.length / 2;
        if (sSmall || headOn) avoid = Math.max(avoid, sSmall ? 40 : 20);
        if (inPath) target = Math.max(target, s.cruise);
        else if (sSmall) { if (tcpa < 40 && Math.abs(otherRel) < 90) target = 0; } // let the big ship pass
        else if (!headOn) target = Math.min(target, tcpa < 100 ? 0 : s.cruise * 0.3);
      }
      // Keep turning away for a while after the danger has passed, then return to the route.
      if (avoid) s.avoidT = 20;
      else if (s.avoidT > 0) { s.avoidT -= dt; avoid = s.avoid || 0; }
      s.avoid = avoid;
      if (player) {
        const dx = player.x - s.x;
        const dz = player.z - s.z;
        const dist = Math.hypot(dx, dz);
        const ahead = Math.abs(signedDiff(s.heading, bearing(dx, dz))) < 30;
        if (s.length >= 40) {
          // A big ship cannot stop or turn quickly: it keeps going and sounds five short blasts.
          if (ahead && dist < s.length * 2 + 250) s.warnPlayer = true;
        } else if (ahead && dist < s.length * 0.6 + 60) target = s.cruise * 0.2;
      }
      // A tall ship calls a bridge ahead in time, and waits before it until it may pass.
      for (const b of bridges) {
        if (s.airDraft <= b.clearance || !routeCrossesBridge(s, b)) continue;
        const dist = Math.abs(b.z - s.z);
        const side = b.sideOf(s.z);
        if (dist < 500) b.request(side, now);
        // Brake in time to stop before the bridge.
        if (!b.mayPass(side)) target = Math.min(target, Math.sqrt(2 * s.decel * Math.max(0, dist - (s.length / 2 + 50))));
      }
      s.speed += Math.max(-s.decel * dt, Math.min(s.accel * dt, target - s.speed));

      const rad = (s.heading * Math.PI) / 180;
      s.x += Math.sin(rad) * s.speed * dt;
      s.z -= Math.cos(rad) * s.speed * dt;
      // Close enough to the waypoint to start the turn to the next one (a wider turn the faster
      // the ship goes and the slower it turns).
      const radius = s.speed / ((s.turnRate * Math.PI) / 180);
      const lead = radius * Math.tan((Math.min(120, turnAngle) * Math.PI) / 360) + s.length * 0.1;
      const waiting = s.crossings.some((c) => c.from === s.next && s.cleared !== c);
      if (!waiting && distT < Math.max(15, Math.min(250, lead))) {
        s.next = (s.next + 1) % s.route.length;
      }
    }
  }

  /** The ship the player's boat is touching, or null. Hulls are treated as circles along their length. */
  function collision(player, playerLength) {
    for (const s of ships) {
      const rad = (s.heading * Math.PI) / 180;
      const fx = Math.sin(rad);
      const fz = -Math.cos(rad);
      const dx = player.x - s.x;
      const dz = player.z - s.z;
      const along = Math.max(-s.length / 2, Math.min(s.length / 2, dx * fx + dz * fz));
      const cx = s.x + fx * along;
      const cz = s.z + fz * along;
      if (Math.hypot(player.x - cx, player.z - cz) < s.beam / 2 + playerLength * 0.25 + 1) return s;
    }
    return null;
  }

  return { ships, update, collision };
}
