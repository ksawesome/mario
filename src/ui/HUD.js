import Phaser from 'phaser';

export default class HUD {
  constructor(scene) {
    this.scene = scene;
    this.score = 0;
    this.lives = 3;

    const style = {
      fontFamily: '"Press Start 2P", monospace',
      fontSize: '14px',
      color: '#ffffff',
      stroke: '#000000',
      strokeThickness: 3,
    };

    // Lives display
    this.livesText = scene.add.text(16, 16, '', style)
      .setScrollFactor(0)
      .setDepth(100);

    // Score display
    this.scoreText = scene.add.text(scene.cameras.main.width - 16, 16, '', style)
      .setScrollFactor(0)
      .setOrigin(1, 0)
      .setDepth(100);

    // World label
    this.worldText = scene.add.text(scene.cameras.main.width / 2, 16, 'WORLD 1-1', style)
      .setScrollFactor(0)
      .setOrigin(0.5, 0)
      .setDepth(100);

    this.updateDisplay();
  }

  addScore(points) {
    this.score += points;
    this.updateDisplay();

    // Floating score text effect
    // (called from GameScene with position)
  }

  showFloatingScore(x, y, points) {
    const floatText = this.scene.add.text(x, y - 10, `+${points}`, {
      fontFamily: '"Press Start 2P", monospace',
      fontSize: '10px',
      color: '#ffd700',
      stroke: '#000000',
      strokeThickness: 2,
    }).setDepth(100);

    this.scene.tweens.add({
      targets: floatText,
      y: y - 50,
      alpha: 0,
      duration: 800,
      onComplete: () => floatText.destroy(),
    });
  }

  loseLife() {
    this.lives = Math.max(0, this.lives - 1);
    this.updateDisplay();
    return this.lives;
  }

  updateDisplay() {
    let hearts = '';
    for (let i = 0; i < this.lives; i++) hearts += '❤️ ';
    for (let i = this.lives; i < 3; i++) hearts += '🖤 ';
    this.livesText.setText(hearts);
    this.scoreText.setText(`💛 x ${this.score}`);
  }
}
