/**
 * Generates assets/placeholder.png using only Node.js built-ins (no ImageMagick needed).
 * Creates a 400×300 solid grey PNG (#CCCCCC).
 * Safe to re-run: skips creation if the file already exists.
 */

'use strict';

const { deflateSync } = require('zlib');
const { writeFileSync, mkdirSync, existsSync } = require('fs');
const { join } = require('path');

// ---------------------------------------------------------------------------
// Minimal PNG encoder
// ---------------------------------------------------------------------------

function makeCrcTable() {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    }
    table[n] = c;
  }
  return table;
}

const CRC_TABLE = makeCrcTable();

function crc32(data) {
  let crc = 0xffffffff;
  for (const byte of data) {
    crc = (CRC_TABLE[(crc ^ byte) & 0xff] ^ (crc >>> 8)) >>> 0;
  }
  return ((crc ^ 0xffffffff) >>> 0);
}

function pngChunk(type, data) {
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32BE(data.length);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])));
  return Buffer.concat([lenBuf, typeBuf, data, crcBuf]);
}

function createGreyPNG(width, height, grey) {
  // IHDR: width, height, bit-depth=8, color-type=0 (greyscale)
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 0; // greyscale

  // Raw scanlines: filter byte (None=0) + one grey byte per pixel
  const raw = Buffer.alloc(height * (1 + width));
  for (let y = 0; y < height; y++) {
    const off = y * (1 + width);
    raw[off] = 0; // filter: None
    raw.fill(grey, off + 1, off + 1 + width);
  }

  const idat = deflateSync(raw);
  const sig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  return Buffer.concat([sig, pngChunk('IHDR', ihdr), pngChunk('IDAT', idat), pngChunk('IEND', Buffer.alloc(0))]);
}

// ---------------------------------------------------------------------------
// Write file
// ---------------------------------------------------------------------------

const assetsDir = join(process.cwd(), 'assets');
const outPath = join(assetsDir, 'placeholder.png');

if (!existsSync(assetsDir)) {
  mkdirSync(assetsDir, { recursive: true });
}

if (!existsSync(outPath)) {
  const png = createGreyPNG(400, 300, 204); // #CCCCCC
  writeFileSync(outPath, png);
  console.log('[imageserver] Created', outPath);
} else {
  console.log('[imageserver] Placeholder already exists:', outPath);
}
