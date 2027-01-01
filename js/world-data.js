// Hand-placed features for the default seed (halvautomatik).
// The terrain is generated from the seed; these few lines decide the places that matter for teaching.
// The terrain is adjusted around them (channels dug out, shoals raised) and marks are placed by rules
// in js/marks.js. Coordinates in metres: x = east, z = south. Inspect the map with:
//   node tools/mapimage.mjs map.png         (with features and marks)
//   node tools/mapimage.mjs map.png --raw   (terrain only)
// Only used with the default seed; another ?seed= gives a map without these features.

export const WORLD_FEATURES = {
  start: { x: 20, z: 40, heading: 180 },

  // Where the (made-up) area lies: the middle of the map (x = 0, z = 0) is at this position, in the Kattegat.
  geo: { lat: 56 + 10 / 60, lon: 11 + 30 / 60 },

  // "Gå til": places to jump to for looking at a particular thing. label = text key in js/i18n.js.
  viewpoints: [
    { id: 'start', label: 'goto.start', x: 20, z: 40, heading: 180 },
    { id: 'kalvegrund', label: 'goto.kalvegrund', x: -60, z: 235, heading: 180 },
    { id: 'sydrenden', label: 'goto.sydrenden', x: 95, z: 920, heading: 350 },
    { id: 'nordlobet', label: 'goto.nordlobet', x: 33, z: -1, heading: 20.6 },
    { id: 'fyr', label: 'goto.fyr', x: 80, z: 690, heading: 125 },
    { id: 'kabel', label: 'goto.kabel', x: -40, z: 215, heading: 270 },
    { id: 'skyd', label: 'goto.skyd', x: -1120, z: 670, heading: 90 },
    { id: 'ansejling', label: 'goto.ansejling', x: 30, z: 1110, heading: 40 },
    { id: 'broen', label: 'goto.broen', x: 80, z: 560, heading: 350 },
    { id: 'tss', label: 'goto.tss', x: -200, z: 1290, heading: 180 },
    { id: 'sydkysten', label: 'goto.sydkysten', x: 60, z: 1600, heading: 180 },
    { id: 'udlob', label: 'goto.udlob', x: 40, z: 40, heading: 290 },
    { id: 'orbyhavn', label: 'goto.orbyhavn', x: -130, z: 23, heading: 90 },
    { id: 'kanalen', label: 'goto.kanalen', x: 310, z: 190, heading: 0 },
    { id: 'havnbyhavn', label: 'goto.havnbyhavn', x: -451, z: 1680, heading: 180 },
    { id: 'afgrening', label: 'goto.afgrening', x: 95, z: 960, heading: 0 },
    { id: 'vraget', label: 'goto.vraget', x: 330, z: 880, heading: 320 },
  ],

  // Channels: points listed in the direction of buoyage (from the sea and in).
  // Marks: markSize 'large' (default, lit) or 'small' (unlit unless lit: true); litEvery: n lights only
  // every n-th pair (e.g. 5).
  // IALA A: red port marks on the left, green starboard marks on the right of that direction.
  channels: [
    {
      id: 'sydrenden',
      name: 'Sydrenden',
      width: 40,       // m
      depth: 5,        // m, dug out to at least this depth
      markSpacing: 120, // m between pairs of lateral marks
      // Vinkelfyr ahead of the first leg: white over the channel, red to port and green to starboard.
      sectorLight: { leg: 0, name: 'Sydrenden Vinkelfyr', text: 'Iso.WRG.4s', white: 2.5, outer: 15 },
      points: [[90, 870], [65, 730], [100, 650], [115, 560], [90, 490], [75, 440], [70, 380], [10, 300], [0, 200], [10, 110]],
    },
    {
      // A branch off Sydrenden just inside the landfall: east round the south end of the island and north
      // through the sound east of it. Sydrenden is the main channel; the afgreningsmærke (below in marks)
      // stands on the tip between them.
      id: 'ostlobet',
      name: 'Østløbet',
      width: 40,
      depth: 5,
      markSpacing: 150,
      markSize: 'small', // a smaller channel: small buoys without lights (lit: false is the default for small)
      points: [[120, 858], [320, 845], [420, 760], [440, 620], [520, 550], [640, 520]],
    },
    {
      // A narrow dug channel with a bend, marked only by sejladsbåker: one pair ahead for each leg.
      // Points in the direction one sails towards the beacons.
      id: 'nordlobet',
      name: 'Nordløbet',
      width: 24,
      depth: 3,
      bank: 8,         // m, steep sides: off the line it soon gets shallow
      lateralMarks: false,
      leadingBeacons: true,
      beaconsLit: true, // oplyste: the daymarks can be seen at night
      points: [[40, -20], [85, -140], [250, -330]],
    },
  ],

  // Shoals: raised to the given depth (shallower than the boat's draft), optionally with cardinal marks.
  // core: the share of the radius that is flat at that depth (default 0.35).
  shoals: [
    { id: 'kalvegrund', name: 'Kalvegrund', x: -60, z: 345, radius: 60, depth: 0.5, cardinals: ['N', 'E', 'S', 'W'] },
    // A wide flat north of the start basin; Nordløbet is dug through it.
    { id: 'nordflak', name: 'Nordflak', x: 175, z: -245, radius: 110, core: 0.7, depth: 0.6, cardinals: [] },
    { id: 'nordflak-syd', name: 'Nordflak', x: 80, z: -95, radius: 70, core: 0.7, depth: 0.6, cardinals: [] },
    // A single rock with an isolated danger mark (isoleret faremærke) on top.
    { id: 'stenen', name: 'Stenen', x: 220, z: 960, radius: 22, depth: 0.3, cardinals: [], isolated: true },
    // A new wreck (nyt vrag) just under the surface between the island and Østløbet, marked with an
    // emergency wreck marking buoy (vragmærke, blue and yellow) on the side towards the channel.
    { id: 'vraget', name: 'Vraget', x: 285, z: 778, radius: 22, core: 0.4, depth: 0.8, cardinals: [], wreck: { buoy: [272, 800], heading: 60 } },
  ],

  // Single marks placed by hand: safe water (midtfarvandsmærke / anduvningsbøje) and special (specialmærke).
  marks: [
    { id: 'ansejling', type: 'safewater', name: 'Sydrenden ansejling', x: 70, z: 1060 },
    { id: 'udlob', type: 'special', name: 'Kloakudløb', x: -30, z: -20 },
    // Afgreningsmærke (preferred channel mark) where Østløbet leaves Sydrenden. Sydrenden is the main
    // channel and goes on to port of the mark (direction of buoyage 350°), so it is a modified starboard
    // mark: green with a red band ('preferredPort': the preferred channel is to port).
    { id: 'afgrening', type: 'preferredPort', name: 'Afgreningen Sydrenden/Østløbet', x: 125, z: 812, buoyage: 350 },
    // Traffic separation scheme: safe water marks at the entrances, and a west cardinal at the tip of
    // the zone where the east-going lane splits (the bend's marks are a gate in tss below).
    { id: 'tss-vest', type: 'safewater', name: 'TSS Vest ansejling', x: -1215, z: 1230 },
    { id: 'tss-oest', type: 'safewater', name: 'TSS Øst ansejling', x: 1215, z: 1400 },
    { id: 'tss-spids', type: 'cardinal', quadrant: 'W', name: 'TSS Splitten', x: 525, z: 1475 },
  ],

  // Bridges with an opening span (klapbro) over a channel; east–west at z. Clearance in metres.
  bridges: [
    { id: 'sundbroen', name: 'Sundbroen', x1: 5, x2: 115, z: 440, openFrom: 50, openTo: 100, clearance: 4 },
  ],

  // Traffic separation scheme (trafiksepareringssystem) out at sea, with traffic keeping to the right:
  // west-going in the northern lane, east-going in the southern lane (regel 10). It bends at x = -450,
  // and from x = 250 the east-going lane splits in two around a separation zone (like at Helsingør):
  // one branch straight on, one to the south-east. The west-going lane is one lane all the way.
  // Each lane: its centre line in the direction of traffic and its width. zones: separation zones.
  // Lateral marks stand in gates across the scheme, abreast of each other, on the starboard side of
  // each lane's traffic (and the port side too with markPort); the direction of buoyage
  // (afmærkningsretning) is buoyage degrees true, so red to the north of a lane and green to the south.
  tss: [
    {
      id: 'tss-syd', name: 'Trafiksepareringen', buoyage: 90,
      // Gates (porte) across the scheme at these x: red and green abreast, safe water in the middle if named.
      gates: [{ x: -1000 }, { x: -450, safewater: 'TSS Knækket' }, { x: -50 }, { x: 400 }, { x: 750 }, { x: 1100 }],
      lanes: [
        { points: [[1150, 1355], [-450, 1355], [-1150, 1185]], width: 50 },
        { points: [[-1150, 1275], [-450, 1445], [1150, 1445]], width: 50 },
        { points: [[250, 1445], [1150, 1610]], width: 50, markPort: true },
      ],
      zones: [
        [[-1150, 1210], [-450, 1380], [1150, 1380], [1150, 1420], [-450, 1420], [-1150, 1250]],
        [[540, 1470], [1150, 1470], [1150, 1585]],
      ],
    },
  ],

  // Harbours and canals (js/harbour.js; kind 'canal' only changes the texts): outline = the harbour's water as a ring of points; edges = one letter per
  // edge from point i to i+1: q = kaj (quay, on land), m = mole (breakwater, in the water), o = the
  // entrance. Walls are 13 m wide outside the ring. The basin is dug to `depth`; speedKn is the limit.
  harbours: [
    {
      // On the west shore of the start basin, entrance facing east.
      id: 'orby-havn', name: 'Ørby Havn', depth: 3, speedKn: 3,
      outline: [[-165, -2], [-90, -2], [-90, -12], [-55, -12], [-55, 12], [-55, 30], [-55, 58], [-90, 58], [-90, 48], [-165, 48]],
      edges: 'qqmmommqqq',
    },
    {
      // On the north coast at Havnby, across the traffic separation scheme; entrance facing north.
      id: 'havnby-havn', name: 'Havnby Havn', depth: 3.5, speedKn: 3,
      outline: [[-500, 1815], [-500, 1758], [-462, 1758], [-440, 1758], [-440, 1785], [-440, 1815]],
      edges: 'qmomqq',
    },
    {
      // A canal dug north–south through the island north-east of the start basin: a short cut from
      // the start area out to the north. Quays along both banks, moles out into the water at each end.
      id: 'tvaerkanalen', name: 'Tværkanalen', kind: 'canal', depth: 4, speedKn: 5,
      outline: [[295, -150], [325, -150], [325, -125], [325, 105], [325, 125], [295, 125], [295, 105], [295, -125]],
      edges: 'omqmomqm',
    },
  ],

  // Cables on the bottom (kabelbåker on each shore, in line with the cable). No anchoring within 200 m.
  cables: [
    { id: 'sundkablet', name: 'Sundkablet', points: [[-125, 245], [130, 245]], lit: false },
  ],

  // Areas. type 'firing' = skydeområde: entering gives a warning. Each boundary gets a pair of båker
  // on land; 'from' is out at sea, 'to' towards the coast. side as seen from the sea.
  areas: [
    {
      id: 'skydeomraade-vest',
      name: 'Skydeområde Vest',
      type: 'firing',
      beaconsLit: false,
      polygon: [[-1190, 520], [-945, 520], [-930, 820], [-1190, 820]],
      boundaries: [
        { from: [-1150, 520], to: [-900, 520], side: 'left' },
        { from: [-1150, 820], to: [-900, 820], side: 'right' },
      ],
    },
  ],

  // Traffic: vessels that follow their route round and round. Points as the vessel sails them.
  // Nordstjernen keeps to the starboard side of Sydrenden in both directions (regel 9).
  traffic: [
    {
      id: 'nordstjernen', name: 'Nordstjernen', type: 'coaster', speedKn: 7,
      points: [[118, 1099], [98, 869], [73, 730], [108, 652], [123, 560], [98, 487], [83, 439], [77, 377], [17, 297], [8, 200], [18, 111],
        [28, 41], [60, 10], [85, 45], [55, 95], [2, 109], [-8, 200], [3, 303], [63, 383], [67, 441], [82, 493], [107, 560], [92, 648],
        [57, 730], [82, 871], [102, 1101], [115, 1250], [118, 1520], [80, 1565], [42, 1520], [48, 1250]], // crosses the TSS at right angles
      // It waits at [115, 1250] and [42, 1520] until the whole crossing is clear of lane traffic (regel 10).
      crossings: [[26, 27], [29, 30]],
    },
    { id: 'maagen', name: 'Mågen', type: 'motorboat', speedKn: 9, points: [[-100, 160], [30, 250], [0, 400], [-150, 440], [-170, 330], [-100, 285], [-100, 200]] },
    { id: 'svanen', name: 'Svanen', type: 'sailboat', speedKn: 4, points: [[0, 0], [120, 20], [130, 90], [10, 95]] },
    // Through traffic in the traffic separation scheme: east in the southern lane, west in the northern.
    // They turn round outside the map, so they come and go. Skagen uses the south-east branch.
    {
      id: 'atlas', name: 'Atlas', type: 'coaster', speedKn: 9, tss: true,
      points: [[-1150, 1275], [-450, 1445], [1150, 1445], [1420, 1480], [1600, 1400], [1420, 1330],
        [1150, 1355], [-450, 1355], [-1150, 1185], [-1420, 1120], [-1620, 1200], [-1560, 1310], [-1360, 1325]],
    },
    {
      // A big coaster (88 m)
      id: 'vega', name: 'Vega', type: 'coaster', size: { length: 88, beam: 13.5, draft: 5.5, airDraft: 22 }, speedKn: 9, tss: true,
      points: [[1150, 1355], [-450, 1355], [-1150, 1185], [-1440, 1110], [-1700, 1200], [-1640, 1320], [-1380, 1330],
        [-1150, 1275], [-450, 1445], [1150, 1445], [1460, 1500], [1720, 1400], [1460, 1315]],
    },
    {
      id: 'nordkap', name: 'Nordkap', type: 'cargo', speedKn: 9, tss: true,
      points: [[-450, 1445], [1150, 1445], [1500, 1520], [1800, 1400], [1500, 1300], [1150, 1355], [-450, 1355],
        [-1150, 1185], [-1480, 1100], [-1780, 1210], [-1700, 1330], [-1400, 1335], [-1150, 1275]],
    },
    {
      id: 'skagen', name: 'Skagen', type: 'cargo', speedKn: 9, tss: true,
      points: [[300, 1355], [-450, 1355], [-1150, 1185], [-1420, 1120], [-1620, 1200], [-1560, 1310], [-1360, 1325],
        [-1150, 1275], [-450, 1445], [250, 1445], [1150, 1610], [1450, 1680], [1700, 1500], [1650, 1340], [1420, 1320], [1150, 1355]],
    },
    // Fishing vessels (regel 18 and 26): a trawler trawling slowly to and fro south of the archipelago,
    // north of the traffic separation scheme, and a garnbåd working its nets among the islands west of Kalvegrund.
    {
      id: 'karen', name: 'Karen Marie', type: 'trawler', speedKn: 3,
      points: [[-950, 1135], [-350, 1135], [-300, 1150], [-350, 1165], [-950, 1165], [-1000, 1150]],
    },
    { id: 'lise', name: 'Lise', type: 'netter', speedKn: 2, points: [[-490, 180], [-360, 165], [-340, 250], [-410, 285]] },
    // Tankers (180 m) in the scheme. Their loops outside the map are wide, as they turn slowly.
    {
      id: 'freja', name: 'Freja', type: 'tanker', speedKn: 9, tss: true,
      points: [[450, 1445], [1150, 1445], [1550, 1510], [1850, 1400], [1550, 1290], [1150, 1355], [-450, 1355], [-1150, 1185],
        [-1550, 1090], [-1850, 1230], [-1550, 1360], [-1150, 1275], [-450, 1445]],
    },
    {
      id: 'thyra', name: 'Thyra', type: 'tanker', speedKn: 9, tss: true,
      points: [[-650, 1307], [-1150, 1185], [-1550, 1090], [-1850, 1230], [-1550, 1360], [-1150, 1275], [-450, 1445], [1150, 1445],
        [1550, 1510], [1850, 1400], [1550, 1290], [1150, 1355], [-450, 1355]],
    },
    // The giants: 300 m and 290 m. They need still wider loops, and keep well apart from each other.
    {
      id: 'kronborg', name: 'Kronborg', type: 'container', speedKn: 10, tss: true,
      points: [[-750, 1372], [-450, 1445], [1150, 1445], [1750, 1600], [2200, 1400], [1750, 1200], [1150, 1355], [-450, 1355], [-1150, 1185],
        [-1750, 1000], [-2200, 1230], [-1750, 1420], [-1150, 1275]],
    },
    {
      id: 'aurora', name: 'Aurora', type: 'cruise', speedKn: 11, tss: true,
      points: [[2200, 1400], [1750, 1200], [1150, 1355], [-450, 1355], [-1150, 1185], [-1750, 1000], [-2200, 1230], [-1750, 1420], [-1150, 1275], [-450, 1445], [1150, 1445],
        [1750, 1600]],
    },
  ],

  // Towns: houses are placed on gentle land within the radius (js/scenery.js).
  towns: [
    { name: 'Ørby', x: -170, z: -150, radius: 150 },
    { name: 'Teglværket', x: -120, z: -45, radius: 60 },
    { name: 'Havnby', x: -430, z: 1910, radius: 170 },
  ],

  // Landmarks (kendetegn). Moved to the nearest dry land if the point is in the water.
  landmarks: [
    { id: 'sydhoved-fyr', type: 'lighthouse', name: 'Sydhoved Fyr', x: 170, z: 740, light: 'Fl(3)W.15s', range: 10 },
    { id: 'orby-kirke', type: 'church', name: 'Ørby Kirke', x: -150, z: -150 },
    { id: 'vestmolle', type: 'mill', name: 'Vestmølle', x: -700, z: -300 },
    { id: 'teglvaerket', type: 'chimney', name: 'Teglværkets skorsten', x: -90, z: -40 },
    // On the coast across the traffic separation scheme
    { id: 'sydkyst-fyr', type: 'lighthouse', name: 'Sydkyst Fyr', x: 0, z: 1770, light: 'Oc(2)W.8s', range: 14 },
    { id: 'havnby-kirke', type: 'church', name: 'Havnby Kirke', x: -420, z: 1900 },
  ],
};
