// 3D objects built in code: terrain, water and the boat. No model files.

import * as THREE from 'three';
import { WAVES, VERTEX_WAVES } from './waves.js';

const glslFloats = (a) => `float[](${a.map((v) => v.toFixed(3)).join(', ')})`;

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
  const { nx, nz, cell, minX, minZ, heights } = terrain;
  const positions = new Float32Array(nx * nz * 3);
  const colours = new Float32Array(nx * nz * 3);
  const c = new THREE.Color();
  for (let iz = 0; iz < nz; iz++) {
    for (let ix = 0; ix < nx; ix++) {
      const i = iz * nx + ix;
      const h = heights[i];
      positions[i * 3] = minX + ix * cell;
      positions[i * 3 + 1] = h;
      positions[i * 3 + 2] = minZ + iz * cell;
      // Harbour basins: the grid is pushed deep near the walls; colour them by the real depth.
      colourForHeight(terrain.harbours?.length ? terrain.heightAt(minX + ix * cell, minZ + iz * cell) : h, c);
      colours[i * 3] = c.r;
      colours[i * 3 + 1] = c.g;
      colours[i * 3 + 2] = c.b;
    }
  }
  const index = new Uint32Array((nx - 1) * (nz - 1) * 6);
  let k = 0;
  for (let iz = 0; iz < nz - 1; iz++) {
    for (let ix = 0; ix < nx - 1; ix++) {
      const a = iz * nx + ix;
      const b = a + 1;
      const d = a + nx;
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
/**
 * Water. The surface is see-through (the bottom shows in shallow water) and moves in six Gerstner
 * waves travelling with the wind, computed on the graphics card from the world position, so they
 * cost nothing to store. waves.uniforms: uTime, uAmp (wave height in metres), uDir (direction the
 * waves travel, x/z), uFoam (0..1 white caps). The surface follows the camera in steps of
 * surface.userData.snap metres, so the grid points stay at the same places in the world and the
 * waves do not shimmer.
 *
 * Near the camera a fine grid (2.5 m) carries the long waves up and down; farther out the water is
 * flat. The light and colour of every pixel come from all six waves at that point, so the waves look
 * the same however coarse the grid is, and short waves fade out with distance so they do not glitter.
 *
 * The sky mirrors in the water (Fresnel): looking down you see into the water, at a low angle the water
 * reflects the sky (uHorizon, uZenith: the sky dome's colours). A depth map of the chart, made in the
 * browser from terrain.heightAt, gives lighter water over shallows and surf along the shore.
 */
/**
 * The depth of the water as a texture over the map (DEPTH_CELL metres per pixel), stored as
 * sqrt(depth / DEPTH_MAX) so the shallows, where the surf is, get the finest steps. Land is 0.
 */
const DEPTH_CELL = 4;
const DEPTH_MAX = 12;
function buildDepthMap(terrain) {
  const w = Math.ceil(terrain.width / DEPTH_CELL) + 1;
  const h = Math.ceil(terrain.height / DEPTH_CELL) + 1;
  const data = new Uint8Array(w * h * 4);
  for (let iz = 0; iz < h; iz++) {
    for (let ix = 0; ix < w; ix++) {
      const d = -terrain.heightAt(terrain.minX + ix * DEPTH_CELL, terrain.minZ + iz * DEPTH_CELL);
      const i = (iz * w + ix) * 4;
      data[i] = Math.round(Math.sqrt(Math.min(1, Math.max(0, d) / DEPTH_MAX)) * 255);
      data[i + 3] = 255;
    }
  }
  const tex = new THREE.DataTexture(data, w, h, THREE.RGBAFormat);
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  // Texel centres sit on the sample points.
  const box = new THREE.Vector4(terrain.minX - DEPTH_CELL / 2, terrain.minZ - DEPTH_CELL / 2, 1 / (w * DEPTH_CELL), 1 / (h * DEPTH_CELL));
  return { tex, box };
}

const WAVE_GLSL = `
  uniform float uTime;
  uniform float uAmp;
  uniform vec2 uDir;
  uniform float uFoam;
  uniform vec3 uHorizon;
  uniform vec3 uZenith;
  uniform sampler2D uDepthMap;
  uniform vec4 uDepthBox; // minX, minZ, 1/width, 1/height of the depth map
  varying vec2 vPlane;
  // Wave i: direction spread a little around the wind, length in metres, relative height.
  // From js/waves.js, so the boats ride on exactly the waves that are drawn.
  const float W_ANG[6] = ${glslFloats(WAVES.ang)};
  const float W_LEN[6] = ${glslFloats(WAVES.len)};
  const float W_AMP[6] = ${glslFloats(WAVES.amp)};
  const float W_Q = ${WAVES.q.toFixed(3)};
  vec2 waveDir(int i) {
    float c = cos(W_ANG[i]);
    float s = sin(W_ANG[i]);
    return normalize(vec2(uDir.x * c - uDir.y * s, uDir.x * s + uDir.y * c));
  }
  float wavePhase(int i, vec2 p) {
    float k = 6.2831853 / W_LEN[i];
    return k * dot(waveDir(i), p) - sqrt(9.81 * k) * uTime + float(i) * 1.7;
  }
`;

export function buildWater(size, terrain = null) {
  const group = new THREE.Group();
  const depth = terrain ? buildDepthMap(terrain) : null;
  const uniforms = {
    uTime: { value: 0 }, uAmp: { value: 0.12 }, uDir: { value: new THREE.Vector2(1, 0) }, uFoam: { value: 0 },
    uHorizon: { value: new THREE.Color(0xaccde8) }, uZenith: { value: new THREE.Color(0x3f7fc6) },
    uDepthMap: { value: depth?.tex || null }, uDepthBox: { value: depth?.box || new THREE.Vector4(0, 0, 0, 0) },
  };
  const NEAR = 240; // half side of the fine grid, m
  const CELL = 2.5;
  const makeMaterial = (moving) => {
    const material = new THREE.MeshPhongMaterial({
      color: 0x1b6286,
      transparent: true,
      opacity: 0.55,
      shininess: 90,
      specular: 0x6f8a99,
      depthWrite: false,
    });
    material.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, uniforms);
      // Vertex: only the four longest waves move the grid (the short ones are too short for it).
      const vertex = moving ? `
        vec3 wp = (modelMatrix * vec4(position, 1.0)).xyz;
        vPlane = wp.xz;
        float edge = 1.0 - smoothstep(170.0, 235.0, max(abs(position.x), abs(position.z)));
        vec3 disp = vec3(0.0);
        for (int i = 0; i < ${VERTEX_WAVES}; i++) {
          vec2 d = waveDir(i);
          float ph = wavePhase(i, wp.xz);
          float A = uAmp * W_AMP[i] * edge;
          disp += vec3(W_Q * A * d.x * cos(ph), A * sin(ph), W_Q * A * d.y * cos(ph));
        }
        vec3 transformed = vec3(position) + disp;` : `
        vPlane = (modelMatrix * vec4(position, 1.0)).xz;
        vec3 transformed = vec3(position);`;
      shader.vertexShader = WAVE_GLSL + shader.vertexShader.replace('#include <begin_vertex>', vertex);
      shader.fragmentShader = WAVE_GLSL + shader.fragmentShader
        // Height and slope of all six waves at this pixel; short waves fade out with distance.
        .replace('#include <color_fragment>', `#include <color_fragment>
          float dist = length(vPlane - cameraPosition.xz);
          float far = 1.0 - smoothstep(350.0, 1400.0, dist);
          float h = 0.0;
          vec3 nW = vec3(0.0, 1.0, 0.0);
          for (int i = 0; i < 6; i++) {
            float aa = 1.0 - smoothstep(W_LEN[i] * 6.0, W_LEN[i] * 22.0, dist);
            float A = uAmp * W_AMP[i] * aa * far;
            vec2 d = waveDir(i);
            float ph = wavePhase(i, vPlane);
            float k = 6.2831853 / W_LEN[i];
            h += A * sin(ph);
            nW.x -= d.x * k * A * cos(ph);
            nW.z -= d.y * k * A * cos(ph);
            nW.y -= W_Q * k * A * sin(ph);
          }
          float H = h / max(uAmp, 0.001);
          // Darker troughs, lighter crests, white caps in a fresh breeze.
          float crest = smoothstep(-0.2, 1.6, H);
          diffuseColor.rgb = mix(diffuseColor.rgb * 0.8, diffuseColor.rgb * 1.3 + vec3(0.02, 0.05, 0.05), crest);
          // Depth from the chart (deep where there is no map). Lighter, greener water over shallows.
          float wd = ${DEPTH_MAX.toFixed(1)};
          if (uDepthBox.z > 0.0) {
            vec2 duv = (vPlane - uDepthBox.xy) * uDepthBox.zw;
            if (duv.x > 0.0 && duv.x < 1.0 && duv.y > 0.0 && duv.y < 1.0) {
              float ds = texture2D(uDepthMap, duv).r;
              wd = ds * ds * ${DEPTH_MAX.toFixed(1)};
            }
          }
          float shallow = 1.0 - smoothstep(0.5, 5.0, wd);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.16, 0.52, 0.52), shallow * 0.45);
          // Surf: foam bands that roll in towards the shore, wider and whiter in more wind.
          float reach = 0.9 + uAmp * 4.0;
          float shore = 1.0 - smoothstep(0.0, reach, wd);
          float wob = sin(vPlane.x * 0.13 + uTime * 0.2) * 1.6 + sin(vPlane.y * 0.11 - uTime * 0.17) * 1.6;
          float bands = 0.5 + 0.5 * sin(wd / reach * 12.0 + uTime * 1.4 + wob);
          bands = mix(smoothstep(0.55, 0.9, bands), 0.45, smoothstep(150.0, 600.0, dist));
          float surf = shore * (0.45 + 0.55 * bands) * smoothstep(0.0, 0.04, wd) * min(1.0, 0.45 + uAmp * 2.0);
          float foam = max(surf, uFoam * far * smoothstep(1.3, 1.9, H + 0.2 * sin(vPlane.x * 0.7 + vPlane.y * 0.5)));
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.93, 0.96, 0.97), foam);
          diffuseColor.a = mix(diffuseColor.a, 0.95, foam);`)
        // The surface normal from the waves, with faint slow ripples close by.
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
          float rs = (0.015 + uAmp * 0.04) * (1.0 - smoothstep(15.0, 90.0, dist));
          vec2 rp = vPlane;
          nW.x += rs * (sin(rp.x * 0.9 + rp.y * 0.4 - uTime * 1.6) + 0.6 * sin(rp.x * 1.7 - rp.y * 1.1 - uTime * 2.3));
          nW.z += rs * (sin(rp.y * 0.8 - rp.x * 0.5 - uTime * 1.4) + 0.6 * sin(rp.y * 1.9 + rp.x * 0.9 - uTime * 2.1));
          normal = normalize((viewMatrix * vec4(normalize(nW), 0.0)).xyz);`)
        // The sky mirrored in the water, more the lower the angle (Schlick's Fresnel term). Foam does
        // not mirror. Where it mirrors, the water is not see-through either.
        .replace('#include <opaque_fragment>', `
          vec3 V = normalize(vViewPosition);
          vec3 Rw = (vec4(reflect(-V, normal), 0.0) * viewMatrix).xyz;
          vec3 skyCol = mix(uHorizon, uZenith, smoothstep(0.02, 0.55, Rw.y));
          float F = 0.02 + 0.98 * pow(1.0 - max(dot(normal, V), 0.0), 5.0);
          F *= 1.0 - foam;
          outgoingLight = mix(outgoingLight, skyCol, F * 0.85);
          diffuseColor.a = mix(diffuseColor.a, 1.0, F);
          #include <opaque_fragment>`);
    };
    return material;
  };

  // Fine grid near the camera, and a flat frame around it out to the horizon (no overlap).
  const segs = Math.round((NEAR * 2) / CELL);
  const near = new THREE.Mesh(new THREE.PlaneGeometry(NEAR * 2, NEAR * 2, segs, segs).rotateX(-Math.PI / 2), makeMaterial(true));
  const R = size * 3;
  const framePos = [];
  const frameIdx = [];
  for (const [x, z] of [[-R, -R], [R, -R], [R, R], [-R, R], [-NEAR, -NEAR], [NEAR, -NEAR], [NEAR, NEAR], [-NEAR, NEAR]]) framePos.push(x, 0, z);
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    frameIdx.push(i, 4 + i, j, j, 4 + i, 4 + j);
  }
  const frameGeo = new THREE.BufferGeometry();
  frameGeo.setAttribute('position', new THREE.Float32BufferAttribute(framePos, 3));
  frameGeo.setAttribute('normal', new THREE.Float32BufferAttribute(framePos.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  frameGeo.setIndex(frameIdx);
  const frame = new THREE.Mesh(frameGeo, makeMaterial(false));
  frame.material.side = THREE.DoubleSide;
  const surface = new THREE.Group();
  for (const m of [near, frame]) {
    m.frustumCulled = false;
    m.renderOrder = 1;
    surface.add(m);
  }
  surface.userData.snap = CELL;
  group.userData.surface = surface;
  group.userData.waves = { uniforms };
  // Deep sea floor beyond the map.
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(size * 8, size * 8).rotateX(-Math.PI / 2),
    new THREE.MeshLambertMaterial({ color: 0x0e3558 }),
  );
  floor.position.y = -30.2;
  group.add(floor, surface);
  return group;
}

