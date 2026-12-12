import Phaser from 'phaser'
import { z } from 'zod'
import servicesJson from '../../../content/services.json'
import { ServiceSchema } from '../../../shared/level-spec'
import { loadServiceCatalog, resolveIcon } from '../../data/services'
import { gameEvents, type LoadLevelPayload } from '../events'
import { generateRetroTextures } from '../textures'

const MASCOT_IDS = ['cody', 'kiro', 'gopher', 'ferris'] as const

export class BootScene extends Phaser.Scene {
  private isCleanedUp = false

  private onLoadLevel = (payload: LoadLevelPayload): void => {
    if (!this.sys || !this.scene || !this.registry) return
    this.registry.set('levelPublic', payload.level)
    this.registry.set('unlockedHintIds', payload.unlockedHintIds)
    this.registry.set('playerProfile', {
      nickname: payload.nickname,
      color: payload.color,
      skin: payload.skin,
    })
    if (this.registry.get('bootReady') === true) {
      this.scene.start('LevelScene')
    }
  }

  private cleanup = (): void => {
    if (this.isCleanedUp) return
    this.isCleanedUp = true
    gameEvents.off('LOAD_LEVEL', this.onLoadLevel)
  }

  constructor() {
    super({ key: 'BootScene' })
  }

  preload(): void {
    for (const id of MASCOT_IDS) {
      this.load.image(`char-${id}-0`, `/sprites/${id}-0.png`)
      this.load.image(`char-${id}-1`, `/sprites/${id}-1.png`)
    }

    const services = z.array(ServiceSchema).parse(servicesJson)
    for (const svc of services) {
      this.load.svg(`aws-${svc.id}`, resolveIcon(svc.id), { width: 64, height: 64 })
    }
  }

  create(): void {
    this.isCleanedUp = false
    for (const id of MASCOT_IDS) {
      for (const frame of [0, 1] as const) {
        this.textures.get(`char-${id}-${frame}`)?.setFilter(Phaser.Textures.FilterMode.NEAREST)
      }
    }
    generateRetroTextures(this)
    gameEvents.on('LOAD_LEVEL', this.onLoadLevel)
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, this.cleanup)
    this.events.once(Phaser.Scenes.Events.DESTROY, this.cleanup)

    void loadServiceCatalog()
      .then((catalog) => {
        if (this.isCleanedUp || !this.registry) return
        this.registry.set('serviceCatalog', catalog)
      })
      .catch((err: unknown) => {
        console.error('Failed to load service catalog:', err)
      })
      .finally(() => {
        if (this.isCleanedUp || !this.registry || !this.scene) return
        this.registry.set('bootReady', true)
        if (this.registry.get('levelPublic')) {
          this.scene.start('LevelScene')
        }
      })
  }
}
