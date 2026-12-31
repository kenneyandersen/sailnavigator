// Afmærkning (IALA region A) placed by rules from the hand-made features in world-data.js.
// Pure logic: no graphics, so it can be tested with Node.

import { distToPolyline } from './terrain.js';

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
 * Size and light of the marks of a channel or shoal: markSize 'large' (default; the big buoys of main
 * channels, with lights) or 'small' (small buoys for small channels and shallow water), lit: false for
 * marks without lights (default: large marks are lit, small ones are not).
 */
function sizeAndLight(f) {
  const size = f.markSize === 'small' ? 'small' : 'large';
  return { size, lit: f.lit ?? size === 'large' };
}

/**
 * Returns all marks: cardinals around shoals and lateral pairs along channels.
 * Each mark: { id, kind: 'cardinal' | 'lateral' | 'preferred' | ..., type, quadrant?, x, z, name, number?, unsafe: {x, z}, buoyage? }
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
        ...sizeAndLight(s),
      });
    }
  }

  // A new wreck (a shoal with wreck: { buoy: [x, z] }) has an emergency wreck marking buoy beside it.
  // Like an isolated danger it has no safe side to keep: keep well clear of the wreck itself.
  for (const s of features.shoals || []) {
    if (!s.wreck) continue;
    const [bx, bz] = s.wreck.buoy;
    marks.push({ id: `${s.id}-wreck`, kind: 'wreck', type: 'wreck', x: bx, z: bz, name: s.name, danger: { x: s.x, z: s.z }, dangerRadius: s.radius + 10 });
  }
  // An isolated danger mark stands on the danger itself; pass clear of it on any side.
  for (const s of features.shoals || []) {
    if (!s.isolated) continue;
    marks.push({ id: `${s.id}-isolated`, kind: 'isolated', type: 'isolated', x: s.x, z: s.z, name: s.name, dangerRadius: s.radius + 10 });
  }
  // Safe water and special marks, placed by hand.
  for (const m of features.marks || []) {
    if (m.type === 'cardinal') {
      const [ux, uz] = CARDINAL_UNSAFE[m.quadrant];
      marks.push({ id: m.id, kind: 'cardinal', type: 'cardinal', quadrant: m.quadrant, x: m.x, z: m.z, name: m.name, unsafe: { x: ux, z: uz } });
      continue;
    }
    if (m.type === 'preferredPort' || m.type === 'preferredStarboard') {
      // Afgreningsmærke: passable on both sides, so no unsafe side; the direction of buoyage is shown.
      const b = (m.buoyage * Math.PI) / 180;
      marks.push({ id: m.id, kind: 'preferred', type: m.type, x: m.x, z: m.z, name: m.name, buoyage: { x: Math.sin(b), z: -Math.cos(b) } });
      continue;
    }
    marks.push({ id: m.id, kind: m.type, type: m.type, x: m.x, z: m.z, name: m.name });
  }

  // TSS marks stand in gates (porte): on a line across the scheme, each marked lane edge gets a lateral
  // mark abreast of the others, and optionally a safe water mark in the separation zone between them.
  // Marked edges: the starboard side of each lane's traffic, and the port side too with markPort.
  // The colour follows the scheme's direction of buoyage: port (red) on the left of it, starboard
  // (green) on the right.
  for (const s of features.tss || []) {
    if (!s.gates) continue;
    const br = ((s.buoyage ?? 90) * Math.PI) / 180;
    const bx = Math.sin(br);
    const bz = -Math.cos(br);
    const tssLaterals = [];
    // Not on a point that lies in another lane (where the lanes split).
    const inOtherLane = (lane, x, z) => s.lanes.some((l) => l !== lane && tssAt([{ ...s, lanes: [l], zones: [] }], x, z));
    const edges = s.lanes.flatMap((lane) => {
      const [stb, port] = laneEdges(lane, 4);
      return lane.markPort ? [[lane, stb, 1], [lane, port, -1]] : [[lane, stb, 1]];
    });
    // z on a polyline at x (the scheme runs roughly east–west).
    const zAt = (pts, x) => {
      for (let i = 0; i < pts.length - 1; i++) {
        const [ax, az] = pts[i];
        const [cx, cz] = pts[i + 1];
        if ((x - ax) * (x - cx) <= 0 && ax !== cx) return az + ((cz - az) * (x - ax)) / (cx - ax);
      }
      return null;
    };
    for (const g of s.gates) {
      const main = s.lanes[1].points;
      const z0 = zAt(main, g.x - 20);
      const z1 = zAt(main, g.x + 20);
      const za = zAt(s.lanes[0].points, g.x);
      const zb = zAt(main, g.x);
      if (z0 === null || z1 === null || za === null || zb === null) continue;
      const tl = Math.hypot(40, z1 - z0);
      const nx = -(z1 - z0) / tl; // across the scheme
      const nz = 40 / tl;
      const px = g.x;
      const pz = (za + zb) / 2;
      if (g.safewater) marks.push({ id: `${s.id}-${g.x}-safewater`, kind: 'safewater', type: 'safewater', x: px, z: pz, name: g.safewater });
      for (const [lane, poly, sign] of edges) {
        // Where the gate line crosses this edge.
        let best = null;
        for (let i = 0; i < poly.length - 1; i++) {
          const [ax, az] = poly[i];
          const [cx, cz] = poly[i + 1];
          const ex = cx - ax;
          const ez = cz - az;
          const den = nx * ez - nz * ex;
          if (Math.abs(den) < 1e-9) continue;
          const u = ((ax - px) * ez - (az - pz) * ex) / den; // along the gate line
          const v = ((ax - px) * nz - (az - pz) * nx) / den; // along the edge segment
          if (v < 0 || v > 1) continue;
          if (!best || Math.abs(u) < Math.abs(best.u)) best = { u, ex, ez };
        }
        if (!best) continue;
        const x = px + nx * best.u;
        const z = pz + nz * best.u;
        if (terrain.depthAt(x, z) < SAFE_DEPTH || inOtherLane(lane, x, z)) continue;
        const el = Math.hypot(best.ex, best.ez);
        const tx = best.ex / el;
        const tz = best.ez / el;
        const ox = -tz * sign; // outwards: the starboard (sign 1) or port side of the traffic (x east, z south)
        const oz = tx * sign;
        const side = ox * bz - oz * bx > 0 ? 'port' : 'starboard'; // left of the buoyage direction?
        const along = tx * bx + tz * bz > 0 ? 1 : -1;
        tssLaterals.push({ kind: 'lateral', type: side, x, z, name: s.name, unsafe: { x: ox, z: oz }, buoyage: { x: tx * along, z: tz * along } });
      }
    }
    // Numbered in the direction of buoyage: odd numbers green, even numbers red.
    tssLaterals.sort((m, n) => m.x * bx + m.z * bz - (n.x * bx + n.z * bz));
    const count = { port: 0, starboard: 0 };
    for (const m of tssLaterals) {
      const k = ++count[m.type];
      m.number = m.type === 'port' ? k * 2 : k * 2 - 1;
      m.id = `${s.id}-${m.type}-${k}`;
      marks.push(m);
    }
  }

  for (const ch of features.channels || []) {
    if (ch.lateralMarks === false) continue;
    const pts = ch.points;
    const spacing = ch.markSpacing || 150;
    const look = sizeAndLight(ch);
    const offset = ch.width / 2 + 4;
    // Pairs at even spacing, the first half a spacing in from the sea; or markAt: [metres from the start].
    const markAt = ch.markAt ? [...ch.markAt] : null;
    let next = markAt ? markAt.shift() ?? Infinity : spacing / 2;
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
            ...look,
            // litEvery: only every n-th pair has a light (the rest are unlit), as in some channels.
            lit: look.lit && (!ch.litEvery || number % ch.litEvery === 0),
          });
        }
        number++;
        next = markAt ? markAt.shift() ?? Infinity : next + spacing;
      }
      walked += len;
    }
  }

  // An afgreningsmærke takes the place of the lateral mark of its own side at the fork.
  const preferred = marks.filter((m) => m.kind === 'preferred');
  return marks.filter((m) => !(m.kind === 'lateral' && preferred.some((p) =>
    m.type === (p.type === 'preferredPort' ? 'starboard' : 'port') && Math.hypot(m.x - p.x, m.z - p.z) < 40)));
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
    if (m.kind === 'isolated' || m.kind === 'wreck') {
      // Too close to an isolated danger or a new wreck, on any side.
      const dd = m.danger ? Math.hypot(x - m.danger.x, z - m.danger.z) : dist;
      if (dd < m.dangerRadius) {
        if (!inside.has(m.id)) { inside.add(m.id); entered.push(m); }
      } else if (dd > m.dangerRadius + 10) inside.delete(m.id);
      continue;
    }
    if (!m.unsafe) continue; // safe water and special marks have no unsafe side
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

// ---------- Båker ----------

function bearingOf(x, z) {
  return ((Math.atan2(x, -z) * 180) / Math.PI + 360) % 360;
}

/**
 * A pair of beacons on land straight ahead of (x, z) in direction (tx, tz): the front beacon just
 * inside the coast, the rear one `gap` metres further on. Returns null if there is no land.
 */
