// The ships of the lesson "Skibe: lanterner og dagsignaler" (js/lessons.js), by part. Pure data and logic.
// Each lies still or sails a short way when a card first tells about it, so what the student sees is always
// the same. Coordinates as in js/lesson-world.js; the names are names of ships and the same in both languages.
//
// Places on board, [x, y, z] in metres from the middle of the ship at the waterline: x to starboard, y up, z aft.
//   lanterns  what it shows at night: { c: colour, arc, at }. arc: 'masthead', 'port', 'starboard', 'stern', 'all'
//   shapes    what it shows by day: { at (the top one), list: ['ball', 'diamond', 'cone-down', 'cone-up', 'cylinder'], r, gap }
//             line: [from, to]: hoisted in a line between these places instead of on a pole
//   kn, run   the speed and how far it sails (m); none: it lies still
//   track     [[x, z], ...] it sails along these points at kn, from the metre `from`; loop: begins again at the end, and
//             sails from the start (otherwise first when a card tells about it)
//   late      metres: it is not there until a card tells about it. Then it lies that far to the east of the boat's line across the
//             lane, and sails when the student does
//   meet      it is met by the boat (js/meetings.js), so it has no place of its own
//   fogSignal what it sounds in fog, if it is not a power-driven vessel ('lss', see js/sound.js)
//   silent    it gives no signal in fog
//   hand      where somebody stands on board who shows a distress signal (js/distress.js)
//   aim       what the binoculars show by day: { y, h } the height they point at and the metres they cover

import { VESSEL_TYPES } from './traffic.js';
import { placeMeeting, roomForMeeting, updateMeeting } from './meetings.js';

const KNOT = 1852 / 3600;

const masthead = (y, z) => ({ c: 'white', arc: 'masthead', at: [0, y, z] });
const stern = (y, z) => ({ c: 'white', arc: 'stern', at: [0, y, z] });
const sides = (x, y, z) => [{ c: 'red', arc: 'port', at: [-x, y, z] }, { c: 'green', arc: 'starboard', at: [x, y, z] }];
/** All-round lights one above the other, the top one first. */
const allRound = (colours, [x, y, z], gap) => colours.map((c, i) => ({ c, arc: 'all', at: [x, y - i * gap, z] }));

// On the 10 m sailing boats the signal is hoisted in a line from the foredeck to the mast.
const FORESTAY = [[0, 0.9, -4.7], [0, 12.5, -0.8]];

// A small coaster (45–60 m): sidelights by the bridge, a signal mast amidships.
const coasterSides = (L) => [...sides(5, 8.6, L * 0.26), stern(4, L / 2)];
const coasterAnchor = (L) => [...allRound(['white'], [0, 13.4, -L * 0.3], 0), ...allRound(['white'], [0, 6.6, L * 0.47], 0)];

const coaster = (id, name, colour, meet) => ({ id, name, type: 'coaster', length: 45, beam: 10, colour, meet, aim: { y: 7, h: 24 }, lanterns: [masthead(12.8, -13.5), ...coasterSides(45)] });
// A motorboat under 12 m.
const smallBoat = [...allRound(['white'], [0, 3.6, 0.2], 0), ...sides(1.35, 1.4, -1.5)];
const FROM_STARBOARD = { plan: 'cross', rel: 40, dist: 300, course: 270, kn: [3, 16], cruise: 9 };

// Through traffic in the trafikseparering on the coast map (js/lesson-coast.js), two ships in each lane.
const LANE_WEST = [[1290, 1200], [-1290, 1200]];
const LANE_EAST = [[-1290, 1330], [1290, 1330]];
// So long that the largest ship comes and goes out of sight.
const LANE_WEST_LONG = [[1700, 1200], [-1700, 1200]];
const through = (id, name, colour, track, from) => ({ ...coaster(id, name, colour), length: 60, track, from, loop: true, kn: 13, lanterns: [masthead(12.8, -13.5), ...coasterSides(60)] });

