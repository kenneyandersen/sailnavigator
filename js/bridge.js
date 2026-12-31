// Bridges with an opening span (klapbro) and bridge signals, after the general Danish bridge rule:
//   1 fixed red light            passage prohibited
//   2 flashing red lights        the bridge is about to open for traffic from the north
//   3 flashing red lights        the bridge is about to open for traffic from the south
//   2 / 3 fixed red lights       passage for traffic from the north / from the south
// The passage itself is marked with a red light on the port side and a green light on the starboard
// side, seen when coming in from the sea. Pure logic, no graphics.

const PREPARE = 15; // s of flashing before the span lifts
const LIFT = 8; // s to lift or lower the span
const HOLD = 45; // s the bridge stays open after the last request

/** bridge data: { id, name, x1, x2, z, openFrom, openTo, clearance, hold? } — an east–west bridge at z. */
export function createBridge(data) {
  const hold = data.hold ?? HOLD;
  const b = {
    ...data,
    kind: 'bridge',
    x: (data.openFrom + data.openTo) / 2,
    state: 'closed', // closed | preparing | opening | open | closing
    from: null, // 'north' | 'south': whom the opening is for
    timer: 0,
    angle: 0, // span angle, 0 = down, 1 = fully up
    lastRequest: -Infinity,
  };

  /** A vessel asks for the bridge to open. side: 'north' or 'south' of the bridge. */
  b.request = function request(side, now) {
    b.lastRequest = now;
    if (b.state === 'closed') {
      b.state = 'preparing';
      b.from = side;
      b.timer = 0;
    }
  };

  b.update = function update(dt, now) {
    b.timer += dt;
    if (b.state === 'preparing' && b.timer > PREPARE) { b.state = 'opening'; b.timer = 0; }
    if (b.state === 'opening') {
      b.angle = Math.min(1, b.angle + dt / LIFT);
      if (b.angle >= 1) { b.state = 'open'; b.timer = 0; }
    }
    if (b.state === 'open' && now - b.lastRequest > hold * 1000 && b.timer > hold) { b.state = 'closing'; b.timer = 0; }
    if (b.state === 'closing') {
      b.angle = Math.max(0, b.angle - dt / LIFT);
      if (b.angle <= 0) { b.state = 'closed'; b.from = null; b.timer = 0; }
    }
  };

  /**
   * The bridge signal now: how many red lights and whether they flash.
   * { count: 1 | 2 | 3, flashing: bool }
   */
  b.signal = function signal() {
    if (b.state === 'preparing') return { count: b.from === 'north' ? 2 : 3, flashing: true };
    if (b.state === 'open') return { count: b.from === 'north' ? 2 : 3, flashing: false };
    return { count: 1, flashing: false }; // closed, lifting or lowering: no passage
  };

  /** True if a vessel coming from `side` may pass now. */
  b.mayPass = function mayPass(side) {
    return b.state === 'open' && b.from === side;
  };

  /** Where (x, z) is: 'north' / 'south' of the bridge line. */
  b.sideOf = function sideOf(z) {
    return z < b.z ? 'north' : 'south';
  };

  /** Inside the opening (between the piers), and close to the bridge line? */
  b.inOpening = function inOpening(x, z, margin = 4) {
    return x > b.openFrom + 1.5 && x < b.openTo - 1.5 && Math.abs(z - b.z) < margin;
  };

  /**
   * What happens to a vessel at (x, z) with the given air draft (height above water, m):
   * 'ok', 'hitSpan' (mast hits the closed span), 'hitPier' (touches a pier or a fixed span's pillars).
   */
  b.check = function check(x, z, airDraft) {
    if (Math.abs(z - b.z) > 5 || x < b.x1 || x > b.x2) return 'ok';
    const nearPier = Math.min(Math.abs(x - b.openFrom), Math.abs(x - b.openTo)) < 3.5;
    if (nearPier) return 'hitPier';
    if (b.inOpening(x, z, 5)) return airDraft > b.clearance && b.angle < 0.9 ? 'hitSpan' : 'ok';
    // Under the fixed spans there are pillars every 15 m; low boats may pass between them.
    return airDraft > b.clearance ? 'hitSpan' : 'ok';
  };

  return b;
}
