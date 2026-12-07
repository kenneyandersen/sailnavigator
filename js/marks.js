// Afmærkning (IALA region A) placed by rules from the hand-made features in world-data.js.
// Pure logic: no graphics, so it can be tested with Node.

const STEP = { N: [0, -1], E: [1, 0], S: [0, 1], W: [-1, 0] };
// The unsafe side of each cardinal mark: a North cardinal has danger to the south, etc.
const CARDINAL_UNSAFE = { N: [0, 1], E: [-1, 0], S: [0, -1], W: [1, 0] };

const SAFE_DEPTH = 3.5; // m, water a mark is placed in
const WRONG_SIDE_RANGE = 60; // m, how close to a mark the wrong-side remark is given
const WRONG_SIDE_MARGIN = 10; // m from the mark before it counts
// How wide the unsafe sector is on each side of the unsafe direction. A cardinal mark only warns in
// its danger quadrant (±45°); a lateral mark warns outside the channel beside it (±60°).
const UNSAFE_HALF_ANGLE = { cardinal: 45, lateral: 60 };

/**
 * Returns all marks: cardinals around shoals and lateral pairs along channels.
 * Each mark: { id, kind: 'cardinal' | 'lateral', type, quadrant?, x, z, name, number?, unsafe: {x, z}, buoyage? }
 * `unsafe` is a unit vector pointing to the side one should not pass on.
 */
export function placeMarks(terrain, features) {
  const marks = [];

  for (const s of features.shoals || []) {
    for (const q of s.cardinals || []) {
      const [dx, dz] = STEP[q];
      // Walk outwards from the shoal until there has been safe water for 15 m.
      let run = 0;
      let at = null;
      for (let d = s.radius * 0.5; d < 400; d += 5) {
        if (terrain.depthAt(s.x + dx * d, s.z + dz * d) >= SAFE_DEPTH) {
          run += 5;
          if (run >= 15) { at = d; break; }
        } else {
          run = 0;
        }
      }
      if (at === null) continue;
      const [ux, uz] = CARDINAL_UNSAFE[q];
      marks.push({
        id: `${s.id}-${q}`,
        kind: 'cardinal',
        type: 'cardinal',
        quadrant: q,
        x: s.x + dx * at,
        z: s.z + dz * at,
        name: s.name,
        unsafe: { x: ux, z: uz },
      });
    }
  }

  for (const ch of features.channels || []) {
    if (ch.lateralMarks === false) continue;
    const pts = ch.points;
    const spacing = ch.markSpacing || 150;
    const offset = ch.width / 2 + 4;
    let next = spacing / 2; // first pair half a spacing in from the sea
    let walked = 0;
    let number = 1;
    for (let i = 0; i < pts.length - 1; i++) {
      const [ax, az] = pts[i];
      const [bx, bz] = pts[i + 1];
      const len = Math.hypot(bx - ax, bz - az);
      const tx = (bx - ax) / len;
      const tz = (bz - az) / len;
      const lx = tz; // left of the direction of buoyage (x east, z south)
      const lz = -tx;
      while (next <= walked + len) {
        const s = next - walked;
        const cx = ax + tx * s;
        const cz = az + tz * s;
        for (const side of ['port', 'starboard']) {
          const sign = side === 'port' ? 1 : -1;
          const x = cx + lx * offset * sign;
          const z = cz + lz * offset * sign;
          if (terrain.depthAt(x, z) < 1) continue; // never on land
          marks.push({
            id: `${ch.id}-${number}-${side}`,
            kind: 'lateral',
            type: side,
            x,
            z,
            name: ch.name,
            number,
            unsafe: { x: lx * sign, z: lz * sign },
            buoyage: { x: tx, z: tz },
          });
        }
        number++;
        next += spacing;
      }
      walked += len;
    }
  }

  return marks;
}

/** Puts each landmark on dry land: if its point is in the water, the nearest land within 200 m is used. */
export function placeLandmarks(terrain, landmarks = []) {
  return landmarks.map((lm) => {
    let { x, z } = lm;
    if (terrain.heightAt(x, z) < 2) {
      let best = null;
      for (let r = 10; r <= 200 && !best; r += 10) {
        for (let a = 0; a < 360; a += 10) {
          const px = x + Math.cos((a * Math.PI) / 180) * r;
          const pz = z + Math.sin((a * Math.PI) / 180) * r;
          if (terrain.heightAt(px, pz) >= 2) { best = { x: px, z: pz }; break; }
        }
      }
      if (best) ({ x, z } = best);
    }
    return { ...lm, kind: 'landmark', x, z };
  });
}

/**
 * Tracks which marks the boat is on the unsafe side of. Returns the marks the boat has just
 * moved onto the unsafe side of (each one only once per visit). `inside` is a Set kept between calls.
 */
