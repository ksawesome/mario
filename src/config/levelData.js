import { LEVEL, GAME } from './constants.js';

/**
 * Level data generator.
 * Returns a 2D array where each cell is a tile type:
 *   0 = empty (air)
 *   1 = ground
 *   2 = brick
 *   3 = question block (coin)
 *   4 = question block (power-up)
 *   5 = pipe bottom-left
 *   6 = pipe bottom-right
 *   7 = pipe top-left
 *   8 = pipe top-right
 *   9 = flag pole
 *  10 = flag top
 *  11 = castle block
 *  12 = decoration flower
 *  13 = hard block (unbreakable)
 */

// Enemy spawn data: { x (tile), y (tile), type }
export const ENEMY_SPAWNS = [
  { x: 22, y: 12, type: 'goomba' },
  { x: 40, y: 12, type: 'goomba' },
  { x: 55, y: 12, type: 'goomba' },
  { x: 56, y: 12, type: 'goomba' },
  { x: 75, y: 12, type: 'goomba' },
  { x: 93, y: 12, type: 'goomba' },
  { x: 94, y: 12, type: 'goomba' },
  { x: 110, y: 12, type: 'goomba' },
  { x: 130, y: 12, type: 'goomba' },
  { x: 131, y: 12, type: 'goomba' },
  { x: 150, y: 12, type: 'goomba' },
  { x: 165, y: 12, type: 'goomba' },
  { x: 166, y: 12, type: 'goomba' },
  { x: 175, y: 12, type: 'goomba' },
];

// Heart coin positions (tile x, y)
export const COIN_POSITIONS = [
  { x: 16, y: 8 },
  { x: 22, y: 6 },
  { x: 23, y: 6 },
  { x: 24, y: 6 },
  { x: 38, y: 8 },
  { x: 52, y: 8 },
  { x: 53, y: 8 },
  { x: 65, y: 6 },
  { x: 66, y: 6 },
  { x: 67, y: 6 },
  { x: 68, y: 6 },
  { x: 80, y: 5 },
  { x: 81, y: 5 },
  { x: 82, y: 5 },
  { x: 100, y: 7 },
  { x: 101, y: 7 },
  { x: 120, y: 8 },
  { x: 121, y: 8 },
  { x: 122, y: 8 },
  { x: 140, y: 8 },
  { x: 141, y: 8 },
  { x: 142, y: 8 },
  { x: 143, y: 8 },
  { x: 160, y: 6 },
  { x: 161, y: 6 },
  { x: 170, y: 7 },
  { x: 171, y: 7 },
  { x: 172, y: 7 },
];

// Player start position (tile)
export const PLAYER_START = { x: 3, y: 12 };

// Princess position (tile) — at the end near the castle
export const PRINCESS_POS = { x: 193, y: 12 };

// Flag pole position (tile x)
export const FLAG_X = 189;