function beaconPair(terrain, x, z, tx, tz, gap, base) {
  const onLand = (d) => terrain.heightAt(x + tx * d, z + tz * d) >= 1.5;
  let front = null;
  for (let d = 5; d < 800; d += 5) {
    if (onLand(d)) { front = d + 12; break; }
  }
  if (front === null) return null;
  let rear = null;
  for (let d = front + gap; d < front + gap + 150; d += 5) {
    if (onLand(d)) { rear = d; break; }
  }
  if (rear === null) return null;
  const line = {
    ...base,
    origin: { x, z },
    dir: { x: tx, z: tz },
    bearing: bearingOf(tx, tz),
  };
  const make = (role, d) => ({
    id: `${line.id}-${role}`,
    kind: 'beacon',
    type: line.type,
    role, // 'front' or 'rear'
    x: x + tx * d,
    z: z + tz * d,
    name: line.name,
    number: line.number,
    line,
  });
  line.front = make('front', front);
  line.rear = make('rear', rear);
  return line;
}

/**
 * All båker from the features. Returns { beacons, lines }; every line has a type:
 * - 'leading' (sejladsbåker): channels with leadingBeacons: true get a pair ahead for every leg,
 *   so sailing the leg with the two "over et" keeps you in the channel. These lines also have
 *   start, end (the leg) and are used for the over-et status.
 * - 'cable' (kabelbåker): a pair on each shore, in line with the cable.
 * - 'firing' (skydeområde): a pair for each boundary, seen from the sea; side 'left' or 'right'.
 */
