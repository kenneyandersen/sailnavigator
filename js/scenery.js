// Forest and towns on land, built from a few simple shapes drawn many times at once (InstancedMesh),
// placed by rules from the terrain and a seed. Nothing is stored in files.

import * as THREE from 'three';
import { mulberry32, createNoise2D } from './noise.js';

function slopeAt(terrain, x, z) {
  const d = 4;
  return Math.max(
    Math.abs(terrain.heightAt(x + d, z) - terrain.heightAt(x - d, z)),
    Math.abs(terrain.heightAt(x, z + d) - terrain.heightAt(x, z - d)),
  ) / (2 * d);
}

/**
 * Builds forest and towns. keepClear: [{x, z, r}] places where nothing should stand (landmarks, beacons).
 * towns: [{x, z, radius}]. Returns a THREE.Group.
 */
export function buildScenery(terrain, seed, towns = [], keepClear = []) {
  const group = new THREE.Group();
  const rand = mulberry32(seed ^ 0x2f6b1c3d);
  const forestNoise = createNoise2D(rand);
  const clear = (x, z, extra = 0) => keepClear.some((k) => (k.x - x) ** 2 + (k.z - z) ** 2 < (k.r + extra) ** 2);
  const inTown = (x, z) => towns.some((t) => (t.x - x) ** 2 + (t.z - z) ** 2 < t.radius * t.radius);

  // ---- Forest: cones in patches on gentle land ----
  const trees = [];
  const step = 11;
  for (let z = terrain.minZ; z < terrain.maxZ; z += step) {
    for (let x = terrain.minX; x < terrain.maxX; x += step) {
      const px = x + (rand() - 0.5) * step;
      const pz = z + (rand() - 0.5) * step;
      const h = terrain.heightAt(px, pz);
      if (h < 2.5 || h > 36) continue;
      const patch = forestNoise(px / 260, pz / 260) + forestNoise(px / 90, pz / 90) * 0.35;
      if (patch < 0.12) continue;
      if (slopeAt(terrain, px, pz) > 0.7 || clear(px, pz, 6) || inTown(px, pz)) continue;
      trees.push({ x: px, z: pz, y: h, s: 0.75 + rand() * 0.6, shade: rand() });
    }
  }
  if (trees.length) {
    const geo = new THREE.ConeGeometry(2.4, 8, 6);
    geo.translate(0, 4, 0);
    const mat = new THREE.MeshLambertMaterial({ flatShading: true });
    const mesh = new THREE.InstancedMesh(geo, mat, trees.length);
    const m = new THREE.Matrix4();
    const c = new THREE.Color();
    trees.forEach((t, i) => {
      m.makeScale(t.s, t.s * (0.9 + t.shade * 0.4), t.s);
      m.setPosition(t.x, t.y - 0.4, t.z);
      mesh.setMatrixAt(i, m);
      mesh.setColorAt(i, c.setHSL(0.27 + t.shade * 0.06, 0.45, 0.17 + t.shade * 0.08));
    });
    group.add(mesh);
  }

  // ---- Towns: houses with pitched roofs around a centre ----
  const houses = [];
  for (const town of towns) {
    const tries = Math.round(town.radius * town.radius * 0.011);
    for (let i = 0; i < tries; i++) {
      const a = rand() * Math.PI * 2;
      const r = Math.sqrt(rand()) * town.radius;
      const x = town.x + Math.cos(a) * r;
      const z = town.z + Math.sin(a) * r;
      const h = terrain.heightAt(x, z);
      if (h < 1.5 || h > 30 || slopeAt(terrain, x, z) > 0.45 || clear(x, z, 4)) continue;
      if (houses.some((o) => (o.x - x) ** 2 + (o.z - z) ** 2 < 13 * 13)) continue;
      houses.push({ x, z, y: h, rot: Math.floor(rand() * 4) * (Math.PI / 2) + (rand() - 0.5) * 0.4, w: 5 + rand() * 3, l: 8 + rand() * 5, kind: rand() });
    }
  }
  if (houses.length) {
    const wallGeo = new THREE.BoxGeometry(1, 1, 1);
    wallGeo.translate(0, 0.5, 0);
    const roofGeo = new THREE.CylinderGeometry(0.62, 0.62, 1, 3).rotateX(-Math.PI / 2);
    roofGeo.translate(0, 0.31, 0);
    const walls = new THREE.InstancedMesh(wallGeo, new THREE.MeshLambertMaterial(), houses.length);
    const roofs = new THREE.InstancedMesh(roofGeo, new THREE.MeshLambertMaterial({ flatShading: true }), houses.length);
    const WALLS = [0xf3efe4, 0xf0d98c, 0xc8553d, 0xe8e2d0, 0x9c3b2e];
    const ROOFS = [0x7a2e22, 0x3a3a3a, 0x8a4a2a];
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const s = new THREE.Vector3();
    const p = new THREE.Vector3();
    const c = new THREE.Color();
    const up = new THREE.Vector3(0, 1, 0);
    houses.forEach((hs, i) => {
      q.setFromAxisAngle(up, hs.rot);
      const wallH = 3.2;
      m.compose(p.set(hs.x, hs.y - 0.6, hs.z), q, s.set(hs.w, wallH + 0.6, hs.l));
      walls.setMatrixAt(i, m);
      walls.setColorAt(i, c.setHex(WALLS[Math.floor(hs.kind * WALLS.length)]));
      m.compose(p.set(hs.x, hs.y + wallH, hs.z), q, s.set(hs.w * 1.15, hs.w * 0.9, hs.l * 1.05));
      roofs.setMatrixAt(i, m);
      roofs.setColorAt(i, c.setHex(ROOFS[Math.floor((hs.kind * 7) % 1 * ROOFS.length)]));
    });
    group.add(walls, roofs);
  }
  group.userData = { trees: trees.length, houses: houses.length };
  return group;
}