/**
 * Rain: short falling streaks in a box round the camera, drifting with the wind. update(dt, camera
 * position, intensity 0..1, wind towards x/z in m/s) moves them; more streaks show the harder it rains.
 */
export function buildRain() {
  const COUNT = 2400;
  const BOX = 70; // m, side of the box round the camera
  const HEIGHT = 36;
  const pos = new Float32Array(COUNT * 6);
  const drops = [];
  for (let i = 0; i < COUNT; i++) drops.push({ x: (Math.random() - 0.5) * BOX, y: Math.random() * HEIGHT, z: (Math.random() - 0.5) * BOX });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.LineBasicMaterial({ color: 0xc4cfd8, transparent: true, opacity: 0.45, depthWrite: false, fog: false });
  const rain = new THREE.LineSegments(geo, mat);
  rain.frustumCulled = false;
  rain.visible = false;
  rain.userData.update = (dt, cam, intensity, wx, wz) => {
    rain.visible = intensity > 0.02;
    if (!rain.visible) return;
    const n = Math.floor(COUNT * Math.min(1, intensity));
    const fall = 9;
    const len = 0.9;
    for (let i = 0; i < n; i++) {
      const d = drops[i];
      d.y -= fall * dt;
      d.x += wx * 0.6 * dt;
      d.z += wz * 0.6 * dt;
      if (d.y < -1) d.y += HEIGHT;
      // Keep each drop in the box round the camera.
      let x = d.x - cam.x;
      let z = d.z - cam.z;
      x = ((x + BOX / 2) % BOX + BOX) % BOX - BOX / 2;
      z = ((z + BOX / 2) % BOX + BOX) % BOX - BOX / 2;
      d.x = cam.x + x;
      d.z = cam.z + z;
      const y = cam.y - 8 + d.y;
      const k = i * 6;
      pos[k] = d.x; pos[k + 1] = y; pos[k + 2] = d.z;
      pos[k + 3] = d.x - (wx * 0.6 * len) / fall; pos[k + 4] = y + len; pos[k + 5] = d.z - (wz * 0.6 * len) / fall;
    }
    geo.setDrawRange(0, n * 2);
    geo.attributes.position.needsUpdate = true;
    mat.opacity = 0.3 + 0.25 * intensity;
  };
  return rain;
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

  // Mast with a pennant (vimpel); the pennant group is turned each frame to stream with the wind.
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 1.6, 6), new THREE.MeshLambertMaterial({ color: 0x333333 }));
  mast.position.set(0, 2.6, L * 0.02);
  const pennantShape = new THREE.Shape();
  pennantShape.moveTo(0, 0);
  pennantShape.lineTo(0, 0.35);
  pennantShape.lineTo(1.2, 0.17);
  pennantShape.closePath();
  const pennant = new THREE.Mesh(
    new THREE.ShapeGeometry(pennantShape),
    new THREE.MeshLambertMaterial({ color: 0xc1121f, side: THREE.DoubleSide }),
  );
  pennant.rotation.y = -Math.PI / 2; // shape +x points along +z (streams aft at rest)
  const pennantHolder = new THREE.Group();
  pennantHolder.position.set(0, 3.0, L * 0.02);
  pennantHolder.add(pennant);
  pennantHolder.visible = false;
  group.add(hull, stripe, cabin, windows, mast, pennantHolder);
  group.userData.pennant = pennantHolder;
  return group;
}

// ---------- Marks (afmærkning, IALA A) ----------

const MAT = {};
function mat(hex) {
  if (!MAT[hex]) MAT[hex] = new THREE.MeshLambertMaterial({ color: hex });
  return MAT[hex];
}
const YELLOW = 0xf2c200;
const BLACK = 0x171717;
const RED = 0xc8102e;
const GREEN = 0x0b8a3a;
const WHITE = 0xf2f2ee;
const BLUE = 0x1f4fbf;
export const MARK_SCALE = 1.3;
export const MARK_SCALE_SMALL = 0.75;

function cone(colour, tipUp, y) {
  const m = new THREE.Mesh(new THREE.ConeGeometry(0.45, 0.6, 12), mat(colour));
  if (!tipUp) m.rotation.x = Math.PI;
  m.position.y = y;
  return m;
}

