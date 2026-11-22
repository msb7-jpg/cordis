/**
 * @module @slices/media/ui/store/media-playback-store
 * @description Store singleton agnóstica do React para reprodução unificada de áudio de fundo e sincronização de vídeo em tela cheia.
 */

import type { ScreenState } from '@lumen/core'
import { wsStore, type MediaPlaybackStatus } from '@ui/core/sync/ws-client'
import type {
  AudioTrack,
  EqualizerSettings,
  MediaItem,
  RepeatMode,
} from '../../contracts/media-contracts'
import { DEFAULT_EQUALIZER_SETTINGS } from '../../contracts/media-contracts'

export interface MediaPlaybackSnapshot {
  audioQueue: AudioTrack[]
  currentTrack: AudioTrack | null
  isAudioPlaying: boolean
  audioCurrentTime: number
  audioDuration: number
  audioVolume: number
  equalizer: EqualizerSettings
  repeatMode: RepeatMode
  shuffle: boolean
  videoStatus: MediaPlaybackStatus | null
}

type SnapshotListener = () => void

/**
 * Converte um `MediaItem` de áudio em uma faixa reproduzível `AudioTrack`.
 *
 * @param item - Item de mídia de áudio da biblioteca local.
 * @returns Faixa configurada para o motor Web Audio.
 */
function toAudioTrack(item: MediaItem): AudioTrack {
  return {
    id: item.id,
    title: item.name,
    artist: item.folder ? item.folder : 'Biblioteca de Áudio',
    durationSeconds: item.durationSeconds ?? 0,
    url: `/api/media/stream/${encodeURIComponent(item.id)}`,
    tags: item.tags,
  }
}

/**
 * Store externa singleton para reprodução contínua de áudio de fundo e controle remoto do vídeo em tela cheia.
 */
export class MediaPlaybackStore {
  private snapshot: MediaPlaybackSnapshot = {
    audioQueue: [],
    currentTrack: null,
    isAudioPlaying: false,
    audioCurrentTime: 0,
    audioDuration: 0,
    audioVolume: 0.8,
    equalizer: { ...DEFAULT_EQUALIZER_SETTINGS },
    repeatMode: 'all',
    shuffle: false,
    videoStatus: null,
  }

  private listeners = new Set<SnapshotListener>()
  private audioElement: HTMLAudioElement | null = null
  private audioContext: AudioContext | null = null
  private lowFilter: BiquadFilterNode | null = null
  private midFilter: BiquadFilterNode | null = null
  private highFilter: BiquadFilterNode | null = null
  private masterGain: GainNode | null = null
  private analyserNode: AnalyserNode | null = null
  private loadedTrackUrl: string | null = null
  private wsBound = false

  /**
   * Conecta listeners do WebSocket uma única vez para refletir telemetria de vídeo e evitar conflito de áudio.
   */
  public ensureWsListeners(): void {
    if (this.wsBound || typeof window === 'undefined') return
    this.wsBound = true

    wsStore.subscribeMediaStatus((status) => {
      this.updateSnapshot({ videoStatus: status })
      if (status.isPlaying && !status.muted && this.snapshot.isAudioPlaying) {
        this.pauseAudio()
      }
    })

    wsStore.subscribeState((nextState: ScreenState) => {
      if (nextState.mode !== 'MEDIA' || nextState.background.type !== 'video') {
        if (this.snapshot.videoStatus !== null) {
          this.updateSnapshot({ videoStatus: null })
        }
      } else if (!nextState.background.muted && this.snapshot.isAudioPlaying) {
        this.pauseAudio()
      }
    })
  }

  /**
   * Retorna o snapshot atual para consumo via `useSyncExternalStore`.
   *
   * @returns Estado consolidado de reprodução de áudio e vídeo.
   */
  public getSnapshot = (): MediaPlaybackSnapshot => {
    return this.snapshot
  }

  /**
   * Inscreve um ouvinte reativo para atualizações do player unificado.
   *
   * @param listener - Callback disparado em mudanças de estado.
   * @returns Função para cancelar a inscrição.
   */
  public subscribe = (listener: SnapshotListener): (() => void) => {
    this.ensureWsListeners()
    this.listeners.add(listener)
    return () => {
      this.listeners.delete(listener)
    }
  }

