import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Phaser from 'phaser'
import type { LevelPublic } from '../shared/level-spec'
import { getGameApi } from './data/api'
import { PUBLIC_LEVELS } from './data/generated-public-levels'
import { GAME_CONFIG } from './game/config'
import { gameEvents, type DeployResultPayload } from './game/events'
import { AuthGate } from './ui/AuthGate'
import { CharacterEditor } from './ui/CharacterEditor'
import { DeployResultModal } from './ui/DeployResultModal'
import { GrimorioPanel, type UnlockedHintRecord } from './ui/GrimorioPanel'
import { Hud } from './ui/Hud'
import { Leaderboard } from './ui/Leaderboard'
import { LevelMap } from './ui/LevelMap'
import { MissionBriefingModal } from './ui/MissionBriefingModal'
import type { LevelProgressData, PlayerProfileData } from './ui/types'

type AppView = 'loading' | 'character-editor' | 'level-map' | 'playing'

interface GameShellProps {
  userId: string
  onSignOut: () => void
}

function GameShell({ userId, onSignOut }: GameShellProps): React.ReactElement {
  const api = useMemo(() => getGameApi(), [])
  const [view, setView] = useState<AppView>('loading')
  const [profile, setProfile] = useState<PlayerProfileData | null>(null)
  const [progress, setProgress] = useState<Record<string, LevelProgressData>>({})
  const [activeLevel, setActiveLevel] = useState<LevelPublic | null>(null)
  const [runNonce, setRunNonce] = useState(0)
  const [failedDeploys, setFailedDeploys] = useState(0)
  const [deployPending, setDeployPending] = useState(false)
  const [deployResult, setDeployResult] = useState<DeployResultPayload | null>(null)
  const [timedOut, setTimedOut] = useState(false)
  const [deployError, setDeployError] = useState<string | null>(null)
  const [generatingAi, setGeneratingAi] = useState(false)
  const [showHints, setShowHints] = useState(false)
  const [showLeaderboard, setShowLeaderboard] = useState(false)
  const [showBriefing, setShowBriefing] = useState(false)
  const [savingProfile, setSavingProfile] = useState(false)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [sessionHints, setSessionHints] = useState<UnlockedHintRecord[]>([])

  const stageRef = useRef<HTMLDivElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const gameRef = useRef<Phaser.Game | null>(null)

  const refreshAccountData = useCallback(async () => {
    const [loadedProfile, loadedProgress] = await Promise.all([api.getProfile(), api.listProgress()])
    setProfile(loadedProfile)
    setProgress(loadedProgress)
    setView(loadedProfile ? 'level-map' : 'character-editor')
  }, [api])

  useEffect(() => {
    void refreshAccountData()
  }, [refreshAccountData])

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement))
    document.addEventListener('fullscreenchange', onFsChange)
    return () => document.removeEventListener('fullscreenchange', onFsChange)
  }, [])

  const toggleFullscreen = useCallback(() => {
    if (document.fullscreenElement) {
      void document.exitFullscreen().catch(() => undefined)
    } else if (stageRef.current?.requestFullscreen) {
      void stageRef.current.requestFullscreen().catch(() => undefined)
    }
  }, [])

  // Montar Phaser solo en vista 'playing' y arrancarlo pausado mientras el Briefing esté abierto
  useEffect(() => {
    if (view !== 'playing' || !activeLevel || !profile || !containerRef.current) {
      if (gameRef.current) {
        gameRef.current.destroy(true)
        gameRef.current = null
      }
      return
    }

    const game = new Phaser.Game({
      ...GAME_CONFIG,
      parent: containerRef.current,
    })
    game.registry.set('levelPublic', activeLevel)
    game.registry.set('unlockedHintIds', profile.hintsUnlocked)
    game.registry.set('startPaused', true)
    game.registry.set('playerProfile', {
      nickname: profile.nickname,
      color: profile.color,
      skin: profile.skin,
    })
    gameRef.current = game

    return () => {
      game.destroy(true)
      gameRef.current = null
    }
  }, [view, activeLevel?.id, runNonce])

  // Pausar input y reloj de Phaser mientras haya Briefing o modal abierto
  useEffect(() => {
    if (view !== 'playing') return
    const paused = showBriefing || showHints || deployPending || deployResult !== null || timedOut
    gameRef.current?.registry.set('startPaused', paused)
    gameEvents.emit('SET_INPUT_PAUSED', { paused })
  }, [view, showBriefing, showHints, deployPending, deployResult, timedOut])

  useEffect(() => {
    const onDeployRequest = async ({
      levelId,
      placements,
      elapsedSec,
    }: {
      levelId: string
      placements: Record<string, string>
      elapsedSec: number
    }) => {
      setDeployError(null)
      setDeployPending(true)
      setDeployResult(null)
      setTimedOut(false)

      const minCinemaDelay = new Promise((r) => window.setTimeout(r, 1450))
      let result: DeployResultPayload
      try {
        const [apiResult] = await Promise.all([
          api.submitDeploy({
            levelId,
            placements,
            elapsedSec,
            failedDeploys,
          }),
          minCinemaDelay,
        ])
        result = apiResult
      } catch (err) {
        await minCinemaDelay
        setDeployPending(false)
        const msg = err instanceof Error ? err.message : 'Error de red al validar Deploy. Tus tarjetas siguen colocadas.'
        setDeployError(msg)
        gameEvents.emit('DEPLOY_ERROR', { message: msg })
        return
      }

      if (result.stars === 0) {
        setFailedDeploys((n) => n + 1)
      }
      setDeployPending(false)
      setDeployResult(result)
      try {
        gameEvents.emit('DEPLOY_RESULT', result)
      } catch (emitErr) {
        console.error('Error notifying Phaser of DEPLOY_RESULT:', emitErr)
      }
      const updatedProgress = await api.listProgress()
      setProgress(updatedProgress)
    }

    const onTimeExpired = () => {
      setDeployPending(false)
      setDeployResult(null)
      setTimedOut(true)
    }

    const onHintCollected = ({ hintId, serviceId, text }: { hintId: string; serviceId: string; text: string }) => {
      setSessionHints((prev) => {
        if (prev.some((h) => h.id === hintId)) return prev
        return [
          ...prev,
          {
            id: hintId,
            serviceId,
            text,
            levelTitle: activeLevel ? activeLevel.title : 'Reto',
          },
        ]
      })

      setProfile((prev) => {
        if (!prev || prev.hintsUnlocked.includes(hintId)) return prev
        return { ...prev, hintsUnlocked: [...prev.hintsUnlocked, hintId] }
      })

      void api.unlockHint(hintId).then((hintsUnlocked) => {
        setProfile((prev) => (prev ? { ...prev, hintsUnlocked } : prev))
      })
    }

    gameEvents.on('DEPLOY_REQUEST', onDeployRequest)
    gameEvents.on('TIME_EXPIRED', onTimeExpired)
    gameEvents.on('HINT_COLLECTED', onHintCollected)
    return () => {
      gameEvents.off('DEPLOY_REQUEST', onDeployRequest)
      gameEvents.off('TIME_EXPIRED', onTimeExpired)
      gameEvents.off('HINT_COLLECTED', onHintCollected)
    }
  }, [api, failedDeploys, activeLevel])

  const startLevel = useCallback(
    (level: LevelPublic) => {
      if (!profile) return
      setActiveLevel(level)
      setFailedDeploys(0)
      setDeployPending(false)
      setDeployResult(null)
      setTimedOut(false)
      setDeployError(null)
      setShowBriefing(true)
      setRunNonce((n) => n + 1)
      setView('playing')
    },
    [profile],
  )

  const handleSaveProfile = async (input: { nickname: string; color: string; skin: string }) => {
    setSavingProfile(true)
    try {
      const saved = await api.saveProfile(input)
      setProfile(saved)
      gameEvents.emit('PLAYER_PROFILE_UPDATED', input)
      setView('level-map')
    } finally {
      setSavingProfile(false)
    }
  }

  const handleGenerateAiLevel = async (topic: string, difficulty: number) => {
    setGeneratingAi(true)
    setDeployError(null)
    try {
      const level = await api.generateLevel({ topic, difficulty })
      startLevel(level)
    } catch (err) {
      setDeployError(err instanceof Error ? err.message : 'No se pudo generar el nivel')
    } finally {
      setGeneratingAi(false)
    }
  }

  if (view === 'loading') {
    return (
      <div className="retro-shell" style={{ padding: 48, textAlign: 'center', color: 'var(--ink-muted)' }}>
        <div className="arcade-font" style={{ fontSize: 14, color: 'var(--gold)' }}>
          CARGANDO CABINA ORBITAL...
        </div>
      </div>
    )
  }

  const nextLevel = activeLevel
    ? PUBLIC_LEVELS.find((l) => l.order === activeLevel.order + 1) ?? null
    : null

  return (
    <>
      {view === 'character-editor' && (
        <CharacterEditor
          initialNickname={profile?.nickname ?? ''}
          initialColor={profile?.color}
          initialSkin={profile?.skin}
          saving={savingProfile}
          onSave={handleSaveProfile}
          onCancel={profile ? () => setView('level-map') : undefined}
        />
      )}

      {view === 'level-map' && profile && (
        <LevelMap
          levels={PUBLIC_LEVELS}
          profile={profile}
          progress={progress}
          generatingAi={generatingAi}
          onSelectLevel={startLevel}
          onGenerateAiLevel={handleGenerateAiLevel}
          onOpenLeaderboard={() => setShowLeaderboard(true)}
          onOpenHints={() => setShowHints(true)}
          onEditCharacter={() => setView('character-editor')}
          onSignOut={onSignOut}
        />
      )}

      {view === 'playing' && activeLevel && profile && (
        <div ref={stageRef} className="game-fullscreen-stage">
          <div ref={containerRef} className="game-canvas-host" />
          <Hud
            levelTitle={activeLevel.title}
            levelOrder={activeLevel.order}
            parTimeSec={activeLevel.parTimeSec}
            failedDeploys={failedDeploys}
            hintsCount={profile.hintsUnlocked.length}
            isFullscreen={isFullscreen}
            onToggleFullscreen={toggleFullscreen}
            onOpenGrimorio={() => setShowHints((v) => !v)}
            onExitToMap={() => {
              if (document.fullscreenElement) {
                void document.exitFullscreen().catch(() => undefined)
              }
              setDeployPending(false)
              setDeployResult(null)
              setTimedOut(false)
              setShowBriefing(false)
              setDeployError(null)
              setView('level-map')
            }}
          />

          {deployError && (
            <div
              style={{
                position: 'absolute',
                top: 62,
                left: '50%',
                transform: 'translateX(-50%)',
                background: '#4a1224',
                border: '3px solid var(--coral)',
                color: 'var(--ink-cream)',
                padding: '8px 14px',
                borderRadius: 6,
                fontSize: 12,
                zIndex: 20,
              }}
            >
              ⚠ {deployError}
            </div>
          )}
        </div>
      )}

      {showHints && profile && (
        <GrimorioPanel
          levels={PUBLIC_LEVELS}
          unlockedHintIds={profile.hintsUnlocked}
          sessionHints={sessionHints}
          onClose={() => setShowHints(false)}
        />
      )}

      {showLeaderboard && (
        <Leaderboard
          api={api}
          levels={PUBLIC_LEVELS}
          currentUserId={profile?.userId ?? userId}
          onClose={() => setShowLeaderboard(false)}
        />
      )}

      {(deployPending || deployResult || timedOut) && activeLevel && (
        <DeployResultModal
          pending={deployPending}
          result={deployResult}
          timedOut={timedOut}
          failedDeploys={failedDeploys}
          levelTitle={activeLevel.title}
          hasNextLevel={Boolean(nextLevel)}
          onRetry={() => {
            if (deployResult && deployResult.stars >= 1) {
              startLevel(activeLevel)
            } else {
              setDeployResult(null)
            }
          }}
          onRestartLevel={() => startLevel(activeLevel)}
          onNextLevel={() => {
            if (nextLevel) startLevel(nextLevel)
          }}
          onExitToMap={() => {
            setDeployPending(false)
            setDeployResult(null)
            setTimedOut(false)
            setView('level-map')
          }}
        />
      )}

      {showBriefing && activeLevel && profile && (
        <MissionBriefingModal
          level={activeLevel}
          playerNickname={profile.nickname}
          playerSkin={profile.skin}
          playerColor={profile.color}
          onStart={() => setShowBriefing(false)}
        />
      )}
    </>
  )
}

export default function App(): React.ReactElement {
  return (
    <AuthGate>
      {({ userId, signOut }) => <GameShell userId={userId} onSignOut={signOut} />}
    </AuthGate>
  )
}