/** Topmark on a short pole above height h. */
function topmark(mark, h) {
  const g = new THREE.Group();
  // The pole ends inside the topmark, so it never sticks out above it.
  const length = { wreck: 1, special: 1.4 }[mark.kind] ?? 1.6;
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, length, 6), mat(BLACK));
  pole.position.y = h + length / 2;
  g.add(pole);
  const a = h + 0.75; // lower cone centre
  const b = h + 1.45; // upper cone centre
  if (mark.kind === 'cardinal') {
    const q = mark.quadrant;
    if (q === 'N') g.add(cone(BLACK, true, a), cone(BLACK, true, b));
    if (q === 'S') g.add(cone(BLACK, false, a), cone(BLACK, false, b));
    if (q === 'E') g.add(cone(BLACK, false, h + 0.85), cone(BLACK, true, h + 1.45)); // base to base
    if (q === 'W') g.add(cone(BLACK, true, h + 0.85), cone(BLACK, false, h + 1.45)); // point to point
  } else if (mark.kind === 'isolated') {
    // Two black balls
    for (const y of [h + 0.8, h + 1.55]) {
      const ball = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 8), mat(BLACK));
      ball.position.y = y;
      g.add(ball);
    }
  } else if (mark.kind === 'safewater') {
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.4, 12, 8), mat(RED));
    ball.position.y = h + 1.35;
    g.add(ball);
  } else if (mark.kind === 'wreck') {
    // A yellow upright cross (+), seen from all sides
    for (const ry of [0, Math.PI / 2]) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.9, 0.12), mat(YELLOW));
      bar.position.y = h + 1.4;
      const cross = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.12, 0.12), mat(YELLOW));
      cross.rotation.y = ry;
      cross.position.y = h + 1.45;
      g.add(bar, cross);
    }
  } else if (mark.kind === 'special') {
    // A yellow X, seen from all sides (two crossed X's)
    for (const ry of [0, Math.PI / 2]) {
      for (const rz of [Math.PI / 4, -Math.PI / 4]) {
        const bar = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.9, 0.12), mat(YELLOW));
        bar.rotation.set(0, ry, rz);
        bar.position.y = h + 1.4;
        g.add(bar);
      }
    }
  } else if (mark.type === 'port' || mark.type === 'preferredStarboard') {
    const can = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.7, 12), mat(RED));
    can.position.y = h + 1.4;
    g.add(can);
  } else {
    g.add(cone(GREEN, true, h + 1.4));
  }
  return g;
}

/** A buoy built from a few shapes. Origin at the waterline. */
export function buildMarkModel(mark) {
  const g = new THREE.Group();
  // A bit larger than life so marks can be seen at a distance; small buoys (small channels) are smaller.
  const S = mark.size === 'small' ? MARK_SCALE_SMALL : MARK_SCALE;
  let top;
  if (mark.kind === 'cardinal') {
    const bands = {
      N: [BLACK, YELLOW],
      S: [YELLOW, BLACK],
      E: [BLACK, YELLOW, BLACK],
      W: [YELLOW, BLACK, YELLOW],
    }[mark.quadrant];
    const H = 4.2;
    const bh = H / bands.length;
    bands.forEach((colour, i) => {
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.6, bh, 14), mat(colour));
      band.position.y = H - bh * (i + 0.5);
      g.add(band);
    });
    const float = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 0.9, 16), mat(bands[bands.length - 1]));
    float.position.y = -0.2;
    g.add(float);
    top = H;
  } else if (mark.kind === 'isolated') {
    // Black with a broad red band
    const H = 4.2;
    [BLACK, RED, BLACK].forEach((colour, i) => {
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.6, H / 3, 14), mat(colour));
      band.position.y = H - (H / 3) * (i + 0.5);
      g.add(band);
    });
    const float = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 0.9, 16), mat(BLACK));
    float.position.y = -0.2;
    g.add(float);
    top = H;
  } else if (mark.kind === 'safewater') {
    // Red and white vertical stripes
    const H = 3.6;
    const segs = 8;
    for (let i = 0; i < segs; i++) {
      const piece = new THREE.Mesh(
        new THREE.CylinderGeometry(0.6, 0.75, H, 4, 1, false, (i / segs) * Math.PI * 2, (Math.PI * 2) / segs),
        mat(i % 2 ? WHITE : RED),
      );
      piece.position.y = H / 2;
      g.add(piece);
    }
    const float = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 0.9, 16), mat(RED));
    float.position.y = -0.2;
    g.add(float);
    top = H;
  } else if (mark.kind === 'wreck') {
    // Blue and yellow vertical stripes, as many of each
    const H = 3.6;
    const segs = 8;
    for (let i = 0; i < segs; i++) {
      const piece = new THREE.Mesh(
        new THREE.CylinderGeometry(0.6, 0.75, H, 4, 1, false, (i / segs) * Math.PI * 2, (Math.PI * 2) / segs),
        mat(i % 2 ? YELLOW : BLUE),
      );
      piece.position.y = H / 2;
      g.add(piece);
    }
    const float = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 0.9, 16), mat(BLUE));
    float.position.y = -0.2;
    g.add(float);
    top = H;
  } else if (mark.kind === 'special') {
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.85, 2.6, 16), mat(YELLOW));
    body.position.y = 1.3;
    const float = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 0.8, 16), mat(YELLOW));
    float.position.y = -0.2;
    g.add(body, float);
    top = 2.6;
  } else if (mark.kind === 'preferred') {
    // Afgreningsmærke: the shape and colour of a lateral mark with one broad band of the other colour.
    const can = mark.type === 'preferredStarboard'; // red can with a green band; else green cone, red band
    const [base, band] = can ? [RED, GREEN] : [GREEN, RED];
    const H = can ? 2.4 : 2.8;
    const r0 = can ? 0.8 : 0.95; // radius at the bottom and the top
    const r1 = can ? 0.8 : 0.3;
    const cuts = [0, 0.36, 0.68, 1];
    for (let i = 0; i < 3; i++) {
      const a = cuts[i];
      const b = cuts[i + 1];
      const piece = new THREE.Mesh(new THREE.CylinderGeometry(r0 + (r1 - r0) * b, r0 + (r1 - r0) * a, H * (b - a), 16), mat(i === 1 ? band : base));
      piece.position.y = H * (a + b) / 2;
      g.add(piece);
    }
    const float = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 0.8, 16), mat(base));
    float.position.y = -0.2;
    g.add(float);
    top = H;
  } else if (mark.type === 'port') {
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.8, 2.4, 16), mat(RED));
    body.position.y = 1.2;
    const float = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 0.8, 16), mat(RED));
    float.position.y = -0.2;
    g.add(body, float);
    top = 2.4;
  } else {
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.95, 2.8, 16), mat(GREEN));
    body.position.y = 1.4;
    const float = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 0.8, 16), mat(GREEN));
    float.position.y = -0.2;
    g.add(body, float);
    top = 2.8;
  }
  g.add(topmark(mark, top));
  g.scale.setScalar(S);
  return g;
}

/**
 * A sunken ship on the bottom, listing, with its mast sticking up out of the water. Origin at the
 * water surface above the wreck; heading in degrees.
 */
export function buildWreckModel(heading = 0) {
  const g = new THREE.Group();
  const rust = new THREE.MeshLambertMaterial({ color: 0x4a3b30 });
  const hullShape = new THREE.Mesh(new THREE.BoxGeometry(4, 2.4, 18), rust);
  hullShape.position.y = -2.3;
  hullShape.rotation.z = 0.45; // listing
  const house = new THREE.Mesh(new THREE.BoxGeometry(3, 1.6, 4), rust);
  house.position.set(-0.7, -1.4, 3);
  house.rotation.z = 0.45;
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 6.5, 6), new THREE.MeshLambertMaterial({ color: 0x2b2b2b }));
  mast.position.set(-1.6, -0.2, -2);
  mast.rotation.z = 0.45;
  g.add(hullShape, house, mast);
  g.rotation.y = (-heading * Math.PI) / 180;
  return g;
}

// ---------- Landmarks (kendetegn) ----------

/** Origin at ground level. Returns { group, spin? } where spin is a part that turns (mill sails). */
export function buildLandmarkModel(lm) {
  if (lm.type.startsWith('molelight')) return { group: buildMoleLightModel(lm), spin: null };
  const g = new THREE.Group();
  let spin = null;
  if (lm.type === 'lighthouse') {
    const tower = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 2.1, 14, 14), mat(WHITE));
    tower.position.y = 7;
    const band = new THREE.Mesh(new THREE.CylinderGeometry(1.68, 1.8, 2.6, 14), mat(RED));
    band.position.y = 9;
    const gallery = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.1, 0.3, 14), mat(0x333333));
    gallery.position.y = 14.15;
    const lantern = new THREE.Mesh(
      new THREE.CylinderGeometry(1.1, 1.1, 1.6, 12),
      mat(0xfff3b0), // no glow of its own: at night the light in js/night.js goes on and off
    );
    lantern.position.y = 15.1;
    const cap = new THREE.Mesh(new THREE.ConeGeometry(1.35, 1.2, 12), mat(RED));
    cap.position.y = 16.5;
    g.add(tower, band, gallery, lantern, cap);
  } else if (lm.type === 'church') {
    const nave = new THREE.Mesh(new THREE.BoxGeometry(7, 6, 14), mat(WHITE));
    nave.position.y = 3;
    const roofGeo = new THREE.CylinderGeometry(4.4, 4.4, 14.4, 3).rotateX(-Math.PI / 2);
    const roof = new THREE.Mesh(roofGeo, mat(0xa63d2a));
    roof.position.y = 6 + 2.2;
    const tower = new THREE.Mesh(new THREE.BoxGeometry(5, 15, 5), mat(WHITE));
    tower.position.set(0, 7.5, -9);
    const spire = new THREE.Mesh(new THREE.ConeGeometry(3.8, 4.5, 4).rotateY(Math.PI / 4), mat(0xa63d2a));
    spire.position.set(0, 17.25, -9);
    g.add(nave, roof, tower, spire);
  } else if (lm.type === 'mill') {
    const body = new THREE.Mesh(new THREE.CylinderGeometry(2, 3.2, 10, 8), mat(0xe8e2d0));
    body.position.y = 5;
    const cap = new THREE.Mesh(new THREE.ConeGeometry(2.6, 2.6, 8), mat(0x3b3b3b));
    cap.position.y = 11.3;
    spin = new THREE.Group();
    for (let i = 0; i < 4; i++) {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(1.1, 9, 0.15), mat(0x5a4632));
      arm.position.y = 4.5;
      const holder = new THREE.Group();
      holder.rotation.z = (i * Math.PI) / 2;
      holder.add(arm);
      spin.add(holder);
    }
    spin.position.set(0, 10, 2.6);
    g.add(body, cap, spin);
  } else if (lm.type === 'chimney') {
    const stack = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.7, 28, 12), mat(0x9c4a32));
    stack.position.y = 14;
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(1.06, 1.1, 1.5, 12), mat(WHITE));
    ring.position.y = 26.5;
    const hall = new THREE.Mesh(new THREE.BoxGeometry(12, 5, 8), mat(0xb5654a));
    hall.position.set(7, 2.5, 0);
    g.add(stack, ring, hall);
  }
  return { group: g, spin };
}

