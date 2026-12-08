// Motorboat movement. Pure logic, no graphics, so it can be tested without a browser.
// Heading in degrees true, clockwise from north. x = east, z = south.
//
// Wind and current (version 6):
// - The boat moves through the water along its heading. The wind pushes it sideways (afdrift):
//   the course through the water (sejl.K.rv) differs from the heading (st.K.rv).
// - The current moves the water and the boat with it: the course over ground (beh.K.rv) differs again.
// - The log measures speed through the water (sejlet fart); speed over ground is beholden fart.

const KNOT = 1852 / 3600; // m/s

/** Speed (knots) from a polar table [[angle, knots], ...] at a true wind angle 0..180. */
export function polarSpeed(polar, twa) {
  for (let i = 0; i < polar.length - 1; i++) {
    const [a0, s0] = polar[i];
    const [a1, s1] = polar[i + 1];
    if (twa <= a1) return s0 + ((s1 - s0) * (twa - a0)) / (a1 - a0);
  }
  return polar[polar.length - 1][1];
}

function bearing(x, z) {
  return ((Math.atan2(x, -z) * 180) / Math.PI + 360) % 360;
}

/**
 * Where to tow a boat that is aground: the nearest point (searching outwards in rings) where the whole
 * boat lies in water at least 1.5 m deeper than its draft, pointing away from where it ran aground.
 * Returns { x, z, heading } or null.
 */
export function rescuePosition(terrain, boat) {
  const s = boat.spec;
  const need = s.draft + 1.5;
  const from = boat.groundedAt || { x: boat.x, z: boat.z };
  for (let r = 6; r <= 400; r += 6) {
    let best = null;
    for (let a = 0; a < 360; a += 10) {
      const rad = (a * Math.PI) / 180;
      const x = boat.x + Math.sin(rad) * r;
      const z = boat.z - Math.cos(rad) * r;
      // Point away from the shoal: along the line from where the boat ran aground.
      const heading = ((Math.atan2(x - from.x, -(z - from.z)) * 180) / Math.PI + 360) % 360;
      const h = (heading * Math.PI) / 180;
      const ok = [-0.5, -0.25, 0, 0.25, 0.5].every((f) => {
        const d = (s.length + 6) * f;
        return terrain.depthAt(x + Math.sin(h) * d, z - Math.cos(h) * d) >= need;
      }) && [-1, 1].every((side) => terrain.depthAt(x + Math.cos(h) * side * (s.beam + 4), z + Math.sin(h) * side * (s.beam + 4)) >= need);
      if (!ok) continue;
      const depth = terrain.depthAt(x, z);
      if (!best || depth > best.depth) best = { x, z, heading, depth };
    }
    if (best) return { x: best.x, z: best.z, heading: best.heading };
  }
  return null;
}

export class Boat {
  constructor(spec, x, z, heading) {
    this.spec = spec;
    this.x = x;
    this.z = z;
    this.heading = heading;
    this.throttle = 0; // -1 (full astern) .. 1 (full ahead)
    this.rudder = 0;   // -1 (port) .. 1 (starboard)
    this.speed = 0;    // m/s ahead through the water, negative = astern
    this.logNm = 0;    // distance sailed through the water, nautical miles
    this.grounded = false;
    this.atEdge = false;
    this.waterVel = { x: 0, z: 0 };  // m/s through the water (heading + leeway)
    this.groundVel = { x: 0, z: 0 }; // m/s over ground (through the water + current)
    this.motor = spec.kind !== 'sail'; // a sailboat starts under sail
    // Sail set: 0 = down, 0.5 = 2nd reef, 0.75 = 1st reef, 1 = full sail (see SAIL_LEVELS).
    this.sail = spec.kind === 'sail' ? 1 : 0;
    this.fallOffSide = 1; // which way the bow falls off when dead in the wind's eye
    this.twa = 0;  // true wind angle off the bow, 0..180 (sailboat)
    this.windSide = 0; // +1 wind from starboard, −1 from port
    this.heel = 0; // degrees, + to starboard
  }

