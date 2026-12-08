// Other vessels (trafik). Each follows a fixed route from js/world-data.js, round and round.
// Pure logic, no graphics. x = east, z = south, headings in degrees true.

const KNOT = 1852 / 3600;

/** Kinds of vessel: size, draft and which lanterns they carry (see js/night.js). */
export const VESSEL_TYPES = {
  coaster: { length: 60, beam: 11, draft: 3.5, airDraft: 16, turnRate: 7, lights: 'ship' },
  motorboat: { length: 8, beam: 2.8, draft: 1, airDraft: 3.5, turnRate: 20, lights: 'power' },
  sailboat: { length: 10, beam: 3.2, draft: 1.6, airDraft: 14.5, turnRate: 12, lights: 'sail', sailing: true },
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

function signedDiff(a, b) {
  return ((b - a + 540) % 360) - 180;
}

export function createTraffic(routes = []) {
  const ships = routes.map((r, i) => {
    const type = VESSEL_TYPES[r.type];
    const [x, z] = r.points[0];
    const [nx, nz] = r.points[1];
    return {
      id: r.id,
      kind: 'ship',
      name: r.name,
      type: r.type,
      ...type,
      route: r.points,
      next: 1,
      x,
      z,
      heading: bearing(nx - x, nz - z),
      cruise: r.speedKn * KNOT,
      speed: r.speedKn * KNOT,
      phase: i,
    };
  });

  /**
   * Moves every ship along its route. A ship slows right down when the player's boat is close ahead
   * of it, so it does not run the boat down; it never stops for anything else.
   */
  function update(dt, player, bridges = [], now = 0) {
    for (const s of ships) {
      const [tx, tz] = s.route[s.next];
      const want = bearing(tx - s.x, tz - s.z);
      const turn = Math.max(-s.turnRate * dt, Math.min(s.turnRate * dt, signedDiff(s.heading, want)));
      s.heading = (s.heading + turn + 360) % 360;

      let target = s.cruise;
      if (player) {
        const dx = player.x - s.x;
        const dz = player.z - s.z;
        const dist = Math.hypot(dx, dz);
        const ahead = Math.abs(signedDiff(s.heading, bearing(dx, dz))) < 30;
        if (ahead && dist < s.length * 0.6 + 60) target = s.cruise * 0.2;
      }
      // A tall ship calls a bridge ahead in time, and waits before it until it may pass.
      for (const b of bridges) {
        if (s.airDraft <= b.clearance || !routeCrossesBridge(s, b)) continue;
        const dist = Math.abs(b.z - s.z);
        const side = b.sideOf(s.z);
        if (dist < 500) b.request(side, now);
        if (!b.mayPass(side) && dist < s.length / 2 + 60) target = 0;
      }
      s.speed += Math.max(-0.4 * dt, Math.min(0.2 * dt, target - s.speed));

      const rad = (s.heading * Math.PI) / 180;
      s.x += Math.sin(rad) * s.speed * dt;
      s.z -= Math.cos(rad) * s.speed * dt;
      // Close enough to the waypoint (scaled to how fast the ship turns): head for the next one.
      if (Math.hypot(tx - s.x, tz - s.z) < Math.max(15, s.speed * 2.5 + s.length * 0.2)) {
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