// ---------- Båker (leading beacons) ----------

/**
 * A beacon on a pole. Sejladsbåke: front has a triangle pointing up, rear a triangle pointing down.
 * poleHeight in metres; the daymark faces along the line (dir) so it is seen from the channel.
 */
// Daymarks keep their full colour whatever the light (like real high-visibility boards), but fade in fog and
// haze like everything else, so they are not seen through fog or over land hidden in it.
// A båke is either lit (oplyst: the daymark can be seen at night) or unlit (uoplyst: it fades into the
// dark). Unlit daymark materials are collected so the night can dim them.
const DAY = {};
export const UNLIT_DAYMARKS = [];
let buildingLit = true;
function dayMat(hex) {
  const key = `${hex}${buildingLit ? 'L' : 'U'}`;
  if (!DAY[key]) {
    const m = new THREE.MeshBasicMaterial({ color: hex, side: THREE.DoubleSide });
    m.userData.base = new THREE.Color(hex);
    if (!buildingLit) UNLIT_DAYMARKS.push(m);
    DAY[key] = m;
  }
  return DAY[key];
}

function flat(shape, colour, z = 0, depth = 0.12) {
  const m = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 20 }), dayMat(colour));
  m.position.z = z;
  return m;
}

/** Triangle (pointing up or down) of the given side, with its bottom at y = 0. */
function triangle(side, up, inset = 0) {
  const h = (side * Math.sqrt(3)) / 2;
  const shape = new THREE.Shape();
  const a = inset;
  if (up) {
    shape.moveTo(-side / 2 + a * 1.7, a);
    shape.lineTo(side / 2 - a * 1.7, a);
    shape.lineTo(0, h - a * 2);
  } else {
    shape.moveTo(-side / 2 + a * 1.7, h - a);
    shape.lineTo(side / 2 - a * 1.7, h - a);
    shape.lineTo(0, a * 2);
  }
  shape.closePath();
  return shape;
}

/** Horizontal stripes inside a triangle, as separate trapezoids. */
function stripedTriangle(side, up, colours, bands) {
  const g = new THREE.Group();
  const h = (side * Math.sqrt(3)) / 2;
  const widthAt = (y) => (up ? side * (1 - y / h) : side * (y / h));
  for (let i = 0; i < bands; i++) {
    const y0 = (h * i) / bands;
    const y1 = (h * (i + 1)) / bands;
    const shape = new THREE.Shape();
    shape.moveTo(-widthAt(y0) / 2, y0);
    shape.lineTo(widthAt(y0) / 2, y0);
    shape.lineTo(widthAt(y1) / 2, y1);
    shape.lineTo(-widthAt(y1) / 2, y1);
    shape.closePath();
    g.add(flat(shape, colours[i % colours.length]));
  }
  return g;
}

function disc(r, colour, z) {
  const shape = new THREE.Shape();
  shape.absarc(0, 0, r, 0, Math.PI * 2, false);
  return flat(shape, colour, z);
}

function diamond(r, colour, z) {
  const shape = new THREE.Shape();
  shape.moveTo(0, r);
  shape.lineTo(r, 0);
  shape.lineTo(0, -r);
  shape.lineTo(-r, 0);
  shape.closePath();
  return flat(shape, colour, z);
}

/**
 * A båke on a pole. poleHeight in metres. The daymark faces along the line so it is seen from the water.
 * - leading (sejladsbåke): red triangle with a white edge, front pointing up, rear pointing down
 * - firing (skydeområde): triangles with black and yellow horizontal stripes
 * - pipeline (rørledning): yellow diamond; reserve (fredningsområde) and dredging (gravelinje): yellow and
 *   white X. Only used for the pictures in the lessons so far.
 * - cable (kabelbåke): front a circle with a red centre; rear a circle above a diamond with a white centre
 */
export function buildBeaconModel(beacon, poleHeight) {
  buildingLit = beacon.line.lit !== false && !beacon.light; // with a light on top the daymark itself is dark
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.BoxGeometry(1.8, 2.6, 1.8), mat(0x9a9a92));
  base.position.y = -0.6; // reaches down into a slope, so the beacon stands on the ground
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.35, poleHeight, 8), mat(0x3a3a3a));
  pole.position.y = poleHeight / 2;
  g.add(base, pole);

  // Larger than life, and larger the further it stands from where it is used, so it can be seen.
  const from = beacon.line.start || beacon.line.origin;
  const fromUse = Math.hypot(beacon.x - from.x, beacon.z - from.z);
  // Kabelbåker stand near where they are used, so they stay closer to real size.
  const minSize = beacon.type === 'cable' ? 3.5 : 6;
  const size = Math.min(11, Math.max(minSize, fromUse / 55));
  const up = beacon.role === 'front';
  const mark = new THREE.Group();

  if (beacon.type === 'cable') {
    const r = size * 0.4;
    const circle = new THREE.Group();
    // The water side is -z (the line runs from the water towards the beacons), so inner parts go at -z.
    circle.add(disc(r, WHITE, 0), disc(r * 0.5, RED, -0.06));
    if (up) {
      circle.position.y = -r;
      mark.add(circle);
    } else {
      const dia = new THREE.Group();
      dia.add(diamond(r * 1.1, RED, 0), diamond(r * 0.5, WHITE, -0.06));
      circle.position.y = -r;
      dia.position.y = -2 * r - r * 1.2;
      mark.add(circle, dia);
    }
    mark.position.y = poleHeight;
  } else if (beacon.type === 'pipeline') {
    mark.add(diamond(size * 0.5, YELLOW, 0));
    mark.position.y = poleHeight;
  } else if (beacon.type === 'reserve' || beacon.type === 'dredging') {
    // An X: yellow for a protected area, white for a dredging line.
    for (const a of [Math.PI / 4, -Math.PI / 4]) {
      const w = size * 0.13;
      const l = size * 0.5;
      const bar = flat(new THREE.Shape([[-w, -l], [w, -l], [w, l], [-w, l]].map(([x, y]) => new THREE.Vector2(x, y))), beacon.type === 'reserve' ? YELLOW : WHITE, 0);
      bar.rotation.z = a;
      mark.add(bar);
    }
    mark.position.y = poleHeight;
  } else {
    const h = (size * Math.sqrt(3)) / 2;
    if (beacon.type === 'firing') {
      mark.add(stripedTriangle(size, up, [BLACK, YELLOW], 5));
    } else {
      mark.add(flat(triangle(size, up), WHITE, 0), flat(triangle(size, up, size * 0.06), RED, -0.06, 0.24));
    }
    mark.position.y = poleHeight - h * 0.15;
  }
  // The daymark is mounted on the water side of the pole (−z), so the pole is not seen across it.
  mark.position.z = -0.5;
  g.add(mark);
  g.rotation.y = Math.atan2(beacon.line.dir.x, beacon.line.dir.z);
  buildingLit = true;
  return g;
}

// ---------- Vinkelfyr (sector light) ----------

/** A small white light tower with a red top. Origin at ground level. */
export function buildSectorLightModel() {
  const g = new THREE.Group();
  const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.2, 6.5, 10), mat(WHITE));
  tower.position.y = 3.25;
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.0, 1.2, 10), mat(RED));
  band.position.y = 5.6;
  const lantern = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 1.0, 10), new THREE.MeshLambertMaterial({ color: 0xfff3b0, emissive: 0x665a20 }));
  lantern.position.y = 7.0;
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.8, 0.8, 10), mat(RED));
  cap.position.y = 7.9;
  g.add(tower, band, lantern, cap);
  return g;
}

// ---------- Other vessels ----------

