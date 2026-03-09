import Phaser from 'phaser';
import { SCENES, GAME } from '../config/constants.js';

export default class EndingScene extends Phaser.Scene {
  constructor() {
    super(SCENES.ENDING);
  }

  init(data) {
    this.finalScore = data.score || 0;
  }

  create() {
    const { width, height } = this.cameras.main;
    this.cameras.main.setBackgroundColor('#1a1a2e');
    this.cameras.main.fadeIn(1000);

    // Stars background
    for (let i = 0; i < 80; i++) {
      const star = this.add.circle(
        Phaser.Math.Between(0, width),
        Phaser.Math.Between(0, height),
        Phaser.Math.Between(1, 3),
        0xffffff,
        Phaser.Math.FloatBetween(0.3, 1)
      );
      this.tweens.add({
        targets: star,
        alpha: 0.2,
        duration: Phaser.Math.Between(800, 2500),
        yoyo: true,
        repeat: -1,
      });
    }

    // Characters meeting
    const playerSprite = this.add.sprite(width * 0.35, height * 0.45, 'player-small', 0).setScale(4);
    const princessSprite = this.add.image(width * 0.65, height * 0.45, 'princess').setScale(4);

    // Animate them coming together
    this.tweens.add({
      targets: playerSprite,
      x: width * 0.43,
      duration: 2000,
      delay: 500,
      ease: 'Power2',
    });
    this.tweens.add({
      targets: princessSprite,
      x: width * 0.57,
      duration: 2000,
      delay: 500,
      ease: 'Power2',
    });

    // Heart appears between them
    const heart = this.add.text(width / 2, height * 0.35, '❤️', {
      fontSize: '48px',
    }).setOrigin(0.5).setAlpha(0).setScale(0.5);

    this.tweens.add({
      targets: heart,
      alpha: 1,
      scale: 1.2,
      duration: 1000,
      delay: 2500,
      ease: 'Back.easeOut',
      onComplete: () => {
        // Pulse heart
        this.tweens.add({
          targets: heart,
          scale: 1.0,
          duration: 500,
          yoyo: true,
          repeat: -1,
          ease: 'Sine.easeInOut',
        });
      },
    });

    // === DIALOGUE SEQUENCE ===
    // EDIT THESE to customize the ending message!
    const messages = [
      { text: 'Kshitish rescued Ritisha!', delay: 3500 },
      { text: 'Thank you for being my hero! 💕', delay: 5500 },
      { text: '— Your adventure together continues forever —', delay: 7500 },
      // ADD MORE MESSAGES HERE:
      // { text: 'Your custom message here', delay: 9500 },
    ];

    messages.forEach(msg => {
      this.time.delayedCall(msg.delay, () => {
        if (this.msgText) this.msgText.destroy();
        this.msgText = this.add.text(width / 2, height * 0.7, msg.text, {
          fontFamily: '"Press Start 2P", monospace',
          fontSize: '13px',
          color: '#ffffff',
          stroke: '#000000',
          strokeThickness: 3,
          align: 'center',
          wordWrap: { width: width - 60 },
        }).setOrigin(0.5).setAlpha(0);

        this.tweens.add({
          targets: this.msgText,
          alpha: 1,
          y: height * 0.68,
          duration: 800,
        });
      });
    });

    // Score display
    this.time.delayedCall(9000, () => {
      this.add.text(width / 2, height * 0.82, `Hearts collected: ${this.finalScore}`, {
        fontFamily: '"Press Start 2P", monospace',
        fontSize: '11px',
        color: '#ffd700',
        stroke: '#000000',
        strokeThickness: 3,
      }).setOrigin(0.5);
    });

    // Play again button
    this.time.delayedCall(10500, () => {
      const playAgain = this.add.text(width / 2, height * 0.92, '🔄 PLAY AGAIN', {
        fontFamily: '"Press Start 2P", monospace',
        fontSize: '12px',
        color: '#00ff88',
        stroke: '#000000',
        strokeThickness: 3,
      }).setOrigin(0.5).setInteractive({ useHandCursor: true });

      this.tweens.add({
        targets: playAgain,
        alpha: 0.5,
        duration: 600,
        yoyo: true,
        repeat: -1,
      });

      playAgain.on('pointerdown', () => {
        if (this.endingMusic) this.endingMusic.stop();
        this.cameras.main.fadeOut(500, 0, 0, 0);
        this.cameras.main.once('camerafadeoutcomplete', () => {
          this.scene.start(SCENES.TITLE);
        });
      });

      // Keyboard restart
      this.input.keyboard.once('keydown', () => {
        if (this.endingMusic) this.endingMusic.stop();
        this.cameras.main.fadeOut(500, 0, 0, 0);
        this.cameras.main.once('camerafadeoutcomplete', () => {
          this.scene.start(SCENES.TITLE);
        });
      });
    });

    // Continuous heart rain effect
    this.time.addEvent({
      delay: 300,
      loop: true,
      callback: () => {
        const hx = Phaser.Math.Between(20, width - 20);
        const heart = this.add.text(hx, -20, Phaser.Math.RND.pick(['❤️', '💕', '💗', '🌸', '✨']), {
          fontSize: Phaser.Math.Between(14, 28) + 'px',
        }).setAlpha(0.7);

        this.tweens.add({
          targets: heart,
          y: height + 30,
          x: hx + Phaser.Math.Between(-40, 40),
          alpha: 0,
          rotation: Phaser.Math.FloatBetween(-0.5, 0.5),
          duration: Phaser.Math.Between(3000, 5000),
          onComplete: () => heart.destroy(),
        });
      },
    });

    // Music (graceful if audio not loaded)
    try {
      if (this.cache.audio.has('music-ending')) {
        this.endingMusic = this.sound.add('music-ending', { loop: true, volume: 0.4 });
        this.endingMusic.play();
      }
    } catch (e) {
      console.warn('Ending music unavailable');
    }
  }
}
