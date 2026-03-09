/**
 * Placeholder Asset Generator
 * Generates all game assets as pixel art PNGs using pure Node.js (no dependencies).
 * Run: node scripts/generate-placeholders.js
 *
 * These are temporary — replace with real sprites later.
 */

import { createWriteStream, mkdirSync } from 'fs';
import { deflateSync } from 'zlib';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '..');
const ASSETS = join(ROOT, 'public', 'assets');

// ==================== MINI PNG ENCODER ====================

function createPNG(width, height, pixels) {
  // pixels: Uint8Array of RGBA data (width * height * 4 bytes)
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

  // IHDR
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // color type: RGBA
  ihdr[10] = 0; // compression
  ihdr[11] = 0; // filter
  ihdr[12] = 0; // interlace

  // Raw image data with filter byte (0 = None) prepended to each row
  const rawData = Buffer.alloc(height * (1 + width * 4));
  for (let y = 0; y < height; y++) {
    rawData[y * (1 + width * 4)] = 0; // filter: None
    for (let x = 0; x < width; x++) {
      const srcIdx = (y * width + x) * 4;
      const dstIdx = y * (1 + width * 4) + 1 + x * 4;
      rawData[dstIdx] = pixels[srcIdx];     // R
      rawData[dstIdx + 1] = pixels[srcIdx + 1]; // G
      rawData[dstIdx + 2] = pixels[srcIdx + 2]; // B
      rawData[dstIdx + 3] = pixels[srcIdx + 3]; // A
    }
  }

  const compressedData = deflateSync(rawData);

  function makeChunk(type, data) {
    const typeBuffer = Buffer.from(type, 'ascii');
    const length = Buffer.alloc(4);
    length.writeUInt32BE(data.length, 0);
    const combined = Buffer.concat([typeBuffer, data]);
    const crc = crc32(combined);
    const crcBuf = Buffer.alloc(4);
    crcBuf.writeUInt32BE(crc, 0);
    return Buffer.concat([length, combined, crcBuf]);
  }

  const ihdrChunk = makeChunk('IHDR', ihdr);
  const idatChunk = makeChunk('IDAT', compressedData);
  const iendChunk = makeChunk('IEND', Buffer.alloc(0));

  return Buffer.concat([signature, ihdrChunk, idatChunk, iendChunk]);
}

// CRC32 table
const crcTable = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) {
    if (c & 1) c = 0xedb88320 ^ (c >>> 1);
    else c = c >>> 1;
  }
  crcTable[n] = c;
}