function hullOutline(L, B) {
  const s = new THREE.Shape();
  s.moveTo(0, L / 2);
  s.quadraticCurveTo(B / 2, L * 0.28, B / 2, -L * 0.05);
  s.lineTo(B * 0.47, -L / 2);
  s.lineTo(-B * 0.47, -L / 2);
  s.lineTo(-B / 2, -L * 0.05);
  s.quadraticCurveTo(-B / 2, L * 0.28, 0, L / 2);
  return s;
}

/** A hull from the outline, bow along −z, from y = bottom to y = bottom + depth. */
function hull(L, B, depth, bottom, colour) {
  const geo = new THREE.ExtrudeGeometry(hullOutline(L, B), { depth, bevelEnabled: false, curveSegments: 8 });
  geo.rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(geo, mat(colour));
  m.position.y = bottom;
  return m;
}

/** Simple vessel models. Origin at the waterline; bow along −z. */
export function buildShipModel(ship) {
  const g = buildHullAndHouse(ship);
  const shapes = new THREE.Group();
  for (const s of ship.shapes || []) shapes.add(buildDayShapes(s));
  g.add(shapes);
  if (g.userData.cones) shapes.add(g.userData.cones);
  g.userData.dayShapes = shapes;
  if (ship.anchored) {
    // The anchor line, from the bow down into the water.
    const from = new THREE.Vector3(0, ship.length > 20 ? 2.4 : 0.9, -ship.length * 0.49);
    const line = rope(from, new THREE.Vector3(0, -1, from.z - ship.length * 0.25), ship.length > 20 ? 0.12 : 0.04);
    g.add(line);
  }
  return g;
}

function rope(a, b, r) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, a.distanceTo(b), 5), mat(0x333333));
  m.position.copy(a).add(b).multiplyScalar(0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
  return m;
}

/** Day shapes (signalfigurer), black, one under the other on a thin pole, or in a line. at: the place of the top one. */
function buildDayShapes({ at: [x, y, z], list, r, gap = 0, line }) {
  const g = new THREE.Group();
  const black = mat(BLACK);
  list.forEach((kind, i) => {
    const geo = {
      ball: () => new THREE.SphereGeometry(r, 14, 10),
      diamond: () => new THREE.OctahedronGeometry(r * 1.25).scale(0.8, 1, 0.8),
      'cone-down': () => new THREE.ConeGeometry(r, r * 2, 12).rotateX(Math.PI),
      'cone-up': () => new THREE.ConeGeometry(r, r * 2, 12),
      cylinder: () => new THREE.CylinderGeometry(r, r, r * 4, 14),
    }[kind]();
    const m = new THREE.Mesh(geo, black);
    m.position.set(x, y - i * gap, z);
    g.add(m);
  });
  if (line) {
    g.add(rope(new THREE.Vector3(...line[0]), new THREE.Vector3(...line[1]), 0.03));
    return g;
  }
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.09, r * 0.11, y + r * 1.6, 6), mat(0x55606a));
  pole.position.set(x, (y + r * 1.6) / 2, z);
  g.add(pole);
  return g;
}

