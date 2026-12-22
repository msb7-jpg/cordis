/**
 * @module slices/media/ui/store/media-playback-store
 * @description Store singleton agnóstica do React para reprodução unificada de áudio de fundo e sincronização de vídeo em tela cheia.
 */

import type { ScreenState } from '@lumen/core';
import { wsStore, type MediaPlaybackStatus } from '@ui/core/sync/ws-client';
import type { AudioTrack, EqualizerSettings, MediaItem, RepeatMode } from '../../contracts/media-contracts';
import { DEFAULT_EQUALIZER_SETTINGS } from '../../contracts/media-contracts';
import { WebAudioGraph } from './web-audio-graph';
import {
  applyOptimisticVideoStatus,
  clampEqualizerSettings,
  resolveNextTrackOnEnd,
  toAudioTrack,
  type VideoCommandOptions,
  type VideoControlAction,
} from './media-playback-helpers';

/** Snapshot consolidado de estado do player unificado de áudio e vídeo. */
export interface MediaPlaybackSnapshot {
  audioQueue: AudioTrack[];
  currentTrack: AudioTrack | null;
  isAudioPlaying: boolean;
  audioCurrentTime: number;
  audioDuration: number;
  audioVolume: number;
  equalizer: EqualizerSettings;
  repeatMode: RepeatMode;
  shuffle: boolean;
  videoStatus: MediaPlaybackStatus | null;
}

