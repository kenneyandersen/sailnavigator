// Meetings with another ship in the lesson about the vigeregler (js/lessons.js): the ship is placed in front of
// the boat as the lesson wants it, sails so that the two would collide, and it is judged what the student does.
// Pure logic, no graphics. The ships are in js/lesson-ships.js, each with a plan:
//   'cross'    crosses the boat's course; the student must keep clear and not pass ahead of it
//   'pass'     crosses well ahead, without danger
//   'yield'    crosses, and gives way itself; the student must keep course and speed
//   'headon'   comes right towards the boat; both turn to starboard
//   'slow'     sails the same way, slower; the student overtakes
//   'overtake' comes up from astern and overtakes; the student must keep course and speed

const KNOT = 1852 / 3600;
const RAD = Math.PI / 180;
const START = 4 * KNOT; // from here on the boat is under way
const EXPECTED = 6 * KNOT; // the speed the ship reckons with until then
const turnOf = (a, b) => ((b - a + 540) % 360) - 180;
const dirOf = (deg) => ({ x: Math.sin(deg * RAD), z: -Math.cos(deg * RAD) });

/** Puts the ship where the meeting begins: ship.meet = { plan, rel, dist, course, kn: [from, to], cruise, accel }, angles from the boat's bow.
 * cruise: the knots it makes at least, once the student has acted. It sails from the first moment, also if the boat lies still. */
export function placeMeeting(ship, boat) {
  const { rel, dist, course } = ship.meet;
  const d = dirOf(boat.heading + rel);
  Object.assign(ship, {
    away: false, x: boat.x + d.x * dist, z: boat.z + d.z * dist, heading: (boat.heading + course + 360) % 360, speed: 0,
    meeting: { state: 'begin', heading: boat.heading, last: undefined, seen: boat.heading, steady: 0, t: 0, near: Infinity, top: 0, acted: false, ahead: false, moved: false, result: null },
  });
  ship.meeting.course = ship.heading;
}

/** Is there deep water for the whole meeting: along the boat's course, the ship's, and to the sides where they turn? */
export function roomForMeeting(ship, boat, depthAt) {
  const { rel, dist, course } = ship.meet;
  const from = dirOf(boat.heading + rel);
  const tracks = [
    [boat.x, boat.z, boat.heading, 600], [boat.x, boat.z, boat.heading + 35, 450], [boat.x, boat.z, boat.heading - 35, 450],
    [boat.x + from.x * dist, boat.z + from.z * dist, boat.heading + course, 600],
  ];
  return tracks.every(([x, z, deg, length]) => {
    const d = dirOf(deg);
    for (let s = 0; s <= length; s += 15) if (depthAt(x + d.x * s, z + d.z * s) < 3.5) return false;
    return true;
  });
}

