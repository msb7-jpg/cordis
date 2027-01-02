/**
 * @module slices/media/ui/store/media-playback-store
 * @description Store singleton agnóstica do React para reprodução unificada de áudio de fundo e vídeo em tela cheia.
 */

import type { ScreenState } from '@cordis/core';
import { wsStore } from '@ui/core/sync/ws-client';
import {
  DEFAULT_EQUALIZER_SETTINGS,
  type AudioTrack,
  type EqualizerSettings,
  type MediaItem,
  type MediaPlayerState,
  type RepeatMode,
} from '../../contracts/media-contracts';
import type { MediaPlaybackSnapshot } from './media-playback-snapshot';
export type { MediaPlaybackSnapshot } from './media-playback-snapshot';
import { WebAudioGraph } from './web-audio-graph';
import {
  applyOptimisticVideoStatus,
  clampEqualizerSettings,
  hydratedStateToSnapshotPatch,
  resolveNextTrackOnEnd,
  type VideoCommandOptions,
  type VideoControlAction,
} from './media-playback-helpers';
import {
  buildAudioQueueFromSelection,
  extractProjectedIntroVideo,
  INITIAL_MEDIA_PLAYBACK_SNAPSHOT,
  MediaPlayerPersistenceController,
  resolveAdjacentTrack,
} from './media-playback-persistence';

/** Store externa singleton para áudio de fundo e controle remoto do vídeo em tela cheia. */
export class MediaPlaybackStore {
  private snapshot: MediaPlaybackSnapshot = { ...INITIAL_MEDIA_PLAYBACK_SNAPSHOT };
  private listeners = new Set<() => void>();
  private audioGraph = new WebAudioGraph();
  private persistence = new MediaPlayerPersistenceController();
  private wsBound = false;
  private lastProjectedVideoKey: string | null = null;

  /** Conecta listeners WebSocket e hidrata o último estado persistido uma única vez. */
  public ensureWsListeners(): void {
    if (this.wsBound || typeof window === 'undefined') return;
    this.wsBound = true;
    this.persistence.hydrateOnce(saved => this.applyHydratedState(saved));
    wsStore.subscribeMediaStatus(status => {
      const screen = wsStore.getSnapshot();
      if (screen.mode !== 'MEDIA' || screen.background.type !== 'video' || status.source !== screen.background.source)
        return;
      this.updateSnapshot({ videoStatus: status });
      if (status.isPlaying && !status.muted && this.snapshot.isAudioPlaying) this.pauseAudio();
    });
    wsStore.subscribeState((nextState: ScreenState) => this.handleScreenStateUpdate(nextState));
  }

  /**
   * Aplica estado hidratado caso não tenha havido mutação local prévia.
   *
   * @param saved - Estado validado carregado do daemon.
   */
  public applyHydratedState(saved: MediaPlayerState): void {
    if (!this.persistence.isDirty()) this.updateSnapshot(hydratedStateToSnapshotPatch(saved));
  }

  public getSnapshot = (): MediaPlaybackSnapshot => this.snapshot;
  public subscribe = (listener: () => void): (() => void) => {
    this.ensureWsListeners();
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };
  public loadAndPlayAudio = (item: MediaItem, siblingItems: MediaItem[] = []): void => {
    if (item.type !== 'AUDIO') return;
    const { queue, targetTrack } = buildAudioQueueFromSelection(item, siblingItems);
    this.updateSnapshot({ audioQueue: queue });
    this.selectAudioTrack(targetTrack, true, false);
  };
  public playAudio = async (): Promise<void> => {
    if (wsStore.getSnapshot().mode === 'MEDIA' && wsStore.getSnapshot().background.type === 'video') {
      wsStore.dispatch({ type: 'CLEAR_SCREEN' });
    }
    this.initGraph();
    await this.audioGraph.resumeContext();
    const audioEl = this.snapshot.currentTrack ? this.audioGraph.loadSource(this.snapshot.currentTrack.url) : null;
    if (!audioEl) return;
    try {
      await audioEl.play();
      this.updateSnapshot({ isAudioPlaying: true });
    } catch {
      this.updateSnapshot({ isAudioPlaying: false });
    }
  };
  public pauseAudio = (): void => {
    this.audioGraph.pause();
    if (this.snapshot.isAudioPlaying) this.updateSnapshot({ isAudioPlaying: false });
  };
  public stopAudio = (): void => {
    this.audioGraph.pause();
    this.audioGraph.seek(0);
    this.updateSnapshot({ isAudioPlaying: false, audioCurrentTime: 0 });
  };
  public toggleAudioPlay = async (): Promise<void> => {
    if (this.snapshot.isAudioPlaying) this.pauseAudio();
    else await this.playAudio();
  };
  public nextAudioTrack = (): void => {
    const nextTrack = resolveAdjacentTrack(
      this.snapshot.audioQueue,
      this.snapshot.currentTrack?.id,
      'next',
      this.snapshot.shuffle,
    );
    if (nextTrack) this.selectAudioTrack(nextTrack, true);
  };
  public prevAudioTrack = (): void => {
    const prevTrack = resolveAdjacentTrack(this.snapshot.audioQueue, this.snapshot.currentTrack?.id, 'prev', false);
    if (prevTrack) this.selectAudioTrack(prevTrack, true);
  };

