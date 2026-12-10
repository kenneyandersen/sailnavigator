// Harbours (havne): a basin with quays (kajer) and breakwaters (moler), a lit entrance and a speed limit.
// Pure logic, no graphics, so it can be tested with Node.
//
// A harbour is an outline (ring of points) around its water. Each edge of the ring is a quay ('q',
// on land), a mole ('m', out in the water) or the open entrance ('o'). Quays and moles are solid
// walls WALL m wide on the outside of the ring. The water inside is dug to the harbour's depth.
// The two ends of the entrance carry the mole lights: red to port and green to starboard when
// entering (IALA A).

export const WALL = 13;        // m, width of a quay or mole outside the ring
export const WALL_LEVEL = 1.4; // m, the height logic sees on a wall (below where houses are placed)

function segDist(x, z, ax, az, bx, bz) {
  const dx = bx - ax;
  const dz = bz - az;
  const len2 = dx * dx + dz * dz;
  const t = len2 ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / len2)) : 0;
  return Math.hypot(x - (ax + t * dx), z - (az + t * dz));
}

function inside(ring, x, z) {
  let c = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, zi] = ring[i];
    const [xj, zj] = ring[j];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) c = !c;
  }
  return c;
}

/** Prepares a harbour from world-data: edges with outward normals, bounding box and entrance lights. */
export function prepareHarbour(h) {
  const ring = h.outline;
  const n = ring.length;
  // Signed area: > 0 when the ring runs clockwise on screen (x east, z south).
  let area = 0;
  for (let i = 0; i < n; i++) {
    const [ax, az] = ring[i];
    const [bx, bz] = ring[(i + 1) % n];
    area += ax * bz - bx * az;
  }
  const sign = area > 0 ? 1 : -1;
  const edges = ring.map(([ax, az], i) => {
    const [bx, bz] = ring[(i + 1) % n];
    const len = Math.hypot(bx - ax, bz - az);
    const ux = (bx - ax) / len;
    const uz = (bz - az) / len;
    // Outward normal: for a clockwise ring (on screen) the outside is to the left of the direction.
    const out = { x: uz * sign, z: -ux * sign };
    return { a: [ax, az], b: [bx, bz], kind: h.edges[i], len, u: { x: ux, z: uz }, out };
  });
  // A corner is convex when the ring turns towards the inside there.
  for (let i = 0; i < n; i++) {
    const e = edges[i];
    const next = edges[(i + 1) % n];
    const cross = e.u.x * next.u.z - e.u.z * next.u.x;
    e.convexEnd = cross * sign > 0;
    next.convexStart = e.convexEnd;
  }
  const xs = ring.map((p) => p[0]);
  const zs = ring.map((p) => p[1]);
  const pad = WALL + 15;
  const box = { minX: Math.min(...xs) - pad, maxX: Math.max(...xs) + pad, minZ: Math.min(...zs) - pad, maxZ: Math.max(...zs) + pad };

  // Entrance lights: entering means crossing the open edge inwards; port is on the left.
  const lights = [];
  edges.forEach((e, i) => {
    if (e.kind !== 'o') return;
    const inX = -e.out.x;
    const inZ = -e.out.z;
    const portX = inZ;   // left of the heading (x east, z south)
    const portZ = -inX;
    const prev = edges[(i - 1 + n) % n];
    const next = edges[(i + 1) % n];
    const mid = [(e.a[0] + e.b[0]) / 2, (e.a[1] + e.b[1]) / 2];
    // [corner, wall edge at that corner, direction along the wall away from the entrance]
    for (const [p, wall, back] of [[e.a, prev, -1], [e.b, next, 1]]) {
      const red = (p[0] - mid[0]) * portX + (p[1] - mid[1]) * portZ > 0;
      // On the head of the mole, in the middle of the wall and a little back from the corner.
      lights.push({
        id: `${h.id}-${red ? 'red' : 'green'}`,
        kind: 'landmark',
        type: red ? 'molelightR' : 'molelightG',
        name: h.name,
        speedKn: h.speedKn,
        canal: h.kind === 'canal',
        x: p[0] + wall.out.x * (WALL / 2) + wall.u.x * back * 4,
        z: p[1] + wall.out.z * (WALL / 2) + wall.u.z * back * 4,
        light: red ? 'Fl.R.3s' : 'Fl.G.3s',
        lightHeight: 6.8,
        base: 2,
        facing: { x: e.out.x, z: e.out.z },
      });
    }
  });
  return { ...h, ring, edges, box, lights, wall: WALL };
}

/** The nearest edge of a harbour to (x, z) and the distance to it. */
function nearestEdge(hb, x, z) {
  let best = null;
  let bestD = Infinity;
  for (const e of hb.edges) {
    const d = segDist(x, z, e.a[0], e.a[1], e.b[0], e.b[1]);
    if (d < bestD) { bestD = d; best = e; }
  }
  return { edge: best, d: bestD };
}

/**
 * What a harbour makes of the ground at (x, z): 'water' (inside, at least the harbour's depth),
 * 'wall' (on a quay or mole) or null (not affected).
 */
export function harbourCell(hb, x, z) {
  const b = hb.box;
  if (x < b.minX || x > b.maxX || z < b.minZ || z > b.maxZ) return null;
  if (inside(hb.ring, x, z)) return 'water';
  const { edge, d } = nearestEdge(hb, x, z);
  if (d < WALL && edge.kind !== 'o') return 'wall';
  return null;
}

/** Adjusts a height for the harbours (used by the terrain's heightAt). */
export function harbourHeight(harbours, x, z, h) {
  for (const hb of harbours) {
    const c = harbourCell(hb, x, z);
    if (c === 'water') return -hb.depth; // dredged evenly (the grid under it is shaped for the 3D mesh)
    if (c === 'wall') return WALL_LEVEL;
  }
  return h;
}

/**
 * Adjusts a grid point of the terrain mesh. The grid is coarse (about 9 m), so points near the walls
 * are pushed far down inside and flattened outside; the walls drawn on top then hide the slope.
 */
export function harbourGridHeight(harbours, x, z, h, cell) {
  for (const hb of harbours) {
    const b = hb.box;
    if (x < b.minX || x > b.maxX || z < b.minZ || z > b.maxZ) continue;
    const { edge, d } = nearestEdge(hb, x, z);
    if (inside(hb.ring, x, z)) {
      return edge.kind !== 'o' && d < cell * 1.5 ? Math.min(h, -14) : Math.min(h, -hb.depth);
    }
    if (edge.kind !== 'o' && d < cell * 1.25) return 1.2;
  }
  return h;
}

/** The harbour the point is in (inside its outline), or null. */
export function harbourAt(harbours, x, z) {
  for (const hb of harbours) {
    const b = hb.box;
    if (x < b.minX || x > b.maxX || z < b.minZ || z > b.maxZ) continue;
    if (inside(hb.ring, x, z)) return hb;
  }
  return null;
}
