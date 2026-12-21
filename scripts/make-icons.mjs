// Draws the app icons as PNG with no external assets or fonts.
// Mark: a gold "K" from the Kapampangan word for the letter, on deep maroon,
// with a gold dot above it that echoes the dictionary's diacritics.
import fs from 'node:fs/promises';
import zlib from 'node:zlib';
import path from 'node:path';

const OUT = path.resolve('public/icons');

const MAROON = [0x5d, 0x12, 0x1e];
const GOLD = [0xc4, 0x9e, 0x3c];

function crc32(buf) {
  let c;
  const table = crc32.table || (crc32.table = (() => {
    const t = new Uint32Array(256);
    for (let n = 0; n < 256; n++) {
      c = n;
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      t[n] = c >>> 0;
    }
    return t;
  })());
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i++) crc = table[(crc ^ buf[i]) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const t = Buffer.from(type, 'ascii');
  const body = Buffer.concat([t, data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body), 0);
  return Buffer.concat([len, body, crc]);
}

function png(width, height, rgba) {
  const raw = Buffer.alloc((width * 4 + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (width * 4 + 1)] = 0;
    rgba.copy(raw, y * (width * 4 + 1) + 1, y * width * 4, (y + 1) * width * 4);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', zlib.deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

// --- geometry (in a 512x512 space) --------------------------------------
const strokes = [
  // vertical stem
  [176, 124, 176, 392, 62],
  // upper arm
  [176, 258, 344, 122, 62],
  // lower arm
  [176, 258, 344, 398, 62],
];
const dot = { x: 176, y: 82, r: 22 };

function distToSegment(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len2 = dx * dx + dy * dy;
  let t = len2 ? ((px - x1) * dx + (py - y1) * dy) / len2 : 0;
  t = Math.max(0, Math.min(1, t));
  const cx = x1 + t * dx;
  const cy = y1 + t * dy;
  return Math.hypot(px - cx, py - cy);
}

function roundedRectInside(px, py, size, radius) {
  const x = Math.min(Math.max(px, radius), size - radius);
  const y = Math.min(Math.max(py, radius), size - radius);
  return Math.hypot(px - x, py - y) <= radius;
}

function render(size, { maskable = false } = {}) {
  const SS = 4;
  const K = size / 512;
  const radius = maskable ? 0 : 512 * 0.22;
  const artScale = maskable ? 0.78 : 1; // keep art inside the safe zone
  const buf = Buffer.alloc(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let bgA = 0;
      let goldA = 0;
      for (let sy = 0; sy < SS; sy++) {
        for (let sx = 0; sx < SS; sx++) {
          const px = (x + (sx + 0.5) / SS) / K;
          const py = (y + (sy + 0.5) / SS) / K;
          if (roundedRectInside(px, py, 512, radius)) bgA++;
          // art space centered and scaled
          const ax = (px - 256) / artScale + 256;
          const ay = (py - 256) / artScale + 256;
          let hit = 0;
          for (const s of strokes) {
            if (distToSegment(ax, ay, s[0], s[1], s[2], s[3]) <= s[4] / 2) { hit = 1; break; }
          }
          if (!hit && Math.hypot(ax - dot.x, ay - dot.y) <= dot.r) hit = 1;
          if (hit) goldA++;
        }
      }
      const total = SS * SS;
      const a = bgA / total;
      const g = Math.min(goldA / total, a);
      const i = (y * size + x) * 4;
      // composite gold over maroon, then alpha
      const r = Math.round(MAROON[0] * (1 - g) + GOLD[0] * g);
      const gg = Math.round(MAROON[1] * (1 - g) + GOLD[1] * g);
      const b = Math.round(MAROON[2] * (1 - g) + GOLD[2] * g);
      buf[i] = r;
      buf[i + 1] = gg;
      buf[i + 2] = b;
      buf[i + 3] = Math.round(a * 255);
    }
  }
  return png(size, size, buf);
}

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <rect width="512" height="512" rx="112" fill="#5d121e"/>
  <g fill="none" stroke="#c49e3c" stroke-width="62" stroke-linecap="round" stroke-linejoin="round">
    <path d="M176 124v268"/>
    <path d="M176 258L344 122"/>
    <path d="M176 258l168 140"/>
  </g>
  <circle cx="176" cy="82" r="22" fill="#c49e3c"/>
</svg>
`;

await fs.mkdir(OUT, { recursive: true });
await fs.writeFile(path.join(OUT, 'icon-192.png'), render(192));
await fs.writeFile(path.join(OUT, 'icon-512.png'), render(512));
await fs.writeFile(path.join(OUT, 'maskable-512.png'), render(512, { maskable: true }));
await fs.writeFile(path.join(OUT, 'apple-touch-icon-180.png'), render(180));
await fs.writeFile(path.join(OUT, 'favicon.svg'), svg);
console.log('icons written');
