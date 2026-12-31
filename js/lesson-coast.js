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
  viewpoints: [],
  chartSpan: { x: 0, z: -400, w: 2300, h: 1250 }, // what the chart opens with when there is work to do on it
  legSpan: { x: 180, z: -330, w: 1150, h: 800 }, // the same for bestik (Afsæt bestik), nearer
  chartCentre: { x: 0, z: -330 }, // the middle of the bay: what the chart shows while the student must find the boat
  channels: [
    // Buoyage from the sea in the south, inwards to the bay.
    { id: 'vestersund', name: 'Vestersund', width: 70, depth: 8, markSpacing: 150, points: [[-330, 960], [-330, 740], [-385, 560], [-345, 360], [-300, 200]] },
    { id: 'oestersund', name: 'Østersund', width: 70, depth: 8, markSpacing: 170, points: [[330, 960], [330, 200]] },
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
