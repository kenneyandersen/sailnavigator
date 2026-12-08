// Current (strøm) that follows the water: round islands, stronger in narrow sounds, almost still in
// closed bays. Pure logic, no graphics, so it can be tested with Node.
//
// The flow is computed once as potential flow on a grid over the map (cells of CELL m), weighted by
// depth so the water runs mainly in the deep channels: sum over neighbours of T·(φn − φ) = 0, with
// T the water depth (capped), no flow through land, and a steady current along the map's edges.
// The solution is linear in the current far out, so two solutions (current to the east and current
// to the south) are enough: any direction is a mix of the two. The current set in Settings is the
// current out in open water; locally it is that times the field.

const CELL = 45; // m
const MAX_T = 12; // depth (m) beyond which deeper water carries no more
const MAX_FACTOR = 3; // at most 3 × the open-water current

export function createCurrentField(terrain, bounds) {
  const nx = Math.ceil((bounds.maxX - bounds.minX) / CELL) + 1;
  const nz = Math.ceil((bounds.maxZ - bounds.minZ) / CELL) + 1;
  const n = nx * nz;
  const T = new Float32Array(n);
  for (let j = 0; j < nz; j++) {
    for (let i = 0; i < nx; i++) {
      const d = terrain.depthAt(bounds.minX + i * CELL, bounds.minZ + j * CELL);
      T[j * nx + i] = d > 0.3 ? Math.min(MAX_T, d) : 0;
    }
  }
  const face = (a, b) => (T[a] > 0 && T[b] > 0 ? (2 * T[a] * T[b]) / (T[a] + T[b]) : 0);

  // Solve for φ with φ = (x, or z) along the edges, by over-relaxation.
  function solve(edgeValue) {
    const phi = new Float32Array(n);
    const fixed = new Uint8Array(n);
    for (let j = 0; j < nz; j++) {
      for (let i = 0; i < nx; i++) {
        const k = j * nx + i;
        phi[k] = edgeValue(i, j);
        if (i === 0 || j === 0 || i === nx - 1 || j === nz - 1) fixed[k] = 1;
      }
    }
    const w = 1.85;
    for (let it = 0; it < 700; it++) {
      let change = 0;
      for (let j = 1; j < nz - 1; j++) {
        for (let i = 1; i < nx - 1; i++) {
          const k = j * nx + i;
          if (fixed[k] || T[k] === 0) continue;
          const tE = face(k, k + 1);
          const tW = face(k, k - 1);
          const tS = face(k, k + nx);
          const tN = face(k, k - nx);
          const sum = tE + tW + tS + tN;
          if (sum === 0) continue;
          const target = (tE * phi[k + 1] + tW * phi[k - 1] + tS * phi[k + nx] + tN * phi[k - nx]) / sum;
          const d = w * (target - phi[k]);
          phi[k] += d;
          change = Math.max(change, Math.abs(d));
        }
      }
      if (change < 1e-3) break;
    }
    // Velocity = gradient of φ (per metre), from water neighbours only.
    const ux = new Float32Array(n);
    const uz = new Float32Array(n);
    for (let j = 0; j < nz; j++) {
      for (let i = 0; i < nx; i++) {
        const k = j * nx + i;
        if (T[k] === 0) continue;
        const grad = (a, b, step) => {
          const okA = a >= 0 && T[a] > 0;
          const okB = b >= 0 && T[b] > 0;
          if (okA && okB) return (phi[b] - phi[a]) / (2 * step);
          if (okB) return (phi[b] - phi[k]) / step;
          if (okA) return (phi[k] - phi[a]) / step;
          return 0;
        };
        ux[k] = grad(i > 0 ? k - 1 : -1, i < nx - 1 ? k + 1 : -1, CELL);
        uz[k] = grad(j > 0 ? k - nx : -1, j < nz - 1 ? k + nx : -1, CELL);
      }
    }
    return { ux, uz };
  }
  const east = solve((i) => bounds.minX + i * CELL);
  const south = solve((i, j) => bounds.minZ + j * CELL);

  /** Field (as a multiple of the open-water current) at (x, z) for a current setting towards dir. */
  function factorAt(x, z, bx, bz) {
    const fi = (x - bounds.minX) / CELL;
    const fj = (z - bounds.minZ) / CELL;
    const i = Math.floor(fi);
    const j = Math.floor(fj);
    if (i < 0 || j < 0 || i >= nx - 1 || j >= nz - 1) return { x: bx, z: bz }; // off the map: open sea
    const tx = fi - i;
    const tz = fj - j;
    let vx = 0;
    let vz = 0;
    let wsum = 0;
    for (const [di, dj, wgt] of [[0, 0, (1 - tx) * (1 - tz)], [1, 0, tx * (1 - tz)], [0, 1, (1 - tx) * tz], [1, 1, tx * tz]]) {
      const k = (j + dj) * nx + (i + di);
      if (T[k] === 0) continue;
      vx += wgt * (bx * east.ux[k] + bz * south.ux[k]);
      vz += wgt * (bx * east.uz[k] + bz * south.uz[k]);
      wsum += wgt;
    }
    if (wsum === 0) return { x: 0, z: 0 };
    vx /= wsum;
    vz /= wsum;
    const f = Math.hypot(vx, vz);
    if (f > MAX_FACTOR) { vx *= MAX_FACTOR / f; vz *= MAX_FACTOR / f; }
    return { x: vx, z: vz };
  }

  /** The current at (x, z): { to (degrees true), kn }, for the open-water current towards `to` at `kn`. */
  function at(x, z, to, kn) {
    if (!(kn > 0)) return { to, kn: 0 };
    const r = (to * Math.PI) / 180;
    const v = factorAt(x, z, Math.sin(r), -Math.cos(r));
    const f = Math.hypot(v.x, v.z);
    return { to: f > 1e-6 ? ((Math.atan2(v.x, -v.z) * 180) / Math.PI + 360) % 360 : to, kn: kn * f };
  }
  return { at, cell: CELL };
}
