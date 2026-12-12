import Phaser from 'phaser'
import { mockLevel01 } from '../../data/mock-level'
import { loadServiceCatalog } from '../../data/services'

export class BootScene extends Phaser.Scene {
  constructor() {
    super({ key: 'BootScene' })
  }

  preload(): void {
    // loadServiceCatalog is async but we only need it cached before LevelScene uses it;
    // fire-and-forget here; LevelScene waits for the scene to start anyway.
    loadServiceCatalog().catch((err: unknown) => {
      console.error('Failed to load service catalog:', err)
    })
  }

  create(): void {
    this.registry.set('levelPublic', mockLevel01)
    this.scene.start('LevelScene')
  }
}