  /**
   * Carrega e inicia imediatamente a reprodução de um item de áudio clicado na coluna esquerda.
   *
   * @param item - Item de mídia do tipo `AUDIO`.
   * @param siblingItems - Demais áudios visíveis para compor a fila contínua.
   */
  public loadAndPlayAudio = (item: MediaItem, siblingItems: MediaItem[] = []): void => {
    if (item.type !== 'AUDIO') return

    const tracks = siblingItems.length > 0
      ? siblingItems.filter((entry) => entry.type === 'AUDIO').map(toAudioTrack)
      : [toAudioTrack(item)]

    const targetTrack = tracks.find((entry) => entry.id === item.id) ?? toAudioTrack(item)
    const nextQueue = tracks.some((entry) => entry.id === targetTrack.id)
      ? tracks
      : [targetTrack, ...tracks]

    this.initAudioGraph()

    if (this.audioContext && this.audioContext.state === 'suspended') {
      void this.audioContext.resume().catch(() => {})
    }

    this.updateSnapshot({
      audioQueue: nextQueue,
      currentTrack: targetTrack,
      audioCurrentTime: 0,
      audioDuration: targetTrack.durationSeconds,
    })

    if (this.audioElement) {
      if (this.loadedTrackUrl !== targetTrack.url) {
        this.loadedTrackUrl = targetTrack.url
        this.audioElement.src = targetTrack.url
        this.audioElement.load()
      }
      this.audioElement
        .play()
        .then(() => {
          this.updateSnapshot({ isAudioPlaying: true })
        })
        .catch(() => {
          this.updateSnapshot({ isAudioPlaying: false })
        })
    }
  }

  /**
   * Inicia ou retoma a faixa de áudio atualmente carregada.
   */
  public playAudio = async (): Promise<void> => {
    this.initAudioGraph()
    if (this.audioContext && this.audioContext.state === 'suspended') {
      await this.audioContext.resume()
    }

    const track = this.snapshot.currentTrack
    if (!this.audioElement || !track) return

    if (this.loadedTrackUrl !== track.url) {
      this.loadedTrackUrl = track.url
      this.audioElement.src = track.url
      this.audioElement.load()
    }

    try {
      await this.audioElement.play()
      this.updateSnapshot({ isAudioPlaying: true })
    } catch {
      this.updateSnapshot({ isAudioPlaying: false })
    }
  }

  /**
   * Pausa a reprodução do áudio de fundo sem reiniciar a posição atual.
   */
  public pauseAudio = (): void => {
    if (this.audioElement) {
      this.audioElement.pause()
    }
    if (this.snapshot.isAudioPlaying) {
      this.updateSnapshot({ isAudioPlaying: false })
    }
  }

  /**
   * Alterna entre reproduzir e pausar a faixa de áudio atual.
   */
  public toggleAudioPlay = async (): Promise<void> => {
    if (this.snapshot.isAudioPlaying) {
      this.pauseAudio()
    } else {
      await this.playAudio()
    }
  }

  /**
   * Avança para a próxima faixa da fila de áudio.
   */
  public nextAudioTrack = (): void => {
    const queue = this.snapshot.audioQueue
    if (queue.length === 0) return
    const currentIdx = queue.findIndex((entry) => entry.id === this.snapshot.currentTrack?.id)
    const nextIdx = this.snapshot.shuffle
      ? Math.floor(Math.random() * queue.length)
      : (currentIdx + 1) % queue.length
    const nextTrack = queue[nextIdx]
    if (nextTrack) {
      this.selectAudioTrack(nextTrack, true)
    }
  }

  /**
   * Retorna para a faixa anterior da fila de áudio.
   */
  public prevAudioTrack = (): void => {
    const queue = this.snapshot.audioQueue
    if (queue.length === 0) return
    const currentIdx = queue.findIndex((entry) => entry.id === this.snapshot.currentTrack?.id)
    const prevIdx = currentIdx <= 0 ? queue.length - 1 : currentIdx - 1
    const prevTrack = queue[prevIdx]
    if (prevTrack) {
      this.selectAudioTrack(prevTrack, true)
    }
  }