function buildHullAndHouse(ship) {
  const L = ship.length;
  const B = ship.beam;
  if (ship.type === 'motorboat') return buildBoatModel({ length: L, beam: B });
  const g = new THREE.Group();
  if (ship.type === 'cargo') {
    g.add(hull(L, B, 11, -7, 0x1c2633));
    g.add(hull(L * 0.98, B * 0.96, 0.4, 4, 0x8a2b20));
    const colors = [0xb03a2e, 0x2e6da4, 0x3f8f4f, 0xd4a017, 0x7d7d7d, 0x8e44ad];
    let c = 0;
    for (let z = -L * 0.38; z < L * 0.22; z += 13) {
      for (let tier = 0; tier < 2 + (c % 2); tier++) {
        const box = new THREE.Mesh(new THREE.BoxGeometry(B * 0.88, 2.6, 12), mat(colors[(c + tier * 3) % colors.length]));
        box.position.set(0, 5.5 + tier * 2.6, z + 6);
        g.add(box);
      }
      c++;
    }
    const house = new THREE.Mesh(new THREE.BoxGeometry(B * 0.9, 12, 12), mat(WHITE));
    house.position.set(0, 10, L * 0.36);
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(B * 1.05, 1.6, 4), mat(0x22313f));
    bridge.position.set(0, 16.5, L * 0.33);
    const funnel = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.9, 6, 10), mat(0x1d3557));
    funnel.position.set(0, 19, L * 0.42);
    const foremast = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.4, 20, 6), mat(0x333333));
    foremast.position.set(0, 14, -L * 0.42);
    const mainmast = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.3, 14, 6), mat(0x333333));
    mainmast.position.set(0, 27, L * 0.36);
    g.add(house, bridge, funnel, foremast, mainmast);
  } else if (ship.type === 'container') {
    // Rows of containers from the bow to the stern, in different heights, with the bridge forward of the middle and the funnel aft.
    g.add(hull(L, B, 24, -13, 0x16324a), hull(L * 1.003, B * 1.005, 1.6, -1.6, 0x8a2b20), hull(L * 0.98, B * 0.96, 0.4, 11, 0x5b6268));
    const colors = [0xb03a2e, 0x2e6da4, 0x3f8f4f, 0xd4a017, 0x8d9499, 0x6d3f8a, 0xc96a2b].map((c) => new THREE.Color(c));
    const places = [];
    const across = 7;
    for (let bay = 0; bay < 17; bay++) {
      const z = -L * 0.4 + bay * 15.2;
      if (Math.abs(z + L * 0.14) < 11 || Math.abs(z - L * 0.3) < 9) continue; // the house and the funnel
      const fore = Math.min(1, (bay + 3) / 6); // the bow is narrow, and nothing may hide the sea ahead
      for (let row = 0; row < across; row++) {
        if (Math.abs(row - 3) > 3 * fore) continue;
        const tiers = Math.round(3 + 4 * fore - ((bay * 5 + row * 3) % 3));
        for (let tier = 0; tier < tiers; tier++) places.push([(row - 3) * B * 0.135, 12.9 + tier * 2.7, z, (bay * 3 + row * 5 + tier * 2 + ((bay * row) % 4)) % colors.length]);
      }
    }
    // One mesh for them all, so the many boxes cost the graphics card next to nothing.
    const boxes = new THREE.InstancedMesh(new THREE.BoxGeometry(B * 0.13, 2.6, 13.6), new THREE.MeshLambertMaterial({ color: WHITE }), places.length);
    const at = new THREE.Matrix4();
    places.forEach(([x, y, z, c], i) => { boxes.setMatrixAt(i, at.makeTranslation(x, y, z)); boxes.setColorAt(i, colors[c]); });
    boxes.computeBoundingSphere();
    g.add(boxes, box(B * 0.8, 30, 11, WHITE, 0, 26, -L * 0.14), box(B * 1.02, 2.4, 8, 0x22313f, 0, 40, -L * 0.14 - 1), box(B * 0.5, 22, 9, WHITE, 0, 22, L * 0.3), box(9, 10, 7, 0xd4a017, 0, 38, L * 0.3),
      box(0.8, 34, 0.8, 0x333333, 0, 28, -L * 0.455), box(0.7, 15, 0.7, 0x333333, 0, 49, -L * 0.14));
  } else if (ship.type === 'cruise') {
    // White, with a row of windows and balconies for each deck, lifeboats along the sides and a funnel aft.
    g.add(hull(L, B, 20, -8, WHITE), hull(L * 1.003, B * 1.005, 1.6, -1.4, 0x1d3557), hull(L * 1.001, B * 1.003, 0.8, 7.4, 0x1d3557));
    for (let deck = 0; deck < 9; deck++) {
      const from = -L * (0.36 - deck * 0.012); // the front leans aft
      const to = L * (0.455 - deck * 0.009);
      g.add(box(B * 0.9, 2.1, to - from, WHITE, 0, 13.1 + deck * 3, (from + to) / 2), box(B * 0.88, 0.9, to - from - 1, 0x2c4257, 0, 14.6 + deck * 3, (from + to) / 2));
    }
    g.add(box(B * 1.08, 2.4, 7, 0x22313f, 0, 30, -L * 0.3)); // the bridge, with wings
    for (const side of [-1, 1]) for (let i = 0; i < 9; i++) g.add(box(2.6, 2.2, 10, 0xe8792b, side * B * 0.49, 14.4, -L * 0.2 + i * 17)); // lifeboats
    g.add(box(B * 0.5, 2.5, L * 0.3, WHITE, 0, 41, -L * 0.02), box(B * 0.3, 11, 16, 0x1d3557, 0, 46, L * 0.25), box(B * 0.31, 2, 16.4, 0xe63946, 0, 47, L * 0.25),
      box(0.8, 14, 0.8, WHITE, 0, 47, -L * 0.22));
  } else if (ship.type === 'tanker' && L > 200) {
    // A supertanker: the same ship, larger in every way.
    const k = L / 180;
    const model = buildHullAndHouse({ ...ship, length: 180, beam: B / k });
    model.scale.setScalar(k);
    g.add(model);
  } else if (ship.type === 'tanker') {
    // Black hull with a red bottom showing a little, a long flat deck with pipes and a catwalk,
    // and the accommodation, bridge and funnel aft.
    g.add(hull(L, B, 16, -10.5, 0x1b1b1b));
    g.add(hull(L * 1.005, B * 1.005, 1.2, -1.4, 0x8a2b20)); // boot top at the waterline
    g.add(hull(L * 0.98, B * 0.96, 0.3, 5.5, 0x7a3b2a)); // deck
    const pipe = mat(0x9a9a8a);
    for (const x of [-B * 0.18, 0, B * 0.18]) {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, L * 0.62, 6).rotateX(Math.PI / 2), pipe);
      p.position.set(x, 6.3, -L * 0.08);
      g.add(p);
    }
    const walk = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.2, L * 0.62), mat(0xc9c2b0));
    walk.position.set(0, 7.6, -L * 0.08);
    g.add(walk);
    const manifold = new THREE.Mesh(new THREE.BoxGeometry(B * 0.7, 2, 3), mat(0x2e6da4));
    manifold.position.set(0, 6.8, 0);
    g.add(manifold);
    const forecastle = new THREE.Mesh(new THREE.BoxGeometry(B * 0.7, 2.4, 14), mat(0x7a3b2a));
    forecastle.position.set(0, 6.9, -L * 0.43);
    const house = new THREE.Mesh(new THREE.BoxGeometry(B * 0.8, 16, 16), mat(WHITE));
    house.position.set(0, 13.5, L * 0.36);
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(B * 1.05, 2, 5), mat(0x22313f));
    bridge.position.set(0, 21.5, L * 0.32);
    const funnel = new THREE.Mesh(new THREE.BoxGeometry(5, 9, 6), mat(0xc0392b));
    funnel.position.set(0, 26, L * 0.44);
    const foremast = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.4, 16, 6), mat(0xd4a017));
    foremast.position.set(0, 14, -L * 0.42);
    const mainmast = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.3, 10, 6), mat(0x333333));
    mainmast.position.set(0, 27.5, L * 0.36);
    g.add(forecastle, house, bridge, funnel, foremast, mainmast);
  } else if (ship.type === 'trawler' || ship.type === 'netter') {
    // Fishing vessel: wheelhouse forward, working deck aft (a gantry on the trawler), a mast with the
    // day shape for fishing: two black cones with their points together (regel 26).
    const trawler = ship.type === 'trawler';
    g.add(hull(L, B, trawler ? 4.2 : 2.4, trawler ? -3 : -1.5, trawler ? 0x1f4e79 : 0x2e7d5b));
    g.add(hull(L * 0.98, B * 0.96, 0.25, trawler ? 1.1 : 0.85, 0x8a8f8a));
    const house = new THREE.Mesh(new THREE.BoxGeometry(B * 0.7, trawler ? 3.2 : 2, L * 0.22), mat(WHITE));
    house.position.set(0, (trawler ? 1.2 : 0.9) + (trawler ? 1.6 : 1), -L * 0.18);
    const windows = new THREE.Mesh(new THREE.BoxGeometry(B * 0.72, 0.6, L * 0.05), mat(0x22313f));
    windows.position.set(0, house.position.y + (trawler ? 1 : 0.5), -L * 0.18 - L * 0.09);
    g.add(house, windows);
    const mastH = ship.airDraft;
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.13, mastH, 6), mat(0x333333));
    mast.position.set(0, mastH / 2, -L * 0.1);
    g.add(mast);
    // The lower cone points up and the upper one down, so their points meet at y = meet.
    const meet = mastH - (trawler ? 3.5 : 1.8);
    const cones = ship.lanterns ? g.userData.cones = new THREE.Group() : g; // in the lesson they are taken down at night
    if (cones !== g) g.add(cones);
    for (const upper of [false, true]) {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.55, 1.1, 10), mat(BLACK));
      if (upper) cone.rotation.x = Math.PI;
      cone.position.set(0, meet + (upper ? 0.55 : -0.55), -L * 0.1 + B * 0.1);
      cones.add(cone);
    }
    if (trawler) {
      // Gantry over the stern and the warps running aft to the trawl.
      for (const x of [-B * 0.4, B * 0.4]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.3, 5, 0.3), mat(0xd4a017));
        leg.position.set(x, 3.5, L * 0.42);
        g.add(leg);
      }
      const beam = new THREE.Mesh(new THREE.BoxGeometry(B * 0.85, 0.35, 0.35), mat(0xd4a017));
      beam.position.set(0, 6, L * 0.42);
      g.add(beam);
      for (const x of [-B * 0.3, B * 0.3]) {
        const warp = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 40, 4), mat(0x333333));
        warp.rotation.x = Math.PI / 2 + 0.12; // sloping down into the water astern
        warp.position.set(x, 3.5, L / 2 + 19.5);
        g.add(warp);
      }
    } else {
      // Net buoys (flag buoys) trailing from the netter.
      for (let i = 1; i <= 3; i++) {
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2, 4), mat(0x333333));
        pole.position.set(-3, 1, L / 2 + i * 18);
        const flag = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.5, 0.7), mat(0xff6a00));
        flag.position.set(-3, 1.8, L / 2 + i * 18 + 0.35);
        const float = new THREE.Mesh(new THREE.SphereGeometry(0.3, 8, 6), mat(0xff6a00));
        float.position.set(-3, 0.1, L / 2 + i * 18);
        g.add(pole, flag, float);
      }
    }
  } else if (WORK_BOATS[ship.type]) {
    WORK_BOATS[ship.type](g, ship);
  } else if (ship.type === 'coaster' || ship.type === 'cable') {
    if (ship.type === 'cable') {
      // A cable ship: a big drum on deck, and the cable over the stern.
      const drum = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.6, B * 0.55, 16).rotateZ(Math.PI / 2), mat(0xd4a017));
      drum.position.set(0, 5.6, -L * 0.2);
      g.add(drum, rope(new THREE.Vector3(1.5, 3, L / 2), new THREE.Vector3(1.5, -1, L / 2 + 14), 0.15));
    }
    g.add(hull(L, B, 6, -3.5, ship.colour ?? 0x7a1f1f));
    const deck = hull(L * 0.98, B * 0.96, 0.3, 2.5, 0x4a4a46);
    g.add(deck);
    for (const z of [-L * 0.2, 0]) {
      const hatch = new THREE.Mesh(new THREE.BoxGeometry(B * 0.7, 1.2, L * 0.16), mat(0x2f5d50));
      hatch.position.set(0, 3.4, z);
      g.add(hatch);
    }
    const house = new THREE.Mesh(new THREE.BoxGeometry(B * 0.85, 6, 9), mat(WHITE));
    house.position.set(0, 5.8, L * 0.32);
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(B * 0.95, 1.4, 3), mat(0x22313f));
    bridge.position.set(0, 8.2, L * 0.28);
    const funnel = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.3, 4, 10), mat(0x1d3557));
    funnel.position.set(0, 10.5, L * 0.4);
    const foremast = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.25, 9.5, 6), mat(0x333333));
    foremast.position.set(0, 7.2, -L * 0.3);
    const mainmast = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.2, 4, 6), mat(0x333333));
    mainmast.position.set(0, 13.8, L * 0.3);
    g.add(house, bridge, funnel, foremast, mainmast);
  } else {
    // Sailboat under sail
    g.add(hull(L, B, 1.5, -0.6, WHITE));
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 13, 6), mat(0x9aa0a6));
    mast.position.set(0, 7.4, -L * 0.08);
    const sail = (pts) => {
      const s = new THREE.Shape();
      s.moveTo(pts[0][0], pts[0][1]);
      for (const p of pts.slice(1)) s.lineTo(p[0], p[1]);
      s.closePath();
      const m = new THREE.Mesh(new THREE.ShapeGeometry(s), new THREE.MeshLambertMaterial({ color: 0xf6f4ee, side: THREE.DoubleSide }));
      return m;
    };
    const main = sail([[0, 1.4], [0, 13.6], [4.2, 1.6]]);
    main.rotation.y = -Math.PI / 2 + 0.35;
    main.position.set(0, 0, -L * 0.08);
    const jib = sail([[0, 1.2], [0, 11.5], [-3.6, 1.3]]);
    jib.rotation.y = -Math.PI / 2 + 0.3;
    jib.position.set(0, 0, -L * 0.42);
    g.add(mast);
    if (ship.sails === false) {
      // Sails down: the mainsail lies along the boom.
      const boom = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.12, 4.2, 6).rotateX(Math.PI / 2), mat(0xf6f4ee));
      boom.position.set(0, 2, -L * 0.08 + 2.2);
      const cabin = new THREE.Mesh(new THREE.BoxGeometry(B * 0.55, 0.6, L * 0.3), mat(0xe9ecef));
      cabin.position.set(0, 1.15, 0.2);
      g.add(boom, cabin);
    } else {
      g.add(main);
      if (ship.jib !== false) g.add(jib);
    }
  }
  return g;
}