export function placeBeacons(terrain, features) {
  const lines = [];
  const add = (line) => { if (line) lines.push(line); };

  for (const ch of features.channels || []) {
    if (!ch.leadingBeacons) continue;
    const pts = ch.points;
    for (let i = 0; i < pts.length - 1; i++) {
      const [ax, az] = pts[i];
      const [bx, bz] = pts[i + 1];
      const len = Math.hypot(bx - ax, bz - az);
      const tx = (bx - ax) / len;
      const tz = (bz - az) / len;
      const line = beaconPair(terrain, bx, bz, tx, tz, 110, {
        id: `${ch.id}-${i + 1}`, kind: 'leading', type: 'leading', name: ch.name, number: i + 1, lit: ch.beaconsLit ?? true,
      });
      if (line) {
        line.start = { x: ax, z: az };
        line.end = { x: bx, z: bz };
        // Båker with lights are ledefyr: beaconLights: [front, rear] as fyrkarakterer.
        if (ch.beaconLights) [line.front, line.rear].forEach((b, n) => Object.assign(b, { light: ch.beaconLights[n], range: 5, arc: 15 }));
      }
      add(line);
    }
  }

  for (const cable of features.cables || []) {
    const pts = cable.points;
    const ends = [[pts[0], pts[1]], [pts[pts.length - 1], pts[pts.length - 2]]];
    ends.forEach(([[x, z], [px, pz]], i) => {
      const len = Math.hypot(x - px, z - pz);
      add(beaconPair(terrain, x, z, (x - px) / len, (z - pz) / len, 50, {
        id: `${cable.id}-${i + 1}`, kind: 'cable', type: 'cable', name: cable.name, number: i + 1, cable, lit: cable.lit ?? false,
      }));
    });
  }

  for (const area of features.areas || []) {
    (area.boundaries || []).forEach((bd, i) => {
      const [sx, sz] = bd.from;
      const [ex, ez] = bd.to;
      const len = Math.hypot(ex - sx, ez - sz);
      add(beaconPair(terrain, sx, sz, (ex - sx) / len, (ez - sz) / len, 80, {
        id: `${area.id}-${i + 1}`, kind: 'boundary', type: area.type, name: area.name, number: i + 1, side: bd.side, area, lit: area.beaconsLit ?? false,
      }));
    });
  }

  const beacons = lines.flatMap((l) => [l.front, l.rear]);
  return { beacons, lines };
}

/**
 * Vinkelfyr (sector lights) for channels with sectorLight: { leg, text, white, outer }: placed on land
 * straight ahead of the given leg, so the white sector covers the channel.
 */
export function placeSectorLights(terrain, features) {
  const out = [];
  for (const ch of features.channels || []) {
    const sl = ch.sectorLight;
    if (!sl) continue;
    const i = sl.leg || 0;
    const [ax, az] = ch.points[i];
    const [bx, bz] = ch.points[i + 1];
    const len = Math.hypot(bx - ax, bz - az);
    const tx = (bx - ax) / len;
    const tz = (bz - az) / len;
    for (let d = 5; d < 1500; d += 5) {
      if (terrain.heightAt(bx + tx * d, bz + tz * d) >= 1.5) {
        out.push({
          id: `${ch.id}-vinkelfyr`,
          kind: 'sector',
          name: sl.name || ch.name,
          x: bx + tx * (d + 8),
          z: bz + tz * (d + 8),
          bearing: bearingOf(tx, tz),
          white: sl.white ?? 2.5,
          outer: sl.outer ?? 15,
          text: sl.text || 'Iso.WRG.4s',
        });
        break;
      }
    }
  }
  return out;
}

