// Clouds (skyer), built in code like everything else: no textures from files.
// - Cumulus: clumps of faceted balls with a flat, greyer base (low-poly, like the land and trees).
// - Cumulonimbus: tall towers with a flat anvil on top and a grey rain shaft under them. Sailing in
//   under one gives a local shower (see showerAt).
// - Stratus: a low grey layer with a soft pattern, for fronts and the warm sector.
// - Cirrus: thin white streaks high up.
// The clouds lie on a big square tile that follows the camera and wraps round, and they drift with
// the wind. How many of each kind is shown comes from cloudMix in js/weather.js.

import * as THREE from 'three';
import { mulberry32, createNoise2D } from './noise.js';

const TILE = 9000; // m: the clouds repeat every TILE metres; the far plane is at 5000 m
const CU_COUNT = 170;
const CB_COUNT = 9;
const CU_BASE = 320; // m, cloud base of cumulus (lower than real, so they are seen in the low view)
const ST_HEIGHT = 260;
const CI_HEIGHT = 1100; // lower than real cirrus, so the layer is within the camera's far plane (5000 m) at the top of the view

/** A clump of faceted balls merged into one geometry, with vertex colours greyer towards the base. */
function clump(rand, parts, top = 0xffffff, base = 0xaab3bd) {
  const pos = [];
  const col = [];
  const cTop = new THREE.Color(top);
  const cBase = new THREE.Color(base);
  const c = new THREE.Color();
  let maxY = 1;
  for (const p of parts) {
    const g = new THREE.IcosahedronGeometry(1, 1);
    // Jiggle the corners a little so every ball looks different.
    const a = g.attributes.position;
    for (let i = 0; i < a.count; i++) {
      const k = 1 + (rand() - 0.5) * 0.18;
      a.setXYZ(i, a.getX(i) * k, a.getY(i) * k, a.getZ(i) * k);
    }
    g.scale(p.r * p.sx, p.r * p.sy, p.r * p.sz);
    g.translate(p.x, p.y, p.z);
    const q = g.attributes.position;
    for (let i = 0; i < q.count; i++) {
      // The flat base: nothing below y = 0.
      const y = Math.max(0, q.getY(i));
      pos.push(q.getX(i), y, q.getZ(i));
      maxY = Math.max(maxY, y);
    }
  }
  for (let i = 1; i < pos.length; i += 3) {
    c.copy(cBase).lerp(cTop, Math.min(1, Math.pow(pos[i] / maxY, 0.6) * 1.2));
    col.push(c.r, c.g, c.b);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.computeVertexNormals();
  return geo;
}

function cumulusParts(rand, size) {
  const parts = [];
  const n = 4 + Math.floor(rand() * 5);
  for (let i = 0; i < n; i++) {
    const r = size * (0.35 + rand() * 0.35);
    const a = rand() * Math.PI * 2;
    const d = rand() * size * 0.7;
    parts.push({ x: Math.cos(a) * d, y: r * 0.35 + rand() * size * 0.25, z: Math.sin(a) * d, r, sx: 1.1, sy: 0.8, sz: 1.1 });
  }
  return parts;
}

function cumulonimbusParts(rand, size) {
  const parts = [];
  // The tower: balls stacked upwards, a little narrower towards the top.
  for (let y = 0; y < size * 3.2; y += size * 0.45) {
    const w = size * (0.8 - (y / (size * 3.2)) * 0.25);
    for (let i = 0; i < 3; i++) {
      const a = rand() * Math.PI * 2;
      parts.push({ x: Math.cos(a) * w * 0.4, y: y + rand() * size * 0.2, z: Math.sin(a) * w * 0.4, r: w * (0.6 + rand() * 0.3), sx: 1, sy: 0.9, sz: 1 });
    }
  }
  // The anvil: flat and wide at the top, drawn out downwind (+x in the cloud's own frame).
  for (let i = 0; i < 6; i++) {
    parts.push({ x: size * (0.2 + i * 0.35), y: size * 3.3 + rand() * size * 0.15, z: (rand() - 0.5) * size * 0.8, r: size * (0.9 - i * 0.07), sx: 1.5, sy: 0.28, sz: 1.2 });
  }
  return parts;
}

/** A soft cloudy pattern as a texture, made from noise in the browser. stretch > 1 gives streaks. */
function noiseTexture(seed, stretch = 1, cover = 0.5) {
  const N = 256;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = N;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(N, N);
  const noise = createNoise2D(mulberry32(seed));
  // Tileable: sample noise on a torus.
  const R = N / (2 * Math.PI);
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      let v = 0;
      let amp = 1;
      let f = 1;
      for (let o = 0; o < 4; o++) {
        const ax = (x / N) * Math.PI * 2;
        const ay = (y / N) * Math.PI * 2;
        v += amp * noise((Math.cos(ax) * R * f) / (40 * stretch) + Math.sin(ay) * 3.1 * f, (Math.sin(ax) * R * f) / (40 * stretch) + Math.cos(ay) * R * f / 40);
        amp *= 0.5;
        f *= 2;
      }
      const a = Math.min(1, Math.max(0, (v * 0.6 + cover) * 1.6 - 0.3));
      const i = (y * N + x) * 4;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = 255;
      img.data[i + 3] = Math.round(a * 255);
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

/**
 * Builds the clouds. Returns a group with userData.update(dt, camera, mix, windTo, windMs, dark) and
 * userData.showerAt(x, z) -> 0..1 (how hard it rains there from a cumulonimbus above).
 */
export function buildClouds(seed = 1) {
  const group = new THREE.Group();
  const rand = mulberry32(seed ^ 0x51ab3c);
  // Clouds are far beyond the sea fog's range, so they fade by their own distance instead (each has
  // its own material for that), and fade more when the visibility is poor.
  // They also glow a little themselves (emissive), as real clouds scatter the daylight and are never as
  // dark underneath as a solid thing would be.
  const glowing = [];
  const cloudMat = () => {
    const m = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, transparent: true, opacity: 1, fog: false, emissive: 0x6d747c });
    glowing.push(m);
    return m;
  };

  // Each cloud: a fixed place on the tile (u, v), its own size; shown when its rank < amount × count.
  // Its shape (from its own seed) is built the first time it is shown, so the game loads faster.
  const cumulus = [];
  for (let i = 0; i < CU_COUNT; i++) {
    cumulus.push({ mesh: null, seed: rand() * 2 ** 32, u: rand() * TILE, v: rand() * TILE, y: CU_BASE + rand() * 80, rank: rand(), grow: 0 });
  }
  function buildCumulus(c) {
    const r = mulberry32(c.seed);
    c.mesh = new THREE.Mesh(clump(r, cumulusParts(r, 70 + r() * 110)), cloudMat());
    c.mesh.rotation.y = r() * Math.PI * 2;
    group.add(c.mesh);
  }
  const cb = [];
  const shaftMat = new THREE.MeshBasicMaterial({ color: 0x6f7a85, transparent: true, opacity: 0.45, depthWrite: false, side: THREE.DoubleSide });
  for (let i = 0; i < CB_COUNT; i++) {
    cb.push({ mesh: null, seed: rand() * 2 ** 32, u: rand() * TILE, v: rand() * TILE, size: 260 + rand() * 120, rank: (i + rand()) / CB_COUNT, grow: 0, x: 0, z: 0 });
  }
  function buildCumulonimbus(c) {
    const r = mulberry32(c.seed);
    c.mesh = new THREE.Mesh(clump(r, cumulonimbusParts(r, c.size), 0xf4f6f8, 0x5d6772), cloudMat());
    // The rain shaft: a cone from the cloud base down to the sea, wider at the bottom.
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(c.size * 0.75, c.size * 1.0, CU_BASE, 20, 1, true), shaftMat);
    shaft.position.y = -CU_BASE / 2;
    c.mesh.add(shaft);
    group.add(c.mesh);
  }

  // Stratus: one large layer just under the cumulus base; cirrus: one high, thin, streaky layer.
  // Both are made the first time they are seen: the patterns take a while to work out.
  function layer(size, height, repeat, color, texture) {
    texture.repeat.set(repeat, repeat);
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(size, size).rotateX(Math.PI / 2),
      new THREE.MeshBasicMaterial({ color, alphaMap: texture, transparent: true, opacity: 0, depthWrite: false, fog: false, side: THREE.DoubleSide }),
    );
    mesh.position.y = height;
    group.add(mesh);
    return mesh;
  }
  let stratus = null;
  let cirrus = null;

  let started = false;
  let driftX = 0;
  let driftZ = 0;
  const wrap = (a, centre) => a - Math.round((a - centre) / TILE) * TILE;

  const fade = (x, z, cx, cz, vis) => {
    const d = Math.hypot(x - cx, z - cz);
    const t = Math.min(1, Math.max(0, (Math.min(TILE * 0.49, 4700) - d) / 1300));
    return t * t * (3 - 2 * t) * vis;
  };
  /** visibility: 0..1 (1 in clear air); under a grey layer the clouds above it are hidden. */
  group.userData.update = (dt, camera, mix, windTo, windMs, dark = 0, visibility = 1) => {
    // At night the clouds are only faint shapes against the dark sky.
    visibility *= 1 - dark * 0.65;
    const vis = visibility * (1 - Math.min(1, mix.st * 1.2));
    for (const m of glowing) m.emissive.setRGB(0.42, 0.45, 0.48).multiplyScalar(1 - dark * 0.97);
    // Clouds drift with the wind aloft (stronger than at the surface).
    const v = 4 + windMs * 1.6;
    driftX += Math.sin(windTo) * v * dt;
    driftZ += -Math.cos(windTo) * v * dt;
    const cx = camera.position.x;
    const cz = camera.position.z;
    // Clouds grow and shrink slowly when the weather changes, instead of popping in and out
    // (but the first time, the sky is drawn as it is).
    const ease = started ? Math.min(1, dt * 0.2) : 1;
    // All the clouds of the first sky at once; later, only a few new shapes in each frame.
    let toBuild = started ? 2 : Infinity;
    started = true;
    for (const c of cumulus) {
      if (!c.mesh) {
        if (c.rank >= mix.cu || toBuild <= 0) continue;
        buildCumulus(c);
        toBuild--;
      }
      c.grow += ((c.rank < mix.cu ? 1 : 0) - c.grow) * ease;
      c.mesh.visible = c.grow > 0.02;
      if (!c.mesh.visible) continue;
      c.mesh.position.set(wrap(c.u + driftX, cx), c.y, wrap(c.v + driftZ, cz));
      c.mesh.scale.set(c.grow, c.grow * c.grow, c.grow);
      c.mesh.material.opacity = fade(c.mesh.position.x, c.mesh.position.z, cx, cz, vis);
    }
    for (const c of cb) {
      if (!c.mesh) {
        if (c.rank >= mix.cb || toBuild <= 0) continue;
        buildCumulonimbus(c);
        toBuild--;
      }
      c.grow += ((c.rank < mix.cb ? 1 : 0) - c.grow) * (started && ease < 1 ? ease * 0.5 : 1);
      c.mesh.visible = c.grow > 0.02;
      c.x = wrap(c.u + driftX, cx);
      c.z = wrap(c.v + driftZ, cz);
      if (!c.mesh.visible) continue;
      c.mesh.position.set(c.x, CU_BASE, c.z);
      c.mesh.rotation.y = -windTo + Math.PI / 2; // the anvil streams out downwind
      c.mesh.scale.set(c.grow, c.grow, c.grow);
      // A shower cloud shows below a grey layer too (it reaches down through it).
      c.mesh.material.opacity = fade(c.x, c.z, cx, cz, visibility);
    }
    if (mix.st > 0) stratus ??= layer(12000, ST_HEIGHT, 10, 0xb2bac2, noiseTexture(seed + 1, 1, 0.75));
    if (stratus) {
      stratus.visible = mix.st > 0;
      stratus.position.x = cx;
      stratus.position.z = cz;
      stratus.material.alphaMap.offset.set(-driftX / 1200, driftZ / 1200);
      stratus.material.opacity = Math.min(0.97, mix.st * 1.05);
      // Unlit (seen from below it would be in its own shadow); darker at night.
      stratus.material.color.setHex(0xb2bac2).multiplyScalar(1 - dark * 0.9);
    }
    const thin = mix.ci * 0.55 * (1 - dark);
    if (thin > 0) cirrus ??= layer(16000, CI_HEIGHT, 5, 0xffffff, noiseTexture(seed + 2, 4, 0.45));
    if (cirrus) {
      cirrus.visible = thin > 0;
      cirrus.position.x = cx;
      cirrus.position.z = cz;
      cirrus.material.alphaMap.offset.set(-driftX / 6000, driftZ / 6000);
      cirrus.material.opacity = thin;
    }
  };

  /** How hard it rains at (x, z) from the cumulonimbus clouds: 0..1. */
  group.userData.showerAt = (x, z) => {
    let r = 0;
    for (const c of cb) {
      if (c.grow < 0.3) continue;
      const d = Math.hypot(x - c.x, z - c.z);
      const R = c.size * c.grow;
      if (d < R) r = Math.max(r, Math.min(1, (1 - d / R) * 1.8) * c.grow);
    }
    return r;
  };
  return group;
}
