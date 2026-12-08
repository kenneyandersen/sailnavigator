// Game settings. Boats are described as data, so a new boat only needs new numbers and a simple shape.

export const WORLD = {
  seed: 20261207,   // fixed seed: everyone gets the same map
  size: 2400,       // m, side length of the map
  resolution: 257,  // grid points per side (about 9.4 m between points)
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
  },
};
