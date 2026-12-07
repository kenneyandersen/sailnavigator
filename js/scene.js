// 3D objects built in code: terrain, water and the boat. No model files.

import * as THREE from 'three';

const C = (hex) => new THREE.Color(hex);

// Colour stops by height (m). Under water the colour shows the depth through the water.
const STOPS = [
  [-30, C(0x0e3558)],
  [-15, C(0x14507a)],
  [-6, C(0x2a7f9e)],
  [-2.5, C(0x5fb7b4)],
  [-0.8, C(0xb9d3a2)],
  [0, C(0xdccf9a)],
  [1.5, C(0xd2c48c)],
  [3, C(0x7ea25a)],
  [12, C(0x55843f)],
  [24, C(0x6d7457)],
  [40, C(0x9a9688)],
];

function colourForHeight(h, out) {
  if (h <= STOPS[0][0]) return out.copy(STOPS[0][1]);
  for (let i = 1; i < STOPS.length; i++) {
    const [h1, c1] = STOPS[i];
    if (h <= h1) {
      const [h0, c0] = STOPS[i - 1];
      return out.copy(c0).lerp(c1, (h - h0) / (h1 - h0));
    }
  }
  return out.copy(STOPS[STOPS.length - 1][1]);
}

export function buildTerrainMesh(terrain) {
  const { resolution: n, cell, half, heights } = terrain;
  const positions = new Float32Array(n * n * 3);
  const colours = new Float32Array(n * n * 3);
  const c = new THREE.Color();
  for (let iz = 0; iz < n; iz++) {
    for (let ix = 0; ix < n; ix++) {
      const i = iz * n + ix;
      const h = heights[i];
      positions[i * 3] = -half + ix * cell;
      positions[i * 3 + 1] = h;
      positions[i * 3 + 2] = -half + iz * cell;
      colourForHeight(h, c);
      colours[i * 3] = c.r;
      colours[i * 3 + 1] = c.g;
      colours[i * 3 + 2] = c.b;
    }
  }
  const index = new Uint32Array((n - 1) * (n - 1) * 6);
  let k = 0;
  for (let iz = 0; iz < n - 1; iz++) {
    for (let ix = 0; ix < n - 1; ix++) {
      const a = iz * n + ix;
      const b = a + 1;
      const d = a + n;
      const e = d + 1;
      index[k++] = a; index[k++] = d; index[k++] = b;
      index[k++] = b; index[k++] = d; index[k++] = e;
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(colours, 3));
  geo.setIndex(new THREE.BufferAttribute(index, 1));
  geo.computeVertexNormals();
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
  return new THREE.Mesh(geo, mat);
}

export function buildWater(size) {
  const group = new THREE.Group();
  // See-through surface so shallow water shows its lighter bottom.
  const surface = new THREE.Mesh(
    new THREE.PlaneGeometry(size * 8, size * 8).rotateX(-Math.PI / 2),
    new THREE.MeshPhongMaterial({
      color: 0x1d6585,
      transparent: true,
      opacity: 0.55,
      shininess: 90,
      specular: 0x557788,
      depthWrite: false,
    }),
  );
  surface.renderOrder = 1;
  // Deep sea floor beyond the map.
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(size * 8, size * 8).rotateX(-Math.PI / 2),
    new THREE.MeshLambertMaterial({ color: 0x0e3558 }),
  );
  floor.position.y = -30.2;
  group.add(floor, surface);
  return group;
}

/** Simple motorboat from a few shapes. Bow points along -z (north at heading 0). */
export function buildBoatModel(spec) {
  const L = spec.length;
  const B = spec.beam;
  const group = new THREE.Group();

  const outline = new THREE.Shape();
  outline.moveTo(0, L / 2);
  outline.quadraticCurveTo(B / 2, L * 0.25, B / 2, -L * 0.1);
  outline.lineTo(B * 0.46, -L / 2);
  outline.lineTo(-B * 0.46, -L / 2);
  outline.lineTo(-B / 2, -L * 0.1);
  outline.quadraticCurveTo(-B / 2, L * 0.25, 0, L / 2);

  const hullGeo = new THREE.ExtrudeGeometry(outline, { depth: 1.3, bevelEnabled: false, curveSegments: 6 });
  hullGeo.rotateX(-Math.PI / 2); // shape +y (bow) becomes -z, extrusion becomes up
  const hull = new THREE.Mesh(hullGeo, new THREE.MeshLambertMaterial({ color: 0xf4f4f0 }));
  hull.position.y = -0.5;

  const stripeGeo = new THREE.ExtrudeGeometry(outline, { depth: 0.18, bevelEnabled: false, curveSegments: 6 });
  stripeGeo.rotateX(-Math.PI / 2);
  stripeGeo.scale(1.01, 1, 1.01);
  const stripe = new THREE.Mesh(stripeGeo, new THREE.MeshLambertMaterial({ color: 0x1d3557 }));
  stripe.position.y = 0.45;

  const cabin = new THREE.Mesh(
    new THREE.BoxGeometry(B * 0.72, 1.1, L * 0.32),
    new THREE.MeshLambertMaterial({ color: 0xe9ecef }),
  );
  cabin.position.set(0, 1.3, L * 0.02);

  const windows = new THREE.Mesh(
    new THREE.BoxGeometry(B * 0.74, 0.38, L * 0.25),
    new THREE.MeshLambertMaterial({ color: 0x22313f }),
  );
  windows.position.set(0, 1.45, L * 0.0);

  group.add(hull, stripe, cabin, windows);
  return group;
}