  /**
   * Seleciona uma faixa específica da fila para carregamento imediato.
   *
   * @param track - Faixa alvo.
   * @param autoplay - Se deve iniciar reprodução automaticamente.
   * @param forceReload - Força recarga mesmo para a mesma URL.
   */
  public selectAudioTrack = (track: AudioTrack, autoplay = true, forceReload = true): void => {
    if (autoplay && wsStore.getSnapshot().mode === 'MEDIA' && wsStore.getSnapshot().background.type === 'video') {
      wsStore.dispatch({ type: 'CLEAR_SCREEN' });
    }
    this.initGraph();
    void this.audioGraph.resumeContext().catch(() => {});
    this.updateSnapshot({ currentTrack: track, audioCurrentTime: 0, audioDuration: track.durationSeconds });
    this.persistence.schedule(this.getSnapshot);
    const audioEl = this.audioGraph.loadSource(track.url, forceReload);
    if (!audioEl || !autoplay) return;
    audioEl
      .play()
      .then(() => this.updateSnapshot({ isAudioPlaying: true }))
      .catch(() => this.updateSnapshot({ isAudioPlaying: false }));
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
   * Atualiza a duração da faixa quando o metadado ainda é zero.
   *
   * @param sourceUrl - URL da faixa decodificada.
   * @param durationSeconds - Duração medida em segundos.
   */
  public applyDecodedAudioDuration = (sourceUrl: string, durationSeconds: number): void => {
    if (!Number.isFinite(durationSeconds) || durationSeconds <= 0) return;
    if (this.snapshot.currentTrack?.url !== sourceUrl || this.snapshot.audioDuration > 0) return;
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
    this.persistence.schedule(this.getSnapshot);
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
    this.persistence.schedule(this.getSnapshot);
  };

  /** Alterna o modo aleatório na fila de áudio. */
  public toggleShuffle = (): void => {
    this.updateSnapshot({ shuffle: !this.snapshot.shuffle });
    this.persistence.schedule(this.getSnapshot);
  };

  /**
   * Envia comando remoto de controle do vídeo em tela cheia no projetor.
   *
   * @param action - Ação de controle de vídeo.
   * @param options - Parâmetros extras do comando.
   */
  public sendVideoCommand = (action: VideoControlAction, options: VideoCommandOptions = {}): void => {
    if (action === 'play' && this.snapshot.isAudioPlaying) this.pauseAudio();
    wsStore.sendMediaPlaybackCommand({ action, ...options });
    if (action !== 'requestStatus')
      this.updateSnapshot({ videoStatus: applyOptimisticVideoStatus(this.snapshot.videoStatus, action, options) });
  };

  private handleScreenStateUpdate(nextState: ScreenState): void {
    const isVideo = nextState.mode === 'MEDIA' && nextState.background.type === 'video';
    const nextVideoKey = isVideo ? `${nextState.background.source}::${nextState.projectedAt ?? 0}` : null;
    if (this.lastProjectedVideoKey !== nextVideoKey) {
      this.lastProjectedVideoKey = nextVideoKey;
      if (this.snapshot.videoStatus !== null) this.updateSnapshot({ videoStatus: null });
    }
    if (!isVideo) return;
    const nextIntro = extractProjectedIntroVideo(nextState, this.snapshot.lastIntroVideo);
    if (nextIntro) {
      this.updateSnapshot({ lastIntroVideo: nextIntro });
      this.persistence.schedule(this.getSnapshot);
    }
    if (!nextState.background.muted && this.snapshot.isAudioPlaying) this.pauseAudio();
  }

  private initGraph(): void {
    this.audioGraph.ensureInitialized(this.snapshot.audioVolume, this.snapshot.equalizer, {
      onTimeUpdate: currentTime => this.updateSnapshot({ audioCurrentTime: currentTime }),
      onLoadedMetadata: duration => {
        if (Number.isFinite(duration) && duration > 0) this.updateSnapshot({ audioDuration: duration });
      },
      onEnded: () => this.handleTrackEnded(),
    });
  }

  private handleTrackEnded(): void {
    if (this.snapshot.repeatMode === 'one') return this.audioGraph.restartCurrent();
    const nextTrack = resolveNextTrackOnEnd(
      this.snapshot.audioQueue,
      this.snapshot.currentTrack?.id,
      this.snapshot.repeatMode,
      this.snapshot.shuffle,
    );
    if (nextTrack) this.selectAudioTrack(nextTrack, true);
    else this.updateSnapshot({ isAudioPlaying: false });
  }

  private updateSnapshot(partial: Partial<MediaPlaybackSnapshot>): void {
    this.snapshot = { ...this.snapshot, ...partial };
    for (const listener of this.listeners) listener();
  }
}

export const mediaPlaybackStore = new MediaPlaybackStore();
