import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Phaser from 'phaser'
import {
  normalizeRoomCode,
  type CoopEvent,
  type CoopMember,
  type CoopRoomState,
  type CoopSharedHint,
} from '../shared/coop-protocol'
import { computeRoomClockFromStart, type DamageSource } from '../shared/hazard-rules'
import type { AiGenerationMeta, LevelPublic, LevelSoundtrack } from '../shared/level-spec'
import { MAX_DEPLOY_ATTEMPTS, timeLimitFor } from '../shared/scoring'
import { getGameApi } from './data/api'
import { getCoopService } from './data/coop'
import { PUBLIC_LEVELS } from './data/generated-public-levels'
import { GAME_CONFIG } from './game/config'
import { gameAudio } from './game/audio'
import { gameEvents, type CoopRegistryContext, type DeployResultPayload } from './game/events'
import { getSectorSoundtrack } from './game/soundtracks'
import { AuthGate } from './ui/AuthGate'
import { CharacterEditor } from './ui/CharacterEditor'
import { CoopLobbyModal } from './ui/CoopLobbyModal'
import { DeployResultModal } from './ui/DeployResultModal'
import { GrimorioPanel, type UnlockedHintRecord } from './ui/GrimorioPanel'
import { Hud } from './ui/Hud'
import { Leaderboard } from './ui/Leaderboard'
import { LevelMap } from './ui/LevelMap'
import { MissionBriefingModal } from './ui/MissionBriefingModal'
import { StartScreen } from './ui/StartScreen'
import { TouchControls } from './ui/TouchControls'
import { VictoryFinaleModal } from './ui/VictoryFinaleModal'
import type { LevelProgressData, PlayerProfileData } from './ui/types'

type AppView = 'loading' | 'start-screen' | 'character-editor' | 'level-map' | 'playing'

function detectTouchViewport(): boolean {
  if (typeof window === 'undefined') return false
  return (
    window.matchMedia('(pointer: coarse)').matches ||
    window.matchMedia('(hover: none)').matches ||
    navigator.maxTouchPoints > 0 ||
    window.innerWidth <= 960
  )
}

interface GameShellProps {
  userId: string
  onSignOut: () => void
}