export function updateWrongSide(marks, x, z, inside) {
  const entered = [];
  for (const m of marks) {
    const dx = x - m.x;
    const dz = z - m.z;
    const dist = Math.hypot(dx, dz);
    const near = dist < WRONG_SIDE_RANGE;
    // cos of the angle between "mark to boat" and the unsafe direction
    const cos = dist > 0 ? (dx * m.unsafe.x + dz * m.unsafe.z) / dist : 0;
    const limit = Math.cos((UNSAFE_HALF_ANGLE[m.kind] * Math.PI) / 180);
    const leaveLimit = Math.cos(((UNSAFE_HALF_ANGLE[m.kind] + 10) * Math.PI) / 180);
    if (near && dist > WRONG_SIDE_MARGIN && cos >= limit) {
      if (!inside.has(m.id)) {
        inside.add(m.id);
        entered.push(m);
      }
    } else if (!near || cos < leaveLimit) {
      inside.delete(m.id);
    }
  }
  return entered;
}

/** Nearest item within range, or null. Items need x and z. */
export function nearest(items, x, z, range) {
  let best = null;
  let bestD = range * range;
  for (const it of items) {
    const d = (it.x - x) ** 2 + (it.z - z) ** 2;
    if (d < bestD) { bestD = d; best = it; }
  }
  return best;
}

// ---------- Båker (leading beacons) ----------

const BEACON_GAP = 110; // m between front and rear beacon

function bearingOf(x, z) {
  return ((Math.atan2(x, -z) * 180) / Math.PI + 360) % 360;
}

/**
 * Sejladsbåker for channels with leadingBeacons: true. For every leg of the channel a pair is put
 * on land straight ahead, on the extension of the leg: the front beacon where the land starts,
 * the rear one further back. Sailing the leg with the two "over et" keeps you in the channel.
 * Returns { beacons, lines }.
 */
export function placeLeadingBeacons(terrain, features) {
  const beacons = [];
  const lines = [];
  for (const ch of features.channels || []) {
    if (!ch.leadingBeacons) continue;
    const pts = ch.points;
    for (let i = 0; i < pts.length - 1; i++) {
      const [ax, az] = pts[i];
      const [bx, bz] = pts[i + 1];
      const len = Math.hypot(bx - ax, bz - az);
      const tx = (bx - ax) / len;
      const tz = (bz - az) / len;
      const onLand = (d) => terrain.heightAt(bx + tx * d, bz + tz * d) >= 1.5;
      let front = null;
      for (let d = 20; d < 800; d += 5) {
        if (onLand(d)) { front = d + 15; break; }
      }
      if (front === null) continue;
      let rear = null;
      for (let d = front + BEACON_GAP; d < front + BEACON_GAP + 150; d += 5) {
        if (onLand(d)) { rear = d; break; }
      }
      if (rear === null) continue;
      const number = i + 1;
      const line = {
        id: `${ch.id}-${number}`,
        kind: 'leading',
        name: ch.name,
        number,
        start: { x: ax, z: az },
        end: { x: bx, z: bz },
        dir: { x: tx, z: tz },
        bearing: bearingOf(tx, tz),
      };
      const make = (role, d) => ({
        id: `${line.id}-${role}`,
        kind: 'beacon',
        type: 'leading',
        role, // 'front' or 'rear'
        x: bx + tx * d,
        z: bz + tz * d,
        name: ch.name,
        number,
        line,
      });
      line.front = make('front', front);
      line.rear = make('rear', rear);
      beacons.push(line.front, line.rear);
      lines.push(line);
    }
  }
  return { beacons, lines };
}

/**
 * Where the boat is relative to a båkelinje. cross > 0 means the boat is to the right of the line
 * when looking towards the beacons; then the rear beacon is seen to the right of the front one.
 */
export function leadingStatus(line, x, z) {
  const rx = x - line.start.x;
  const rz = z - line.start.z;
  const along = rx * line.dir.x + rz * line.dir.z;
  // Right of the direction (x east, z south) is (-dir.z, dir.x).
  const cross = rx * -line.dir.z + rz * line.dir.x;
  return { along, cross };
}

/** The båkelinje whose leg the boat is on (within `corridor` metres of it), or null. */
export function activeLeadingLine(lines, x, z, corridor = 80) {
  let best = null;
  let bestD = corridor;
  for (const line of lines) {
    const len = Math.hypot(line.end.x - line.start.x, line.end.z - line.start.z);
    const { along, cross } = leadingStatus(line, x, z);
    // Distance to the leg itself, not to the endless line through the beacons.
    const past = along < 0 ? -along : along > len ? along - len : 0;
    const d = Math.hypot(past, cross);
    if (d < bestD) { bestD = d; best = line; }
  }
  return best;
}
