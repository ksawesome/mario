import Phaser from 'phaser';
import { SCENES, GAME, LEVEL } from '../config/constants.js';
import { generateLevel, ENEMY_SPAWNS, COIN_POSITIONS, PLAYER_START, FLAG_X } from '../config/levelData.js';
import Player from '../sprites/Player.js';
import Enemy from '../sprites/Enemy.js';
import VirtualControls from '../ui/VirtualControls.js';
import HUD from '../ui/HUD.js';

export default class GameScene extends Phaser.Scene {
  constructor() {
    super(SCENES.GAME);
  }

  create() {
    const T = GAME.TILE_SIZE;
    const worldW = LEVEL.WIDTH_TILES * T;
    const worldH = LEVEL.HEIGHT_TILES * T;

    // World bounds
    this.physics.world.setBounds(0, 0, worldW, worldH);
    this.cameras.main.setBounds(0, 0, worldW, worldH);
    this.cameras.main.setBackgroundColor(GAME.BG_COLOR);
    this.cameras.main.fadeIn(500);

    // === PARALLAX BACKGROUND ===
    this.bgSky = this.add.tileSprite(0, 0, worldW, worldH, 'bg-sky')
      .setOrigin(0, 0).setScrollFactor(0).setDepth(-3);
    this.bgClouds = this.add.tileSprite(0, 0, worldW, worldH, 'bg-clouds')
      .setOrigin(0, 0).setScrollFactor(0).setDepth(-2);
    this.bgHills = this.add.tileSprite(0, worldH - 160, worldW, 160, 'bg-hills')
      .setOrigin(0, 0).setScrollFactor(0).setDepth(-1);

    // === BUILD LEVEL FROM DATA ===
    const levelMap = generateLevel();
    this.platforms = this.physics.add.staticGroup();
    this.questionBlocks = this.physics.add.staticGroup();
    this.bricks = this.physics.add.staticGroup();
    this.flagPoles = this.physics.add.staticGroup();
    this.decoGroup = this.add.group();

    for (let row = 0; row < levelMap.length; row++) {
      for (let col = 0; col < levelMap[row].length; col++) {
        const tile = levelMap[row][col];
        if (tile === 0) continue;

        const x = col * T + T / 2;
        const y = row * T + T / 2;

        switch (tile) {
          case 1: // ground
            this.platforms.create(x, y, 'ground').setDisplaySize(T, T).refreshBody();
            break;
          case 2: // brick
            this.bricks.create(x, y, 'brick').setDisplaySize(T, T).refreshBody();
            break;
          case 3: // question block (coin)
          case 4: { // question block (power-up)
            const qb = this.questionBlocks.create(x, y, 'question-block').setDisplaySize(T, T);
            qb.refreshBody();
            qb.play('question-pulse');
            qb.setData('type', tile === 3 ? 'coin' : 'powerup');
            qb.setData('used', false);
            break;
          }
          case 5: // pipe bottom-left
            this.platforms.create(x, y, 'pipe-bl').setDisplaySize(T, T).refreshBody();
            break;
          case 6: // pipe bottom-right
            this.platforms.create(x, y, 'pipe-br').setDisplaySize(T, T).refreshBody();
            break;
          case 7: // pipe top-left
            this.platforms.create(x, y, 'pipe-tl').setDisplaySize(T, T).refreshBody();
            break;
          case 8: // pipe top-right
            this.platforms.create(x, y, 'pipe-tr').setDisplaySize(T, T).refreshBody();
            break;
          case 9: // flag pole
            this.flagPoles.create(x, y, 'flag-pole').setDisplaySize(8, T).setSize(8, T).refreshBody();
            break;
          case 10: // flag top
            this.flagPoles.create(x, y, 'flag-top').setDisplaySize(T, T).refreshBody();
            break;
          case 11: // castle
            this.platforms.create(x, y, 'castle').setDisplaySize(T, T).refreshBody();
            break;
          case 13: // hard block
            this.platforms.create(x, y, 'hard-block').setDisplaySize(T, T).refreshBody();
            break;
        }
      }
    }

    // === HEART COINS ===
    this.coins = this.physics.add.group({ allowGravity: false });
    COIN_POSITIONS.forEach(pos => {
      const coin = this.coins.create(pos.x * T + T / 2, pos.y * T + T / 2, 'heart-coin');
      coin.play('heart-spin');
      coin.setDisplaySize(24, 24);
      coin.body.setSize(20, 20);
    });

    // === POWER-UPS GROUP ===
    this.powerups = this.physics.add.group();

    // === PLAYER ===
    this.player = new Player(
      this,
      PLAYER_START.x * T + T / 2,
      PLAYER_START.y * T + T / 2
    );

    // === ENEMIES ===
    this.enemies = this.physics.add.group();
    ENEMY_SPAWNS.forEach(spawn => {
      const enemy = new Enemy(
        this,
        spawn.x * T + T / 2,
        spawn.y * T + T / 2,
        spawn.type
      );
      this.enemies.add(enemy);
    });

    // === PRINCESS (at castle) ===
    // She's placed but invisible until ending triggered
    // We'll let the EndingScene handle her

    // === CAMERA ===
    this.cameras.main.startFollow(this.player, true, 0.1, 0.1);
    this.cameras.main.setDeadzone(50, 50);

    // === COLLISIONS ===
    this.physics.add.collider(this.player, this.platforms);
    this.physics.add.collider(this.player, this.bricks, this.hitBrick, null, this);
    this.physics.add.collider(this.player, this.questionBlocks, this.hitQuestionBlock, null, this);
    this.physics.add.collider(this.enemies, this.platforms);
    this.physics.add.collider(this.enemies, this.bricks);
    this.physics.add.collider(this.enemies, this.questionBlocks);
    this.physics.add.collider(this.powerups, this.platforms);

    // Player vs enemies
    this.physics.add.overlap(this.player, this.enemies, this.playerEnemyCollision, null, this);

    // Player vs coins
    this.physics.add.overlap(this.player, this.coins, this.collectCoin, null, this);

    // Player vs powerups
    this.physics.add.overlap(this.player, this.powerups, this.collectPowerup, null, this);

    // Player vs flag pole
    this.physics.add.overlap(this.player, this.flagPoles, this.touchFlagPole, null, this);

    // === INPUT ===
    this.cursors = this.input.keyboard.createCursorKeys();
    this.cursors.space = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);

