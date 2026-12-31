// Development tool: draws the generated map as a PNG seen from above, with a grid,
// so manual features (channels, shoals, landmarks) can be placed by coordinates.
// Usage: node tools/mapimage.mjs [out.png] [seed] [--raw]
//   --raw draws the terrain without the manual features from js/world-data.js.
// Grid: thin lines every 100 m, thick every 500 m, red cross at (0, 0). North is up.

import fs from 'node:fs';
import zlib from 'node:zlib';
import { WORLD } from '../js/config.js';
import { generateTerrain } from '../js/terrain.js';
import { WORLD_FEATURES } from '../js/world-data.js';
import { LESSON_WORLD, LESSON_FEATURES } from '../js/lesson-world.js';
import { COAST_WORLD, COAST_FEATURES } from '../js/lesson-coast.js';
import { placeMarks } from '../js/marks.js';

const args = process.argv.slice(2);
const raw = args.includes('--raw');
const [out = 'map.png', seedArg] = args.filter((a) => !a.startsWith('--'));
const world = args.includes('--lesson') ? LESSON_WORLD : args.includes('--coast') ? COAST_WORLD : WORLD; // --lesson, --coast: the maps of the lessons
const seed = Number(seedArg) || world.seed;
const features = !raw && seed === world.seed ? (world === LESSON_WORLD ? LESSON_FEATURES : world === COAST_WORLD ? COAST_FEATURES : WORLD_FEATURES) : null;
const terrain = generateTerrain({ ...world, seed, features });
const marks = features ? placeMarks(terrain, features) : [];

const PX = 800; // width
const mPerPx = terrain.width / PX;
const PY = Math.round(terrain.height / mPerPx);
const img = Buffer.alloc(PX * PY * 3);

function colour(h) {
  if (h >= 0) return h < 2 ? [226, 210, 150] : h < 12 ? [140, 170, 100] : [110, 130, 90];
  const d = -h;
  if (d < 1) return [200, 225, 200];
  if (d < 2) return [120, 190, 220];
  if (d < 5) return [90, 150, 200];
  if (d < 10) return [60, 110, 170];
  return [30, 60, 120];
}

for (let py = 0; py < PY; py++) {
  for (let px = 0; px < PX; px++) {
    const x = terrain.minX + (px + 0.5) * mPerPx;
    const z = terrain.minZ + (py + 0.5) * mPerPx;
    let c = colour(terrain.heightAt(x, z));
    const gx = Math.abs(((x % 100) + 100) % 100) < mPerPx;
    const gz = Math.abs(((z % 100) + 100) % 100) < mPerPx;
    const Gx = Math.abs(((x % 500) + 500) % 500) < mPerPx * 1.5;
    const Gz = Math.abs(((z % 500) + 500) % 500) < mPerPx * 1.5;
    if (Gx || Gz) c = c.map((v) => v * 0.45);
    else if (gx || gz) c = c.map((v) => v * 0.8);
    if ((Math.abs(x) < mPerPx * 2 && Math.abs(z) < 30) || (Math.abs(z) < mPerPx * 2 && Math.abs(x) < 30)) c = [255, 0, 0];
    img.set(c.map(Math.round), (py * PX + px) * 3);
  }
}

// Marks as small coloured squares.
const MARK_COLOUR = { port: [220, 30, 30], starboard: [20, 170, 60] };
for (const m of marks) {
  const c = MARK_COLOUR[m.type] || [250, 220, 0];
  const cx = Math.round((m.x - terrain.minX) / mPerPx);
  const cy = Math.round((m.z - terrain.minZ) / mPerPx);
  for (let dy = -3; dy <= 3; dy++) {
    for (let dx = -3; dx <= 3; dx++) {
      const x = cx + dx, y = cy + dy;
      if (x >= 0 && y >= 0 && x < PX && y < PY) img.set(Math.abs(dx) === 3 || Math.abs(dy) === 3 ? [0, 0, 0] : c, (y * PX + x) * 3);
    }
  }
}

// Minimal PNG encoder.
const CRC = new Int32Array(256).map((_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c;
});
function crc32(buf) {
  let c = -1;
  for (const b of buf) c = CRC[(c ^ b) & 255] ^ (c >>> 8);
  return (c ^ -1) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}
const ihdr = Buffer.alloc(13);
ihdr.writeUInt32BE(PX, 0);
ihdr.writeUInt32BE(PY, 4);
ihdr[8] = 8; ihdr[9] = 2;
const rows = Buffer.alloc(PY * (PX * 3 + 1));
for (let y = 0; y < PY; y++) img.copy(rows, y * (PX * 3 + 1) + 1, y * PX * 3, (y + 1) * PX * 3);
fs.writeFileSync(out, Buffer.concat([
  Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
  chunk('IHDR', ihdr),
  chunk('IDAT', zlib.deflateSync(rows)),
  chunk('IEND', Buffer.alloc(0)),
]));
console.log(`Wrote ${out} (${PX}x${PY}, ${mPerPx} m per pixel, ${marks.length} marks)`);
