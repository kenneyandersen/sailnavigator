// The lesson map: a small, mostly open sea of its own, so the marks can stand in the order they are
// taught, and changes to the main map never break a lesson. Same format as js/world-data.js; the
// texts and steps of the lessons are in js/lessons.js. Coordinates in metres: x = east, z = south.
// Inspect it with: node tools/mapimage.mjs map.png --lesson

export const LESSON_WORLD = {
  seed: 20261230,
  cell: 9.375,
  bounds: { minX: -750, maxX: 750, minZ: -750, maxZ: 900 },
  // Open sea about 9 m deep everywhere, except for the land listed here (round, with a natural coast).
  openSea: { lands: [{ x: 40, z: -900, radius: 640 }] },
};

export const LESSON_FEATURES = {
  start: { x: 0, z: 490, heading: 0 },
  geo: { lat: 56 + 10 / 60, lon: 11 + 30 / 60 },
  viewpoints: [],

  // Part 1 (rød og grøn): a straight channel from the sea in to a small harbour.
  channels: [
    { id: 'solrenden', name: 'Solrenden', width: 50, depth: 6, markSpacing: 110, points: [[0, 330], [0, 0], [30, -230], [30, -270]] },
  ],
  // The flats beside the channel show on the chart why the channel is there. They are deep enough for
  // the motorboat (draft 1 m), so passing a buoy on the wrong side gives a remark, not a grounding.
  shoals: [
    { id: 'vestflak', name: 'Vestflak', x: -140, z: 60, radius: 150, core: 0.6, depth: 1.8 },
    { id: 'vestflak-nord', name: 'Vestflak', x: -130, z: -120, radius: 130, core: 0.6, depth: 1.8 },
    { id: 'oestflak', name: 'Østflak', x: 145, z: 90, radius: 150, core: 0.6, depth: 1.8 },
    { id: 'oestflak-nord', name: 'Østflak', x: 165, z: -100, radius: 135, core: 0.6, depth: 1.8 },
  ],
  harbours: [
    {
      id: 'solhavn', name: 'Solhavn', depth: 3.5, speedKn: 3,
      outline: [[-30, -390], [90, -390], [90, -340], [90, -290], [52, -290], [8, -290], [-30, -290], [-30, -340]],
      edges: 'qqmmommq',
    },
  ],
  towns: [{ name: 'Solhavn', x: 30, z: -480, radius: 140 }],
  landmarks: [{ id: 'solhavn-kirke', type: 'church', name: 'Solhavn Kirke', x: 110, z: -500 }],
};
