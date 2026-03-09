// Game constants — tune these to adjust feel
export const GAME = {
  WIDTH: 800,
  HEIGHT: 480,
  TILE_SIZE: 32,
  GRAVITY: 1050,
  BG_COLOR: '#5c94fc',
};

export const PLAYER = {
  SPEED: 200,
  JUMP_VELOCITY: -420,
  BOUNCE: 0,
  MAX_LIVES: 3,
  INVINCIBLE_DURATION: 1500,
  SMALL_WIDTH: 28,
  SMALL_HEIGHT: 32,
  BIG_WIDTH: 28,
  BIG_HEIGHT: 56,
};

export const ENEMY = {
  SPEED: 60,
  BOUNCE_KILL: -250,
};

export const LEVEL = {
  // Level width in tiles (creates a ~200 tile wide level = 6400px)
  WIDTH_TILES: 200,
  HEIGHT_TILES: 15,
};

export const SCENES = {
  BOOT: 'BootScene',
  TITLE: 'TitleScene',
  INTRO: 'IntroScene',
  GAME: 'GameScene',
  ENDING: 'EndingScene',
};
