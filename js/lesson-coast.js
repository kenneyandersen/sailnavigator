// The coast map: the second map for lessons (js/lesson-world.js is the first). It is a bay with landmarks all
// round for taking bearings, two narrow sounds out to the sea (the eastern one with a bridge), and a traffic
// separation scheme south of them. Used by the lessons with map: 'coast' in LESSON_TITLES (js/lessons.js).
// Same format as js/world-data.js. Coordinates in metres: x = east, z = south.
// Inspect it with: node tools/mapimage.mjs map.png --coast

export const COAST_WORLD = {
  seed: 20270101,
  cell: 9.375,
  bounds: { minX: -1300, maxX: 1300, minZ: -1100, maxZ: 1750 },
  openSea: { lands: [
    // The coast round the bay, from west over north to east.
    { x: -1330, z: -250, radius: 420 }, { x: -1050, z: -900, radius: 480 }, { x: -350, z: -1180, radius: 480 },
    { x: 380, z: -1200, radius: 470 }, { x: 1050, z: -950, radius: 500 }, { x: 1350, z: -250, radius: 430 },
    // Vestø, Midterø and Østø, with Vestersund and Østersund between them.
    { x: -960, z: 520, radius: 360 }, { x: -620, z: 560, radius: 230 },
    { x: 0, z: 480, radius: 290 }, { x: 0, z: 720, radius: 230 },
    { x: 620, z: 560, radius: 240 }, { x: 960, z: 520, radius: 360 },
    // The coast beyond the sea in the south.
    { x: -500, z: 2050, radius: 430 }, { x: 350, z: 2080, radius: 420 },
  ] },
};

