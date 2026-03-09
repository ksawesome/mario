import Phaser from 'phaser';
import { ENEMY } from '../config/constants.js';

export default class Enemy extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, x, y, type = 'goomba') {
    super(scene, x, y, 'goomba');
    scene.add.existing(this);
    scene.physics.add.existing(this);

    this.enemyType = type;
    this.isDead = false;

    this.setSize(28, 28);
    this.setOffset(2, 4);
    this.setBounce(0);
    this.setCollideWorldBounds(false);
    this.setVelocityX(-ENEMY.SPEED);

    this.play('goomba-walk');
  }

  update() {
    if (this.isDead) return;

    // Reverse direction when hitting a wall
    if (this.body.blocked.left) {
      this.setVelocityX(ENEMY.SPEED);
    } else if (this.body.blocked.right) {
      this.setVelocityX(-ENEMY.SPEED);
    }

    // Fall off screen death
    if (this.y > this.scene.physics.world.bounds.height + 100) {
      this.destroy();
    }
  }

  stomp() {
    if (this.isDead) return;
    this.isDead = true;
    this.play('goomba-squash');
    this.setVelocity(0, 0);
    this.body.setAllowGravity(false);
    this.body.checkCollision.none = true;
    this.scene.playSound('sfx-stomp');

    this.scene.time.delayedCall(500, () => {
      this.destroy();
    });
  }
}