function crc32(buf) {
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    crc = crcTable[(crc ^ buf[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

// ==================== PIXEL ART DRAWING HELPERS ====================

class Canvas {
  constructor(w, h) {
    this.w = w;
    this.h = h;
    this.data = new Uint8Array(w * h * 4); // RGBA
  }

  setPixel(x, y, r, g, b, a = 255) {
    x = Math.floor(x);
    y = Math.floor(y);
    if (x < 0 || x >= this.w || y < 0 || y >= this.h) return;
    const i = (y * this.w + x) * 4;
    this.data[i] = r;
    this.data[i + 1] = g;
    this.data[i + 2] = b;
    this.data[i + 3] = a;
  }

  fillRect(x, y, w, h, r, g, b, a = 255) {
    for (let dy = 0; dy < h; dy++) {
      for (let dx = 0; dx < w; dx++) {
        this.setPixel(x + dx, y + dy, r, g, b, a);
      }
    }
  }

  fillCircle(cx, cy, radius, r, g, b, a = 255) {
    for (let dy = -radius; dy <= radius; dy++) {
      for (let dx = -radius; dx <= radius; dx++) {
        if (dx * dx + dy * dy <= radius * radius) {
          this.setPixel(cx + dx, cy + dy, r, g, b, a);
        }
      }
    }
  }

  // Draw a simple pixel pattern from a string grid
  drawPattern(x, y, pattern, colorMap) {
    const lines = pattern.trim().split('\n');
    for (let row = 0; row < lines.length; row++) {
      const line = lines[row].trim();
      for (let col = 0; col < line.length; col++) {
        const ch = line[col];
        if (ch === '.' || ch === ' ') continue;
        const color = colorMap[ch];
        if (color) {
          this.setPixel(x + col, y + row, ...color);
        }
      }
    }
  }

  toPNG() {
    return createPNG(this.w, this.h, this.data);
  }

  save(relativePath) {
    const fullPath = join(ASSETS, relativePath);
    mkdirSync(dirname(fullPath), { recursive: true });
    const ws = createWriteStream(fullPath);
    ws.write(this.toPNG());
    ws.end();
    console.log(`  ✓ ${relativePath}`);
  }
}

// ==================== COLOR PALETTE ====================

const C = {
  // Mario / Kshitish
  HAT: [228, 0, 0],         // Red hat
  SKIN: [255, 200, 150],    // Skin
  SHIRT: [228, 0, 0],       // Red shirt
  OVERALLS: [0, 0, 200],    // Blue overalls
  SHOES: [100, 50, 0],      // Brown shoes
  HAIR: [80, 40, 0],        // Brown hair

  // Princess / Ritisha
  P_DRESS: [255, 130, 200],  // Pink dress
  P_HAIR: [60, 30, 10],      // Dark hair
  P_CROWN: [255, 215, 0],    // Gold crown
  P_SKIN: [255, 210, 170],   // Skin

  // Goomba
  G_BODY: [165, 80, 30],     // Brown body
  G_FACE: [255, 200, 150],   // Face
  G_FEET: [50, 30, 10],      // Dark feet

  // Tiles
  GROUND_TOP: [100, 200, 50],  // Green grass
  GROUND: [180, 120, 60],      // Brown dirt
  BRICK: [200, 100, 50],       // Brick red/brown
  BRICK_LINE: [150, 70, 30],   // Brick mortar
  HARD: [120, 120, 140],       // Stone grey
  PIPE_GREEN: [0, 168, 0],     // Pipe green
  PIPE_DARK: [0, 120, 0],      // Pipe dark green
  CASTLE_GREY: [180, 180, 180], // Castle
  CASTLE_DARK: [130, 130, 130], // Castle dark
  Q_YELLOW: [255, 200, 0],     // Question block yellow
  Q_DARK: [200, 150, 0],       // Question block outline
  EMPTY: [150, 100, 50],       // Empty/used block

  // Heart
  HEART_RED: [230, 50, 80],
  HEART_PINK: [255, 100, 130],

  // Sky / BG
  SKY: [92, 148, 252],
  CLOUD: [255, 255, 255],
  HILL_GREEN: [80, 180, 70],
  HILL_DARK: [50, 140, 40],

  // Rose / Power-up
  ROSE_RED: [220, 30, 60],
  ROSE_GREEN: [30, 140, 30],

  // Flag
  FLAG_WHITE: [255, 255, 255],
  FLAG_POLE: [100, 100, 100],
  FLAG_RED: [220, 40, 40],

  // Transparent
  CLEAR: [0, 0, 0, 0],
};

// ==================== GENERATE SPRITES ====================

function generatePlayerSmall() {
  // 6 frames × 32×32: idle, run1, run2, run3, jump, death
  const canvas = new Canvas(192, 32);

  // Helper to draw a mario-like character in a frame
  function drawMario(offsetX, pose) {
    const o = offsetX;

    // Hat (always)
    canvas.fillRect(o + 10, 4, 14, 4, ...C.HAT);
    canvas.fillRect(o + 8, 6, 18, 3, ...C.HAT);

    // Hair
    canvas.fillRect(o + 8, 9, 4, 3, ...C.HAIR);

    // Face
    canvas.fillRect(o + 12, 9, 10, 5, ...C.SKIN);

    // Eyes
    canvas.setPixel(o + 14, 10, 0, 0, 0);
    canvas.setPixel(o + 18, 10, 0, 0, 0);

    // Mustache replacement — smile
    canvas.fillRect(o + 14, 13, 5, 1, 180, 60, 60);

    // Body/Shirt
    canvas.fillRect(o + 10, 14, 12, 6, ...C.SHIRT);

    // Overalls
    canvas.fillRect(o + 10, 18, 12, 5, ...C.OVERALLS);
    // Suspender straps
    canvas.fillRect(o + 12, 14, 2, 4, ...C.OVERALLS);
    canvas.fillRect(o + 18, 14, 2, 4, ...C.OVERALLS);

    if (pose === 'idle' || pose === 'run1' || pose === 'run3') {
      // Arms at sides
      canvas.fillRect(o + 7, 15, 3, 4, ...C.SKIN);
      canvas.fillRect(o + 22, 15, 3, 4, ...C.SKIN);
      // Legs together
      canvas.fillRect(o + 11, 23, 4, 5, ...C.OVERALLS);
      canvas.fillRect(o + 17, 23, 4, 5, ...C.OVERALLS);
      // Shoes
      canvas.fillRect(o + 10, 27, 5, 3, ...C.SHOES);
      canvas.fillRect(o + 17, 27, 5, 3, ...C.SHOES);
    } else if (pose === 'run2') {
      // Running — legs apart
      canvas.fillRect(o + 7, 15, 3, 4, ...C.SKIN);
      canvas.fillRect(o + 22, 15, 3, 4, ...C.SKIN);
      canvas.fillRect(o + 9, 23, 4, 5, ...C.OVERALLS);
      canvas.fillRect(o + 19, 23, 4, 5, ...C.OVERALLS);
      canvas.fillRect(o + 8, 27, 5, 3, ...C.SHOES);
      canvas.fillRect(o + 19, 27, 5, 3, ...C.SHOES);
    } else if (pose === 'jump') {
      // Arms up
      canvas.fillRect(o + 6, 11, 3, 4, ...C.SKIN);
      canvas.fillRect(o + 23, 11, 3, 4, ...C.SKIN);
      // Legs together but tucked
      canvas.fillRect(o + 11, 23, 4, 3, ...C.OVERALLS);
      canvas.fillRect(o + 17, 23, 4, 3, ...C.OVERALLS);
      canvas.fillRect(o + 10, 26, 5, 2, ...C.SHOES);
      canvas.fillRect(o + 17, 26, 5, 2, ...C.SHOES);
    } else if (pose === 'death') {
      // X eyes
      canvas.setPixel(o + 13, 10, 200, 0, 0);
      canvas.setPixel(o + 15, 10, 200, 0, 0);
      canvas.setPixel(o + 17, 10, 200, 0, 0);
      canvas.setPixel(o + 19, 10, 200, 0, 0);
      canvas.setPixel(o + 14, 11, 200, 0, 0);
      canvas.setPixel(o + 18, 11, 200, 0, 0);
      // Mouth open
      canvas.fillRect(o + 14, 13, 5, 2, 100, 0, 0);
      // Arms at sides
      canvas.fillRect(o + 7, 15, 3, 4, ...C.SKIN);
      canvas.fillRect(o + 22, 15, 3, 4, ...C.SKIN);
      // Legs together
      canvas.fillRect(o + 11, 23, 4, 5, ...C.OVERALLS);
      canvas.fillRect(o + 17, 23, 4, 5, ...C.OVERALLS);
      canvas.fillRect(o + 10, 27, 5, 3, ...C.SHOES);
      canvas.fillRect(o + 17, 27, 5, 3, ...C.SHOES);
    }
  }

  drawMario(0, 'idle');
  drawMario(32, 'run1');
  drawMario(64, 'run2');
  drawMario(96, 'run3');
  drawMario(128, 'jump');
  drawMario(160, 'death');

  canvas.save('sprites/player-small.png');
}

function generatePlayerBig() {
  // 5 frames × 32×64: idle, run1, run2, run3, jump
  const canvas = new Canvas(160, 64);

  function drawBigMario(offsetX, pose) {
    const o = offsetX;
    // Scaled-up version - taller body

    // Hat
    canvas.fillRect(o + 8, 4, 18, 6, ...C.HAT);
    canvas.fillRect(o + 6, 8, 22, 4, ...C.HAT);

    // Hair
    canvas.fillRect(o + 6, 12, 6, 4, ...C.HAIR);

    // Face
    canvas.fillRect(o + 12, 12, 12, 8, ...C.SKIN);
    // Eyes
    canvas.setPixel(o + 15, 14, 0, 0, 0);
    canvas.setPixel(o + 16, 14, 0, 0, 0);
    canvas.setPixel(o + 20, 14, 0, 0, 0);
    canvas.setPixel(o + 21, 14, 0, 0, 0);
    // Smile
    canvas.fillRect(o + 15, 18, 7, 1, 180, 60, 60);

    // Body/Shirt
    canvas.fillRect(o + 8, 20, 16, 10, ...C.SHIRT);

    // Overalls
    canvas.fillRect(o + 8, 28, 16, 12, ...C.OVERALLS);
    canvas.fillRect(o + 11, 22, 3, 6, ...C.OVERALLS);
    canvas.fillRect(o + 18, 22, 3, 6, ...C.OVERALLS);

    // Arms
    canvas.fillRect(o + 4, 22, 4, 7, ...C.SKIN);
    canvas.fillRect(o + 24, 22, 4, 7, ...C.SKIN);

    if (pose === 'idle' || pose === 'run1' || pose === 'run3') {
      canvas.fillRect(o + 9, 40, 6, 12, ...C.OVERALLS);
      canvas.fillRect(o + 17, 40, 6, 12, ...C.OVERALLS);
      canvas.fillRect(o + 8, 52, 7, 5, ...C.SHOES);
      canvas.fillRect(o + 17, 52, 7, 5, ...C.SHOES);
    } else if (pose === 'run2') {
      canvas.fillRect(o + 6, 40, 6, 12, ...C.OVERALLS);
      canvas.fillRect(o + 20, 40, 6, 12, ...C.OVERALLS);
      canvas.fillRect(o + 5, 52, 7, 5, ...C.SHOES);
      canvas.fillRect(o + 20, 52, 7, 5, ...C.SHOES);
    } else if (pose === 'jump') {
      canvas.fillRect(o + 9, 40, 6, 8, ...C.OVERALLS);
      canvas.fillRect(o + 17, 40, 6, 8, ...C.OVERALLS);
      canvas.fillRect(o + 8, 48, 7, 4, ...C.SHOES);
      canvas.fillRect(o + 17, 48, 7, 4, ...C.SHOES);
    }
  }

  drawBigMario(0, 'idle');
  drawBigMario(32, 'run1');
  drawBigMario(64, 'run2');
  drawBigMario(96, 'run3');
  drawBigMario(128, 'jump');

  canvas.save('sprites/player-big.png');
}

function generateGoomba() {
  // 3 frames × 32×32: walk1, walk2, squash
  const canvas = new Canvas(96, 32);

  function drawGoomba(ox, pose) {
    if (pose === 'squash') {
      // Flat squashed goomba
      canvas.fillRect(ox + 4, 24, 24, 6, ...C.G_BODY);
      canvas.fillRect(ox + 6, 22, 20, 4, ...C.G_FACE);
      canvas.setPixel(ox + 10, 23, 0, 0, 0);
      canvas.setPixel(ox + 20, 23, 0, 0, 0);
      return;
    }

    // Body (mushroom shape)
    canvas.fillCircle(ox + 16, 12, 10, ...C.G_BODY);
    // Face area
    canvas.fillRect(ox + 8, 12, 16, 6, ...C.G_FACE);
    // Eyes (angry)
    canvas.fillRect(ox + 10, 13, 3, 3, 255, 255, 255);
    canvas.fillRect(ox + 19, 13, 3, 3, 255, 255, 255);
    canvas.setPixel(ox + 11, 14, 0, 0, 0);
    canvas.setPixel(ox + 20, 14, 0, 0, 0);
    // Eyebrows
    canvas.fillRect(ox + 10, 12, 3, 1, 0, 0, 0);
    canvas.fillRect(ox + 19, 12, 3, 1, 0, 0, 0);

    // Mouth
    canvas.fillRect(ox + 13, 17, 6, 2, 200, 100, 80);

    // Body stem
    canvas.fillRect(ox + 10, 18, 12, 6, ...C.G_BODY);

    // Feet
    if (pose === 'walk1') {
      canvas.fillRect(ox + 6, 24, 8, 5, ...C.G_FEET);
      canvas.fillRect(ox + 18, 24, 8, 5, ...C.G_FEET);
    } else {
      canvas.fillRect(ox + 8, 24, 8, 5, ...C.G_FEET);
      canvas.fillRect(ox + 16, 24, 8, 5, ...C.G_FEET);
    }
  }

  drawGoomba(0, 'walk1');
  drawGoomba(32, 'walk2');
  drawGoomba(64, 'squash');

  canvas.save('sprites/goomba.png');
}

function generateHeartCoin() {
  // 4 frames × 24×24: spin animation (heart rotating)
  const canvas = new Canvas(96, 24);

  function drawHeart(ox, w) {
    // w controls horizontal squish for spin effect
    const cx = ox + 12;
    const cy = 12;

    // Draw heart shape
    for (let y = 0; y < 24; y++) {
      for (let x = 0; x < 24; x++) {
        const px = (x - 12) / Math.max(w, 0.3);
        const py = y - 12;
        // Heart equation
        const eq = (px * px + py * py - 7 * 7);
        const heartTest = eq * eq * eq - px * px * py * py * py;
        if (heartTest < 0) {
          const shade = heartTest < -5000 ? C.HEART_RED : C.HEART_PINK;
          canvas.setPixel(ox + x, y, ...shade);
        }
      }
    }
  }

  drawHeart(0, 1.0);   // Full
  drawHeart(24, 0.6);  // Slightly squished
  drawHeart(48, 0.2);  // Very squished (edge view)
  drawHeart(72, 0.6);  // Slightly squished

  canvas.save('sprites/heart-coin.png');
}

function generateQuestionBlock() {
  // 3 frames × 32×32: pulsing animation
  const canvas = new Canvas(96, 32);

  function drawQBlock(ox, brightness) {
    const yr = Math.round(255 * brightness);
    const yg = Math.round(200 * brightness);
    const bg = [yr, yg, 0];
    const dk = [Math.round(200 * brightness), Math.round(150 * brightness), 0];

    // Block background
    canvas.fillRect(ox, 0, 32, 32, ...bg);

    // Border
    for (let i = 0; i < 32; i++) {
      canvas.setPixel(ox + i, 0, ...dk);
      canvas.setPixel(ox + i, 31, ...dk);
      canvas.setPixel(ox, i, ...dk);
      canvas.setPixel(ox + 31, i, ...dk);
    }

    // Inner border
    canvas.fillRect(ox + 1, 1, 30, 1, 255, 255, 200);
    canvas.fillRect(ox + 1, 1, 1, 30, 255, 255, 200);

    // Question mark "?"
    canvas.fillRect(ox + 12, 6, 8, 3, 255, 255, 255);
    canvas.fillRect(ox + 17, 9, 3, 3, 255, 255, 255);
    canvas.fillRect(ox + 14, 12, 3, 3, 255, 255, 255);
    canvas.fillRect(ox + 14, 12, 3, 6, 255, 255, 255);
    canvas.fillRect(ox + 14, 20, 3, 3, 255, 255, 255);

    // Rivets (corners)
    canvas.fillRect(ox + 3, 3, 3, 3, ...dk);
    canvas.fillRect(ox + 26, 3, 3, 3, ...dk);
    canvas.fillRect(ox + 3, 26, 3, 3, ...dk);
    canvas.fillRect(ox + 26, 26, 3, 3, ...dk);
  }

  drawQBlock(0, 1.0);
  drawQBlock(32, 0.85);
  drawQBlock(64, 1.0);

  canvas.save('sprites/question-block.png');
}

function generatePrincess() {
  // 1 frame 32×32
  const canvas = new Canvas(32, 32);

  // Crown
  canvas.fillRect(10, 1, 12, 3, ...C.P_CROWN);
  canvas.fillRect(12, 0, 2, 1, ...C.P_CROWN);
  canvas.fillRect(18, 0, 2, 1, ...C.P_CROWN);
  canvas.fillRect(15, 0, 2, 1, ...C.P_CROWN);

  // Hair
  canvas.fillRect(8, 4, 16, 6, ...C.P_HAIR);
  canvas.fillRect(6, 8, 4, 8, ...C.P_HAIR);
  canvas.fillRect(22, 8, 4, 8, ...C.P_HAIR);

  // Face
  canvas.fillRect(10, 7, 12, 7, ...C.P_SKIN);
  // Eyes
  canvas.setPixel(13, 9, 0, 100, 0);
  canvas.setPixel(14, 9, 0, 100, 0);
  canvas.setPixel(18, 9, 0, 100, 0);
  canvas.setPixel(19, 9, 0, 100, 0);
  // Smile
  canvas.fillRect(14, 12, 5, 1, 220, 100, 100);

  // Dress
  canvas.fillRect(9, 14, 14, 8, ...C.P_DRESS);
  // Dress flare
  canvas.fillRect(7, 22, 18, 6, ...C.P_DRESS);
  canvas.fillRect(6, 26, 20, 4, ...C.P_DRESS);

  // Arms
  canvas.fillRect(6, 15, 3, 5, ...C.P_SKIN);
  canvas.fillRect(23, 15, 3, 5, ...C.P_SKIN);

  // Shoes
  canvas.fillRect(8, 29, 6, 2, 200, 100, 150);
  canvas.fillRect(18, 29, 6, 2, 200, 100, 150);

  canvas.save('sprites/princess.png');
}

function generatePowerupRose() {
  const canvas = new Canvas(28, 28);

  // Stem
  canvas.fillRect(13, 14, 2, 12, ...C.ROSE_GREEN);

  // Leaves
  canvas.fillRect(10, 18, 3, 2, ...C.ROSE_GREEN);
  canvas.fillRect(15, 20, 3, 2, ...C.ROSE_GREEN);

  // Rose petals (circle cluster)
  canvas.fillCircle(14, 8, 6, ...C.ROSE_RED);
  canvas.fillCircle(11, 6, 3, 255, 80, 100);
  canvas.fillCircle(17, 6, 3, 255, 80, 100);
  canvas.fillCircle(14, 4, 3, 230, 50, 70);

  // Center
  canvas.fillCircle(14, 8, 2, 200, 30, 50);

  canvas.save('sprites/powerup-rose.png');
}

// ==================== GENERATE TILES ====================

function generateGroundTile() {
  const canvas = new Canvas(32, 32);

  // Grass top
  canvas.fillRect(0, 0, 32, 6, ...C.GROUND_TOP);
  // Grass blades
  for (let x = 0; x < 32; x += 3) {
    canvas.fillRect(x, 0, 1, 2, 120, 220, 80);
  }

  // Dirt
  canvas.fillRect(0, 6, 32, 26, ...C.GROUND);
  // Dirt texture
  for (let y = 8; y < 32; y += 5) {
    for (let x = 2; x < 30; x += 7) {
      canvas.fillRect(x, y, 3, 2, 160, 100, 50);
    }
  }

  canvas.save('tiles/ground.png');
}

function generateBrickTile() {
  const canvas = new Canvas(32, 32);
  canvas.fillRect(0, 0, 32, 32, ...C.BRICK);

  // Mortar lines (horizontal)
  canvas.fillRect(0, 7, 32, 1, ...C.BRICK_LINE);
  canvas.fillRect(0, 15, 32, 1, ...C.BRICK_LINE);
  canvas.fillRect(0, 23, 32, 1, ...C.BRICK_LINE);

  // Mortar lines (vertical, offset per row)
  canvas.fillRect(15, 0, 1, 7, ...C.BRICK_LINE);
  canvas.fillRect(7, 8, 1, 7, ...C.BRICK_LINE);
  canvas.fillRect(23, 8, 1, 7, ...C.BRICK_LINE);
  canvas.fillRect(15, 16, 1, 7, ...C.BRICK_LINE);
  canvas.fillRect(7, 24, 1, 8, ...C.BRICK_LINE);
  canvas.fillRect(23, 24, 1, 8, ...C.BRICK_LINE);

  // Highlights
  canvas.fillRect(1, 1, 13, 1, 220, 130, 70);
  canvas.fillRect(1, 9, 5, 1, 220, 130, 70);
  canvas.fillRect(17, 9, 5, 1, 220, 130, 70);

  canvas.save('tiles/brick.png');
}

function generateHardBlock() {
  const canvas = new Canvas(32, 32);
  canvas.fillRect(0, 0, 32, 32, ...C.HARD);

  // Highlight top-left
  canvas.fillRect(0, 0, 32, 2, 160, 160, 180);
  canvas.fillRect(0, 0, 2, 32, 160, 160, 180);

  // Shadow bottom-right
  canvas.fillRect(0, 30, 32, 2, 80, 80, 100);
  canvas.fillRect(30, 0, 2, 32, 80, 80, 100);

  // Cross pattern
  canvas.fillRect(14, 0, 4, 32, 100, 100, 120);
  canvas.fillRect(0, 14, 32, 4, 100, 100, 120);

  canvas.save('tiles/hard-block.png');
}

function generatePipeTiles() {
  // Top-left
  let canvas = new Canvas(32, 32);
  canvas.fillRect(0, 0, 32, 32, ...C.PIPE_GREEN);
  canvas.fillRect(0, 0, 4, 32, ...C.PIPE_DARK);
  canvas.fillRect(0, 0, 32, 4, ...C.PIPE_DARK);
  canvas.fillRect(4, 4, 4, 28, 0, 200, 0);
  canvas.save('tiles/pipe-tl.png');

  // Top-right
  canvas = new Canvas(32, 32);
  canvas.fillRect(0, 0, 32, 32, ...C.PIPE_GREEN);
  canvas.fillRect(28, 0, 4, 32, ...C.PIPE_DARK);
  canvas.fillRect(0, 0, 32, 4, ...C.PIPE_DARK);
  canvas.fillRect(24, 4, 4, 28, 0, 200, 0);
  canvas.save('tiles/pipe-tr.png');

  // Bottom-left
  canvas = new Canvas(32, 32);
  canvas.fillRect(0, 0, 32, 32, ...C.PIPE_GREEN);
  canvas.fillRect(4, 0, 4, 32, 0, 200, 0);
  canvas.fillRect(0, 0, 6, 32, ...C.PIPE_DARK);
  canvas.fillRect(6, 0, 4, 32, 0, 200, 0);
  canvas.save('tiles/pipe-bl.png');

  // Bottom-right
  canvas = new Canvas(32, 32);
  canvas.fillRect(0, 0, 32, 32, ...C.PIPE_GREEN);
  canvas.fillRect(22, 0, 4, 32, 0, 200, 0);
  canvas.fillRect(26, 0, 6, 32, ...C.PIPE_DARK);
  canvas.save('tiles/pipe-br.png');
}

function generateFlagTiles() {
  // Flag pole
  let canvas = new Canvas(32, 32);
  canvas.fillRect(14, 0, 4, 32, ...C.FLAG_POLE);
  canvas.fillRect(15, 0, 2, 32, 140, 140, 140);
  canvas.save('tiles/flag-pole.png');

  // Flag top (with flag)
  canvas = new Canvas(32, 32);
  // Pole
  canvas.fillRect(14, 8, 4, 24, ...C.FLAG_POLE);
  canvas.fillRect(15, 8, 2, 24, 140, 140, 140);
  // Ball on top
  canvas.fillCircle(16, 6, 4, 200, 200, 0);
  // Flag (heart shaped pennant)
  canvas.fillRect(2, 10, 12, 8, ...C.FLAG_RED);
  canvas.fillRect(4, 12, 3, 4, 255, 200, 200); // Heart on flag
  canvas.save('tiles/flag-top.png');
}

function generateCastleTile() {
  const canvas = new Canvas(32, 32);
  canvas.fillRect(0, 0, 32, 32, ...C.CASTLE_GREY);

  // Brick pattern
  canvas.fillRect(0, 7, 32, 1, ...C.CASTLE_DARK);
  canvas.fillRect(0, 15, 32, 1, ...C.CASTLE_DARK);
  canvas.fillRect(0, 23, 32, 1, ...C.CASTLE_DARK);
  canvas.fillRect(15, 0, 1, 7, ...C.CASTLE_DARK);
  canvas.fillRect(7, 8, 1, 7, ...C.CASTLE_DARK);
  canvas.fillRect(23, 8, 1, 7, ...C.CASTLE_DARK);
  canvas.fillRect(15, 16, 1, 7, ...C.CASTLE_DARK);

  // Highlight
  canvas.fillRect(0, 0, 32, 1, 210, 210, 210);

  canvas.save('tiles/castle.png');
}

function generateEmptyBlock() {
  const canvas = new Canvas(32, 32);
  canvas.fillRect(0, 0, 32, 32, ...C.EMPTY);
  // Border
  for (let i = 0; i < 32; i++) {
    canvas.setPixel(i, 0, 120, 80, 40);
    canvas.setPixel(i, 31, 120, 80, 40);
    canvas.setPixel(0, i, 120, 80, 40);
    canvas.setPixel(31, i, 120, 80, 40);
  }
  canvas.save('tiles/empty-block.png');
}

// ==================== GENERATE BACKGROUNDS ====================

function generateSky() {
  const canvas = new Canvas(800, 480);
  // Gradient sky
  for (let y = 0; y < 480; y++) {
    const t = y / 480;
    const r = Math.round(92 + t * 30);
    const g = Math.round(148 + t * 20);
    const b = Math.round(252 - t * 30);
    canvas.fillRect(0, y, 800, 1, r, g, b);
  }
  canvas.save('backgrounds/sky.png');
}

function generateClouds() {
  const canvas = new Canvas(800, 480);
  // Transparent background with white cloud shapes

  function drawCloud(cx, cy, size) {
    canvas.fillCircle(cx, cy, size, 255, 255, 255, 200);
    canvas.fillCircle(cx - size, cy + 4, Math.round(size * 0.7), 255, 255, 255, 180);
    canvas.fillCircle(cx + size, cy + 4, Math.round(size * 0.8), 255, 255, 255, 190);
    canvas.fillCircle(cx - size * 0.5, cy - size * 0.3, Math.round(size * 0.6), 255, 255, 255, 170);
    canvas.fillCircle(cx + size * 0.4, cy - size * 0.4, Math.round(size * 0.5), 255, 255, 255, 160);
  }

  drawCloud(100, 80, 30);
  drawCloud(300, 50, 25);
  drawCloud(520, 90, 35);
  drawCloud(700, 60, 20);
  drawCloud(200, 130, 18);
  drawCloud(600, 140, 22);

  canvas.save('backgrounds/clouds.png');
}

function generateHills() {
  const canvas = new Canvas(800, 160);

  // Back hills (lighter)
  function drawHill(cx, cy, w, h, r, g, b) {
    for (let x = cx - w; x <= cx + w; x++) {
      const dx = (x - cx) / w;
      const hillH = Math.round(h * Math.cos(dx * Math.PI / 2));
      canvas.fillRect(x, cy - hillH, 1, hillH + 1, r, g, b);
    }
  }

  drawHill(100, 160, 120, 100, 60, 160, 50);
  drawHill(350, 160, 150, 120, 70, 170, 55);
  drawHill(600, 160, 100, 80, 65, 155, 48);
  drawHill(750, 160, 130, 110, 75, 175, 60);

  // Foreground hills (darker)
  drawHill(50, 160, 80, 50, ...C.HILL_DARK);
  drawHill(250, 160, 60, 40, ...C.HILL_DARK);
  drawHill(450, 160, 70, 55, ...C.HILL_DARK);
  drawHill(650, 160, 50, 35, ...C.HILL_DARK);

  canvas.save('backgrounds/hills.png');
}

// ==================== GENERATE UI ====================

function generateHeartIcon() {
  const canvas = new Canvas(24, 24);

  for (let y = 0; y < 24; y++) {
    for (let x = 0; x < 24; x++) {
      const px = (x - 12) / 6.0;
      const py = (y - 14) / 6.0;
      const eq = (px * px + py * py - 1);
      if (eq * eq * eq - px * px * py * py * py < 0) {
        canvas.setPixel(x, y, ...C.HEART_RED);
      }
    }
  }

  canvas.save('ui/heart-icon.png');
}

function generateButtons() {
  // Left button
  let canvas = new Canvas(70, 70);
  canvas.fillCircle(35, 35, 30, 255, 255, 255, 80);
  // Arrow left
  canvas.fillRect(22, 33, 20, 4, 255, 255, 255, 200);
  canvas.fillRect(22, 27, 4, 10, 255, 255, 255, 200);
  canvas.fillRect(26, 30, 4, 4, 255, 255, 255, 200);
  canvas.save('ui/btn-left.png');

  // Right button
  canvas = new Canvas(70, 70);
  canvas.fillCircle(35, 35, 30, 255, 255, 255, 80);
  // Arrow right
  canvas.fillRect(18, 33, 20, 4, 255, 255, 255, 200);
  canvas.fillRect(34, 27, 4, 10, 255, 255, 255, 200);
  canvas.fillRect(30, 30, 4, 4, 255, 255, 255, 200);
  canvas.save('ui/btn-right.png');

  // Jump button
  canvas = new Canvas(85, 85);
  canvas.fillCircle(42, 42, 38, 255, 255, 255, 80);
  // Arrow up
  canvas.fillRect(40, 18, 5, 24, 255, 255, 255, 200);
  canvas.fillRect(34, 24, 6, 4, 255, 255, 255, 200);
  canvas.fillRect(44, 24, 6, 4, 255, 255, 255, 200);
  canvas.save('ui/btn-jump.png');
}

// ==================== GENERATE AUDIO PLACEHOLDERS ====================
// Create minimal valid MP3 files (silence) — these are only a few bytes
// The user should replace with real audio files

function generateSilentAudio(filename) {
  // Minimal MP3 frame: MPEG1 Layer 3, 128kbps, 44100Hz, stereo
  // This is a single valid silent MP3 frame for Phaser to load without errors
  const frame = Buffer.from([
    0xFF, 0xFB, 0x90, 0x00, // MP3 sync + header
    0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00,
    0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00,
    0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00,
    0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00,
    0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00,
    0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00,
    0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00,
    0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00,
    0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00,
    0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00,
    0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00,
    0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00,
    0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00,
  ]);

  // Repeat for a longer duration (loop a few frames for music files)
  const isMusic = filename.includes('music');
  const repeatCount = isMusic ? 50 : 5;
  const frames = [];
  for (let i = 0; i < repeatCount; i++) frames.push(frame);
  const data = Buffer.concat(frames);

  const fullPath = join(ASSETS, 'audio', filename);
  mkdirSync(dirname(fullPath), { recursive: true });
  const ws = createWriteStream(fullPath);
  ws.write(data);
  ws.end();
  console.log(`  ✓ audio/${filename}`);
}

// ==================== MAIN ====================

console.log('\n🎮 Generating placeholder assets...\n');

console.log('Sprites:');
generatePlayerSmall();
generatePlayerBig();
generateGoomba();
generateHeartCoin();
generateQuestionBlock();
generatePrincess();
generatePowerupRose();

console.log('\nTiles:');
generateGroundTile();
generateBrickTile();
generateHardBlock();
generatePipeTiles();
generateFlagTiles();
generateCastleTile();
generateEmptyBlock();

console.log('\nBackgrounds:');
generateSky();
generateClouds();
generateHills();

console.log('\nUI:');
generateHeartIcon();
generateButtons();

console.log('\nAudio (silent placeholders):');
const audioFiles = [
  'title-music.mp3', 'game-music.mp3', 'ending-music.mp3',
  'jump.mp3', 'coin.mp3', 'stomp.mp3', 'powerup.mp3',
  'death.mp3', 'bump.mp3', 'flag.mp3', 'gameover.mp3',
];
audioFiles.forEach(f => generateSilentAudio(f));

console.log('\n✅ All placeholder assets generated!');
console.log('📁 Assets in: public/assets/');
console.log('\n💡 Replace sprites in public/assets/sprites/ with custom ones.');
console.log('💡 Replace audio in public/assets/audio/ with real sounds.\n');