export const COAST_FEATURES = {
  start: { x: 0, z: -60, heading: 0 },
  geo: { lat: 55 + 20 / 60, lon: 11 + 10 / 60 },
  // Places to start from when the map is sailed freely (js/maps.js).
  viewpoints: [
    { id: 'bugten', label: 'goto.bugten', x: 0, z: -60, heading: 0 },
    { id: 'oestersund', label: 'goto.oestersund', x: 330, z: 900, heading: 0 },
    { id: 'vestersund', label: 'goto.vestersund', x: -330, z: 1060, heading: 0 },
    { id: 'kyst-tss', label: 'goto.kystTss', x: 0, z: 1090, heading: 180 },
    { id: 'nordpynt', label: 'goto.nordpynt', x: 430, z: -650, heading: 0 },
    { id: 'overet', label: 'goto.overet', x: -150, z: -420, heading: 320 },
    { id: 'oestmoellen', label: 'goto.oestmoellen', x: 700, z: -230, heading: 90 },
  ],
  // Other vessels, for free sailing only (the lessons have their own in js/lesson-ships.js). Same rules as in js/world-data.js.
  traffic: [
    {
      id: 'boreas', name: 'Boreas', type: 'cruise', speedKn: 11, tss: true,
      points: [[-700, 1330], [1300, 1330], [1800, 1460], [2250, 1260], [1800, 1060], [1300, 1200], [-1300, 1200], [-1800, 1060], [-2250, 1270], [-1800, 1470], [-1300, 1330]],
    },
    {
      id: 'ternen', name: 'Ternen', type: 'coaster', speedKn: 9, tss: true,
      points: [[900, 1200], [-1300, 1200], [-1550, 1150], [-1780, 1270], [-1550, 1380], [-1300, 1330], [1300, 1330], [1550, 1380], [1780, 1260], [1550, 1150], [1300, 1200]],
    },
    {
      id: 'saga', name: 'Saga', type: 'tanker', size: { length: 250, beam: 42, draft: 14.5, airDraft: 53, turnRate: 1.2 }, speedKn: 9, tss: true,
      points: [[1290, 1330], [1800, 1460], [2250, 1260], [1800, 1060], [1300, 1200], [-1300, 1200], [-1800, 1060], [-2250, 1270], [-1800, 1470], [-1300, 1330]],
    },
    {
      id: 'kronborg', name: 'Kronborg', type: 'container', speedKn: 10, tss: true,
      points: [[400, 1200], [-1300, 1200], [-1800, 1060], [-2250, 1270], [-1800, 1470], [-1300, 1330], [1300, 1330], [1800, 1460], [2250, 1260], [1800, 1060], [1300, 1200]],
    },
    // In and out through Østersund on its starboard side, calling the bridge each time.
    { id: 'klara', name: 'Klara', type: 'coaster', size: { length: 45, beam: 9, draft: 3, airDraft: 12 }, speedKn: 6,
      points: [[380, -330], [200, -260], [250, 20], [316, 240], [316, 940], [250, 1060], [320, 1085], [342, 950], [342, 250], [360, 60], [460, -160]] },
    { id: 'viben', name: 'Viben', type: 'motorboat', speedKn: 9, points: [[-310, 1000], [-312, 740], [-367, 560], [-327, 360], [-280, 190], [-200, 40], [-330, 20], [-318, 200], [-363, 360], [-403, 560], [-348, 740], [-350, 1000]] },
    { id: 'maagen', name: 'Mågen', type: 'sailboat', speedKn: 4, points: [[-500, -350], [-100, -520], [250, -500], [150, -250], [-350, -150]] },
    { id: 'lise', name: 'Lise', type: 'netter', speedKn: 2, points: [[-700, -200], [-600, -330], [-480, -220], [-590, -90]] },
    { id: 'karen', name: 'Karen Marie', type: 'trawler', speedKn: 3, points: [[-1100, 1020], [-650, 1020], [-600, 1040], [-650, 1060], [-1100, 1060], [-1150, 1040]] },
  ],
  chartSpan: { x: 0, z: -400, w: 2300, h: 1250 }, // what the chart opens with when there is work to do on it
  legSpan: { x: 180, z: -330, w: 1150, h: 800 }, // the same for bestik (Afsæt bestik), nearer
  chartCentre: { x: 0, z: -330 }, // the middle of the bay: what the chart shows while the student must find the boat
  channels: [
    // Buoyage from the sea in the south, inwards to the bay.
    { id: 'vestersund', name: 'Vestersund', width: 70, depth: 8, markSpacing: 150, points: [[-330, 960], [-330, 740], [-385, 560], [-345, 360], [-300, 200]] },
    { id: 'oestersund', name: 'Østersund', width: 70, depth: 8, markSpacing: 170, points: [[330, 960], [330, 200]] },
    // The traffic lanes are deep, so the largest ships can use them.
    { id: 'dyb-vest', name: 'Trafikruten', width: 90, depth: 17, bank: 20, lateralMarks: false, points: [[-1300, 1200], [1300, 1200]] },
    { id: 'dyb-oest', name: 'Trafikruten', width: 90, depth: 17, bank: 20, lateralMarks: false, points: [[-1300, 1330], [1300, 1330]] },
  ],
  shoals: [],
  cables: [],
  areas: [],
  bridges: [
    // Frihøjde 3 m: too low for the student's boat (3.5 m).
    { id: 'oestersundsbroen', name: 'Østersundsbroen', x1: 205, x2: 405, z: 520, openFrom: 304, openTo: 356, clearance: 3, hold: 120 },
  ],
  // A straight scheme with traffic keeping to the right: west in the northern lane, east in the southern.
  // North of it, along the islands, is the kysttrafikzone.
  tss: [
    {
      id: 'tss-kyst', name: 'Trafiksepareringen', buoyage: 90, label: [0, 1268],
      lanes: [
        { points: [[1300, 1200], [-1300, 1200]], width: 80 },
        { points: [[-1300, 1330], [1300, 1330]], width: 80 },
      ],
      zones: [[[-1300, 1240], [1300, 1240], [1300, 1290], [-1300, 1290]]],
    },
  ],
  marks: [],
  harbours: [],
  towns: [{ name: 'Bugtby', x: -260, z: -850, radius: 130 }],
  landmarks: [
    // scale: larger than on the main map, as they are seen across the whole bay.
    // The chimney by the shore and the church behind it are in line (overét) from the middle of the bay.
    { id: 'skorstenen', type: 'chimney', scale: 1.7, name: 'Skorstenen', x: -350, z: -775 },
    { id: 'bugtby-kirke', type: 'church', scale: 1.7, name: 'Bugtby Kirke', x: -420, z: -930 },
    { id: 'nordpynt-fyr', type: 'lighthouse', scale: 1.7, name: 'Nordpynt Fyr', x: 430, z: -885, light: 'Fl(2)10s', range: 10 },
    { id: 'oestmoellen', type: 'mill', scale: 1.7, name: 'Østmøllen', x: 960, z: -260 },
    { id: 'vestpynt-fyr', type: 'lighthouse', scale: 1.7, name: 'Vestpynt Fyr', x: -930, z: -230, light: 'Fl.5s', range: 10 },
  ],
};
