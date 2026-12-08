// Game settings. Boats are described as data, so a new boat only needs new numbers and a simple shape.

export const WORLD = {
  seed: 20261207,   // fixed seed: everyone gets the same map
  // The map is a rectangle of 9.375 m grid cells (the grid of the first 2400 m map, so the archipelago
  // in the middle is unchanged). x = east, z = south, metres.
  cell: 9.375,
  bounds: { minX: -1350, maxX: 1350, minZ: -1350, maxZ: 2100 },
  // The archipelago fills the middle 2400 m; outside it there is open sea, and to the south
  // (from z = southCoast.from) a new coast rises on the far side of the traffic separation scheme.
  coreHalf: 1200,
  southCoast: { from: 1640, to: 1790 },
};

export const BOATS = {
  motorboat: {
    id: 'motorboat',
    length: 8,         // m
    beam: 2.8,         // m
    draft: 1.0,        // m, dybgang
    maxSpeedKn: 16,    // knots ahead at full throttle
    reverseMaxKn: 4,   // knots astern at full reverse
    accelKn: 1.5,      // knots per second
    turnRate: 24,      // degrees per second at full rudder and speed
    windage: 0.035,    // sideways speed through the water per unit of wind across the boat (afdrift)
    airDraft: 3.5,     // m above the water (for bridges)
  },
  sailboat: {
    id: 'sailboat',
    kind: 'sail',
    length: 10,
    beam: 3.3,
    draft: 1.6,
    airDraft: 14.5,    // m above the water: the mast
    maxSpeedKn: 6,     // under motor
    reverseMaxKn: 3,   // under motor
    accelKn: 0.6,
    turnRate: 24,
    fullRudderKn: 2.5, // the rudder has full effect from this speed (a sailboat's rudder bites early)
    windage: 0.03,     // afdrift under motor (sails down)
    sailWindage: 0.05, // extra afdrift with full sail
    noGo: 40,          // degrees: cannot sail closer to the wind than this (vindøjet)
    // Polar: boat speed in knots by true wind angle (degrees off the bow) at polarWindMs.
    polarWindMs: 6,
    polar: [[0, 0], [35, 0], [40, 4.2], [50, 5.4], [60, 6.0], [75, 6.4], [90, 6.5], [110, 6.6], [120, 6.4], [135, 5.9], [150, 5.2], [165, 4.6], [180, 4.3]],
  },
};