export function generateLevel() {
  const W = LEVEL.WIDTH_TILES;
  const H = LEVEL.HEIGHT_TILES;
  const T = GAME.TILE_SIZE;

  // Initialize empty
  const map = [];
  for (let row = 0; row < H; row++) {
    map[row] = new Array(W).fill(0);
  }

  // Ground (rows 13 and 14 — bottom two rows)
  for (let x = 0; x < W; x++) {
    // Gaps (pits)
    if ((x >= 45 && x <= 47) || (x >= 88 && x <= 90) || (x >= 135 && x <= 137)) {
      continue; // pit
    }
    map[13][x] = 1;
    map[14][x] = 1;
  }

  // === PLATFORMS & BLOCKS ===

  // Brick cluster 1 (x: 20-24, row 9)
  for (let x = 20; x <= 24; x++) map[9][x] = 2;
  map[9][22] = 3; // question block in middle

  // Question blocks floating (x: 16, row 9)
  map[9][16] = 3;

  // Brick + question cluster 2 (x: 36-40, row 9)
  for (let x = 36; x <= 40; x++) map[9][x] = 2;
  map[9][38] = 4; // power-up question block

  // Staircase 1 (x: 48-52) — ascending right
  for (let step = 0; step < 4; step++) {
    for (let y = 12 - step; y <= 12; y++) {
      map[y][48 + step] = 13;
    }
  }

  // Brick platform high (x: 52-54, row 7)
  for (let x = 52; x <= 54; x++) map[7][x] = 2;

  // Staircase 2 descending (x: 55-58)
  for (let step = 0; step < 4; step++) {
    for (let y = 12 - (3 - step); y <= 12; y++) {
      map[y][55 + step] = 13;
    }
  }

  // Floating platform (x: 64-69, row 8)
  for (let x = 64; x <= 69; x++) map[8][x] = 2;
  map[8][65] = 3;
  map[8][68] = 3;

  // High platform with coins (x: 79-83, row 6)
  for (let x = 79; x <= 83; x++) map[6][x] = 2;
  map[6][80] = 3;
  map[6][82] = 3;

  // Pipe 1 (x: 28-29, 2 tiles tall)
  map[11][28] = 7; map[11][29] = 8;
  map[12][28] = 5; map[12][29] = 6;

  // Pipe 2 (x: 60-61, 3 tiles tall)
  map[10][60] = 7; map[10][61] = 8;
  map[11][60] = 5; map[11][61] = 6;
  map[12][60] = 5; map[12][61] = 6;

  // Pipe 3 (x: 95-96, 2 tiles tall)
  map[11][95] = 7; map[11][96] = 8;
  map[12][95] = 5; map[12][96] = 6;

  // Pipe 4 (x: 125-126, 3 tiles tall)
  map[10][125] = 7; map[10][126] = 8;
  map[11][125] = 5; map[11][126] = 6;
  map[12][125] = 5; map[12][126] = 6;

  // Brick cluster 3 (x: 99-103, row 9)
  for (let x = 99; x <= 103; x++) map[9][x] = 2;
  map[9][100] = 3;
  map[9][102] = 4;

  // Staircase 3 (x: 108-112) — ascending
  for (let step = 0; step < 5; step++) {
    for (let y = 12 - step; y <= 12; y++) {
      map[y][108 + step] = 13;
    }
  }
  // descending
  for (let step = 0; step < 5; step++) {
    for (let y = 12 - (4 - step); y <= 12; y++) {
      map[y][113 + step] = 13;
    }
  }

  // Floating bricks (x: 119-123, row 9)
  for (let x = 119; x <= 123; x++) map[9][x] = 2;
  map[9][121] = 3;

  // Double-height platform (x: 140-144, rows 9 and 5)
  for (let x = 140; x <= 144; x++) map[9][x] = 2;
  for (let x = 139; x <= 145; x++) map[5][x] = 2;
  map[5][142] = 4;

  // Question blocks near end (x: 159-162, row 8)
  for (let x = 159; x <= 162; x++) map[8][x] = 3;

  // Brick row (x: 169-173, row 8)
  for (let x = 169; x <= 173; x++) map[8][x] = 2;
  map[8][171] = 4;

  // Final staircase to flag (x: 180-188)
  for (let step = 0; step < 8; step++) {
    for (let y = 12 - step; y <= 12; y++) {
      map[y][180 + step] = 13;
    }
  }

  // Flag pole (x: 189, rows 3-12)
  for (let y = 4; y <= 12; y++) {
    map[y][FLAG_X] = 9;
  }
  map[3][FLAG_X] = 10; // flag top

  // Castle area (x: 192-198, rows 7-12)
  for (let y = 7; y <= 12; y++) {
    for (let x = 192; x <= 198; x++) {
      map[y][x] = 11;
    }
  }
  // Castle top
  for (let x = 193; x <= 197; x++) map[6][x] = 11;
  for (let x = 194; x <= 196; x++) map[5][x] = 11;
  map[4][195] = 11;
  // Castle door (empty space)
  map[11][195] = 0;
  map[12][195] = 0;

  return map;
}
