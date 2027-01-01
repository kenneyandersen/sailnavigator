// The lesson map: a small, mostly open sea of its own, so the marks can stand in the order they are
// taught, and changes to the main map never break a lesson. Same format as js/world-data.js; the
// texts and steps of the lessons are in js/lessons.js. Coordinates in metres: x = east, z = south.
// Inspect it with: node tools/mapimage.mjs map.png --lesson

export const LESSON_WORLD = {
  seed: 20261230,
  cell: 9.375,
  // The parts lie well apart, like stops on a trip: 1 in the middle, 2 west of it, 3 far out to the west,
  // 4 down the west side and east along the south, 5 along the coast in the east and back towards 1. Then the student sees one thing at a time.
  // The open sea in the south (z 1500 to 2400) is for the lesson about ships (js/lesson-ships.js).
  bounds: { minX: -1500, maxX: 1250, minZ: -750, maxZ: 2400 },
  // Open sea about 9 m deep everywhere, except for the land listed here (round, with a natural coast).
  openSea: { lands: [{ x: 40, z: -900, radius: 640 }, { x: -580, z: -760, radius: 330 }, { x: 1020, z: 850, radius: 340 }, { x: 900, z: 340, radius: 300 }, { x: 60, z: 850, radius: 45 }, { x: 800, z: 1620, radius: 115 }] },
};

