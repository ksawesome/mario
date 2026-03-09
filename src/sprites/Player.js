import Phaser from 'phaser';

export default class Player extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, x, y) {
    super(scene, x, y, 'player-small');
    scene.add.existing(this);
    scene.physics.add.existing(this);

    this.isBig = false;
    this.isInvincible = false;
    this.isDying = false;
    this.hasCompletedLevel = false;

    // Movement physics tuning
    this.coyoteTimer = 0;       // frames left for coyote time
    this.jumpBufferTimer = 0;   // frames left for jump buffer
    this.hasJumped = false;     // prevent double-jump in coyote window

    // Physics body
    this.setCollideWorldBounds(false);
    this.setBounce(0);
    this.setSize(20, 28);
    this.setOffset(6, 4);
    this.setMaxVelocity(240, 600);

    this.play('player-idle');
  }

  update(cursors, virtualControls) {
    if (this.isDying || this.hasCompletedLevel) return;

    const left = cursors.left.isDown || (virtualControls && virtualControls.left);
    const right = cursors.right.isDown || (virtualControls && virtualControls.right);
    const jumpJustPressed = Phaser.Input.Keyboard.JustDown(cursors.up) ||
                 Phaser.Input.Keyboard.JustDown(cursors.space) ||
                 (virtualControls && virtualControls.jumpPressed);
    const jumpHeld = cursors.up.isDown || cursors.space.isDown ||
                 (virtualControls && virtualControls.jumpDown);

    const onGround = this.body.blocked.down || this.body.touching.down;
    const prefix = this.isBig ? 'player-big-' : 'player-';

    // --- Physics tuning ---
    const MAX_SPEED = 220;
    const GROUND_ACCEL = 16;      // velocity added per frame
    const GROUND_DECEL = 18;
    const AIR_ACCEL = 10;
    const AIR_DECEL = 4;
    const SKID_DECEL = 26;        // fast turnaround
    const JUMP_VEL = -500;
    const JUMP_CUT_VEL = -180;    // cap when button released early
    const COYOTE_FRAMES = 7;      // ~116ms at 60fps
    const JUMP_BUFFER_FRAMES = 7;

    // --- Coyote time ---
    if (onGround) {
      this.coyoteTimer = COYOTE_FRAMES;
      this.hasJumped = false;
    } else if (this.coyoteTimer > 0) {
      this.coyoteTimer--;
    }

    // --- Jump buffer ---
    if (jumpJustPressed) {
      this.jumpBufferTimer = JUMP_BUFFER_FRAMES;
    } else if (this.jumpBufferTimer > 0) {
      this.jumpBufferTimer--;
    }

    const accel = onGround ? GROUND_ACCEL : AIR_ACCEL;
    const decel = onGround ? GROUND_DECEL : AIR_DECEL;

    // --- Horizontal movement with acceleration/deceleration ---
    if (left) {
      const step = (this.body.velocity.x > 0) ? SKID_DECEL : accel;
      this.body.velocity.x = Math.max(this.body.velocity.x - step, -MAX_SPEED);
      this.setFlipX(true);
      if (onGround) this.play(prefix + 'run', true);
    } else if (right) {
      const step = (this.body.velocity.x < 0) ? SKID_DECEL : accel;
      this.body.velocity.x = Math.min(this.body.velocity.x + step, MAX_SPEED);
      this.setFlipX(false);
      if (onGround) this.play(prefix + 'run', true);
    } else {
      // Decelerate to stop
      if (Math.abs(this.body.velocity.x) < 8) {
        this.body.velocity.x = 0;
      } else if (this.body.velocity.x > 0) {
        this.body.velocity.x = Math.max(0, this.body.velocity.x - decel);
      } else {
        this.body.velocity.x = Math.min(0, this.body.velocity.x + decel);
      }
      if (onGround && Math.abs(this.body.velocity.x) < 8) {
        this.play(prefix + 'idle', true);
      } else if (onGround) {
        this.play(prefix + 'run', true);
      }
    }

    // --- Jumping with coyote time + jump buffer ---
    const canJump = (this.coyoteTimer > 0) && !this.hasJumped;
    if (this.jumpBufferTimer > 0 && canJump) {
      this.setVelocityY(JUMP_VEL);
      this.play(prefix + 'jump', true);
      this.scene.playSound('sfx-jump');
      this.hasJumped = true;
      this.coyoteTimer = 0;
      this.jumpBufferTimer = 0;
    }

    // --- Variable jump height: release early → fall sooner ---
    if (!jumpHeld && this.body.velocity.y < JUMP_CUT_VEL) {
      this.body.velocity.y = JUMP_CUT_VEL;
    }

    // In-air animation
    if (!onGround) {
      this.play(prefix + 'jump', true);
    }

    // Consume jump pressed flag
    if (virtualControls) {
      virtualControls.jumpPressed = false;
    }

    // Death by falling in pit
    if (this.y > this.scene.physics.world.bounds.height + 50) {
      this.die();
    }
  }

  growBig() {
    if (this.isBig) return;
    this.isBig = true;
    this.setTexture('player-big', 0);
    this.setSize(20, 56);
    this.setOffset(6, 8);
    this.y -= 32; // shift up so player doesn't clip into ground
    this.scene.playSound('sfx-powerup');

    // Flash effect
    this.scene.tweens.add({
      targets: this,
      alpha: 0.5,
      duration: 80,
      yoyo: true,
      repeat: 5,
    });
  }

  shrink() {
    if (!this.isBig) {
      this.die();
      return;
    }
    this.isBig = false;
    this.setTexture('player-small', 0);
    this.setSize(20, 28);
    this.setOffset(6, 4);
    this.makeInvincible();
    this.scene.playSound('sfx-bump');
  }

  makeInvincible() {
    this.isInvincible = true;
    this.scene.tweens.add({
      targets: this,
      alpha: 0.3,
      duration: 100,
      yoyo: true,
      repeat: 7,
      onComplete: () => {
        this.alpha = 1;
        this.isInvincible = false;
      },
    });
  }

  die() {
    if (this.isDying) return;
    this.isDying = true;
    this.body.setAllowGravity(false);
    this.setVelocity(0, 0);
    this.play('player-death');
    this.scene.playSound('sfx-death');

    // Death bounce animation
    this.scene.tweens.add({
      targets: this,
      y: this.y - 60,
      duration: 400,
      ease: 'Power2',
      onComplete: () => {
        this.scene.tweens.add({
          targets: this,
          y: this.y + 500,
          duration: 600,
          ease: 'Power1',
          onComplete: () => {
            this.scene.onPlayerDeath();
          },
        });
      },
    });
  }

  flagPoleSlide(flagX) {
    this.hasCompletedLevel = true;
    this.setVelocity(0, 0);
    this.body.setAllowGravity(false);
    this.x = flagX - 10;
    this.setFlipX(false);

    this.scene.playSound('sfx-flag');

    // Slide down the pole
    this.scene.tweens.add({
      targets: this,
      y: 13 * 32 - 16, // near ground level
      duration: 1200,
      ease: 'Linear',
      onComplete: () => {
        this.body.setAllowGravity(true);
        // Walk toward castle
        this.setVelocityX(80);
        this.play(this.isBig ? 'player-big-run' : 'player-run', true);
        this.setFlipX(false);

        this.scene.time.delayedCall(2000, () => {
          this.scene.levelComplete();
        });
      },
    });
  }
}
