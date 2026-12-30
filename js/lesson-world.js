// The lesson map: a small, mostly open sea of its own, so the marks can stand in the order they are
// taught, and changes to the main map never break a lesson. Same format as js/world-data.js; the
// texts and steps of the lessons are in js/lessons.js. Coordinates in metres: x = east, z = south.
// Inspect it with: node tools/mapimage.mjs map.png --lesson

export const LESSON_WORLD = {
  seed: 20261230,
  cell: 9.375,
  bounds: { minX: -750, maxX: 750, minZ: -750, maxZ: 900 },
  // Open sea about 9 m deep everywhere, except for the land listed here (round, with a natural coast).
  openSea: { lands: [{ x: 40, z: -900, radius: 640 }, { x: -580, z: -760, radius: 330 }] },
};

export const LESSON_FEATURES = {
  start: { x: 0, z: 490, heading: 0 },
  geo: { lat: 56 + 10 / 60, lon: 11 + 30 / 60 },
  viewpoints: [],

  // Part 1 (rød og grøn): a straight channel from the sea in to a small harbour.
  channels: [
    { id: 'solrenden', name: 'Solrenden', width: 50, depth: 6, markSpacing: 110, points: [[0, 330], [0, 0], [30, -230], [30, -270]] },
    // Part 2 (skillemærker): Vestløbet goes in to Vesthavn and divides three times. The main channel
    // bears off to port, to starboard and to port again; each side channel ends in open water. The
    // pairs are placed by hand (markAt), well clear of the forks, where the skillemærker stand (marks).
    { id: 'vestloebet', name: 'Vestløbet', width: 50, depth: 6, markAt: [30, 140, 350, 425, 615, 690, 885, 960, 1035], points: [[-500, 580], [-500, 400], [-580, 230], [-580, 150], [-500, -20], [-500, -100], [-580, -270], [-580, -430]] },
    { id: 'sideloeb-1', name: 'Søndre Sideløb', width: 50, depth: 6, markAt: [165, 240], points: [[-500, 400], [-420, 230], [-420, 130]] },
    { id: 'sideloeb-2', name: 'Vestre Sideløb', width: 50, depth: 6, markAt: [165, 220], points: [[-580, 150], [-660, -20], [-660, -70]] },
    { id: 'sideloeb-3', name: 'Nordre Sideløb', width: 50, depth: 6, markAt: [165, 235], points: [[-500, -100], [-420, -270], [-420, -350]] },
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
  ],
  // Skillemærker: 'preferredPort' (green with a red band) has the main channel to port of it,
  // 'preferredStarboard' (red with a green band) to starboard.
  marks: [
    { id: 'skillemaerke-1', type: 'preferredPort', name: 'Søndre Flak', x: -500, z: 335, buoyage: 0 },
    { id: 'skillemaerke-2', type: 'preferredStarboard', name: 'Midterflak', x: -580, z: 85, buoyage: 0 },
    { id: 'skillemaerke-3', type: 'preferredPort', name: 'Nordre Flak', x: -500, z: -165, buoyage: 0 },
  ],
  harbours: [
    {
      id: 'vesthavn', name: 'Vesthavn', depth: 3.5, speedKn: 3,
      outline: [[-640, -550], [-520, -550], [-520, -500], [-520, -450], [-558, -450], [-602, -450], [-640, -450], [-640, -500]],
      edges: 'qqmmommq',
    },
    {
      id: 'solhavn', name: 'Solhavn', depth: 3.5, speedKn: 3,
      outline: [[-30, -390], [90, -390], [90, -340], [90, -290], [52, -290], [8, -290], [-30, -290], [-30, -340]],
      edges: 'qqmmommq',
    },
  ],
  towns: [{ name: 'Solhavn', x: 30, z: -480, radius: 140 }, { name: 'Vesthavn', x: -580, z: -630, radius: 110 }],
  landmarks: [{ id: 'solhavn-kirke', type: 'church', name: 'Solhavn Kirke', x: 110, z: -500 }],
};