  /**
   * Seleciona uma faixa específica da fila para carregamento imediato.
   *
   * @param track - Faixa alvo.
   * @param autoplay - Se deve iniciar reprodução automaticamente.
   */
  public selectAudioTrack = (track: AudioTrack, autoplay = true): void => {
    this.initAudioGraph()
    if (this.audioContext && this.audioContext.state === 'suspended') {
      void this.audioContext.resume().catch(() => {})
    }

    this.updateSnapshot({
      currentTrack: track,
      audioCurrentTime: 0,
      audioDuration: track.durationSeconds,
    })

    if (this.audioElement) {
      this.loadedTrackUrl = track.url
      this.audioElement.src = track.url
      this.audioElement.load()
      if (autoplay) {
        this.audioElement
          .play()
          .then(() => this.updateSnapshot({ isAudioPlaying: true }))
          .catch(() => this.updateSnapshot({ isAudioPlaying: false }))
      }
    }
  }

  /**
   * Reposiciona o cursor temporal do áudio em segundos.
   *
   * @param seconds - Posição alvo em segundos.
   */
  public seekAudioTo = (seconds: number): void => {
    const clamped = Math.max(0, seconds)
    if (this.audioElement) {
      this.audioElement.currentTime = clamped
    }
    this.updateSnapshot({ audioCurrentTime: clamped })
  }

  /**
   * Ajusta o volume mestre do áudio com rampa suave.
   *
   * @param level - Nível entre 0 e 1.
   */
  public setAudioVolume = (level: number): void => {
    const clamped = Math.max(0, Math.min(1, level))
    this.updateSnapshot({ audioVolume: clamped })

    if (this.masterGain && this.audioContext) {
      const now = this.audioContext.currentTime
      this.masterGain.gain.cancelScheduledValues(now)
      this.masterGain.gain.linearRampToValueAtTime(clamped, now + 0.05)
    }
  }

  /**
   * Atualiza os ganhos do equalizador paramétrico de 3 bandas.
   *
   * @param partial - Valores parciais em decibéis (-12 a +12).
   */
  public updateEqualizer = (partial: Partial<EqualizerSettings>): void => {
    const prev = this.snapshot.equalizer
    const updated: EqualizerSettings = {
      low: partial.low !== undefined ? Math.max(-12, Math.min(12, partial.low)) : prev.low,
      mid: partial.mid !== undefined ? Math.max(-12, Math.min(12, partial.mid)) : prev.mid,
      high: partial.high !== undefined ? Math.max(-12, Math.min(12, partial.high)) : prev.high,
    }

    if (this.lowFilter) this.lowFilter.gain.value = updated.low
    if (this.midFilter) this.midFilter.gain.value = updated.mid
    if (this.highFilter) this.highFilter.gain.value = updated.high

    this.updateSnapshot({ equalizer: updated })
  }

  /**
   * Restaura o equalizador para 0 dB em todas as bandas.
   */
  public resetEqualizer = (): void => {
    this.updateEqualizer(DEFAULT_EQUALIZER_SETTINGS)
  }

  /**
   * Altera o modo de repetição do player de áudio.
   *
   * @param mode - Modo desejado (`off`, `all`, `one`).
   */
  public setRepeatMode = (mode: RepeatMode): void => {
    this.updateSnapshot({ repeatMode: mode })
  }

  /**
   * Alterna o modo aleatório na fila de áudio.
   */
  public toggleShuffle = (): void => {
    this.updateSnapshot({ shuffle: !this.snapshot.shuffle })
  }

  /**
   * Preenche o buffer fornecido com dados de frequência FFT do áudio ativo.
   *
   * @param outputArray - Array Uint8Array a ser preenchido.
   */
  public getFrequencyData = (outputArray: Uint8Array<ArrayBuffer>): void => {
    if (this.analyserNode && this.snapshot.isAudioPlaying) {
      this.analyserNode.getByteFrequencyData(outputArray)
    } else {
      outputArray.fill(0)
    }
  }

