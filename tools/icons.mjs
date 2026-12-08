// Development tool: draws the app icons (PNG) used by the web app manifest.
// Usage: node tools/icons.mjs   -> icons/icon-192.png, icons/icon-512.png, icons/icon-maskable-512.png
// The icon: a white sail and a red pennant on a dark blue sea, drawn pixel by pixel.

import fs from 'node:fs';
import zlib from 'node:zlib';

function png(size, draw) {
  const rgba = Buffer.alloc(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const c = draw(x / size, y / size);
      rgba.set(c, (y * size + x) * 4);
    }
  }
  const CRC = new Int32Array(256).map((_, n) => {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    return c;
  });
  const crc32 = (buf) => { let c = -1; for (const b of buf) c = CRC[(c ^ b) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; };
  const chunk = (type, data) => {
    const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
    const td = Buffer.concat([Buffer.from(type), data]);
    const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td));
    return Buffer.concat([len, td, crc]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4); ihdr[8] = 8; ihdr[9] = 6;
  const rows = Buffer.alloc(size * (size * 4 + 1));
  for (let y = 0; y < size; y++) rgba.copy(rows, y * (size * 4 + 1) + 1, y * size * 4, (y + 1) * size * 4);
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(rows)), chunk('IEND', Buffer.alloc(0))]);
}

// Point inside triangle
function inTri(px, py, [ax, ay], [bx, by], [cx, cy]) {
  const s = (x1, y1, x2, y2, x3, y3) => (x1 - x3) * (y2 - y3) - (x2 - x3) * (y1 - y3);
  const d1 = s(px, py, ax, ay, bx, by);
  const d2 = s(px, py, bx, by, cx, cy);
  const d3 = s(px, py, cx, cy, ax, ay);
  return !((d1 < 0 || d2 < 0 || d3 < 0) && (d1 > 0 || d2 > 0 || d3 > 0));
}

/** pad: how far the drawing is kept from the edge (maskable icons need a safe zone). */
function icon(pad) {
  const f = (v) => pad + v * (1 - 2 * pad);
  return (u, v) => {
    // background: sky above, sea below
    let c = v < f(0.68) ? [27, 58, 90, 255] : [20, 90, 130, 255];
    // waves
    if (v > f(0.68) && Math.abs(Math.sin(u * 28) * 0.012 + f(0.74) - v) < 0.008) c = [180, 215, 235, 255];
    // hull
    if (inTri(u, v, [f(0.22), f(0.64)], [f(0.80), f(0.64)], [f(0.70), f(0.72)]) || inTri(u, v, [f(0.22), f(0.64)], [f(0.70), f(0.72)], [f(0.30), f(0.72)])) c = [240, 240, 235, 255];
    // mainsail and jib
    if (inTri(u, v, [f(0.50), f(0.14)], [f(0.50), f(0.61)], [f(0.76), f(0.61)])) c = [246, 244, 238, 255];
    if (inTri(u, v, [f(0.46), f(0.22)], [f(0.46), f(0.61)], [f(0.27), f(0.61)])) c = [222, 226, 230, 255];
    // mast
    if (Math.abs(u - f(0.48)) < 0.012 && v > f(0.12) && v < f(0.64)) c = [160, 165, 170, 255];
    // pennant
    if (inTri(u, v, [f(0.49), f(0.10)], [f(0.49), f(0.15)], [f(0.62), f(0.125)])) c = [210, 30, 40, 255];
    return c;
  };
}

fs.mkdirSync('icons', { recursive: true });
fs.writeFileSync('icons/icon-192.png', png(192, icon(0.04)));
fs.writeFileSync('icons/icon-512.png', png(512, icon(0.04)));
fs.writeFileSync('icons/icon-maskable-512.png', png(512, icon(0.14)));
console.log('Wrote icons/icon-192.png, icons/icon-512.png, icons/icon-maskable-512.png');