/** Moves the ship. ship.meeting.turning: it has begun to turn to starboard to keep clear. The result is in ship.meeting.result: 'ok', 'close', 'ahead', 'port', 'moved' or 'slow' (never got past). */
export function updateMeeting(ship, boat, dt) {
  const m = ship.meeting;
  const { plan, kn, cruise = kn[0], accel = 0.8 } = ship.meet;
  const [slowest, fastest] = kn.map((k) => k * KNOT);
  const fresh = ship.speed === 0;
  // The ship is never moved once it sails: a student who gives way at once must not find it ahead again.
  if (m.state === 'begin') {
    if (boat.speed >= START) m.state = 'run';
    else if (Math.abs(turnOf(m.heading, boat.heading)) > 12) m.acted = true;
  }
  // The course to keep is the one the boat steadies on in the first seconds.
  if ((plan === 'yield' || plan === 'overtake') && m.steady < 1 && m.t < 6) {
    m.steady = boat.speed >= START && Math.abs(turnOf(m.seen, boat.heading)) < 2 * dt ? m.steady + dt : 0;
    m.seen = boat.heading;
    m.heading = boat.heading;
  }
  const u = dirOf(ship.heading);
  const b = dirOf(boat.heading);
  const dx = boat.x - ship.x;
  const dz = boat.z - ship.z;
  const range = Math.hypot(dx, dz);
  const along = dx * u.x + dz * u.z; // the boat seen from the ship: ahead of it ...
  const cross = dx * -u.z + dz * u.x; // ... and to starboard of it
  let speed = Math.max(slowest, ship.speed, m.acted || m.state === 'over' ? cruise * KNOT : 0);
  let heading = m.course;

  if (m.state === 'run') {
    m.t += dt;
    m.top = Math.max(m.top, boat.speed);
    const turned = turnOf(m.heading, boat.heading);
    if (Math.abs(turned) > 12 || boat.speed < m.top * 0.65) m.acted = true;
    if (Math.abs(turned) > 18 || boat.speed < m.top * 0.6) m.moved = true;
    if (range < m.near) { m.near = range; m.side = cross; }
    if (plan === 'cross' && m.last !== undefined && m.last * cross < 0 && along > 0 && along < 250) m.ahead = true;
    m.last = cross;
  }
  if (['cross', 'pass', 'yield'].includes(plan)) {
    const det = b.x * u.z - b.z * u.x;
    // Metres to the point where the courses cross, for the boat and for the ship.
    const own = Math.abs(det) < 0.2 ? 0 : (-dx * u.z + dz * u.x) / det;
    const other = Math.abs(det) < 0.2 ? 0 : (-dx * b.z + dz * b.x) / det;
    // Until the student acts, both reach it at the same time (or the ship when the boat is 130 m from it).
    const lead = plan === 'pass' ? 130 : 0;
    if (!m.acted && !m.yielding && own > lead + 15 && other > 15) speed = (other / (own - lead)) * Math.max(boat.speed, m.state === 'begin' ? EXPECTED : START);
    if (plan === 'yield' && m.state !== 'over') {
      if (range < 200) m.yielding = true;
      if (m.yielding) m.turning = true;
      if (m.yielding && cross * (m.side0 ??= cross) > 0) heading = m.course + 75; // astern of the boat
    }
  } else if (plan === 'headon') {
    if (range < 190 && along > 0) { heading = m.course + 25; m.turning = true; }
  } else if (plan === 'overtake') {
    // Slowly until the boat is under way, then clearly faster than it.
    speed = m.state === 'begin' ? slowest : Math.max(cruise * KNOT, boat.speed + 6);
    if (Math.abs(cross) < 40 && along > -60) heading = m.course - (range < 150 ? 25 : 0);
  }
  speed = Math.min(fastest, Math.max(slowest, speed));
  if (fresh) ship.speed = speed;
  ship.speed += Math.max(-accel * dt, Math.min(accel * dt, speed - ship.speed));
  const left = turnOf(ship.heading, (heading + 360) % 360);
  ship.heading = (ship.heading + Math.max(-9 * dt, Math.min(9 * dt, left)) + 360) % 360;
  ship.x += dirOf(ship.heading).x * ship.speed * dt;
  ship.z += dirOf(ship.heading).z * ship.speed * dt;
  if (m.state === 'begin') {
    // It has gone by, or away, before the boat got under way.
    m.near = Math.min(m.near, range);
    if (range > (plan === 'slow' ? 200 : Math.min(600, m.near + 45))) Object.assign(m, { state: 'over', result: 'slow' });
    return;
  }
  if (m.state !== 'run') return;

  const past = plan === 'slow' ? along > ship.length / 2 + 25 : plan === 'overtake' ? along < -110 : range > m.near + 45 && m.t > 4;
  if (past) {
    m.state = 'over';
    const room = ship.length / 2 + 18;
    m.result = 'ok';
    if (plan === 'cross') m.result = m.ahead ? 'ahead' : m.near < room ? 'close' : 'ok';
    if (plan === 'headon') m.result = m.side > 0 ? 'port' : m.near < room ? 'close' : 'ok';
    if (plan === 'slow') m.result = m.near < 20 ? 'close' : 'ok';
    if ((plan === 'yield' || plan === 'overtake') && m.moved) m.result = 'moved';
  } else if (m.t > 150 || range > 600) {
    m.state = 'over';
    m.result = 'slow';
  }
}
