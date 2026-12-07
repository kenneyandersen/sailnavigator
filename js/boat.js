// Motorboat movement. Pure logic, no graphics, so it can be tested without a browser.
// Heading in degrees true, clockwise from north. x = east, z = south.

const KNOT = 1852 / 3600; // m/s

export class Boat {
  constructor(spec, x, z, heading) {
    this.spec = spec;
    this.x = x;
    this.z = z;
    this.heading = heading;
    this.throttle = 0; // -1 (full astern) .. 1 (full ahead)
    this.rudder = 0;   // -1 (port) .. 1 (starboard)
    this.speed = 0;    // m/s through the water, negative = astern
    this.logNm = 0;    // distance sailed, nautical miles
    this.grounded = false;
    this.atEdge = false;
  }

  /** Speed through the water in knots (sejlet fart). */
  get speedKn() {
    return this.speed / KNOT;
  }

  /** Speed over ground in knots (beholden fart). Same as through the water until current and wind arrive. */
  get speedOverGroundKn() {
    return Math.abs(this.speed) / KNOT;
  }

  update(dt, terrain) {
    const s = this.spec;

    // Throttle sets a target speed; the boat accelerates towards it.
    const target = this.throttle >= 0
      ? this.throttle * s.maxSpeedKn * KNOT
      : this.throttle * s.reverseMaxKn * KNOT;
    const maxChange = s.accelKn * KNOT * dt;
    const diff = target - this.speed;
    this.speed += Math.max(-maxChange, Math.min(maxChange, diff));

    // The rudder only turns the boat when water flows past it. Astern, the stern leads.
    const flow = Math.min(1, Math.abs(this.speed) / (4 * KNOT));
    const dir = Math.sign(this.speed);
    this.heading = (this.heading + this.rudder * s.turnRate * flow * dir * dt + 360) % 360;

    const rad = (this.heading * Math.PI) / 180;
    const fx = Math.sin(rad);
    const fz = -Math.cos(rad);
    const nx = this.x + fx * this.speed * dt;
    const nz = this.z + fz * this.speed * dt;

    // Check depth at the end of the boat that is moving forward (bow ahead, stern astern).
    const lead = this.speed >= 0 ? s.length / 2 : -s.length / 2;
    const px = nx + fx * lead;
    const pz = nz + fz * lead;
    const limit = terrain.half - 30;
    this.atEdge = Math.abs(px) > limit || Math.abs(pz) > limit;
    const tooShallow = terrain.depthAt(px, pz) < s.draft;

    if (Math.abs(this.speed) < 0.001) return;

    // Aground: the boat cannot go ahead, only back off.
    if (this.grounded && this.speed > 0) {
      this.speed = 0;
      return;
    }

    if (tooShallow || this.atEdge) {
      if (tooShallow && this.speed > 0) {
        this.grounded = true;
        this.groundedAt = { x: this.x, z: this.z };
      }
      this.speed = 0;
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