  /**
   * Envia comando remoto de controle do vídeo em tela cheia no projetor.
   *
   * @param action - Ação de controle de vídeo.
   * @param options - Parâmetros extras como tempo, volume, mudo ou loop.
   * @param options.source - URL do stream do vídeo alvo.
   * @param options.time - Tempo alvo para seek em segundos.
   * @param options.volume - Nível de volume entre 0 e 1.
   * @param options.muted - Estado de silenciamento do vídeo.
   * @param options.loop - Estado de repetição contínua do vídeo.
   */
  public sendVideoCommand = (
    action: 'play' | 'pause' | 'seek' | 'setVolume' | 'setMuted' | 'setLoop',
    options: { source?: string; time?: number; volume?: number; muted?: boolean; loop?: boolean } = {},
  ): void => {
    if (action === 'play' && this.snapshot.isAudioPlaying) {
      this.pauseAudio()
    }
    wsStore.sendMediaPlaybackCommand({
      action,
      ...options,
    })

    if (this.snapshot.videoStatus) {
      const nextStatus = { ...this.snapshot.videoStatus }
      if (action === 'play') nextStatus.isPlaying = true
      if (action === 'pause') nextStatus.isPlaying = false
      if (action === 'seek' && typeof options.time === 'number') nextStatus.currentTime = options.time
      if (action === 'setVolume' && typeof options.volume === 'number') nextStatus.volume = options.volume
      if (action === 'setMuted' && typeof options.muted === 'boolean') nextStatus.muted = options.muted
      if (action === 'setLoop' && typeof options.loop === 'boolean') nextStatus.loop = options.loop
      this.updateSnapshot({ videoStatus: nextStatus })
    }
  }

  private initAudioGraph(): void {
    if (this.audioContext || typeof window === 'undefined') return

    const AudioContextClass =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    if (!AudioContextClass) return

    const context = new AudioContextClass()
    const audioElement = new Audio()
    audioElement.crossOrigin = 'anonymous'

    const lowFilter = context.createBiquadFilter()
    lowFilter.type = 'lowshelf'
    lowFilter.frequency.value = 120
    lowFilter.gain.value = this.snapshot.equalizer.low

    const midFilter = context.createBiquadFilter()
    midFilter.type = 'peaking'
    midFilter.frequency.value = 1000
    midFilter.Q.value = 1.0
    midFilter.gain.value = this.snapshot.equalizer.mid

    const highFilter = context.createBiquadFilter()
    highFilter.type = 'highshelf'
    highFilter.frequency.value = 6000
    highFilter.gain.value = this.snapshot.equalizer.high

    const masterGain = context.createGain()
    masterGain.gain.value = this.snapshot.audioVolume

    const analyser = context.createAnalyser()
    analyser.fftSize = 64
    analyser.smoothingTimeConstant = 0.8

    const source = context.createMediaElementSource(audioElement)
    source.connect(lowFilter)
    lowFilter.connect(midFilter)
    midFilter.connect(highFilter)
    highFilter.connect(masterGain)
    masterGain.connect(analyser)
    analyser.connect(context.destination)

    this.audioContext = context
    this.audioElement = audioElement
    this.lowFilter = lowFilter
    this.midFilter = midFilter
    this.highFilter = highFilter
    this.masterGain = masterGain
    this.analyserNode = analyser

    audioElement.addEventListener('timeupdate', () => {
      this.updateSnapshot({ audioCurrentTime: audioElement.currentTime })
    })

    audioElement.addEventListener('loadedmetadata', () => {
      this.updateSnapshot({ audioDuration: audioElement.duration || 0 })
    })

    audioElement.addEventListener('ended', () => {
      this.handleTrackEnded()
    })
  }

  private handleTrackEnded(): void {
    const { repeatMode, audioQueue, currentTrack, shuffle } = this.snapshot
    if (repeatMode === 'one' && this.audioElement) {
      this.audioElement.currentTime = 0
      void this.audioElement.play().catch(() => {})
      return
    }

    if (audioQueue.length === 0) {
      this.updateSnapshot({ isAudioPlaying: false })
      return
    }

    const currentIdx = audioQueue.findIndex((entry) => entry.id === currentTrack?.id)
    let nextIdx = shuffle
      ? Math.floor(Math.random() * audioQueue.length)
      : currentIdx + 1

    if (nextIdx >= audioQueue.length) {
      if (repeatMode === 'all') {
        nextIdx = 0
      } else {
        this.updateSnapshot({ isAudioPlaying: false })
        return
      }
    }

    const nextTrack = audioQueue[nextIdx]
    if (nextTrack) {
      this.selectAudioTrack(nextTrack, true)
    }
  }

  private updateSnapshot(partial: Partial<MediaPlaybackSnapshot>): void {
    this.snapshot = {
      ...this.snapshot,
      ...partial,
    }
    for (const listener of this.listeners) {
      listener()
    }
  }
}

export const mediaPlaybackStore = new MediaPlaybackStore()