/** Ships at work, for the lesson about lanterns and day shapes (js/lesson-ships.js). */
const WORK_BOATS = {
  /** An open sports boat: low red hull, windscreen, arch and two outboards. The spray (userData.spray) is shown by main.js at speed. */
  speedboat(g, { length: L, beam: B }) {
    const DARK = 0x22313f;
    const screen = box(B * 0.72, 0.65, 0.08, DARK, 0, 1.45, -0.9);
    screen.rotation.x = -0.6;
    g.add(hull(L, B, 1.5, -0.5, 0xb3121d), hull(L * 1.01, B * 1.01, 0.16, 0.62, WHITE), hull(L * 0.97, B * 0.92, 0.12, 0.96, WHITE), screen);
    g.add(box(B * 0.6, 0.55, 0.6, DARK, 0, 1.3, 0.4), box(B * 0.7, 0.5, 0.7, DARK, 0, 1.25, 2.4)); // seats
    for (const side of [-1, 1]) {
      g.add(box(0.12, 1.5, 0.35, WHITE, side * B * 0.42, 1.75, 1.5)); // arch
      g.add(box(0.5, 1, 0.7, 0x171717, side * 0.55, 0.95, L / 2 + 0.25)); // outboards
    }
    g.add(box(B * 0.88, 0.12, 0.45, WHITE, 0, 2.5, 1.5), pole(0, 3, 1.5, 0.03));
    const white = new THREE.MeshLambertMaterial({ color: 0xf4fafc, transparent: true, opacity: 0.75, side: THREE.DoubleSide, depthWrite: false });
    const spray = new THREE.Group();
    // The wash astern, and a sheet of spray on either side.
    const flat = (points) => {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(points.flat(), 3));
      geo.computeVertexNormals();
      return new THREE.Mesh(geo, white);
    };
    spray.add(flat([[-0.9, 0.35, L / 2], [0.9, 0.35, L / 2], [0, 0.3, L / 2 + 24], [-0.9, 0.35, L / 2], [0, 0.3, L / 2 + 24], [-2.6, 0.2, L / 2 + 22], [0.9, 0.35, L / 2], [2.6, 0.2, L / 2 + 22], [0, 0.3, L / 2 + 24]]));
    for (const side of [-1, 1]) spray.add(flat([[side * B * 0.4, 0.1, -L * 0.18], [side * (B / 2 + 1.5), 0.75, L * 0.35], [side * B * 0.45, 0.1, L / 2]]));
    for (const m of spray.children) m.renderOrder = 5; // on top of the water, which is see-through too
    spray.rotation.x = -0.05; // flat on the water while the bow is up (main.js)
    spray.visible = false;
    g.add(spray);
    g.userData.spray = spray;
  },
  tug(g, { length: L, beam: B, towLine }) {
    const house = box(B * 0.6, 4.4, 7, WHITE, 0, 4, -4);
    const bridge = box(B * 0.62, 1.1, 5, 0x22313f, 0, 5.4, -4.2);
    g.add(hull(L, B, 4.6, -2.6, 0x1b1b1b), hull(L * 1.01, B * 1.02, 0.7, 1.4, 0xc0392b), house, bridge);
    g.add(pole(0, 16, -1, 0.14), pole(0, 6.6, 12.6, 0.12), box(1.6, 3, 1.6, 0xd4a017, 0, 7, 1.2));
    // The tow line hangs down into the water and comes up again at the barge.
    const end = L / 2 + towLine;
    g.add(rope(new THREE.Vector3(0, 2.6, 6), new THREE.Vector3(0, -0.4, 45), 0.12), rope(new THREE.Vector3(0, -0.4, end - 30), new THREE.Vector3(0, 2, end), 0.12));
  },
  barge(g, { length: L, beam: B }) {
    g.add(box(B, 4, L, 0x5b4a3a, 0, 0, 0), box(B * 0.8, 1.6, L * 0.8, 0xa08a5c, 0, 2.6, 0));
    g.add(pole(-B * 0.46, 3.2, -20, 0.1), pole(B * 0.46, 3.2, -20, 0.1), pole(0, 3.2, 22, 0.1));
  },
  pilot(g, { length: L, beam: B }) {
    g.add(hull(L, B, 2, -0.7, 0xd9480f), box(B * 0.62, 1.9, 4.2, WHITE, 0, 2.2, -0.6), box(B * 0.64, 0.7, 3.4, 0x22313f, 0, 2.7, -0.7), pole(0, 7.5, 0, 0.07));
    // PILOT on both sides of the hull, drawn here (no texture file).
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 64;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#d9480f';
    ctx.fillRect(0, 0, 256, 64);
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 58px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('PILOT', 128, 35);
    const map = new THREE.CanvasTexture(c);
    map.colorSpace = THREE.SRGBColorSpace;
    for (const side of [-1, 1]) {
      const sign = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 0.9), new THREE.MeshLambertMaterial({ map }));
      sign.position.set(side * (B / 2 + 0.03), 0.75, 1.9);
      sign.rotation.y = (side * Math.PI) / 2;
      g.add(sign);
    }
  },
  dredger(g, { length: L, beam: B }) {
    // A flat pontoon with an excavator forward; pipes lead away from the port side, where nobody can pass.
    g.add(box(B, 3.4, L, 0xc99a1c, 0, 0, 0), box(6, 4.5, 6, WHITE, 0, 3.9, 12), box(5, 3, 5, 0xe08a1e, 0, 4, -9));
    const arm = (a, b) => rope(new THREE.Vector3(...a), new THREE.Vector3(...b), 0.45);
    g.add(arm([0, 5, -10], [0, 13, -18]), arm([0, 13, -18], [0, 1, -26]));
    g.add(pole(0, 20, 6, 0.16), box(16, 0.25, 0.25, 0x55606a, 0, 3, 6));
    for (let i = 0; i < 9; i++) {
      const float = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 5, 8).rotateZ(Math.PI / 2), mat(i % 2 ? 0xd4a017 : 0x55606a));
      float.position.set(-B / 2 - 3 - i * 5.4, 0.2, 2);
      g.add(float);
    }
  },
  minesweeper(g, { length: L, beam: B }) {
    const grey = 0x7d8890;
    g.add(hull(L, B, 6, -2.5, grey), box(B * 0.7, 4, 14, grey, 0, 5.4, 0), box(B * 0.72, 1, 6, 0x22313f, 0, 6.6, -4.3));
    g.add(pole(0, 25, -4, 0.18), box(15.4, 0.2, 0.2, 0x55606a, 0, 19.6, -4), pole(0, 11, -10, 0.1));
  },
};
function box(w, h, d, colour, x, y, z) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(colour));
  m.position.set(x, y, z);
  return m;
}
/** A mast from the waterline to height h. */
function pole(x, h, z, r) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.2, h, 6), mat(0x55606a));
  m.position.set(x, h / 2, z);
  return m;
}

// ---------- The player's sailboat ----------

/**
 * A 10 m sailboat. Origin at the waterline, bow along −z. userData.sails = { main, jib } are pivots
 * turned to the leeward side each frame; userData.pennant streams with the apparent wind.
 */
export function buildSailboatModel(spec) {
  const L = spec.length;
  const B = spec.beam;
  const g = new THREE.Group();
  g.add(hull(L, B, 1.6, -0.7, WHITE));
  const stripe = hull(L * 1.005, B * 1.005, 0.16, 0.7, 0x1d3557);
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(B * 0.55, 0.7, L * 0.3), mat(0xe9ecef));
  cabin.position.set(0, 1.2, 0.2);
  const mastZ = -L * 0.1;
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 13, 6), mat(0x9aa0a6));
  mast.position.set(0, 7.4, mastZ);
  const sailMat = new THREE.MeshLambertMaterial({ color: 0xf6f4ee, side: THREE.DoubleSide });
  const sail = (pts) => {
    const s = new THREE.Shape();
    s.moveTo(pts[0][0], pts[0][1]);
    for (const p of pts.slice(1)) s.lineTo(p[0], p[1]);
    s.closePath();
    const m = new THREE.Mesh(new THREE.ShapeGeometry(s), sailMat);
    m.rotation.y = -Math.PI / 2; // shape +x runs aft (+z)
    return m;
  };
  // Mainsail on a boom, pivoting at the mast; jib pivoting at the forestay.
  const main = new THREE.Group();
  main.position.set(0, 0, mastZ);
  main.add(sail([[0.1, 1.9], [0.1, 13.6], [4.3, 1.9]]));
  const boom = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 4.4, 6).rotateX(Math.PI / 2), mat(0x9aa0a6));
  boom.position.set(0, 1.85, 2.2);
  main.add(boom);
  const jib = new THREE.Group();
  jib.position.set(0, 0, -L * 0.47);
  jib.add(sail([[0, 1.1], [0, 11.6], [3.4, 1.3]]));
  const pennantShape = new THREE.Shape();
  pennantShape.moveTo(0, 0);
  pennantShape.lineTo(0, 0.3);
  pennantShape.lineTo(1.0, 0.15);
  pennantShape.closePath();
  const pennant = new THREE.Mesh(new THREE.ShapeGeometry(pennantShape), new THREE.MeshLambertMaterial({ color: 0xc1121f, side: THREE.DoubleSide }));
  pennant.rotation.y = -Math.PI / 2;
  const pennantHolder = new THREE.Group();
  pennantHolder.position.set(0, 13.9, mastZ);
  pennantHolder.add(pennant);
  pennantHolder.visible = false;
  g.add(stripe, cabin, mast, main, jib, pennantHolder);
  g.userData.sails = { main, jib };
  g.userData.pennant = pennantHolder;
  return g;
}

