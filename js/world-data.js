// Hand-placed features for the default seed (halvautomatik).
// The terrain is generated from the seed; these few lines decide the places that matter for teaching.
// The terrain is adjusted around them (channels dug out, shoals raised) and marks are placed by rules
// in js/marks.js. Coordinates in metres: x = east, z = south. Inspect the map with:
//   node tools/mapimage.mjs map.png         (with features and marks)
//   node tools/mapimage.mjs map.png --raw   (terrain only)
// Only used with the default seed; another ?seed= gives a map without these features.

export const WORLD_FEATURES = {
  start: { x: 20, z: 40, heading: 180 },

  // Channels: points listed in the direction of buoyage (from the sea and in).
  // IALA A: red port marks on the left, green starboard marks on the right of that direction.
  channels: [
    {
      id: 'sydrenden',
      name: 'Sydrenden',
      width: 40,       // m
      depth: 5,        // m, dug out to at least this depth
      markSpacing: 120, // m between pairs of lateral marks
      points: [[90, 870], [65, 730], [100, 650], [115, 560], [90, 490], [75, 440], [70, 380], [10, 300], [0, 200], [10, 110]],
    },
  ],

  // Shoals: raised to the given depth (shallower than the boat's draft) with cardinal marks around.
  shoals: [
    { id: 'kalvegrund', name: 'Kalvegrund', x: -60, z: 345, radius: 60, depth: 0.5, cardinals: ['N', 'E', 'S', 'W'] },
  ],

  // Landmarks (kendetegn). Moved to the nearest dry land if the point is in the water.
  landmarks: [
    { id: 'sydhoved-fyr', type: 'lighthouse', name: 'Sydhoved Fyr', x: 170, z: 740 },
    { id: 'orby-kirke', type: 'church', name: 'Ørby Kirke', x: -150, z: -150 },
    { id: 'vestmolle', type: 'mill', name: 'Vestmølle', x: -700, z: -300 },
    { id: 'teglvaerket', type: 'chimney', name: 'Teglværkets skorsten', x: -90, z: -40 },
  ],
};
