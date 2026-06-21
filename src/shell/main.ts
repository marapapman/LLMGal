import Phaser from 'phaser';
import { BootScene } from './BootScene';

export function createGameConfig(): Phaser.Types.Core.GameConfig {
  return {
    type: Phaser.AUTO,
    width: 640,
    height: 480,
    parent: 'game',
    scale: {
      mode: Phaser.Scale.FIT,
    },
    scene: [BootScene],
  };
}

export function startGame(): Phaser.Game {
  return new Phaser.Game(createGameConfig());
}

startGame();