export const LESSON_SHIPS = {
  'snaevert-loeb': [
    { ...coaster('thea', 'Thea', 0x2e5d3a), track: [[-312, 880], [-312, 742], [-367, 563], [-327, 357], [-283, 200], [-190, 20], [-100, -300]], kn: 6 },
  ],
  'kryds-trafikrute': [
    through('atlas-w', 'Nordlys', 0x1f4e79, LANE_WEST_LONG, 1750),
    // The one the student has to wait for: 300 m, with the bridge 100 m behind the bow.
    { id: 'kronborg', name: 'Kronborg', type: 'container', track: LANE_WEST_LONG, loop: true, late: 430, kn: 13, aim: { y: 26, h: 130 },
      lanterns: [masthead(45, -136), masthead(56, -42), ...sides(21.5, 40, -43), stern(12, 150)] },
    through('castor', 'Castor', 0x2e5d3a, LANE_EAST, 300), through('delta', 'Delta', 0x5a4a7a, LANE_EAST, 1600),
  ],
  'i-trafikruten': [
    through('ella', 'Ella', 0x1f4e79, LANE_WEST, 700), through('fortuna', 'Fortuna', 0x7a3b2e, LANE_WEST, 1950),
    through('gudrun', 'Gudrun', 0x2e5d3a, LANE_EAST, 100), through('hera', 'Hera', 0x5a4a7a, LANE_EAST, 1450),
  ],
  fare: [
    coaster('mette', 'Mette', 0x7a3b2e, { ...FROM_STARBOARD, plan: 'pass', kn: [3, 20], cruise: 9 }),
    coaster('karen', 'Karen', 0x1f4e79, FROM_STARBOARD),
  ],
  'motor-mod-motor': [
    coaster('anton', 'Anton', 0x2e5d3a, { plan: 'headon', rel: 0, dist: 430, course: 180, kn: [8, 8] }),
    coaster('bodil', 'Bodil', 0x7a3b2e, FROM_STARBOARD),
    coaster('clara', 'Clara', 0x1f4e79, { plan: 'yield', rel: -40, dist: 300, course: 90, kn: [3, 16], cruise: 9 }),
  ],
  manoevresignaler: [
    coaster('poul', 'Poul', 0x1f4e79, { plan: 'headon', rel: 0, dist: 430, course: 180, kn: [8, 8] }),
    coaster('rita', 'Rita', 0x7a3b2e, { plan: 'yield', rel: -40, dist: 300, course: 90, kn: [3, 16], cruise: 9 }),
  ],
  // Close by: in thick fog a ship is seen at 200 m.
  taagesignaler: [
    { id: 'vera', name: 'Vera', type: 'trawler', aim: { y: 7, h: 16 }, fogSignal: 'lss', meet: { plan: 'cross', rel: -28, dist: 170, course: 90, kn: [2, 9], cruise: 5 },
      lanterns: [...allRound(['green', 'white'], [0, 13, -2.2], 2.2), ...sides(3.1, 4.8, -3.3), stern(3, 11)] },
  ],
  // In distress; what they show is said on the cards (`distress`).
  'roede-signaler': [
    { id: 'sille', name: 'Sille', type: 'motorboat', x: -560, z: 2040, heading: 205, aim: { y: 2.2, h: 9 }, hand: [0.5, 0.75, 2.9], lanterns: smallBoat },
  ],
  'ses-og-hoeres': [
    { id: 'rikke', name: 'Rikke', type: 'sailboat', sails: false, silent: true, x: -250, z: 1590, heading: 250, aim: { y: 6, h: 14 }, hand: [0.5, 0.9, 3.4], lanterns: allRound(['white'], [0, 14.4, -0.8], 0) },
    { id: 'tove', name: 'Tove', type: 'motorboat', silent: true, x: -640, z: 1380, heading: 60, aim: { y: 2.2, h: 9 }, lanterns: smallBoat },
  ],
  'raket-i-natten': [
    { id: 'signe', name: 'Signe', type: 'motorboat', x: -250, z: 2350, heading: 250, aim: { y: 2.4, h: 9 }, hand: [0.5, 0.75, 2.9], lanterns: smallBoat },
  ],
  'brand-om-bord': [
    { id: 'liva', name: 'Liva', type: 'motorboat', x: -540, z: 1480, heading: 330, aim: { y: 3, h: 10 }, lanterns: smallBoat },
  ],
  rangorden: [
    coaster('dagmar', 'Dagmar', 0x5a4a7a, { plan: 'slow', rel: 0, dist: 120, course: 0, kn: [4, 4] }),
    // Faster than any boat the student has. Under 12 m: one white all-round light.
    { id: 'elin', name: 'Elin', type: 'speedboat', aim: { y: 1.4, h: 7 }, meet: { plan: 'overtake', rel: 176, dist: 380, course: 0, kn: [12, 38], cruise: 32, accel: 3 },
      lanterns: [...allRound(['white'], [0, 3, 1.5], 0), ...sides(1.25, 1.2, -1.2)] },
    { id: 'freja', name: 'Freja', type: 'sailboat', aim: { y: 7, h: 18 }, meet: { plan: 'cross', rel: -30, dist: 240, course: 90, kn: [2, 9], cruise: 5 },
      lanterns: [...sides(1.45, 1.4, -3.5), stern(1.3, 5)] },
    { id: 'gerda', name: 'Gerda', type: 'trawler', aim: { y: 7, h: 16 }, meet: { plan: 'cross', rel: -28, dist: 260, course: 90, kn: [2, 9], cruise: 5 },
      lanterns: [...allRound(['green', 'white'], [0, 13, -2.2], 2.2), ...sides(3.1, 4.8, -3.3), stern(3, 11)] },
  ],
  lanterner: [
    // Under 50 m: one masthead light. She lies stopped, but not at anchor, so she shows the same lights as when sailing.
    { id: 'frida', name: 'Frida', type: 'coaster', length: 45, beam: 10, x: 800, z: 1900, heading: 90, aim: { y: 7, h: 24 },
      lanterns: [masthead(12.8, -13.5), ...coasterSides(45)] },
    { id: 'karla', name: 'Karla', type: 'coaster', length: 45, beam: 10, colour: 0x1f4e79, x: 415, z: 1720, heading: 0, kn: 5, run: 80, aim: { y: 7, h: 24 },
      lanterns: [masthead(12.8, -13.5), ...coasterSides(45)] },
    { id: 'olga', name: 'Olga', type: 'coaster', length: 45, beam: 10, colour: 0x2e5d3a, x: 300, z: 1880, heading: 270, kn: 5, run: 70, aim: { y: 7, h: 24 },
      lanterns: [masthead(12.8, -13.5), ...coasterSides(45)] },
  ],
  'motor-og-sejl': [
    { id: 'nordhav', name: 'Nordhav', type: 'cargo', x: 100, z: 2060, heading: 160, kn: 6, run: 60, aim: { y: 14, h: 60 },
      lanterns: [masthead(24, -46.2), masthead(34, 39.6), ...sides(8.6, 17, 31), stern(8, 55)] },
    { id: 'havblik', name: 'Havblik', type: 'sailboat', x: -60, z: 1890, heading: 0, kn: 3, run: 50, aim: { y: 7, h: 18 },
      lanterns: [...sides(1.45, 1.4, -3.5), stern(1.3, 5)] },
    { id: 'solvej', name: 'Solvej', type: 'sailboat', jib: false, x: -190, z: 2040, heading: 180, kn: 3, run: 45, aim: { y: 6.5, h: 16 },
      shapes: [{ at: [0, 6.2, -2.92], list: ['cone-down'], r: 0.6, line: FORESTAY }],
      lanterns: [masthead(8.5, -1.1), ...sides(1.45, 1.4, -3.5), stern(1.3, 5)] },
    // Under 12 m: one white all-round light instead of masthead light and sternlight.
    { id: 'smut', name: 'Smut', type: 'motorboat', x: -350, z: 1890, heading: 90, kn: 2, run: 30, aim: { y: 1.8, h: 8 },
      lanterns: [...allRound(['white'], [0, 3.6, 0.2], 0), ...sides(1.35, 1.4, -1.5)] },
  ],
  'fiskeri-og-anker': [
    { id: 'havoern', name: 'Havørn', type: 'trawler', x: -520, z: 2130, heading: 0, kn: 2.5, run: 35, aim: { y: 7, h: 16 },
      lanterns: [...allRound(['green', 'white'], [0, 13, -2.2], 2.2), ...sides(3.1, 4.8, -3.3), stern(3, 11)] },
    { id: 'soerine', name: 'Sørine', type: 'netter', x: -660, z: 1840, heading: 180, kn: 1.5, run: 15, aim: { y: 4, h: 10 },
      lanterns: [...allRound(['red', 'white'], [0, 8, -1.2], 1.6), ...sides(1.9, 2.8, -1.8), stern(1.8, 6)] },
    { id: 'baltica', name: 'Baltica', type: 'coaster', anchored: true, x: -885, z: 2050, heading: 30, aim: { y: 8, h: 24 },
      shapes: [{ at: [0, 11.2, -24], list: ['ball'], r: 1.3 }],
      lanterns: coasterAnchor(60) },
    { id: 'terna', name: 'Terna', type: 'sailboat', sails: false, anchored: true, x: -865, z: 1850, heading: 60, aim: { y: 6.5, h: 16 },
      shapes: [{ at: [0, 5, -3.32], list: ['ball'], r: 0.55, line: FORESTAY }],
      lanterns: allRound(['white'], [0, 14.4, -0.8], 0) },
  ],
  'begraenset-manoevre': [
    { id: 'kirsten', name: 'Kirsten', type: 'coaster', length: 45, beam: 10, colour: 0x3a3f4a, x: -1060, z: 1790, heading: 200, aim: { y: 10, h: 24 },
      shapes: [{ at: [0, 17, -4], list: ['ball', 'ball'], r: 1.1, gap: 3.2 }],
      lanterns: allRound(['red', 'red'], [0, 17.5, -4], 3.2) },
    { id: 'kabel', name: 'Lone', type: 'cable', length: 50, beam: 11, colour: 0xd8d8d0, x: -1090, z: 1510, heading: 160, aim: { y: 11, h: 26 },
      shapes: [{ at: [0, 18.6, -5], list: ['ball', 'diamond', 'ball'], r: 1.1, gap: 3.1 }],
      lanterns: allRound(['red', 'white', 'red'], [0, 18.6, -5], 3.1) },
    { id: 'atlantic', name: 'Atlantic', type: 'cargo', x: -1385, z: 1660, heading: 30, kn: 4, run: 35, aim: { y: 21, h: 40 },
      shapes: [{ at: [0, 28, 31], list: ['cylinder'], r: 1.7 }],
      lanterns: [masthead(24, -46.2), masthead(35, 39.6), ...allRound(['red', 'red', 'red'], [0, 31, 31], 4.5), ...sides(8.6, 17, 31), stern(8, 55)] },
    { id: 'marie', name: 'Marie', type: 'coaster', aground: true, colour: 0x1f4e79, x: -1110, z: 1960, heading: 20, aim: { y: 11, h: 26 },
      shapes: [{ at: [0, 18.6, -5], list: ['ball', 'ball', 'ball'], r: 1.1, gap: 3.1 }],
      lanterns: [...coasterAnchor(60), ...allRound(['red', 'red'], [0, 20.4, -5], 3.4)] },
  ],
  'slaeb-og-uddybning': [
    // A tow of more than 200 m from the stern of the tug to the stern of the barge.
    { id: 'bjoern', name: 'Bjørn', type: 'tug', x: -1250, z: 2290, heading: 270, kn: 2.5, run: 35, towLine: 180, aim: { y: 7.6, h: 21 },
      shapes: [{ at: [0, 13.4, 3], list: ['diamond'], r: 1 }],
      lanterns: [masthead(15, -1), masthead(12.8, -1), masthead(10.6, -1), ...sides(3.9, 5.2, -4), stern(3.6, 13), { c: 'yellow', arc: 'stern', at: [0, 6, 13] }] },
    { id: 'pram', name: 'Pram 7', type: 'barge', x: -1034, z: 2290, heading: 270, kn: 2.5, run: 35, aim: { y: 5, h: 16 },
      shapes: [{ at: [0, 8.6, 0], list: ['diamond'], r: 1 }],
      lanterns: [...sides(5.6, 3.2, -20), stern(3.2, 22)] },
    { id: 'lods', name: 'Argus', type: 'pilot', x: -800, z: 2110, heading: 0, kn: 3, run: 45, aim: { y: 3.5, h: 9 },
      lanterns: [...allRound(['white', 'red'], [0, 7.4, 0], 1.7), ...sides(1.9, 2.8, -1), stern(1.8, 6)] },
    // Dredging: the south side (starboard) is free, on the north side lie the pontoon and the pipeline.
    { id: 'graeveren', name: 'Kolding', type: 'dredger', x: -570, z: 2200, heading: 90, aim: { y: 10.5, h: 26 },
      shapes: [{ at: [0, 18.8, 6], list: ['ball', 'diamond', 'ball'], r: 1, gap: 2.8 }, { at: [-8, 9.6, 6], list: ['ball', 'ball'], r: 1, gap: 2.8 }, { at: [8, 9.6, 6], list: ['diamond', 'diamond'], r: 1, gap: 2.8 }],
      lanterns: [...allRound(['red', 'white', 'red'], [0, 18.8, 6], 2.8), ...allRound(['red', 'red'], [-8, 9.6, 6], 2.8), ...allRound(['green', 'green'], [8, 9.6, 6], 2.8)] },
    // A minesweeper at work must be given 1000 m, so she lies that far away. Her mast is tall and the yard wide,
    // so the three green lights can be told apart from the white one at that distance.
    { id: 'soeloeven', name: 'Søløven', type: 'minesweeper', x: 600, z: 2230, heading: 270, aim: { y: 13.5, h: 32 },
      shapes: [{ at: [0, 24, -4], list: ['ball'], r: 1.2 }, { at: [-7.5, 18, -4], list: ['ball'], r: 1.2, line: [[-7.5, 19.6, -4], [-7.5, 16.5, -4]] }, { at: [7.5, 18, -4], list: ['ball'], r: 1.2, line: [[7.5, 19.6, -4], [7.5, 16.5, -4]] }],
      lanterns: [masthead(11, -10), ...allRound(['green'], [0, 24, -4], 0), ...allRound(['green'], [-7.5, 18, -4], 0), ...allRound(['green'], [7.5, 18, -4], 0), ...sides(4.2, 6.5, -6), stern(4, 21)] },
  ],
};

