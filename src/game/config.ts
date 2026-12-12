import Phaser from 'phaser'
import { BootScene } from './scenes/BootScene'
import { LevelScene } from './scenes/LevelScene'

export const GAME_CONFIG: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  width: 960,
  height: 640,
  backgroundColor: '#1a1a2e',
  physics: {
    default: 'arcade',
    arcade: { gravity: { x: 0, y: 0 }, debug: false },
  },
  scene: [BootScene, LevelScene],
}
