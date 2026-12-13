import React, { useEffect, useMemo, useState } from 'react'
import { CATEGORIES, type LevelPublic, type Service } from '../../shared/level-spec'
import { loadServiceCatalog, resolveIcon } from '../data/services'
import { gameAudio } from '../game/audio'
import { PixelIcon } from './PixelIcons'

export interface UnlockedHintRecord {
  id: string
  serviceId: string
  text: string
  levelTitle: string
}

interface GrimorioPanelProps {
  levels: readonly LevelPublic[]
  unlockedHintIds: readonly string[]
  sessionHints: readonly UnlockedHintRecord[]
  onClose: () => void
}

export function GrimorioPanel({
  levels,
  unlockedHintIds,
  sessionHints,
  onClose,
}: GrimorioPanelProps): React.ReactElement {
  const [catalog, setCatalog] = useState<Map<string, Service>>(new Map())
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState<string>('todas')

  useEffect(() => {
    void loadServiceCatalog().then(setCatalog)
  }, [])

  const entries = useMemo(() => {
    const unlockedSet = new Set(unlockedHintIds)
    const byId = new Map<string, UnlockedHintRecord>()

    for (const lvl of levels) {
      for (const h of lvl.hints) {
        if (unlockedSet.has(h.id)) {
          byId.set(h.id, {
            id: h.id,
            serviceId: h.serviceId,
            text: h.text,
            levelTitle: `Sector ${lvl.order}: ${lvl.title}`,
          })
        }
      }
    }

    for (const sh of sessionHints) {
      if (unlockedSet.has(sh.id) && !byId.has(sh.id)) {
        byId.set(sh.id, sh)
      }
    }

    // Resolver pistas de tarjetas señuelo guardadas como h-svc-<serviceId>
    for (const id of unlockedSet) {
      if (!byId.has(id) && id.startsWith('h-svc-')) {
        const serviceId = id.slice('h-svc-'.length)
        const svc = catalog.get(serviceId)
        if (svc) {
          byId.set(id, {
            id,
            serviceId,
            text: svc.oneLiner,
            levelTitle: 'Catálogo AWS',
          })
        }
      }
    }

    const q = search.trim().toLowerCase()
    return Array.from(byId.values()).filter((item) => {
      const svc = catalog.get(item.serviceId)
      if (category !== 'todas' && svc?.category !== category) return false
      if (!q) return true
      return (
        item.text.toLowerCase().includes(q) ||
        item.serviceId.toLowerCase().includes(q) ||
        (svc?.name.toLowerCase().includes(q) ?? false)
      )
    })
  }, [levels, unlockedHintIds, sessionHints, catalog, search, category])

  return (
    <div className="retro-modal-backdrop" onClick={onClose}>
      <div className="retro-modal" onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
          <div>
            <h2 className="arcade-font" style={{ margin: 0, fontSize: 13, color: 'var(--gold)', display: 'flex', alignItems: 'center', gap: 8 }}>
              <PixelIcon name="hint" size={17} />
              <span>BITÁCORA DE PISTAS AWS</span>
            </h2>
            <p style={{ margin: '6px 0 0', fontSize: 12, color: 'var(--ink-muted)' }}>
              Agarra una tarjeta y toca un orbe dorado para desbloquear y guardar la pista de ese servicio.
            </p>
          </div>
          <button type="button" className="retro-btn" onClick={onClose}>
            Cerrar
          </button>
        </div>

        <div style={{ display: 'flex', gap: 8, marginBottom: 14, flexWrap: 'wrap' }}>
          <input
            className="retro-input"
            style={{ flex: '1 1 220px' }}
            placeholder="Buscar pista o servicio..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <select
            className="retro-select"
            aria-label="Filtrar por categoría"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          >
            <option value="todas">Todas las categorías</option>
            {CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        {entries.length === 0 ? (
          <div
            style={{
              background: 'var(--bg-void)',
              border: '2px dashed var(--border-plum)',
              borderRadius: 8,
              padding: 24,
              textAlign: 'center',
              color: 'var(--ink-muted)',
              fontSize: 13,
            }}
          >
            {unlockedHintIds.length === 0
              ? 'Aún no desbloqueas pistas. Toma una tarjeta [E] y pasa sobre un orbe dorado para consultar y guardar su pista.'
              : 'No hay pistas que coincidan con tu filtro.'}
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {entries.map((item) => {
              const svc = catalog.get(item.serviceId)
              return (
                <div
                  key={item.id}
                  style={{
                    background: 'var(--bg-void)',
                    border: '2px solid var(--border-plum)',
                    borderRadius: 8,
                    padding: '10px 12px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 12,
                  }}
                >
                  <div
                    style={{
                      width: 38,
                      height: 38,
                      borderRadius: 6,
                      background: 'var(--ink-cream)',
                      display: 'grid',
                      placeItems: 'center',
                      flexShrink: 0,
                    }}
                  >
                    <img src={resolveIcon(item.serviceId)} alt={svc?.name ?? item.serviceId} width={28} height={28} />
                  </div>
                  <div style={{ flex: 1 }}>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: 8,
                        fontSize: 11,
                        color: 'var(--gold)',
                        marginBottom: 4,
                      }}
                    >
                      <span>
                        <strong>{svc?.name ?? item.serviceId}</strong> · {svc?.category ?? 'aws'}
                      </span>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, color: 'var(--ink-muted)' }}>
                        <span>{item.levelTitle}</span>
                        <button
                          type="button"
                          className="retro-btn"
                          style={{ padding: '3px 7px', fontSize: 11, display: 'inline-flex', alignItems: 'center' }}
                          title="Reproducir sonido 8-bit de esta pista"
                          onClick={() => gameAudio.playHintForService(item.serviceId, svc?.category)}
                        >
                          <PixelIcon name="speaker" size={14} />
                        </button>
                      </span>
                    </div>
                    <div style={{ fontSize: 13, color: 'var(--ink-cream)' }}>{item.text}</div>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
