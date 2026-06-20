import Phaser from 'phaser';

const config: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  width: 640,
  height: 480,
  parent: 'game',
  scale: {
    mode: Phaser.Scale.FIT,
  },
  scene: [],
};

new Phaser.Game(config);