type SnapshotListener = () => void;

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
  };

  private listeners = new Set<SnapshotListener>();
  private audioGraph = new WebAudioGraph();
  private wsBound = false;

  /**
   * Conecta listeners do WebSocket uma única vez para refletir telemetria de vídeo e evitar conflito de áudio.
   */
  public ensureWsListeners(): void {
    if (this.wsBound || typeof window === 'undefined') return;
    this.wsBound = true;

    wsStore.subscribeMediaStatus(status => {
      this.updateSnapshot({ videoStatus: status });
      if (status.isPlaying && !status.muted && this.snapshot.isAudioPlaying) this.pauseAudio();
    });

    wsStore.subscribeState((nextState: ScreenState) => {
      if (nextState.mode !== 'MEDIA' || nextState.background.type !== 'video') {
        if (this.snapshot.videoStatus !== null) this.updateSnapshot({ videoStatus: null });
      } else if (!nextState.background.muted && this.snapshot.isAudioPlaying) {
        this.pauseAudio();
      }
    });
  }

  /**
   * Retorna o snapshot atual para consumo via `useSyncExternalStore`.
   *
   * @returns Estado consolidado de reprodução de áudio e vídeo.
   */
  public getSnapshot = (): MediaPlaybackSnapshot => this.snapshot;

  /**
   * Inscreve um ouvinte reativo para atualizações do player unificado.
   *
   * @param listener - Callback disparado em mudanças de estado.
   * @returns Função para cancelar a inscrição.
   */
  public subscribe = (listener: SnapshotListener): (() => void) => {
    this.ensureWsListeners();
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  /**
   * Carrega e inicia imediatamente a reprodução de um item de áudio clicado na coluna esquerda.
   *
   * @param item - Item de mídia do tipo `AUDIO`.
   * @param siblingItems - Demais áudios visíveis para compor a fila contínua.
   */
  public loadAndPlayAudio = (item: MediaItem, siblingItems: MediaItem[] = []): void => {
    if (item.type !== 'AUDIO') return;
    const tracks =
      siblingItems.length > 0
        ? siblingItems.filter(entry => entry.type === 'AUDIO').map(toAudioTrack)
        : [toAudioTrack(item)];
    const targetTrack = tracks.find(entry => entry.id === item.id) ?? toAudioTrack(item);
    const nextQueue = tracks.some(entry => entry.id === targetTrack.id) ? tracks : [targetTrack, ...tracks];
    this.updateSnapshot({ audioQueue: nextQueue });
    this.selectAudioTrack(targetTrack, true, false);
  };

  /** Inicia ou retoma a faixa de áudio atualmente carregada. */
  public playAudio = async (): Promise<void> => {
    this.initGraph();
    await this.audioGraph.resumeContext();
    const track = this.snapshot.currentTrack;
    const audioEl = track ? this.audioGraph.loadSource(track.url) : null;
    if (!audioEl) return;
    try {
      await audioEl.play();
      this.updateSnapshot({ isAudioPlaying: true });
    } catch {
      this.updateSnapshot({ isAudioPlaying: false });
    }
  };

  /** Pausa a reprodução do áudio de fundo sem reiniciar a posição atual. */
  public pauseAudio = (): void => {
    this.audioGraph.pause();
    if (this.snapshot.isAudioPlaying) this.updateSnapshot({ isAudioPlaying: false });
  };

  /** Alterna entre reproduzir e pausar a faixa de áudio atual. */
  public toggleAudioPlay = async (): Promise<void> => {
    if (this.snapshot.isAudioPlaying) this.pauseAudio();
    else await this.playAudio();
  };

  /** Avança para a próxima faixa da fila de áudio. */
  public nextAudioTrack = (): void => {
    const queue = this.snapshot.audioQueue;
    if (queue.length === 0) return;
    const currentIdx = queue.findIndex(entry => entry.id === this.snapshot.currentTrack?.id);
    const nextIdx = this.snapshot.shuffle ? Math.floor(Math.random() * queue.length) : (currentIdx + 1) % queue.length;
    const nextTrack = queue[nextIdx];
    if (nextTrack) this.selectAudioTrack(nextTrack, true);
  };

  /** Retorna para a faixa anterior da fila de áudio. */
  public prevAudioTrack = (): void => {
    const queue = this.snapshot.audioQueue;
    if (queue.length === 0) return;
    const currentIdx = queue.findIndex(entry => entry.id === this.snapshot.currentTrack?.id);
    const prevIdx = currentIdx <= 0 ? queue.length - 1 : currentIdx - 1;
    const prevTrack = queue[prevIdx];
    if (prevTrack) this.selectAudioTrack(prevTrack, true);
  };

  /**
   * Seleciona uma faixa específica da fila para carregamento imediato.
   *
   * @param track - Faixa alvo.
   * @param autoplay - Se deve iniciar reprodução automaticamente.
   * @param forceReload - Quando verdadeiro, força recarregamento mesmo para a mesma URL.
   */
  public selectAudioTrack = (track: AudioTrack, autoplay = true, forceReload = true): void => {
    this.initGraph();
    void this.audioGraph.resumeContext().catch(() => {});
    this.updateSnapshot({ currentTrack: track, audioCurrentTime: 0, audioDuration: track.durationSeconds });
    const audioEl = this.audioGraph.loadSource(track.url, forceReload);
    if (audioEl && autoplay) {
      audioEl
        .play()
        .then(() => this.updateSnapshot({ isAudioPlaying: true }))
        .catch(() => this.updateSnapshot({ isAudioPlaying: false }));
    }
  };

  /**
   * Reposiciona o cursor temporal do áudio em segundos.
   *
   * @param seconds - Posição alvo em segundos.
   */
  public seekAudioTo = (seconds: number): void => {
    const duration = this.snapshot.audioDuration;
    const clamped = duration > 0 ? Math.max(0, Math.min(seconds, duration)) : Math.max(0, seconds);
    this.audioGraph.seek(clamped);
    this.updateSnapshot({ audioCurrentTime: clamped });
  };

  /**
   * Atualiza a duração da faixa atual a partir do áudio decodificado pela waveform quando o metadado ainda não chegou.
   *
   * @param sourceUrl - URL da faixa decodificada.
   * @param durationSeconds - Duração medida em segundos.
   */
  public applyDecodedAudioDuration = (sourceUrl: string, durationSeconds: number): void => {
    if (!Number.isFinite(durationSeconds) || durationSeconds <= 0) return;
    if (this.snapshot.currentTrack?.url !== sourceUrl) return;
    if (this.snapshot.audioDuration > 0) return;
    this.updateSnapshot({ audioDuration: durationSeconds });
  };

  /**
   * Ajusta o volume mestre do áudio com rampa suave.
   *
   * @param level - Nível entre 0 e 1.
   */
  public setAudioVolume = (level: number): void => {
    const clamped = Math.max(0, Math.min(1, level));
    this.updateSnapshot({ audioVolume: clamped });
    this.audioGraph.setVolume(clamped);
  };

  /**
   * Atualiza os ganhos do equalizador paramétrico de 3 bandas.
   *
   * @param partial - Valores parciais em decibéis (-12 a +12).
   */
  public updateEqualizer = (partial: Partial<EqualizerSettings>): void => {
    const updated = clampEqualizerSettings(this.snapshot.equalizer, partial);
    this.audioGraph.applyEqualizer(updated);
    this.updateSnapshot({ equalizer: updated });
  };

  /** Restaura o equalizador para 0 dB em todas as bandas. */
  public resetEqualizer = (): void => {
    this.updateEqualizer(DEFAULT_EQUALIZER_SETTINGS);
  };

  /**
   * Altera o modo de repetição do player de áudio.
   *
   * @param mode - Modo desejado (`off`, `all`, `one`).
   */
  public setRepeatMode = (mode: RepeatMode): void => {
    this.updateSnapshot({ repeatMode: mode });
  };

  /** Alterna o modo aleatório na fila de áudio. */
  public toggleShuffle = (): void => {
    this.updateSnapshot({ shuffle: !this.snapshot.shuffle });
  };

  /**
   * Preenche o buffer fornecido com dados de frequência FFT do áudio ativo.
   *
   * @param outputArray - Array Uint8Array a ser preenchido.
   */
  public getFrequencyData = (outputArray: Uint8Array<ArrayBuffer>): void => {
    this.audioGraph.getFrequencyData(outputArray, this.snapshot.isAudioPlaying);
  };

  /**
   * Envia comando remoto de controle do vídeo em tela cheia no projetor.
   *
   * @param action - Ação de controle de vídeo.
   * @param options - Parâmetros extras como tempo, volume, mudo ou loop.
   */
  public sendVideoCommand = (action: VideoControlAction, options: VideoCommandOptions = {}): void => {
    if (action === 'play' && this.snapshot.isAudioPlaying) this.pauseAudio();
    wsStore.sendMediaPlaybackCommand({ action, ...options });
    if (this.snapshot.videoStatus) {
      this.updateSnapshot({ videoStatus: applyOptimisticVideoStatus(this.snapshot.videoStatus, action, options) });
    }
  };

  private initGraph(): void {
    this.audioGraph.ensureInitialized(this.snapshot.audioVolume, this.snapshot.equalizer, {
      onTimeUpdate: currentTime => this.updateSnapshot({ audioCurrentTime: currentTime }),
      onLoadedMetadata: duration => {
        if (Number.isFinite(duration) && duration > 0) {
          this.updateSnapshot({ audioDuration: duration });
        }
      },
      onEnded: () => this.handleTrackEnded(),
    });
  }

  private handleTrackEnded(): void {
    const { repeatMode, audioQueue, currentTrack, shuffle } = this.snapshot;
    if (repeatMode === 'one') {
      this.audioGraph.restartCurrent();
      return;
    }
    const nextTrack = resolveNextTrackOnEnd(audioQueue, currentTrack?.id, repeatMode, shuffle);
    if (nextTrack) this.selectAudioTrack(nextTrack, true);
    else this.updateSnapshot({ isAudioPlaying: false });
  }

  private updateSnapshot(partial: Partial<MediaPlaybackSnapshot>): void {
    this.snapshot = { ...this.snapshot, ...partial };
    for (const listener of this.listeners) listener();
  }
}

export const mediaPlaybackStore = new MediaPlaybackStore();