/** True if (x, z) is inside the polygon [[x, z], ...]. */
export function insidePolygon(poly, x, z) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, zi] = poly[i];
    const [xj, zj] = poly[j];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}

/** Areas (e.g. a firing range) the boat has just entered. `inside` is a Set kept between calls. */
export function updateAreas(areas, x, z, inside) {
  const entered = [];
  for (const a of areas) {
    if (insidePolygon(a.polygon, x, z)) {
      if (!inside.has(a.id)) { inside.add(a.id); entered.push(a); }
    } else {
      inside.delete(a.id);
    }
  }
  return entered;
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
    if (line.type !== 'leading') continue;
    const len = Math.hypot(line.end.x - line.start.x, line.end.z - line.start.z);
    const { along, cross } = leadingStatus(line, x, z);
    // Distance to the leg itself, not to the endless line through the beacons.
    const past = along < 0 ? -along : along > len ? along - len : 0;
    const d = Math.hypot(past, cross);
    if (d < bestD) { bestD = d; best = line; }
  }
  return best;
}

// ---------- Traffic separation scheme (regel 10) ----------

/**
 * Where (x, z) is in a TSS: { tss, lane: { dir } } in a traffic lane (dir: the direction of traffic
 * there, degrees true), { tss, separation: true } in a separation zone, or null.
 */
export function tssAt(schemes, x, z) {
  for (const s of schemes) {
    if (s.zones.some((p) => insidePolygon(p, x, z))) return { tss: s, separation: true };
    for (const l of s.lanes) {
      for (let i = 0; i < l.points.length - 1; i++) {
        const [ax, az] = l.points[i];
        const [bx, bz] = l.points[i + 1];
        const dx = bx - ax;
        const dz = bz - az;
        const t = ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz);
        if (t < 0 || t > 1) continue;
        if (Math.hypot(x - ax - t * dx, z - az - t * dz) > l.width / 2) continue;
        const dir = ((Math.atan2(dx, -dz) * 180) / Math.PI + 360) % 360;
        return { tss: s, lane: { dir } };
      }
    }
  }
  return null;
}

/**
 * The two side lines of a lane, mitred at bends: [starboard side, port side] of its traffic.
 * extra: metres further out than the lane's edge.
 */
export function laneEdges(lane, extra = 0) {
  const pts = lane.points;
  const half = lane.width / 2 + extra;
  const normal = (i) => {
    const [ax, az] = pts[i];
    const [bx, bz] = pts[i + 1];
    const len = Math.hypot(bx - ax, bz - az);
    return [-(bz - az) / len, (bx - ax) / len];
  };
  return [1, -1].map((side) =>
    pts.map(([x, z], i) => {
      const n0 = normal(Math.max(0, i - 1));
      const n1 = normal(Math.min(pts.length - 2, i));
      let mx = n0[0] + n1[0];
      let mz = n0[1] + n1[1];
      const ml = Math.hypot(mx, mz) || 1;
      mx /= ml;
      mz /= ml;
      const k = half / Math.max(0.3, mx * n1[0] + mz * n1[1]);
      return [x + side * mx * k, z + side * mz * k];
    }),
  );
}

/**
 * Remarks for the boat in a TSS: 'tssAgainst' (sailing against the lane's traffic), 'tssSeparation'
 * (in the separation zone) or null. Crossing at about right angles (60–120° to the lane) is fine.
 */
export function tssRemark(schemes, x, z, course) {
  const at = tssAt(schemes, x, z);
  if (!at) return null;
  if (at.separation) {
    // Crossing it at about right angles is allowed: seen against the lane nearest to the boat.
    const [lane] = at.tss.lanes.map((l) => ({ l, d: distToPolyline(x, z, l.points) })).sort((a, b) => a.d - b.d);
    const edge = lane.l.points.slice(1).map((p, i) => [lane.l.points[i], p]).sort((a, b) => distToPolyline(x, z, a) - distToPolyline(x, z, b))[0];
    const dir = (Math.atan2(edge[1][0] - edge[0][0], edge[0][1] - edge[1][1]) * 180) / Math.PI;
    const across = Math.abs(Math.sin(((course - dir) * Math.PI) / 180)) > Math.sin(Math.PI / 3);
    return across ? null : { key: 'tssSeparation', tss: at.tss };
  }
  const off = Math.abs(((course - at.lane.dir + 540) % 360) - 180);
  if (off > 120) return { key: 'tssAgainst', tss: at.tss };
  return null;
}