// ---------- Bridge (klapbro) ----------

/**
 * An east–west bridge with a single bascule leaf over the opening. userData.leaf is the pivot to lift
 * (rotation.z); userData.signal = [three red lamps, top first]; userData.passage = { port, starboard }.
 */
export function buildBridgeModel(b, groundAt) {
  const g = new THREE.Group();
  const deckY = b.clearance + 0.6;
  const deckMat = mat(0x8d8d86);
  const fixed = (x1, x2) => {
    const deck = new THREE.Mesh(new THREE.BoxGeometry(x2 - x1, 1.2, 9), deckMat);
    deck.position.set((x1 + x2) / 2, deckY, b.z);
    g.add(deck);
    // Pillars every 15 m down to the bottom or the ground
    for (let x = x1 + 7; x < x2 - 2; x += 15) {
      const bottom = Math.min(0, groundAt(x, b.z)) - 1;
      const h = deckY - bottom;
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(1.4, h, 6), mat(0x9a9a92));
      pillar.position.set(x, bottom + h / 2, b.z);
      g.add(pillar);
    }
  };
  fixed(b.x1, b.openFrom - 2);
  fixed(b.openTo + 2, b.x2);
  // Piers on each side of the opening
  for (const x of [b.openFrom, b.openTo]) {
    const bottom = Math.min(0, groundAt(x, b.z)) - 1;
    const h = deckY + 2 - bottom;
    const pier = new THREE.Mesh(new THREE.BoxGeometry(5, h, 11), mat(0x7f7f78));
    pier.position.set(x, bottom + h / 2, b.z);
    g.add(pier);
  }
  // The leaf, hinged at the west pier
  const leaf = new THREE.Group();
  leaf.position.set(b.openFrom + 2.5, deckY, b.z);
  const span = b.openTo - b.openFrom - 5;
  const deck = new THREE.Mesh(new THREE.BoxGeometry(span, 1.0, 8.6), mat(0xa63d2a));
  deck.position.x = span / 2;
  leaf.add(deck);
  g.add(leaf);
  // Signal mast on the west pier, with three red lamps
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 7, 6), mat(0x333333));
  mast.position.set(b.openFrom, deckY + 5.5, b.z);
  g.add(mast);
  const lamps = [0, 1, 2].map((i) => {
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.45, 10, 8), new THREE.MeshBasicMaterial({ color: 0x3a0a0a }));
    lamp.position.set(b.openFrom, deckY + 8.5 - i * 1.3, b.z);
    g.add(lamp);
    return lamp;
  });
  // Passage lights: red on the west (port side coming in from the sea, northwards), green on the east
  const passage = {};
  for (const [side, x, colour] of [['port', b.openFrom, 0xff2a2a], ['starboard', b.openTo, 0x22ff66]]) {
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.35, 10, 8), new THREE.MeshBasicMaterial({ color: colour }));
    lamp.position.set(x + (side === 'port' ? 2.6 : -2.6), deckY + 0.2, b.z + 4.8);
    g.add(lamp);
    passage[side] = lamp;
  }
  g.userData = { item: b, leaf, signal: lamps, passage };
  return g;
}

// ---------- Harbours (havne) ----------

const QUAY_TOP = 1.5;
const MOLE_TOP = 2.0;

/** A round speed-limit sign: red ring, white middle, the limit in knots. Faces +z. */
function speedSign(kn) {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#ffffff';
  g.beginPath(); g.arc(64, 64, 60, 0, Math.PI * 2); g.fill();
  g.strokeStyle = '#d0021b';
  g.lineWidth = 16;
  g.beginPath(); g.arc(64, 64, 52, 0, Math.PI * 2); g.stroke();
  g.fillStyle = '#111111';
  g.font = 'bold 62px Arial, sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(String(kn), 64, 54);
  g.font = 'bold 22px Arial, sans-serif';
  g.fillText('kn', 64, 92);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.CircleGeometry(0.9, 32), new THREE.MeshLambertMaterial({ map: tex, side: THREE.DoubleSide }));
  return m;
}

/**
 * Quays and moles of a harbour prepared by js/harbour.js, as one group in world coordinates.
 * wall: the width of a wall outside the outline. Quays are concrete with a flat top; moles are piled
 * stone, a little higher.
 */
export function buildHarbourModel(hb, wall) {
  const g = new THREE.Group();
  const quayMat = mat(0xa9a59b);
  const moleMat = new THREE.MeshLambertMaterial({ color: 0x7c776d, flatShading: true });
  const edgeMat = mat(0x5b4a3a); // wooden fender along the quay edge
  for (const e of hb.edges) {
    if (e.kind === 'o') continue;
    const mole = e.kind === 'm';
    const top = mole ? MOLE_TOP : QUAY_TOP;
    const bottom = -hb.depth - 2;
    // Reach past convex corners so neighbouring walls meet without a gap.
    const ext0 = e.convexStart ? wall : 0;
    const ext1 = e.convexEnd ? wall : 0;
    const len = e.len + ext0 + ext1;
    const inset = 1; // reach a little into the water, over the slope of the coarse ground grid
    const width = wall + inset;
    const geo = new THREE.BoxGeometry(len, top - bottom, width, Math.max(1, Math.round(len / 6)), 1, 2);
    if (mole) {
      // Rough stones: nudge the vertices on top and on the sides a little.
      const p = geo.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
        const n = Math.sin(x * 1.7 + z * 2.3) * Math.cos(x * 0.9 - z * 1.3 + y);
        p.setY(i, y + (y > 0 ? n * 0.35 : 0));
        p.setZ(i, z + (Math.abs(z) > width / 2 - 0.01 && y > 0 ? n * 0.4 : 0));
      }
      geo.computeVertexNormals();
    }
    const m = new THREE.Mesh(geo, mole ? moleMat : quayMat);
    const along = (len / 2 - ext0);
    const off = (wall - inset) / 2; // centre of the box, outwards from the outline
    m.position.set(e.a[0] + e.u.x * along + e.out.x * off, (top + bottom) / 2, e.a[1] + e.u.z * along + e.out.z * off);
    m.rotation.y = -Math.atan2(e.u.z, e.u.x);
    g.add(m);
    if (!mole) {
      // Fender beam along the edge of the quay.
      const f = new THREE.Mesh(new THREE.BoxGeometry(e.len, 0.5, 0.35), edgeMat);
      f.position.set(e.a[0] + e.u.x * (e.len / 2) - e.out.x * (inset + 0.15), QUAY_TOP - 0.45, e.a[1] + e.u.z * (e.len / 2) - e.out.z * (inset + 0.15));
      f.rotation.y = m.rotation.y;
      g.add(f);
      // Bollards (pullerter) every 12 m.
      for (let d = 6; d < e.len - 3; d += 12) {
        const b = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 0.6, 8), mat(0x2c2c2c));
        b.position.set(e.a[0] + e.u.x * d + e.out.x * 0.8, QUAY_TOP + 0.3, e.a[1] + e.u.z * d + e.out.z * 0.8);
        g.add(b);
      }
    }
  }
  return g;
}

/** A mole light: a small white tower with a red or green top and a speed-limit sign. Origin at its base. */
export function buildMoleLightModel(lm) {
  const g = new THREE.Group();
  const colour = lm.type === 'molelightR' ? RED : GREEN;
  const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.7, 3.6, 12), mat(WHITE));
  tower.position.y = 1.8;
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.57, 0.6, 1.2, 12), mat(colour));
  band.position.y = 3.0;
  const lantern = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.9, 10), new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0x333333 }));
  lantern.position.y = 4.1;
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.55, 0.5, 10), mat(colour));
  cap.position.y = 4.8;
  g.add(tower, band, lantern, cap);
  if (lm.speedKn) {
    const sign = speedSign(lm.speedKn);
    // Facing out of the harbour, so it is read on the way in.
    sign.position.set(lm.facing.x * 0.75, 2.2, lm.facing.z * 0.75);
    sign.rotation.y = Math.atan2(lm.facing.x, lm.facing.z);
    g.add(sign);
  }
  return g;
}

// ---------- Sky ----------

/**
 * The sky: a dome round the camera, deeper blue overhead and the colour of the haze (the scene
 * background and fog colour) at the horizon. uniforms.horizon and uniforms.zenith are set each frame.
 */
export function buildSkyDome() {
  const material = new THREE.ShaderMaterial({
    uniforms: { horizon: { value: new THREE.Color() }, zenith: { value: new THREE.Color() } },
    vertexShader: `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      uniform vec3 horizon;
      uniform vec3 zenith;
      varying vec3 vDir;
      void main() {
        float t = smoothstep(0.02, 0.55, vDir.y);
        gl_FragColor = vec4(mix(horizon, zenith, t), 1.0);
        #include <colorspace_fragment>
      }`,
    side: THREE.BackSide,
    depthWrite: false,
    depthTest: false,
    fog: false,
  });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(4000, 32, 16), material);
  dome.renderOrder = -10;
  dome.frustumCulled = false;
  return dome;
}
