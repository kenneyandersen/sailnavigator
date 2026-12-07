// Afmærkning (IALA region A) placed by rules from the hand-made features in world-data.js.
// Pure logic: no graphics, so it can be tested with Node.

const STEP = { N: [0, -1], E: [1, 0], S: [0, 1], W: [-1, 0] };
// The unsafe side of each cardinal mark: a North cardinal has danger to the south, etc.
const CARDINAL_UNSAFE = { N: [0, 1], E: [-1, 0], S: [0, -1], W: [1, 0] };

const SAFE_DEPTH = 3.5; // m, water a mark is placed in
const WRONG_SIDE_RANGE = 60; // m, how close to a mark the wrong-side remark is given
const WRONG_SIDE_MARGIN = 10; // m into the unsafe side before it counts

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
    const near = dx * dx + dz * dz < WRONG_SIDE_RANGE * WRONG_SIDE_RANGE;
    const side = dx * m.unsafe.x + dz * m.unsafe.z;
    if (near && side > WRONG_SIDE_MARGIN) {
      if (!inside.has(m.id)) {
        inside.add(m.id);
        entered.push(m);
      }
    } else if (!near || side < WRONG_SIDE_MARGIN / 2) {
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
