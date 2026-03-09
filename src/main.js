import Phaser from 'phaser';
import { GAME, SCENES } from './config/constants.js';
import BootScene from './scenes/BootScene.js';
import TitleScene from './scenes/TitleScene.js';
import IntroScene from './scenes/IntroScene.js';
import GameScene from './scenes/GameScene.js';
import EndingScene from './scenes/EndingScene.js';

const config = {
  type: Phaser.AUTO,
  width: GAME.WIDTH,
  height: GAME.HEIGHT,
  parent: 'game-container',
  backgroundColor: GAME.BG_COLOR,
  pixelArt: true,
  physics: {
    default: 'arcade',
    arcade: {
      gravity: { y: GAME.GRAVITY },
      debug: false,
    },
  },
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
    min: {
      width: 400,
      height: 240,
    },
    max: {
      width: 1600,
      height: 960,
    },
  },
  scene: [BootScene, TitleScene, IntroScene, GameScene, EndingScene],
  audio: {
    disableWebAudio: false,
  },
  input: {
    activePointers: 3, // Support multi-touch for mobile controls
  },
};

const game = new Phaser.Game(config);