const SIZES = {
  speedboat: { length: 9, beam: 2.7, draft: 0.8, airDraft: 3 },
  cable: { length: 50, beam: 11, draft: 4, airDraft: 20 },
  tug: { length: 26, beam: 8.4, draft: 3.5, airDraft: 16 },
  barge: { length: 45, beam: 12, draft: 2.5, airDraft: 9 },
  pilot: { length: 12, beam: 4, draft: 1.2, airDraft: 7.5 },
  dredger: { length: 40, beam: 14, draft: 2.5, airDraft: 20 },
  minesweeper: { length: 43, beam: 9, draft: 2.5, airDraft: 25 },
};
const AWAY = 1e6; // where the ships of the other parts wait

/** The same kind of object as createTraffic (js/traffic.js) gives, for the lesson about ships. */
/** The place and direction `s` metres along a track. */
function along(track, s) {
  for (let i = 0; i < track.length - 1; i++) {
    const [[ax, az], [bx, bz]] = [track[i], track[i + 1]];
    const l = Math.hypot(bx - ax, bz - az);
    if (s <= l || i === track.length - 2) return { x: ax + ((bx - ax) * s) / l, z: az + ((bz - az) * s) / l, heading: ((Math.atan2(bx - ax, az - bz) * 180) / Math.PI + 360) % 360 };
    s -= l;
  }
  return null;
}
const lengthOf = (track) => track.slice(1).reduce((sum, [x, z], i) => sum + Math.hypot(x - track[i][0], z - track[i][1]), 0);