  get isSailing() {
    return this.spec.kind === 'sail' && !this.motor;
  }

  /** Speed through the water in knots (sejlet fart, what the log shows). */
  get speedKn() {
    return this.speed / KNOT;
  }

  /** Speed over ground in knots (beholden fart). */
  get speedOverGroundKn() {
    return Math.hypot(this.groundVel.x, this.groundVel.z) / KNOT;
  }

  /** Course through the water (sejl.K.rv), or null when hardly moving through the water. */
  get courseThroughWater() {
    return Math.hypot(this.waterVel.x, this.waterVel.z) < 0.3 * KNOT ? null : bearing(this.waterVel.x, this.waterVel.z);
  }

  /** Course over ground (beh.K.rv), or null when hardly moving over ground. */
  get courseOverGround() {
    return Math.hypot(this.groundVel.x, this.groundVel.z) < 0.3 * KNOT ? null : bearing(this.groundVel.x, this.groundVel.z);
  }

  /**
   * env: { windFrom (degrees the wind comes from), windMs (m/s), currentTo (degrees it sets towards),
   *        currentKn (knots) }. All optional; without them the boat behaves as before.
   */
  update(dt, terrain, env = {}) {
    const s = this.spec;

    // Wind seen from the boat: the angle between the bow and where the wind comes from.
    const windFrom = env.windFrom ?? 0;
    const windMs = env.windMs ?? 0;
    const off = ((windFrom - this.heading + 540) % 360) - 180;
    this.twa = Math.abs(off);
    this.windSide = off >= 0 ? 1 : -1;

    let target;
    let maxChange;
    let fallOff = 0; // degrees per second the wind turns the bow away from the wind
    if (this.isSailing) {
      // Under sail the polar gives the speed for the wind angle. Reefing (less sail) costs a little
      // speed but much less heel and leeway.
      const sail = this.sail;
      const windFactor = Math.min(1.35, Math.pow(windMs / s.polarWindMs, 0.7));
      const inIrons = this.twa < s.noGo;
      const polar = inIrons ? 0 : polarSpeed(s.polar, this.twa);
      target = sail > 0 ? (0.55 + 0.45 * sail) * windFactor * polar * KNOT : 0;
      const slow = Math.abs(this.speed) < 1 * KNOT;
      if (inIrons && sail > 0 && windMs > 0) {
        // In the wind's eye the sails flog and drive nothing. With way on, the boat glides through it
        // (that is how a tack works). Once it has stopped, it drifts slowly astern and the wind pushes
        // the bow off to one side until the sails fill again.
        target = slow ? -0.6 * windFactor * sail * KNOT : 0;
        if (slow) {
          if (Math.abs(off) > 1) this.fallOffSide = Math.sign(off);
          fallOff = (6 + 6 * (1 - this.twa / s.noGo)) * windFactor * sail;
        }
      } else if (sail > 0 && windMs > 0 && slow && this.twa < s.noGo + 25 && Math.abs(this.rudder) < 0.3) {
        // Just outside it, with hardly any speed and no helm, the bow sags away from the wind.
        this.fallOffSide = Math.sign(off) || this.fallOffSide;
        fallOff = 3 * windFactor * sail;
      }
      if (sail === 0 && windMs > 0 && slow && Math.abs(this.rudder) < 0.3) {
        // Sails down, no way on: the boat slowly turns to lie across the wind.
        const towardBeam = this.twa < 85 ? 1 : this.twa > 95 ? -1 : 0;
        this.fallOffSide = Math.sign(off) || this.fallOffSide;
        fallOff = 2 * towardBeam * windFactor;
      }
      maxChange = (target > this.speed ? s.accelKn : 0.3) * KNOT * dt; // drag slows the boat gently, so it carries way
      this.heel = sail * sail * Math.min(1.2, windMs / 10) * Math.sin((this.twa * Math.PI) / 180) * 22 * -this.windSide;
    } else {
      // Throttle sets a target speed; the boat accelerates towards it.
      target = this.throttle >= 0 ? this.throttle * s.maxSpeedKn * KNOT : this.throttle * s.reverseMaxKn * KNOT;
      maxChange = s.accelKn * KNOT * dt;
      this.heel = 0;
    }
    const diff = target - this.speed;
    this.speed += Math.max(-maxChange, Math.min(maxChange, diff));
    if (this.grounded && this.speed > 0) this.speed = 0; // aground: only astern helps

    // The rudder only turns the boat when water flows past it. Astern, the stern leads.
    const flow = Math.min(1, Math.abs(this.speed) / ((s.fullRudderKn ?? 4) * KNOT));
    const dir = Math.sign(this.speed);
    // Wind from starboard (off > 0) pushes the bow to port, so the heading decreases, and vice versa.
    this.heading = (this.heading + this.rudder * s.turnRate * flow * dir * dt - this.fallOffSide * fallOff * dt + 360) % 360;

    const rad = (this.heading * Math.PI) / 180;
    const fx = Math.sin(rad);
    const fz = -Math.cos(rad);
    const rx = -fz; // starboard side (x east, z south)
    const rz = fx;

    // Wind: the part of its push that is across the boat moves it sideways through the water.
    let lateral = 0;
    if (env.windMs) {
      const to = (((env.windFrom ?? 0) + 180) * Math.PI) / 180;
      const pushX = Math.sin(to);
      const pushZ = -Math.cos(to);
      const across = pushX * rx + pushZ * rz; // +1: wind pushes to starboard
      const windage = (s.windage ?? 0.035) + (this.isSailing ? (s.sailWindage ?? 0) * this.sail * this.sail : 0);
      lateral = windage * env.windMs * across; // m/s
    }
    this.waterVel = { x: fx * this.speed + rx * lateral, z: fz * this.speed + rz * lateral };

    // Current: the water itself moves.
    let cx = 0;
    let cz = 0;
    if (env.currentKn) {
      const c = ((env.currentTo ?? 0) * Math.PI) / 180;
      cx = Math.sin(c) * env.currentKn * KNOT;
      cz = -Math.cos(c) * env.currentKn * KNOT;
    }
    this.groundVel = { x: this.waterVel.x + cx, z: this.waterVel.z + cz };

    const nx = this.x + this.groundVel.x * dt;
    const nz = this.z + this.groundVel.z * dt;
    if (Math.hypot(nx - this.x, nz - this.z) < 1e-6) return;

    // Check the depth at the end of the boat that leads (bow ahead, stern astern) and amidships.
    const along = this.groundVel.x * fx + this.groundVel.z * fz;
    const lead = along >= 0 ? s.length / 2 : -s.length / 2;
    const px = nx + fx * lead;
    const pz = nz + fz * lead;
    const m = 30; // keep this far from the edge of the map
    this.atEdge = terrain.minX !== undefined
      ? px < terrain.minX + m || px > terrain.maxX - m || pz < terrain.minZ + m || pz > terrain.maxZ - m
      : Math.abs(px) > terrain.half - m || Math.abs(pz) > terrain.half - m;
    const tooShallow = Math.min(terrain.depthAt(px, pz), terrain.depthAt(nx, nz)) < s.draft;

    if (tooShallow || this.atEdge) {
      if (tooShallow && this.speed > 0.05) {
        this.grounded = true;
        this.groundedAt = { x: this.x, z: this.z };
      }
      if (this.speed > 0) this.speed = 0;
      this.groundVel = { x: 0, z: 0 };
      return;
    }

    this.x = nx;
    this.z = nz;

    // Free again after backing about 2 m away from where the boat ran aground.
    if (this.grounded && Math.hypot(this.x - this.groundedAt.x, this.z - this.groundedAt.z) > 2) {
      this.grounded = false;
    }
    this.logNm += (Math.abs(this.speed) * dt) / 1852;
  }
}
