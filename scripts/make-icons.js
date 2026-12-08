// Draws the SailDues app icons (a white sailboat on sea blue) as PNG files.
// No image libraries needed: shapes are filled pixel by pixel with 4x4 anti-aliasing.
// Run:  node scripts/make-icons.js
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const BLUE = [11, 79, 138, 255]; // #0b4f8a, same as the app's primary color
const WHITE = [255, 255, 255, 255];
const CLEAR = [0, 0, 0, 0];

// The boat, in a 0..1 square: mainsail, jib and hull
const BOAT = [
  [[0.52, 0.16], [0.52, 0.64], [0.76, 0.64]],
  [[0.47, 0.24], [0.47, 0.64], [0.27, 0.64]],
  [[0.22, 0.69], [0.82, 0.69], [0.72, 0.8], [0.32, 0.8]],
];

function inside(poly, x, y) {
  let hit = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i];
    const [xj, yj] = poly[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) hit = !hit;
  }
  return hit;
}

// Rounded square mask (for the favicon)
function inRoundRect(x, y, r) {
  const cx = Math.min(Math.max(x, r), 1 - r);
  const cy = Math.min(Math.max(y, r), 1 - r);
  return (x - cx) ** 2 + (y - cy) ** 2 <= r * r;
}

// scale: how big the boat is (1 = full size), bg: background color, rounded: favicon corners
function draw(size, { scale = 1, bg = BLUE, fg = WHITE, rounded = 0 }) {
  const px = Buffer.alloc(size * size * 4);
  const S = 4; // samples per pixel side
  const shapes = BOAT.map((poly) => poly.map(([x, y]) => [0.5 + (x - 0.5) * scale, 0.5 + (y - 0.48) * scale]));
  for (let py = 0; py < size; py++) {
    for (let pxl = 0; pxl < size; pxl++) {
      let boat = 0;
      let back = 0;
      for (let sy = 0; sy < S; sy++) {
        for (let sx = 0; sx < S; sx++) {
          const x = (pxl + (sx + 0.5) / S) / size;
          const y = (py + (sy + 0.5) / S) / size;
          if (rounded && !inRoundRect(x, y, rounded)) continue;
          if (shapes.some((p) => inside(p, x, y))) boat++;
          else back++;
        }
      }
      const n = S * S;
      const fa = (boat / n) * (fg[3] / 255);
      const ba = (back / n) * (bg[3] / 255);
      const a = fa + ba;
      const i = (py * size + pxl) * 4;
      for (let k = 0; k < 3; k++) px[i + k] = a ? Math.round((fg[k] * fa + bg[k] * ba) / a) : 0;
      px[i + 3] = Math.round(a * 255);
    }
  }
  return png(size, px);
}

function png(size, rgba) {
  const raw = Buffer.alloc((size * 4 + 1) * size);
  for (let y = 0; y < size; y++) {
    raw[y * (size * 4 + 1)] = 0;
    rgba.copy(raw, y * (size * 4 + 1) + 1, y * size * 4, (y + 1) * size * 4);
  }
  const chunk = (type, data) => {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length);
    const td = Buffer.concat([Buffer.from(type), data]);
    const crc = Buffer.alloc(4);
    crc.writeUInt32BE(zlib.crc32(td));
    return Buffer.concat([len, td, crc]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr),
    chunk('IDAT', zlib.deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

const out = path.join(__dirname, '..', 'assets', 'images');
const files = {
  'icon.png': draw(1024, { scale: 0.9 }),
  'android-icon-background.png': draw(512, { scale: 0, bg: BLUE }),
  'android-icon-foreground.png': draw(512, { scale: 0.62, bg: CLEAR }), // inside Android's safe zone
  'android-icon-monochrome.png': draw(432, { scale: 0.62, bg: CLEAR }),
  'splash-icon.png': draw(512, { scale: 1, bg: CLEAR }),
  'favicon.png': draw(48, { scale: 0.95, rounded: 0.22 }),
};
for (const [name, data] of Object.entries(files)) {
  fs.writeFileSync(path.join(out, name), data);
  console.log('wrote', name, data.length, 'bytes');
}