export function createLessonShips() {
  const ships = Object.entries(LESSON_SHIPS).flatMap(([part, list]) => list.map((s, i) => ({
    ...(VESSEL_TYPES[s.type] || SIZES[s.type]), ...s, part, crossings: [], fishing: false, phase: i / list.length, home: { x: s.x, z: s.z }, speed: 0, sailed: 0, awake: false, away: true, x: AWAY, z: AWAY,
  })));
  // A tow moves together.
  const together = { bjoern: ['bjoern', 'pram'] };

  return {
    ships,
    /** Puts the ships of these parts (ids) in place, and takes the others away. Those already there stay as they are. */
    show(parts) {
      for (const s of ships) {
        const here = parts.includes(s.part);
        if (s.meet) {
          if (!here && !s.away) Object.assign(s, { away: true, x: AWAY, z: AWAY, meeting: null });
          continue;
        }
        if (here === !s.away) continue;
        if (s.late && here) continue; // it comes with its card (wake)
        if (s.track) {
          Object.assign(s, { away: !here, x: AWAY, z: AWAY, sailed: s.from || 0, awake: here && !!s.loop, speed: s.loop ? s.kn * KNOT : 0 });
          if (here) Object.assign(s, along(s.track, s.sailed));
          continue;
        }
        Object.assign(s, { away: !here, x: here ? s.home.x : AWAY, z: here ? s.home.z : AWAY, speed: 0, sailed: 0, awake: false });
      }
    },
    /** The student is told about this ship: now it sets off. */
    wake(id, boat) {
      for (const s of ships) {
        if (!(together[id] || [id]).includes(s.id)) continue;
        s.awake = true;
        if (!s.late || !s.away) continue;
        // Further off if the boat is on its way into the lane already.
        const near = Math.abs(boat.z - s.track[0][1]) < 80;
        const east = boat.x + s.late + (near ? 300 : 0);
        Object.assign(s, { away: false, sailed: Math.max(0, s.track[0][0] - east), speed: s.kn * KNOT });
        Object.assign(s, along(s.track, s.sailed));
        // The others in its lane keep well clear of it.
        for (const o of ships) {
          if (o === s || o.part !== s.part || o.track !== s.track || Math.abs(o.sailed - s.sailed) > 600) continue;
          o.sailed = (s.sailed + lengthOf(s.track) / 2) % lengthOf(s.track);
          Object.assign(o, along(o.track, o.sailed));
        }
      }
    },
    /** Puts a ship with `meet` in front of the boat, and takes away those met before. */
    place(id, boat) {
      for (const s of ships) if (s.meet && s.id !== id && !s.away) Object.assign(s, { away: true, x: AWAY, z: AWAY, meeting: null });
      placeMeeting(ships.find((s) => s.id === id), boat);
    },
    hasRoom: (id, boat, depthAt) => roomForMeeting(ships.find((s) => s.id === id), boat, depthAt),
    /** How the meeting with this ship goes: { result, bearing (true), range }. */
    meeting(id, boat) {
      const s = ships.find((n) => n.id === id);
      if (!s.meeting) placeMeeting(s, boat);
      return { result: s.meeting.result, range: Math.hypot(s.x - boat.x, s.z - boat.z), bearing: ((Math.atan2(s.x - boat.x, boat.z - s.z) * 180) / Math.PI + 360) % 360 };
    },
    /** boat: given while the student sails, so ships that are met only move then. */
    update(dt, boat = null) {
      // While the card about such a ship is read, all the ships of the part stand still, so it is not past before the student sails.
      const waiting = !boat && ships.find((s) => s.late && !s.away)?.part;
      for (const s of ships) {
        if (waiting && s.part === waiting) continue;
        if (s.meeting && boat) { updateMeeting(s, boat, dt); continue; }
        if (!s.awake || !s.kn || s.away) continue;
        if (s.track) {
          const end = lengthOf(s.track);
          s.speed += Math.max(-0.5 * dt, Math.min(0.5 * dt, (s.sailed < end ? s.kn * KNOT : 0) - s.speed));
          s.sailed += s.speed * dt;
          if (s.loop && s.sailed > end) s.sailed = 0;
          const at = along(s.track, Math.min(s.sailed, end));
          // It turns over some metres instead of at once.
          const left = ((at.heading - s.heading + 540) % 360) - 180;
          Object.assign(s, { x: at.x, z: at.z, heading: (s.heading + Math.max(-4 * dt, Math.min(4 * dt, left)) + 360) % 360 });
          continue;
        }
        // Gently up to speed, and gently to a stop at the end.
        const left = s.run - s.sailed;
        const target = Math.min(s.kn * KNOT, Math.max(0, left) * 0.25);
        s.speed += Math.max(-0.5 * dt, Math.min(0.5 * dt, target - s.speed));
        if (left < 0.2) s.speed = 0;
        const r = (s.heading * Math.PI) / 180;
        s.x += Math.sin(r) * s.speed * dt;
        s.z -= Math.cos(r) * s.speed * dt;
        s.sailed += s.speed * dt;
      }
    },
    /** A ship following a track that has the boat close ahead of it, so it cannot go on safely; or null. */
    impeded(boat) {
      return ships.find((s) => {
        if (s.away || !s.track || s.speed < 1) return false;
        const r = (s.heading * Math.PI) / 180;
        const dx = boat.x - s.x;
        const dz = boat.z - s.z;
        const ahead = dx * Math.sin(r) - dz * Math.cos(r) - s.length / 2;
        return ahead > 0 && ahead < s.speed * 16 && Math.abs(dx * Math.cos(r) + dz * Math.sin(r)) < s.beam / 2 + 10;
      }) || null;
    },
    /** The ship the boat touches, or null. */
    collision(player, playerLength) {
      return ships.find((s) => {
        if (s.away) return false;
        const r = (s.heading * Math.PI) / 180;
        const dx = player.x - s.x;
        const dz = player.z - s.z;
        const along = Math.max(-s.length / 2, Math.min(s.length / 2, dx * Math.sin(r) - dz * Math.cos(r)));
        return Math.hypot(dx - Math.sin(r) * along, dz + Math.cos(r) * along) < s.beam / 2 + playerLength * 0.25 + 1;
      }) || null;
    },
  };
}
