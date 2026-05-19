// Generate apple-touch-icon.png — white bg with pink flower
const zlib = require('zlib');
const fs = require('fs');

const SIZE = 180;
const BG_R = 0xFF, BG_G = 0xFF, BG_B = 0xFF;
const PETAL_R = 0xF0, PETAL_G = 0x80, PETAL_B = 0xA8; // pink #F080A8
const CENTER_R = 0xFF, CENTER_G = 0xEE, CENTER_B = 0x99; // light yellow

function inFlower(cx, cy, r, x, y) {
  const dx = x - cx, dy = y - cy;
  const distFromCenter = Math.sqrt(dx * dx + dy * dy);
  if (distFromCenter > r * 1.1) return false;

  const centerR = r * 0.18;
  if (distFromCenter <= centerR) return 'center';

  const petalR = r * 0.38;
  const petalOffset = r * 0.52;
  const petals = 5;
  const startAngle = -Math.PI / 2;

  for (let i = 0; i < petals; i++) {
    const angle = startAngle + (i * 2 * Math.PI) / petals;
    const pcx = cx + Math.cos(angle) * petalOffset;
    const pcy = cy + Math.sin(angle) * petalOffset;
    const pdx = x - pcx, pdy = y - pcy;
    if (Math.sqrt(pdx * pdx + pdy * pdy) <= petalR) return 'petal';
  }
  return false;
}

function inRoundedRect(cx, cy, w, h, r, x, y) {
  const hw = w / 2, hh = h / 2;
  const rx = Math.max(Math.abs(x - cx) - hw + r, 0);
  const ry = Math.max(Math.abs(y - cy) - hh + r, 0);
  return rx * rx + ry * ry <= r * r;
}

const rawData = Buffer.alloc(SIZE * SIZE * 4 + SIZE);

for (let py = 0; py < SIZE; py++) {
  const rowOffset = py * (SIZE * 4 + 1);
  rawData[rowOffset] = 0;
  for (let px = 0; px < SIZE; px++) {
    const pixelOffset = rowOffset + 1 + px * 4;
    const inBg = inRoundedRect(SIZE/2, SIZE/2, SIZE - 8, SIZE - 8, 36, px, py);
    const part = inFlower(SIZE/2, SIZE/2, 52, px, py);
    let r = BG_R, g = BG_G, b = BG_B, a = 255;
    if (!inBg) { a = 0; }
    else if (part === 'petal') { r = PETAL_R; g = PETAL_G; b = PETAL_B; }
    else if (part === 'center') { r = CENTER_R; g = CENTER_G; b = CENTER_B; }
    rawData[pixelOffset] = r;
    rawData[pixelOffset + 1] = g;
    rawData[pixelOffset + 2] = b;
    rawData[pixelOffset + 3] = a;
  }
}

function crc32(buf) {
  const table = new Int32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let j = 0; j < 8; j++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
    table[i] = c;
  }
  let crc = 0xFFFFFFFF;
  for (let i = 0; i < buf.length; i++) crc = table[(crc ^ buf[i]) & 0xFF] ^ (crc >>> 8);
  return (crc ^ 0xFFFFFFFF) >>> 0;
}

function pngChunk(type, data) {
  const typeBytes = Buffer.from(type, 'ascii');
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length, 0);
  const crcVal = Buffer.alloc(4);
  crcVal.writeUInt32BE(crc32(Buffer.concat([typeBytes, data])), 0);
  return Buffer.concat([len, typeBytes, data, crcVal]);
}

const ihdr = Buffer.alloc(13);
ihdr.writeUInt32BE(SIZE, 0); ihdr.writeUInt32BE(SIZE, 4);
ihdr[8] = 8; ihdr[9] = 6; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;

const png = Buffer.concat([
  Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
  pngChunk('IHDR', ihdr),
  pngChunk('IDAT', zlib.deflateSync(rawData)),
  pngChunk('IEND', Buffer.alloc(0)),
]);

fs.writeFileSync('img/apple-touch-icon.png', png);
console.log('Generated apple-touch-icon.png (' + png.length + ' bytes)');
