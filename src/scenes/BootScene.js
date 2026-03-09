import Phaser from 'phaser';
import { SCENES } from '../config/constants.js';

export default class BootScene extends Phaser.Scene {
  constructor() {
    super(SCENES.BOOT);
  }

  preload() {
    // === PROGRESS BAR ===
    const { width, height } = this.cameras.main;
    const barW = 320;
    const barH = 30;
    const barX = (width - barW) / 2;
    const barY = height / 2;

    const bgBar = this.add.rectangle(width / 2, barY, barW + 4, barH + 4, 0x222222).setOrigin(0.5);
    const progressBar = this.add.rectangle(barX + 2, barY - barH / 2 + 2, 0, barH, 0xe74c3c).setOrigin(0, 0);

    const loadingText = this.add.text(width / 2, barY - 40, 'Loading...', {
      fontFamily: '"Press Start 2P", monospace',
      fontSize: '16px',
      color: '#ffffff',
    }).setOrigin(0.5);

    this.load.on('progress', (value) => {
      progressBar.width = barW * value;
    });

    this.load.on('complete', () => {
      loadingText.setText('Ready!');
    });

    // Ignore audio load failures (placeholder MP3s may not decode)
    this.load.on('loaderror', (file) => {
      console.warn(`Failed to load: ${file.key} (${file.url}) — skipping`);
    });

    // === LOAD ALL ASSETS ===

    // Sprite sheets
    this.load.spritesheet('player-small', 'assets/sprites/player-small.png', { frameWidth: 32, frameHeight: 32 });
    this.load.spritesheet('player-big', 'assets/sprites/player-big.png', { frameWidth: 32, frameHeight: 64 });
    this.load.spritesheet('goomba', 'assets/sprites/goomba.png', { frameWidth: 32, frameHeight: 32 });
    this.load.spritesheet('heart-coin', 'assets/sprites/heart-coin.png', { frameWidth: 24, frameHeight: 24 });
    this.load.spritesheet('question-block', 'assets/sprites/question-block.png', { frameWidth: 32, frameHeight: 32 });

    // Static images
    this.load.image('princess', 'assets/sprites/princess.png');
    this.load.image('ground', 'assets/tiles/ground.png');
    this.load.image('brick', 'assets/tiles/brick.png');
    this.load.image('hard-block', 'assets/tiles/hard-block.png');
    this.load.image('pipe-tl', 'assets/tiles/pipe-tl.png');
    this.load.image('pipe-tr', 'assets/tiles/pipe-tr.png');
    this.load.image('pipe-bl', 'assets/tiles/pipe-bl.png');
    this.load.image('pipe-br', 'assets/tiles/pipe-br.png');
    this.load.image('flag-pole', 'assets/tiles/flag-pole.png');
    this.load.image('flag-top', 'assets/tiles/flag-top.png');
    this.load.image('castle', 'assets/tiles/castle.png');
    this.load.image('empty-block', 'assets/tiles/empty-block.png');
    this.load.image('powerup-rose', 'assets/sprites/powerup-rose.png');

    // Backgrounds
    this.load.image('bg-sky', 'assets/backgrounds/sky.png');
    this.load.image('bg-clouds', 'assets/backgrounds/clouds.png');
    this.load.image('bg-hills', 'assets/backgrounds/hills.png');

    // UI
    this.load.image('heart-icon', 'assets/ui/heart-icon.png');
    this.load.image('btn-left', 'assets/ui/btn-left.png');
    this.load.image('btn-right', 'assets/ui/btn-right.png');
    this.load.image('btn-jump', 'assets/ui/btn-jump.png');

    // Audio (WAV — synthesized chiptune)
    this.load.audio('music-title', 'assets/audio/title-music.wav');
    this.load.audio('music-game', 'assets/audio/game-music.wav');
    this.load.audio('music-ending', 'assets/audio/ending-music.wav');
    this.load.audio('sfx-jump', 'assets/audio/jump.wav');
    this.load.audio('sfx-coin', 'assets/audio/coin.wav');
    this.load.audio('sfx-stomp', 'assets/audio/stomp.wav');
    this.load.audio('sfx-powerup', 'assets/audio/powerup.wav');
    this.load.audio('sfx-death', 'assets/audio/death.wav');
    this.load.audio('sfx-bump', 'assets/audio/bump.wav');
    this.load.audio('sfx-flag', 'assets/audio/flag.wav');
    this.load.audio('sfx-gameover', 'assets/audio/gameover.wav');
  }

  create() {
    // === CREATE ANIMATIONS ===

    // Player small
    this.anims.create({ key: 'player-idle', frames: this.anims.generateFrameNumbers('player-small', { start: 0, end: 0 }), frameRate: 1, repeat: -1 });
    this.anims.create({ key: 'player-run', frames: this.anims.generateFrameNumbers('player-small', { start: 1, end: 3 }), frameRate: 10, repeat: -1 });
    this.anims.create({ key: 'player-jump', frames: this.anims.generateFrameNumbers('player-small', { start: 4, end: 4 }), frameRate: 1, repeat: 0 });
    this.anims.create({ key: 'player-death', frames: this.anims.generateFrameNumbers('player-small', { start: 5, end: 5 }), frameRate: 1, repeat: 0 });

    // Player big
    this.anims.create({ key: 'player-big-idle', frames: this.anims.generateFrameNumbers('player-big', { start: 0, end: 0 }), frameRate: 1, repeat: -1 });
    this.anims.create({ key: 'player-big-run', frames: this.anims.generateFrameNumbers('player-big', { start: 1, end: 3 }), frameRate: 10, repeat: -1 });
    this.anims.create({ key: 'player-big-jump', frames: this.anims.generateFrameNumbers('player-big', { start: 4, end: 4 }), frameRate: 1, repeat: 0 });

    // Goomba
    this.anims.create({ key: 'goomba-walk', frames: this.anims.generateFrameNumbers('goomba', { start: 0, end: 1 }), frameRate: 4, repeat: -1 });
    this.anims.create({ key: 'goomba-squash', frames: this.anims.generateFrameNumbers('goomba', { start: 2, end: 2 }), frameRate: 1, repeat: 0 });

    // Heart coin
    this.anims.create({ key: 'heart-spin', frames: this.anims.generateFrameNumbers('heart-coin', { start: 0, end: 3 }), frameRate: 8, repeat: -1 });

    // Question block
    this.anims.create({ key: 'question-pulse', frames: this.anims.generateFrameNumbers('question-block', { start: 0, end: 2 }), frameRate: 4, repeat: -1 });

    this.scene.start(SCENES.TITLE);
  }
}