function GameShell({ userId, onSignOut }: GameShellProps): React.ReactElement {
  const api = useMemo(() => getGameApi(), [])
  const coopService = useMemo(() => getCoopService(), [])
  const [view, setView] = useState<AppView>('loading')
  const [profile, setProfile] = useState<PlayerProfileData | null>(null)
  const [progress, setProgress] = useState<Record<string, LevelProgressData>>({})
  const [activeLevel, setActiveLevel] = useState<LevelPublic | null>(null)
  const [runNonce, setRunNonce] = useState(0)
  const [failedDeploys, setFailedDeploys] = useState(0)
  const [deployPending, setDeployPending] = useState(false)
  const [deployResult, setDeployResult] = useState<DeployResultPayload | null>(null)
  const [timedOut, setTimedOut] = useState(false)
  const [caughtBy, setCaughtBy] = useState<'anti-character' | 'spirit' | null>(null)
  const [defeatedBy, setDefeatedBy] = useState<DamageSource | null>(null)
  const [deployError, setDeployError] = useState<string | null>(null)
  const [generatingAi, setGeneratingAi] = useState(false)
  const [showHints, setShowHints] = useState(false)
  const [showLeaderboard, setShowLeaderboard] = useState(false)
  const [showBriefing, setShowBriefing] = useState(false)
  const [showFinale, setShowFinale] = useState(false)
  const [showCoopModal, setShowCoopModal] = useState(false)
  const [coopInitialTab, setCoopInitialTab] = useState<'create' | 'join'>('create')
  const [coopRoom, setCoopRoom] = useState<CoopRoomState | null>(null)
  const [coopBusy, setCoopBusy] = useState(false)
  const [coopError, setCoopError] = useState<string | null>(null)
  const [lastAiMeta, setLastAiMeta] = useState<{
    title: string
    aiMeta?: AiGenerationMeta
    soundtrack?: LevelSoundtrack
  } | null>(null)
  const [inviteCode] = useState<string>(() => {
    if (typeof window === 'undefined') return ''
    const q = new URLSearchParams(window.location.search).get('room')
    return q ? normalizeRoomCode(q) : ''
  })
  const [savingProfile, setSavingProfile] = useState(false)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [isTouchViewport, setIsTouchViewport] = useState<boolean>(detectTouchViewport)
  const [touchControlsOverride, setTouchControlsOverride] = useState<boolean | null>(null)
  const [sessionHints, setSessionHints] = useState<UnlockedHintRecord[]>([])
  const showTouchControls = touchControlsOverride ?? isTouchViewport

  const stageRef = useRef<HTMLDivElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const gameRef = useRef<Phaser.Game | null>(null)
  const coopRoomRef = useRef<CoopRoomState | null>(null)
  const activeLevelRef = useRef<LevelPublic | null>(null)
  const lastStartedAtRef = useRef<string | null>(null)
  const editorReturnViewRef = useRef<'start-screen' | 'level-map'>('start-screen')
  const failedDeploysRef = useRef(0)

  useEffect(() => {
    failedDeploysRef.current = failedDeploys
  }, [failedDeploys])

  useEffect(() => {
    coopRoomRef.current = coopRoom
  }, [coopRoom])

  useEffect(() => {
    activeLevelRef.current = activeLevel
  }, [activeLevel])

  const refreshAccountData = useCallback(async () => {
    const [loadedProfile, loadedProgress] = await Promise.all([api.getProfile(), api.listProgress()])
    setProfile(loadedProfile)
    setProgress(loadedProgress)
    if (!loadedProfile) {
      setView('character-editor')
      return
    }
    const hasUrlParams = typeof window !== 'undefined' && window.location.search.length > 1
    const rawPath = typeof window !== 'undefined' ? window.location.pathname : '/'
    const hasExtraEndpoint = rawPath !== '/' && rawPath !== '/index.html'

    if (hasUrlParams || hasExtraEndpoint) {
      setView('level-map')
      if (inviteCode && !coopRoomRef.current) {
        setCoopInitialTab('join')
        setShowCoopModal(true)
      }
    } else {
      setView('start-screen')
    }
  }, [api, inviteCode])

  useEffect(() => {
    void refreshAccountData()
  }, [refreshAccountData])

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement))
    document.addEventListener('fullscreenchange', onFsChange)
    return () => document.removeEventListener('fullscreenchange', onFsChange)
  }, [])

  useEffect(() => {
    const syncViewport = () => setIsTouchViewport(detectTouchViewport())
    const onTouchDetect = (e: PointerEvent) => {
      if (e.pointerType === 'touch') {
        setIsTouchViewport(true)
      }
    }
    window.addEventListener('resize', syncViewport)
    window.addEventListener('orientationchange', syncViewport)
    window.addEventListener('pointerdown', onTouchDetect, { passive: true, once: true })
    return () => {
      window.removeEventListener('resize', syncViewport)
      window.removeEventListener('orientationchange', syncViewport)
      window.removeEventListener('pointerdown', onTouchDetect)
    }
  }, [])

  const toggleFullscreen = useCallback(() => {
    if (document.fullscreenElement) {
      void document.exitFullscreen().catch(() => undefined)
      return
    }
    const target = document.documentElement ?? stageRef.current
    if (target?.requestFullscreen) {
      void target.requestFullscreen().catch(() => {
        if (stageRef.current?.requestFullscreen) {
          void stageRef.current.requestFullscreen().catch(() => undefined)
        }
      })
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
    game.registry.set('startPaused', showBriefing)
    game.registry.set('playerProfile', {
      nickname: profile.nickname,
      color: profile.color,
      skin: profile.skin,
    })
    const currentCoop = coopRoomRef.current
    const coopContext: CoopRegistryContext | null = currentCoop
      ? {
          roomCode: currentCoop.code,
          localUserId: profile.userId,
          isHost: currentCoop.hostUserId === profile.userId,
          startedAt: currentCoop.startedAt ?? null,
          members: currentCoop.members,
          initialPlacements: currentCoop.placements,
          initialHints: currentCoop.hints,
        }
      : null
    game.registry.set('coopContext', coopContext)
    gameRef.current = game

    let rafRefresh = 0
    const refreshPhaserScale = () => {
      window.cancelAnimationFrame(rafRefresh)
      rafRefresh = window.requestAnimationFrame(() => {
        if (gameRef.current === game) {
          game.scale.refresh()
        }
      })
    }

    const hostEl = containerRef.current
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(refreshPhaserScale) : null
    if (ro && hostEl) {
      ro.observe(hostEl)
    }
    window.addEventListener('resize', refreshPhaserScale)
    window.addEventListener('orientationchange', refreshPhaserScale)

    return () => {
      window.cancelAnimationFrame(rafRefresh)
      ro?.disconnect()
      window.removeEventListener('resize', refreshPhaserScale)
      window.removeEventListener('orientationchange', refreshPhaserScale)
      game.destroy(true)
      gameRef.current = null
    }
  }, [view, activeLevel?.id, runNonce])

  const isStagePaused =
    showBriefing ||
    showFinale ||
    showHints ||
    showCoopModal ||
    deployPending ||
    deployResult !== null ||
    timedOut ||
    caughtBy !== null ||
    defeatedBy !== null

  // Pausar input y reloj de Phaser mientras haya Briefing o modal abierto
  useEffect(() => {
    if (view !== 'playing') return
    gameRef.current?.registry.set('startPaused', isStagePaused)
    gameEvents.emit('SET_INPUT_PAUSED', { paused: isStagePaused })
  }, [view, isStagePaused])

  const startLevel = useCallback(
    (level: LevelPublic, options?: { skipBriefing?: boolean }) => {
      if (!profile) return
      gameAudio.stopTitleAmbience()
      setActiveLevel(level)
      failedDeploysRef.current = 0
      setFailedDeploys(0)
      setDeployPending(false)
      setDeployResult(null)
      setTimedOut(false)
      setCaughtBy(null)
      setDefeatedBy(null)
      setDeployError(null)
      setShowCoopModal(false)
      setShowFinale(false)
      setShowBriefing(!options?.skipBriefing)
      setRunNonce((n) => n + 1)
      setView('playing')
    },
    [profile],
  )

  // Suscripción en tiempo real a sala Co-op (AppSync NONE_DS WebSocket + CoopRoom DynamoDB)
  useEffect(() => {
    const roomCode = coopRoom?.code
    const localUserId = profile?.userId
    if (!roomCode || !localUserId) return

    const mergeSharedHints = (shared: CoopSharedHint[]) => {
      if (shared.length === 0) return
      setSessionHints((prev) => {
        const next = [...prev]
        for (const sh of shared) {
          if (!next.some((item) => item.id === sh.hintId)) {
            next.push({
              id: sh.hintId,
              serviceId: sh.serviceId,
              text: sh.text,
              levelTitle: `${activeLevelRef.current?.title ?? 'Equipo'} (${sh.foundBy})`,
            })
          }
        }
        return next
      })
    }

    const unsubscribe = coopService.subscribeRoom(roomCode, localUserId, {
      onRoomUpdate(updated) {
        setCoopRoom(updated)
        gameEvents.emit('COOP_MEMBERS_UPDATED', { members: updated.members, localUserId })
        mergeSharedHints(updated.hints)

        if (updated.status === 'PLAYING' && updated.startedAt && updated.startedAt !== lastStartedAtRef.current) {
          lastStartedAtRef.current = updated.startedAt
          const targetLvl = PUBLIC_LEVELS.find((l) => l.id === updated.levelId)
          if (targetLvl) {
            const snap = computeRoomClockFromStart(
              updated.startedAt,
              Date.now(),
              timeLimitFor(targetLvl.parTimeSec),
            )
            if (!snap.expired) {
              startLevel(targetLvl, { skipBriefing: snap.elapsed >= 4 })
            }
          }
        }
      },

      onEvent(senderId, event) {
        gameEvents.emit('COOP_REMOTE_EVENT', { senderId, event })

        if (event.kind === 'HINT_SHARED') {
          mergeSharedHints([
            {
              hintId: event.hintId,
              serviceId: event.serviceId,
              text: event.text,
              foundBy: event.foundBy,
            },
          ])
          setProfile((prev) => {
            if (!prev || prev.hintsUnlocked.includes(event.hintId)) return prev
            return { ...prev, hintsUnlocked: [...prev.hintsUnlocked, event.hintId] }
          })
          void api.unlockHint(event.hintId).then((hintsUnlocked) => {
            setProfile((prev) => (prev ? { ...prev, hintsUnlocked } : prev))
          })
        } else if (event.kind === 'DEPLOY_START') {
          setDeployError(null)
          setDeployResult(null)
          setTimedOut(false)
          setCaughtBy(null)
          setDefeatedBy(null)
          setDeployPending(true)
        } else if (event.kind === 'DEPLOY_RESULT') {
          setDeployPending(false)
          setTimedOut(false)
          setCaughtBy(null)
          setDefeatedBy(null)
          failedDeploysRef.current = event.failedDeploys
          setFailedDeploys(event.failedDeploys)
          setDeployResult(event.result)
          try {
            gameEvents.emit('DEPLOY_RESULT', event.result)
          } catch {
            // Ignorar si la escena está reiniciando
          }
          void api.listProgress().then(setProgress)
        } else if (event.kind === 'ROOM_SYNC') {
          if (event.status === 'PLAYING' && event.startedAt && event.startedAt !== lastStartedAtRef.current) {
            lastStartedAtRef.current = event.startedAt
            const targetLvl = PUBLIC_LEVELS.find((l) => l.id === event.levelId)
            if (targetLvl) {
              const snap = computeRoomClockFromStart(
                event.startedAt,
                Date.now(),
                timeLimitFor(targetLvl.parTimeSec),
              )
              if (!snap.expired) {
                startLevel(targetLvl, { skipBriefing: snap.elapsed >= 4 })
              }
            }
          }
        }
      },
    })

    const onLocalCoopEvent = ({ event }: { event: CoopEvent }) => {
      const current = coopRoomRef.current
      if (!current) return
      void coopService.publishEvent(current.code, localUserId, event).catch(() => undefined)

      if (event.kind === 'CARD_PLACE') {
        const nextPlacements = { ...current.placements, [event.slotId]: event.cardId }
        const nextRoom = { ...current, placements: nextPlacements }
        coopRoomRef.current = nextRoom
        setCoopRoom(nextRoom)
        void coopService.updateRoom(current.code, { placements: nextPlacements }).catch(() => undefined)
      } else if (event.kind === 'CARD_UNPLACE') {
        const nextPlacements = { ...current.placements }
        delete nextPlacements[event.slotId]
        const nextRoom = { ...current, placements: nextPlacements }
        coopRoomRef.current = nextRoom
        setCoopRoom(nextRoom)
        void coopService.updateRoom(current.code, { placements: nextPlacements }).catch(() => undefined)
      }
    }

    gameEvents.on('COOP_LOCAL_EVENT', onLocalCoopEvent)
    return () => {
      unsubscribe()
      gameEvents.off('COOP_LOCAL_EVENT', onLocalCoopEvent)
    }
  }, [api, coopRoom?.code, coopService, profile?.userId, startLevel])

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
      setCaughtBy(null)
      setDefeatedBy(null)

      const currentRoom = coopRoomRef.current
      const currentFailed = failedDeploysRef.current
      const minCinemaDelay = new Promise((r) => window.setTimeout(r, 1450))
      let result: DeployResultPayload
      try {
        const [apiResult] = await Promise.all([
          api.submitDeploy({
            levelId,
            placements,
            elapsedSec,
            failedDeploys: currentFailed,
            ...(currentRoom ? { roomCode: currentRoom.code } : {}),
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

      const nextFailed = result.stars === 0 ? Math.min(MAX_DEPLOY_ATTEMPTS, currentFailed + 1) : currentFailed
      if (result.stars === 0) {
        failedDeploysRef.current = nextFailed
        setFailedDeploys(nextFailed)
      }
      setDeployPending(false)
      setDeployResult(result)
      try {
        gameEvents.emit('DEPLOY_RESULT', result)
      } catch (emitErr) {
        console.error('Error notifying Phaser of DEPLOY_RESULT:', emitErr)
      }

      if (currentRoom && profile) {
        void coopService
          .publishEvent(currentRoom.code, profile.userId, {
            kind: 'DEPLOY_RESULT',
            result,
            failedDeploys: nextFailed,
          })
          .catch(() => undefined)
      }

      const updatedProgress = await api.listProgress()
      setProgress(updatedProgress)
    }

    const onTimeExpired = () => {
      setDeployPending(false)
      setDeployResult(null)
      setCaughtBy(null)
      setDefeatedBy(null)
      setTimedOut(true)
    }

    const onPlayerCaught = ({ caughtBy: source }: { levelId: string; caughtBy: 'anti-character' | 'spirit'; elapsedSec: number }) => {
      setDeployPending(false)
      setDeployResult(null)
      setTimedOut(false)
      setDefeatedBy(null)
      setCaughtBy(source)
    }

    const onPlayerDefeated = ({ source }: { levelId: string; source: DamageSource; elapsedSec: number }) => {
      setDeployPending(false)
      setDeployResult(null)
      setTimedOut(false)
      setCaughtBy(null)
      const next = Math.min(MAX_DEPLOY_ATTEMPTS, failedDeploysRef.current + 1)
      failedDeploysRef.current = next
      setFailedDeploys(next)
      setDefeatedBy(source)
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

      const currentRoom = coopRoomRef.current
      if (currentRoom && profile) {
        const shared: CoopSharedHint = {
          hintId,
          serviceId,
          text,
          foundBy: profile.nickname,
        }
        void coopService
          .publishEvent(currentRoom.code, profile.userId, {
            kind: 'HINT_SHARED',
            ...shared,
          })
          .catch(() => undefined)
        if (!currentRoom.hints.some((h) => h.hintId === hintId)) {
          const nextHints = [...currentRoom.hints, shared]
          const nextRoom = { ...currentRoom, hints: nextHints }
          coopRoomRef.current = nextRoom
          setCoopRoom(nextRoom)
          void coopService.updateRoom(currentRoom.code, { hints: nextHints }).catch(() => undefined)
        }
      }
    }

    gameEvents.on('DEPLOY_REQUEST', onDeployRequest)
    gameEvents.on('TIME_EXPIRED', onTimeExpired)
    gameEvents.on('PLAYER_CAUGHT', onPlayerCaught)
    gameEvents.on('PLAYER_DEFEATED', onPlayerDefeated)
    gameEvents.on('HINT_COLLECTED', onHintCollected)
    return () => {
      gameEvents.off('DEPLOY_REQUEST', onDeployRequest)
      gameEvents.off('TIME_EXPIRED', onTimeExpired)
      gameEvents.off('PLAYER_CAUGHT', onPlayerCaught)
      gameEvents.off('PLAYER_DEFEATED', onPlayerDefeated)
      gameEvents.off('HINT_COLLECTED', onHintCollected)
    }
  }, [api, coopService, activeLevel, profile])

  const handleSaveProfile = async (input: { nickname: string; color: string; skin: string }) => {
    setSavingProfile(true)
    try {
      const saved = await api.saveProfile(input)
      setProfile(saved)
      gameEvents.emit('PLAYER_PROFILE_UPDATED', input)
      setView(editorReturnViewRef.current)
    } finally {
      setSavingProfile(false)
    }
  }

  const handleGenerateAiLevel = async (topic: string, difficulty: number) => {
    setGeneratingAi(true)
    setDeployError(null)
    try {
      const level = await api.generateLevel({ topic, difficulty })
      setLastAiMeta({
        title: level.title,
        aiMeta: level.aiMeta,
        soundtrack: level.soundtrack,
      })
      startLevel(level)
    } catch (err) {
      setDeployError(err instanceof Error ? err.message : 'No se pudo generar el nivel')
    } finally {
      setGeneratingAi(false)
    }
  }

  const toCoopMember = (p: PlayerProfileData): CoopMember => ({
    userId: p.userId,
    nickname: p.nickname,
    color: p.color,
    skin: p.skin,
    joinedAt: new Date().toISOString(),
  })

  const handleCreateCoopRoom = async (levelId: string) => {
    if (!profile) return
    setCoopBusy(true)
    setCoopError(null)
    try {
      const created = await coopService.createRoom(toCoopMember(profile), levelId)
      setCoopRoom(created)
    } catch (err) {
      setCoopError(err instanceof Error ? err.message : 'No se pudo crear la sala')
    } finally {
      setCoopBusy(false)
    }
  }

  const handleJoinCoopRoom = async (code: string) => {
    if (!profile) return
    setCoopBusy(true)
    setCoopError(null)
    try {
      const joined = await coopService.joinRoom(code, toCoopMember(profile))
      setCoopRoom(joined)
      if (joined.status === 'PLAYING' && joined.startedAt) {
        const targetLvl = PUBLIC_LEVELS.find((l) => l.id === joined.levelId)
        if (targetLvl) {
          const clock = computeRoomClockFromStart(joined.startedAt, Date.now(), timeLimitFor(targetLvl.parTimeSec))
          if (clock.expired) {
            setCoopError('La ronda anterior ya terminó; espera a que el anfitrión inicie la siguiente misión.')
          } else {
            lastStartedAtRef.current = joined.startedAt
            startLevel(targetLvl, { skipBriefing: clock.elapsed >= 4 })
          }
        }
      }
    } catch (err) {
      setCoopError(err instanceof Error ? err.message : 'No se pudo unir a la sala')
    } finally {
      setCoopBusy(false)
    }
  }

  const handleChangeCoopLevel = async (levelId: string) => {
    if (!coopRoom) return
    setCoopBusy(true)
    setCoopError(null)
    try {
      const updated = await coopService.updateRoom(coopRoom.code, { levelId })
      setCoopRoom(updated)
    } catch (err) {
      setCoopError(err instanceof Error ? err.message : 'No se pudo cambiar la misión')
    } finally {
      setCoopBusy(false)
    }
  }

  const handleStartCoopMatch = async (overrideLevelId?: string) => {
    if (!coopRoom || !profile) return
    const targetId = overrideLevelId ?? coopRoom.levelId
    const targetLvl = PUBLIC_LEVELS.find((l) => l.id === targetId)
    if (!targetLvl) return

    setCoopBusy(true)
    setCoopError(null)
    try {
      const startedAt = new Date().toISOString()
      lastStartedAtRef.current = startedAt
      const updated = await coopService.updateRoom(coopRoom.code, {
        levelId: targetId,
        status: 'PLAYING',
        placements: {},
        startedAt,
      })
      coopRoomRef.current = updated
      setCoopRoom(updated)
      await coopService.publishEvent(updated.code, profile.userId, {
        kind: 'ROOM_SYNC',
        levelId: targetId,
        status: 'PLAYING',
        startedAt,
      })
      startLevel(targetLvl)
    } catch (err) {
      setCoopError(err instanceof Error ? err.message : 'No se pudo iniciar la misión en equipo')
    } finally {
      setCoopBusy(false)
    }
  }

  const handleLeaveCoopRoom = async () => {
    if (!coopRoom || !profile) return
    setCoopBusy(true)
    setCoopError(null)
    try {
      await coopService.leaveRoom(coopRoom.code, profile.userId)
      setCoopRoom(null)
      coopRoomRef.current = null
      setShowCoopModal(false)
      if (view === 'playing') {
        setView('level-map')
      }
    } finally {
      setCoopBusy(false)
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
      {view === 'start-screen' && profile && (
        <StartScreen
          profile={profile}
          levels={PUBLIC_LEVELS}
          progress={progress}
          onContinue={() => setView('level-map')}
          onNewGame={() => {
            const first = PUBLIC_LEVELS[0]
            if (first) startLevel(first)
          }}
          onCreateRoom={() => {
            setCoopError(null)
            setCoopInitialTab('create')
            setShowCoopModal(true)
          }}
          onJoinTeam={() => {
            setCoopError(null)
            setCoopInitialTab('join')
            setShowCoopModal(true)
          }}
          onOpenLeaderboard={() => setShowLeaderboard(true)}
          onEditCharacter={() => {
            editorReturnViewRef.current = 'start-screen'
            setView('character-editor')
          }}
          onSignOut={onSignOut}
        />
      )}

      {view === 'character-editor' && (
        <CharacterEditor
          initialNickname={profile?.nickname ?? ''}
          initialColor={profile?.color}
          initialSkin={profile?.skin}
          saving={savingProfile}
          onSave={handleSaveProfile}
          onCancel={profile ? () => setView(editorReturnViewRef.current) : undefined}
        />
      )}

      {view === 'level-map' && profile && (
        <LevelMap
          levels={PUBLIC_LEVELS}
          profile={profile}
          progress={progress}
          generatingAi={generatingAi}
          lastAiMeta={lastAiMeta}
          coopRoomCode={coopRoom?.code ?? null}
          coopMemberCount={coopRoom?.members.length ?? 0}
          onSelectLevel={startLevel}
          onGenerateAiLevel={handleGenerateAiLevel}
          onBackToStart={() => setView('start-screen')}
          onOpenCoop={() => {
            setCoopError(null)
            setCoopInitialTab('create')
            setShowCoopModal(true)
          }}
          onOpenLeaderboard={() => setShowLeaderboard(true)}
          onOpenHints={() => setShowHints(true)}
          onOpenFinale={() => setShowFinale(true)}
          onEditCharacter={() => {
            editorReturnViewRef.current = 'level-map'
            setView('character-editor')
          }}
          onSignOut={onSignOut}
        />
      )}

      {view === 'playing' && activeLevel && profile && (
        <div
          ref={stageRef}
          className={`game-fullscreen-stage ${showTouchControls ? 'has-touch-controls' : ''}`}
        >
          <Hud
            levelTitle={activeLevel.title}
            levelOrder={activeLevel.order}
            parTimeSec={activeLevel.parTimeSec}
            failedDeploys={failedDeploys}
            hintsCount={profile.hintsUnlocked.length}
            isFullscreen={isFullscreen}
            touchMode={isTouchViewport}
            showTouchControls={showTouchControls}
            aiMeta={activeLevel.aiMeta ?? null}
            soundtrack={activeLevel.soundtrack ?? null}
            trackName={activeLevel.soundtrack?.name ?? getSectorSoundtrack(activeLevel.id).name}
            coop={coopRoom ? { roomCode: coopRoom.code, members: coopRoom.members } : null}
            onToggleFullscreen={toggleFullscreen}
            onToggleTouchControls={() =>
              setTouchControlsOverride((prev) => !(prev ?? isTouchViewport))
            }
            onOpenGrimorio={() => setShowHints((v) => !v)}
            onExitToMap={() => {
              if (document.fullscreenElement) {
                void document.exitFullscreen().catch(() => undefined)
              }
              setDeployPending(false)
              setDeployResult(null)
              setTimedOut(false)
              setCaughtBy(null)
              setDefeatedBy(null)
              setShowBriefing(false)
              setDeployError(null)
              setView('level-map')
            }}
          />

          <div ref={containerRef} className="game-canvas-host" />

          {showTouchControls && (
            <TouchControls disabled={isStagePaused} coopActive={Boolean(coopRoom)} />
          )}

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

          {/* Renderizado dentro de stageRef para garantizar visibilidad total en pantalla completa */}
          {showHints && profile && (
            <GrimorioPanel
              levels={PUBLIC_LEVELS}
              unlockedHintIds={profile.hintsUnlocked}
              sessionHints={sessionHints}
              onClose={() => setShowHints(false)}
            />
          )}

          {(deployPending || deployResult || timedOut || caughtBy || defeatedBy) && (
            <DeployResultModal
              pending={deployPending}
              result={deployResult}
              timedOut={timedOut}
              caughtBy={caughtBy}
              defeatedBy={defeatedBy}
              failedDeploys={failedDeploys}
              levelTitle={activeLevel.title}
              hasNextLevel={Boolean(nextLevel)}
              isFinalLevel={activeLevel.id === 'level-10'}
              onRetry={() => {
                if (deployResult && deployResult.stars >= 1) {
                  startLevel(activeLevel)
                } else {
                  setDeployResult(null)
                  setTimedOut(false)
                  setCaughtBy(null)
                  setDefeatedBy(null)
                }
              }}
              onRevive={() => {
                setDefeatedBy(null)
                setCaughtBy(null)
                setTimedOut(false)
                setDeployResult(null)
                gameEvents.emit('PLAYER_REVIVE', { resetHp: true })
              }}
              onRestartLevel={() => {
                if (coopRoom && coopRoom.hostUserId === profile?.userId) {
                  void handleStartCoopMatch(activeLevel.id)
                } else {
                  startLevel(activeLevel)
                }
              }}
              onNextLevel={() => {
                if (nextLevel) {
                  if (coopRoom && coopRoom.hostUserId === profile?.userId) {
                    void handleStartCoopMatch(nextLevel.id)
                  } else {
                    startLevel(nextLevel)
                  }
                }
              }}
              onOpenFinale={() => {
                setDeployResult(null)
                setShowFinale(true)
              }}
              onExitToMap={() => {
                if (document.fullscreenElement) {
                  void document.exitFullscreen().catch(() => undefined)
                }
                setDeployPending(false)
                setDeployResult(null)
                setTimedOut(false)
                setCaughtBy(null)
                setDefeatedBy(null)
                setView('level-map')
              }}
            />
          )}

          {showBriefing && (
            <MissionBriefingModal
              level={activeLevel}
              playerNickname={profile.nickname}
              playerSkin={profile.skin}
              playerColor={profile.color}
              coopMode={Boolean(coopRoom)}
              onStart={() => setShowBriefing(false)}
            />
          )}

          {showFinale && (
            <VictoryFinaleModal
              playerNickname={profile.nickname}
              playerSkin={profile.skin}
              playerColor={profile.color}
              totalStars={PUBLIC_LEVELS.reduce((acc, lvl) => acc + (progress[lvl.id]?.bestStars ?? 0), 0)}
              totalScore={PUBLIC_LEVELS.reduce((acc, lvl) => acc + (progress[lvl.id]?.bestScore ?? 0), 0)}
              onCloseToMap={() => {
                if (document.fullscreenElement) {
                  void document.exitFullscreen().catch(() => undefined)
                }
                setShowFinale(false)
                setDeployPending(false)
                setDeployResult(null)
                setTimedOut(false)
                setCaughtBy(null)
                setDefeatedBy(null)
                setView('level-map')
              }}
            />
          )}
        </div>
      )}

      {view !== 'playing' && showFinale && profile && (
        <VictoryFinaleModal
          playerNickname={profile.nickname}
          playerSkin={profile.skin}
          playerColor={profile.color}
          totalStars={PUBLIC_LEVELS.reduce((acc, lvl) => acc + (progress[lvl.id]?.bestStars ?? 0), 0)}
          totalScore={PUBLIC_LEVELS.reduce((acc, lvl) => acc + (progress[lvl.id]?.bestScore ?? 0), 0)}
          onCloseToMap={() => setShowFinale(false)}
        />
      )}

      {view !== 'playing' && showHints && profile && (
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

      {showCoopModal && profile && (
        <CoopLobbyModal
          levels={PUBLIC_LEVELS}
          progress={progress}
          localUserId={profile.userId}
          room={coopRoom}
          initialTab={coopInitialTab}
          initialCode={inviteCode}
          busy={coopBusy}
          error={coopError}
          onCreateRoom={(levelId) => void handleCreateCoopRoom(levelId)}
          onJoinRoom={(code) => void handleJoinCoopRoom(code)}
          onChangeLevel={(levelId) => void handleChangeCoopLevel(levelId)}
          onStartMatch={() => void handleStartCoopMatch()}
          onLeaveRoom={() => void handleLeaveCoopRoom()}
          onClose={() => setShowCoopModal(false)}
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
