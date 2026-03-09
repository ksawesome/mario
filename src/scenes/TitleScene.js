import Phaser from 'phaser';
import { SCENES, GAME } from '../config/constants.js';

export default class TitleScene extends Phaser.Scene {
  constructor() {
    super(SCENES.TITLE);
  }

  create() {
    const { width, height } = this.cameras.main;
    this.cameras.main.setBackgroundColor(GAME.BG_COLOR);

    // Parallax background
    this.add.image(width / 2, height / 2, 'bg-sky').setScrollFactor(0).setDisplaySize(width, height);

    // Animated clouds drifting
    this.cloud1 = this.add.image(200, 100, 'bg-clouds').setScale(0.8).setAlpha(0.7);
    this.cloud2 = this.add.image(600, 150, 'bg-clouds').setScale(0.5).setAlpha(0.5);

    // Hills at bottom
    this.add.image(width / 2, height - 40, 'bg-hills').setDisplaySize(width, 120);

    // Title text
    this.add.text(width / 2, height * 0.2, '❤️', {
      fontSize: '48px',
    }).setOrigin(0.5);

    this.add.text(width / 2, height * 0.33, "Kshitish & Ritisha's", {
      fontFamily: '"Press Start 2P", monospace',
      fontSize: '18px',
      color: '#ffffff',
      stroke: '#000000',
      strokeThickness: 4,
    }).setOrigin(0.5);

    this.add.text(width / 2, height * 0.43, 'ADVENTURE', {
      fontFamily: '"Press Start 2P", monospace',
      fontSize: '32px',
      color: '#ffd700',
      stroke: '#8b4513',
      strokeThickness: 6,
    }).setOrigin(0.5);

    // Characters on title screen
    const playerImg = this.add.sprite(width * 0.35, height * 0.65, 'player-small', 0).setScale(3);
    const princessImg = this.add.image(width * 0.65, height * 0.65, 'princess').setScale(3);

    // Floating animation
    this.tweens.add({
      targets: playerImg,
      y: height * 0.65 - 10,
      duration: 1000,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
    this.tweens.add({
      targets: princessImg,
      y: height * 0.65 - 10,
      duration: 1000,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
      delay: 500,
    });

    // Hearts floating up
    this.time.addEvent({
      delay: 800,
      loop: true,
      callback: () => {
        const hx = Phaser.Math.Between(50, width - 50);
        const heart = this.add.text(hx, height + 20, '❤️', { fontSize: '20px' }).setAlpha(0.6);
        this.tweens.add({
          targets: heart,
          y: -30,
          alpha: 0,
          duration: 4000,
          onComplete: () => heart.destroy(),
        });
      },
    });

    // "Press Start" blinking text
    const startText = this.add.text(width / 2, height * 0.85, 'TAP TO START', {
      fontFamily: '"Press Start 2P", monospace',
      fontSize: '14px',
      color: '#ffffff',
      stroke: '#000000',
      strokeThickness: 3,
    }).setOrigin(0.5);

    this.tweens.add({
      targets: startText,
      alpha: 0.2,
      duration: 600,
      yoyo: true,
      repeat: -1,
    });

    // Music (graceful if audio not loaded)
    try {
      if (this.cache.audio.has('music-title')) {
        this.titleMusic = this.sound.add('music-title', { loop: true, volume: 0.4 });
        this.titleMusic.play();
      }
    } catch (e) {
      console.warn('Title music unavailable');
    }

    // Cloud drift
    this.cloudSpeed1 = 0.3;
    this.cloudSpeed2 = 0.15;

    // Input — tap or any key to start
    this.input.once('pointerdown', () => this.startGame());
    this.input.keyboard.once('keydown', () => this.startGame());
  }

  update() {
    // Drift clouds
    if (this.cloud1) {
      this.cloud1.x += this.cloudSpeed1;
      if (this.cloud1.x > this.cameras.main.width + 100) this.cloud1.x = -100;
    }
    if (this.cloud2) {
      this.cloud2.x += this.cloudSpeed2;
      if (this.cloud2.x > this.cameras.main.width + 100) this.cloud2.x = -100;
    }
  }

  startGame() {
    if (this.titleMusic) this.titleMusic.stop();
    this.cameras.main.fadeOut(500, 0, 0, 0);
    this.cameras.main.once('camerafadeoutcomplete', () => {
      this.scene.start(SCENES.INTRO);
    });
  }
}