export const LESSON_FEATURES = {
  start: { x: 0, z: 490, heading: 0 },
  geo: { lat: 56 + 10 / 60, lon: 11 + 30 / 60 },
  // Places to start from when the map is sailed freely (js/maps.js).
  viewpoints: [
    { id: 'solrenden', label: 'goto.solrenden', x: 0, z: 490, heading: 0 },
    { id: 'vestloebet', label: 'goto.vestloebet', x: -330, z: 600, heading: 310 },
    { id: 'kardinaler', label: 'goto.kardinaler', x: -740, z: -345, heading: 270 },
    { id: 'baakeloeb', label: 'goto.baakeloeb', x: 220, z: 1110, heading: 63 },
    { id: 'vinkelfyr', label: 'goto.vinkelfyr', x: 300, z: 1393, heading: 61 },
    { id: 'skydeomraade', label: 'goto.skydeomraade', x: 480, z: -120, heading: 0 },
    { id: 'vrag', label: 'goto.vrag', x: -60, z: 1260, heading: 320 },
    { id: 'kompasbaaker', label: 'goto.kompasbaaker', x: 1120, z: 1640, heading: 0 },
  ],
  // Other vessels, for free sailing only (the lessons have their own in js/lesson-ships.js).
  traffic: [
    { id: 'klara', name: 'Klara', type: 'coaster', speedKn: 8, points: [[-900, 1750], [300, 1750], [600, 1850], [550, 2050], [300, 2120], [-900, 2120], [-1000, 1950]] },
    { id: 'viben', name: 'Viben', type: 'motorboat', speedKn: 9, points: [[100, 560], [260, 620], [200, 740], [-150, 740], [-250, 620], [-80, 560]] },
    { id: 'maagen', name: 'Mågen', type: 'sailboat', speedKn: 4, points: [[-300, 820], [-800, 820], [-850, 950], [-300, 980]] },
    { id: 'lise', name: 'Lise', type: 'netter', speedKn: 2, points: [[-350, 1330], [-150, 1350], [-180, 1470], [-330, 1450]] },
  ],

  // Part 1 (rød og grøn): a straight channel from the sea in to a small harbour.
  channels: [
    { id: 'solrenden', name: 'Solrenden', width: 50, depth: 6, markSpacing: 110, points: [[0, 330], [0, 0], [30, -230], [30, -270]] },
    // Part 2 (skillemærker): Vestløbet begins towards the end of part 1, so the trip there is short. It goes in to Vesthavn and divides three times. The main channel
    // bears off to port, then to starboard twice; the last side channel leads out to the open sea in the west. The
    // pairs are placed by hand (markAt), well clear of the forks, where the skillemærker stand (marks).
    { id: 'vestloebet', name: 'Vestløbet', width: 50, depth: 6, markAt: [25, 130, 414, 489, 679, 754, 949, 1024, 1099], points: [[-350, 570], [-485, 480], [-500, 400], [-580, 230], [-580, 150], [-500, -20], [-500, -100], [-420, -270], [-420, -360], [-450, -430]] },
    // The side channels have small buoys. Only the one sailed at night (Fyr og fyrkarakterer, part 2) has lights, and weak ones.
    { id: 'sideloeb-1', name: 'Søndre Sideløb', width: 50, markSize: 'small', depth: 6, markAt: [165, 240], points: [[-500, 400], [-420, 230], [-420, 130]] },
    { id: 'sideloeb-2', name: 'Vestre Sideløb', width: 50, markSize: 'small', lit: true, depth: 6, markAt: [165, 220], points: [[-580, 150], [-660, -20], [-660, -70]] },
    { id: 'sideloeb-3', name: 'Nordre Sideløb', width: 50, markSize: 'small', depth: 6, markAt: [165, 290], points: [[-500, -100], [-580, -270], [-690, -330]] },
    // Skibe, part 4: deep water for a ship that can only keep to it.
    { id: 'dyberende', name: 'Dybe Rende', width: 90, depth: 13, lateralMarks: false, points: [[-1440, 2390], [-1440, 1740], [-1385, 1660], [-1190, 1330]] },
    // Part 5 (båker): a narrow channel with a bend and no buoys, only a pair of beacons ahead for each leg.
    { id: 'baakeloebet', name: 'Båkeløbet', width: 40, depth: 6, lateralMarks: false, leadingBeacons: true, beaconLights: ['Iso.2s', 'Iso.4s'], points: [[280, 1080], [520, 960], [630, 650]] },
    // Kompas, part 3: two pairs of båker for checking the deviation, towards 000° and 220°.
    { id: 'kontrol-nord', name: 'Kompasbåker', width: 40, depth: 6, lateralMarks: false, leadingBeacons: true, beaconsLit: false, points: [[1120, 1600], [1120, 1270]] },
    { id: 'kontrol-syd', name: 'Kompasbåker', width: 40, depth: 6, lateralMarks: false, leadingBeacons: true, beaconsLit: false, points: [[1044.2, 1328.9], [902.9, 1497.4]] },
    // Fyr og fyrkarakterer, part 5: open water with a vinkelfyr ahead, white between Båkeflak and Sydøstgrund.
    { id: 'sydostloebet', name: 'Sydøstløbet', width: 50, depth: 6, lateralMarks: false, sectorLight: { leg: 0, name: 'Sydøst Vinkelfyr', text: 'Iso.WRG.4s', white: 3, outer: 15 }, points: [[300, 1393], [660, 1194]] },
  ],
  // The flats beside the channel show on the chart why the channel is there. They are deep enough for
  // the motorboat (draft 1 m), so passing a buoy on the wrong side gives a remark, not a grounding.
  shoals: [
    { id: 'vestflak', name: 'Vestflak', x: -140, z: 60, radius: 150, core: 0.6, depth: 1.8 },
    { id: 'vestflak-nord', name: 'Vestflak', x: -130, z: -120, radius: 130, core: 0.6, depth: 1.8 },
    { id: 'oestflak', name: 'Østflak', x: 145, z: 90, radius: 150, core: 0.6, depth: 1.8 },
    { id: 'oestflak-nord', name: 'Østflak', x: 165, z: -100, radius: 135, core: 0.6, depth: 1.8 },
    // Part 2: the flat behind each skillemærke is what the channel divides round.
    { id: 'skille-1', name: 'Søndre Flak', x: -500, z: 215, radius: 100, core: 0.6, depth: 1.8 },
    { id: 'skille-2', name: 'Midterflak', x: -580, z: -35, radius: 100, core: 0.6, depth: 1.8 },
    { id: 'skille-3', name: 'Nordre Flak', x: -500, z: -285, radius: 100, core: 0.6, depth: 1.8 },
    // Part 5: Båkeflak on both sides of the narrow channel.
    { id: 'baakeflak-1', name: 'Båkeflak', x: 330, z: 960, radius: 115, core: 0.65, depth: 1.8 },
    { id: 'baakeflak-2', name: 'Båkeflak', x: 430, z: 890, radius: 115, core: 0.65, depth: 1.8 },
    { id: 'baakeflak-3', name: 'Båkeflak', x: 400, z: 1130, radius: 115, core: 0.65, depth: 1.8 },
    { id: 'baakeflak-4', name: 'Båkeflak', x: 540, z: 1070, radius: 110, core: 0.65, depth: 1.8 },
    { id: 'baakeflak-5', name: 'Båkeflak', x: 660, z: 900, radius: 105, core: 0.65, depth: 1.8 },
    { id: 'baakeflak-6', name: 'Båkeflak', x: 500, z: 770, radius: 110, core: 0.65, depth: 1.8 },
    { id: 'baakeflak-7', name: 'Båkeflak', x: 690, z: 760, radius: 95, core: 0.65, depth: 1.8 },
    // Skibe, part 4: the shoal a ship has run aground on.
    { id: 'sydrev', name: 'Sydrev', x: -1110, z: 1965, radius: 55, core: 0.7, depth: 1.8 },
    { id: 'sydostgrund', name: 'Sydøstgrund', x: 665, z: 1335, radius: 95, core: 0.65, depth: 1.8 },
    // Part 3 (kardinalmærker): four shoals along a winding route, each with one cardinal mark straight
    // ahead of the boat, which must choose the right side of it.
    // The second circle of each only makes the shoal larger and less round.
    { id: 'sydgrund', name: 'Sydgrund', x: -1010, z: -402, radius: 120, core: 0.65, depth: 1.8, cardinals: ['S'] },
    { id: 'sydgrund-2', name: 'Sydgrund', x: -1105, z: -425, radius: 110, core: 0.65, depth: 1.8 },
    { id: 'vestgrund', name: 'Vestgrund', x: -1046, z: 33, radius: 120, core: 0.65, depth: 1.8, cardinals: ['W'] },
    { id: 'vestgrund-2', name: 'Vestgrund', x: -1010, z: 115, radius: 110, core: 0.65, depth: 1.8 },
    { id: 'oestgrund', name: 'Østgrund', x: -1334, z: -180, radius: 120, core: 0.65, depth: 1.8, cardinals: ['E'] },
    { id: 'oestgrund-2', name: 'Østgrund', x: -1365, z: -85, radius: 110, core: 0.65, depth: 1.8 },
    { id: 'nordgrund', name: 'Nordgrund', x: -1251, z: 300, radius: 120, core: 0.65, depth: 1.8, cardinals: ['N'] },
    { id: 'nordgrund-2', name: 'Nordgrund', x: -1345, z: 340, radius: 115, core: 0.65, depth: 1.8 },
    // Part 4: a single rock with an isolated danger mark, and a new wreck with its buoy beside it.
    { id: 'stenen', name: 'Stenen', x: -990, z: 1040, radius: 22, depth: 1.5, isolated: true },
    { id: 'vraget', name: 'Vraget', x: -130, z: 1180, radius: 22, core: 0.4, depth: 1.6, wreck: { buoy: [-155, 1160], heading: 60 } },
  ],
  // Part 5: a cable from the east coast to Solhavn with a pair of beacons on each shore, and a firing range.
  cables: [{ id: 'solkablet', name: 'Solkablet', points: [[662, 200], [290, -375]] }],
  areas: [
    {
      id: 'skydeomraade', name: 'Skydeområde Solhavn', type: 'firing',
      polygon: [[425, -535], [545, -610], [545, -200], [425, -200]],
      boundaries: [
        { from: [425, -200], to: [425, -400], side: 'left' },
        { from: [545, -200], to: [545, -400], side: 'right' },
      ],
    },
  ],
  // Skillemærker: 'preferredPort' (green with a red band) has the main channel to port of it,
  // 'preferredStarboard' (red with a green band) to starboard.
  marks: [
    { id: 'skillemaerke-1', type: 'preferredPort', name: 'Søndre Flak', x: -500, z: 335, buoyage: 0 },
    { id: 'skillemaerke-2', type: 'preferredStarboard', name: 'Midterflak', x: -580, z: 85, buoyage: 0 },
    { id: 'skillemaerke-3', type: 'preferredStarboard', name: 'Nordre Flak', x: -500, z: -165, buoyage: 0 },
    // Part 3: two more cardinal marks on the way out between Vestgrund and Nordgrund.
    { id: 'vestgrund-W2', type: 'cardinal', quadrant: 'W', name: 'Vestgrund', x: -1112, z: 155 },
    { id: 'nordgrund-E', type: 'cardinal', quadrant: 'E', name: 'Nordgrund', x: -1143, z: 297 },
    // Part 4: two safe water marks in the middle of a route, and four special marks round an area with
    // no entry.
    { id: 'rute-1', type: 'safewater', name: 'Vestruten', x: -1060, z: 520 },
    { id: 'rute-2', type: 'safewater', name: 'Vestruten', x: -1070, z: 790 },
    { id: 'omraade-1', type: 'special', name: 'Forbudsområde', x: -670, z: 1100 },
    { id: 'omraade-2', type: 'special', name: 'Forbudsområde', x: -570, z: 1100 },
    { id: 'omraade-3', type: 'special', name: 'Forbudsområde', x: -570, z: 1200 },
    { id: 'omraade-4', type: 'special', name: 'Forbudsområde', x: -670, z: 1200 },
  ],
  harbours: [
    {
      id: 'vesthavn', name: 'Vesthavn', depth: 3.5, speedKn: 3,
      outline: [[-510, -550], [-390, -550], [-390, -500], [-390, -450], [-428, -450], [-472, -450], [-510, -450], [-510, -500]],
      edges: 'qqmmommq',
    },
    {
      id: 'solhavn', name: 'Solhavn', depth: 3.5, speedKn: 3,
      outline: [[-30, -390], [90, -390], [90, -340], [90, -290], [52, -290], [8, -290], [-30, -290], [-30, -340]],
      edges: 'qqmmommq',
    },
  ],
  towns: [{ name: 'Solhavn', x: 30, z: -480, radius: 140 }, { name: 'Vesthavn', x: -450, z: -640, radius: 110 }],
  landmarks: [
    { id: 'solhavn-kirke', type: 'church', name: 'Solhavn Kirke', x: 110, z: -500 },
    // Fyr og fyrkarakterer, part 1: four lighthouses round the water in the east, each with its own rhythm.
    { id: 'solhavn-fyr', type: 'lighthouse', name: 'Solhavn Fyr', x: 325, z: -500, light: 'Fl.5s', range: 12 },
    { id: 'oestkyst-fyr', type: 'lighthouse', name: 'Østkyst Fyr', x: 695, z: 150, light: 'Iso.4s', range: 10 },
    { id: 'baakeflak-fyr', type: 'lighthouse', name: 'Båkeflak Fyr', x: 712, z: 715, light: 'Oc.8s', range: 10 },
    { id: 'holmen-fyr', type: 'lighthouse', name: 'Holmen Fyr', x: 60, z: 850, light: 'Fl(2)10s', range: 8 },
  ],
};