    // === VIRTUAL CONTROLS (mobile) ===
    this.virtualControls = new VirtualControls(this);

    // === HUD ===
    this.hud = new HUD(this);

    // === MUSIC ===
    try {
      if (this.cache.audio.has('music-game')) {
        this.gameMusic = this.sound.add('music-game', { loop: true, volume: 0.3 });
        this.gameMusic.play();
      }
    } catch (e) {
      console.warn('Game music unavailable');
    }

    // === STATE ===
    this.levelCompleted = false;
  }

  update() {
    if (this.levelCompleted) return;

    // Update player
    this.player.update(this.cursors, this.virtualControls);

    // Update enemies
    this.enemies.children.iterate(enemy => {
      if (enemy && enemy.active) enemy.update();
    });

    // Parallax scrolling
    const camX = this.cameras.main.scrollX;
    this.bgClouds.tilePositionX = camX * 0.1;
    this.bgHills.tilePositionX = camX * 0.4;
  }

  // --- COLLISION HANDLERS ---

  playerEnemyCollision(player, enemy) {
    if (player.isDying || player.hasCompletedLevel || enemy.isDead) return;

    // Check if player is falling onto enemy (stomp)
    if (player.body.velocity.y > 0 && player.body.bottom <= enemy.body.top + 16) {
      enemy.stomp();
      player.setVelocityY(-250);
      this.hud.addScore(100);
      this.hud.showFloatingScore(enemy.x, enemy.y, 100);
      // Stomp poof effect
      this.createStompPoof(enemy.x, enemy.y);
    } else if (!player.isInvincible) {
      // Player takes damage
      player.shrink();
      this.cameras.main.shake(250, 0.015);
      this.cameras.main.flash(150, 255, 50, 50, false);
    }
  }

  collectCoin(player, coin) {
    if (player.isDying) return;
    coin.destroy();
    this.hud.addScore(10);
    this.hud.showFloatingScore(coin.x, coin.y, 10);
    this.playSound('sfx-coin');

    // Sparkle particle effect
    this.createSparkle(coin.x, coin.y);
  }

  collectPowerup(player, powerup) {
    if (player.isDying) return;
    powerup.destroy();
    player.growBig();
    this.hud.addScore(50);
    this.hud.showFloatingScore(powerup.x, powerup.y, 50);
  }

  hitQuestionBlock(player, block) {
    if (block.getData('used')) return;

    // Only activate when hit from below:
    // Player center must be below block center (player is underneath)
    if (player.body.center.y <= block.body.center.y) return;

    block.setData('used', true);
    block.stop(); // stop animation
    block.setTexture('empty-block');

    // Bump animation
    this.tweens.add({
      targets: block,
      y: block.y - 8,
      duration: 80,
      yoyo: true,
      onComplete: () => block.refreshBody(),
    });

    const type = block.getData('type');
    if (type === 'coin') {
      // Spawn a coin that flies up and disappears
      this.hud.addScore(10);
      this.hud.showFloatingScore(block.x, block.y - 20, 10);
      this.playSound('sfx-coin');
      this.createSparkle(block.x, block.y - 20);
    } else if (type === 'powerup') {
      // Spawn a rose power-up
      const rose = this.powerups.create(block.x, block.y - GAME.TILE_SIZE, 'powerup-rose');
      rose.setDisplaySize(28, 28);
      rose.setBounce(0.2);
      rose.setVelocityX(60);
      rose.setVelocityY(-100);
      this.playSound('sfx-powerup');
    }
  }

  hitBrick(player, brick) {
    // Only break when hitting from below:
    // Player center must be below brick center
    if (player.body.center.y <= brick.body.center.y) return;

    if (player.isBig) {
      // Break the brick
      this.playSound('sfx-bump');
      this.createBrickParticles(brick.x, brick.y);
      brick.destroy();
    } else {
      // Bump animation
      this.playSound('sfx-bump');
      this.tweens.add({
        targets: brick,
        y: brick.y - 6,
        duration: 80,
        yoyo: true,
        onComplete: () => brick.refreshBody(),
      });
    }
  }

  touchFlagPole(player, flagPole) {
    if (this.levelCompleted || player.isDying) return;
    this.levelCompleted = true;

    if (this.gameMusic && this.gameMusic.isPlaying) this.gameMusic.stop();

    player.flagPoleSlide(FLAG_X * GAME.TILE_SIZE);
  }

  levelComplete() {
    this.virtualControls.hide();
    this.cameras.main.fadeOut(1500, 0, 0, 0);
    this.cameras.main.once('camerafadeoutcomplete', () => {
      this.virtualControls.destroy();
      this.scene.start(SCENES.ENDING, { score: this.hud.score });
    });
  }

  onPlayerDeath() {
    const livesLeft = this.hud.loseLife();
    if (livesLeft <= 0) {
      // Game over
      this.playSound('sfx-gameover');
      this.time.delayedCall(2000, () => {
        if (this.gameMusic && this.gameMusic.isPlaying) this.gameMusic.stop();
        this.virtualControls.destroy();
        this.scene.start(SCENES.GAME); // restart
      });
    } else {
      // Respawn
      this.time.delayedCall(1000, () => {
        this.player.setPosition(
          PLAYER_START.x * GAME.TILE_SIZE + GAME.TILE_SIZE / 2,
          PLAYER_START.y * GAME.TILE_SIZE + GAME.TILE_SIZE / 2
        );
        this.player.isDying = false;
        this.player.isBig = false;
        this.player.setTexture('player-small', 0);
        this.player.setSize(20, 28);
        this.player.setOffset(6, 4);
        this.player.body.setAllowGravity(true);
        this.player.setVelocity(0, 0);
        this.player.setAlpha(1);
        this.player.play('player-idle');
        this.player.makeInvincible();
      });
    }
  }

  // --- EFFECTS ---

  createSparkle(x, y) {
    const colors = [0xffd700, 0xffec8b, 0xfff8dc, 0xff69b4];
    for (let i = 0; i < 10; i++) {
      const color = Phaser.Utils.Array.GetRandom(colors);
      const size = Phaser.Math.Between(2, 5);
      const particle = this.add.circle(x, y, size, color).setAlpha(1);
      const angle = (Math.PI * 2 * i) / 10 + Phaser.Math.FloatBetween(-0.3, 0.3);
      const dist = Phaser.Math.Between(15, 45);
      this.tweens.add({
        targets: particle,
        x: x + Math.cos(angle) * dist,
        y: y + Math.sin(angle) * dist - 20,
        alpha: 0,
        scale: 0.2,
        duration: Phaser.Math.Between(300, 600),
        ease: 'Power2',
        onComplete: () => particle.destroy(),
      });
    }
  }

  createBrickParticles(x, y) {
    const colors = [0xc87840, 0xa5502a, 0x8b4513, 0xd49058];
    for (let i = 0; i < 6; i++) {
      const size = Phaser.Math.Between(5, 10);
      const color = Phaser.Utils.Array.GetRandom(colors);
      const piece = this.add.rectangle(x, y, size, size, color);
      piece.setRotation(Phaser.Math.FloatBetween(0, Math.PI));
      this.physics.add.existing(piece);
      piece.body.setVelocity(
        Phaser.Math.Between(-150, 150),
        Phaser.Math.Between(-300, -180)
      );
      piece.body.setAllowGravity(true);
      piece.body.setBounce(0.3);
      this.tweens.add({
        targets: piece,
        rotation: piece.rotation + Phaser.Math.FloatBetween(-3, 3),
        alpha: 0,
        duration: 1000,
        delay: 300,
        onComplete: () => piece.destroy(),
      });
    }
    // Dust puff
    for (let i = 0; i < 5; i++) {
      const dust = this.add.circle(x, y, Phaser.Math.Between(3, 7), 0xccaa88, 0.6);
      this.tweens.add({
        targets: dust,
        x: x + Phaser.Math.Between(-25, 25),
        y: y + Phaser.Math.Between(-15, 5),
        alpha: 0,
        scale: 2,
        duration: 400,
        ease: 'Power2',
        onComplete: () => dust.destroy(),
      });
    }
  }

  createStompPoof(x, y) {
    for (let i = 0; i < 8; i++) {
      const puff = this.add.circle(
        x + Phaser.Math.Between(-8, 8),
        y + Phaser.Math.Between(-4, 4),
        Phaser.Math.Between(4, 9),
        0xffffff, 0.7
      );
      this.tweens.add({
        targets: puff,
        x: x + Phaser.Math.Between(-30, 30),
        y: y + Phaser.Math.Between(-25, 5),
        alpha: 0,
        scale: 1.8,
        duration: Phaser.Math.Between(250, 500),
        ease: 'Power2',
        onComplete: () => puff.destroy(),
      });
    }
  }

  playSound(key) {
    try {
      if (this.sound.get(key) || this.cache.audio.has(key)) {
        this.sound.play(key, { volume: 0.5 });
      }
    } catch (e) {
      // Sound may not be loaded — fail silently
    }
  }
}
