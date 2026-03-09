import Phaser from 'phaser';
import { SCENES, GAME } from '../config/constants.js';

export default class IntroScene extends Phaser.Scene {
  constructor() {
    super(SCENES.INTRO);
  }

  create() {
    const { width, height } = this.cameras.main;
    this.cameras.main.setBackgroundColor('#1a1a2e');
    this.cameras.main.fadeIn(500);

    // Dialogue sequence — EDIT THESE LINES to customize the story!
    this.dialogues = [
      {
        speaker: 'narrator',
        text: 'In the peaceful Kudasan Kingdom,\nKshitish and Ritisha lived happily...',
        portrait: null,
      },
      {
        speaker: 'ritisha',
        text: 'What a beautiful day!\nThe flowers are blooming everywhere! 🌸',
        portrait: 'princess',
      },
      {
        speaker: 'narrator',
        text: 'But one day, the evil Bowser\nappeared and captured Ritisha!',
        portrait: null,
      },
      {
        speaker: 'ritisha',
        text: "Help! Kshitish, save me! 😢",
        portrait: 'princess',
      },
      {
        speaker: 'kshitish',
        text: "Don't worry, Ritisha!\nI'll rescue you no matter what! 💪❤️",
        portrait: 'player-small',
      },
      {
        speaker: 'narrator',
        text: 'And so, Kshitish set out on\na brave adventure to save Ritisha...',
        portrait: null,
      },
      {
        speaker: 'narrator',
        text: 'Collect hearts, stomp enemies,\nand reach the castle at the end!',
        portrait: null,
      },
    ];

    this.currentDialogue = 0;

    // Background stars
    for (let i = 0; i < 50; i++) {
      const star = this.add.circle(
        Phaser.Math.Between(0, width),
        Phaser.Math.Between(0, height),
        Phaser.Math.Between(1, 2),
        0xffffff,
        Phaser.Math.FloatBetween(0.3, 1)
      );
      this.tweens.add({
        targets: star,
        alpha: 0.2,
        duration: Phaser.Math.Between(1000, 3000),
        yoyo: true,
        repeat: -1,
      });
    }

    // Dialogue box
    this.dialogBox = this.add.rectangle(width / 2, height - 100, width - 60, 140, 0x000000, 0.85)
      .setStrokeStyle(3, 0xffd700);

    // Speaker name
    this.speakerText = this.add.text(60, height - 175, '', {
      fontFamily: '"Press Start 2P", monospace',
      fontSize: '12px',
      color: '#ffd700',
    });

    // Dialogue text
    this.dialogText = this.add.text(60, height - 150, '', {
      fontFamily: '"Press Start 2P", monospace',
      fontSize: '11px',
      color: '#ffffff',
      lineSpacing: 8,
      wordWrap: { width: width - 140 },
    });

    // Portrait
    this.portrait = this.add.sprite(width - 90, height - 100, 'player-small').setScale(3).setVisible(false);

    // Continue prompt
    this.continueText = this.add.text(width - 80, height - 45, '▼', {
      fontFamily: '"Press Start 2P", monospace',
      fontSize: '12px',
      color: '#ffd700',
    });
    this.tweens.add({
      targets: this.continueText,
      y: height - 40,
      duration: 400,
      yoyo: true,
      repeat: -1,
    });

    // Show first dialogue
    this.showDialogue(0);

    // Input to advance
    this.input.on('pointerdown', () => this.nextDialogue());
    this.input.keyboard.on('keydown', () => this.nextDialogue());
  }

  showDialogue(index) {
    if (index >= this.dialogues.length) {
      this.startGame();
      return;
    }

    const d = this.dialogues[index];

    // Speaker name formatting
    const names = {
      narrator: '',
      kshitish: 'Kshitish',
      ritisha: 'Ritisha',
    };
    this.speakerText.setText(names[d.speaker] || '');

    // Typewriter effect
    this.dialogText.setText('');
    this.typewriterText(d.text, this.dialogText);

    // Portrait
    if (d.portrait) {
      this.portrait.setTexture(d.portrait, 0).setVisible(true);
    } else {
      this.portrait.setVisible(false);
    }
  }

  typewriterText(fullText, textObject) {
    this.isTyping = true;
    this.fullText = fullText;
    let i = 0;
    if (this.typeTimer) this.typeTimer.remove();

    this.typeTimer = this.time.addEvent({
      delay: 30,
      repeat: fullText.length - 1,
      callback: () => {
        i++;
        textObject.setText(fullText.substring(0, i));
        if (i >= fullText.length) {
          this.isTyping = false;
        }
      },
    });
  }

  nextDialogue() {
    if (this.isTyping) {
      // Skip typewriter — show full text immediately
      if (this.typeTimer) this.typeTimer.remove();
      this.dialogText.setText(this.fullText);
      this.isTyping = false;
      return;
    }

    this.currentDialogue++;
    this.showDialogue(this.currentDialogue);
  }

  startGame() {
    this.input.removeAllListeners();
    this.cameras.main.fadeOut(800, 0, 0, 0);
    this.cameras.main.once('camerafadeoutcomplete', () => {
      this.scene.start(SCENES.GAME);
    });
  }
}
