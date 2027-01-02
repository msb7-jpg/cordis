/**
 * @module slices/media/ui/store/media-playback-helpers
 * @description Tipos e helpers puros para fila de áudio e comandos otimistas de vídeo no player unificado.
 */

import type { ScreenState } from '@cordis/core';
import type { MediaPlaybackStatus } from '@ui/core/sync/ws-client';
import type {
  AudioTrack,
  EqualizerSettings,
  MediaItem,
  MediaPlayerState,
  RepeatMode,
} from '../../contracts/media-contracts';
import { getMediaStreamUrl } from '../services/media-urls';
import type { MediaPlaybackSnapshot } from './media-playback-store';

/** Modelo derivado pronto para renderização no player unificado de áudio e vídeo. */
interface UnifiedPlayerViewModel {
  isVideoProjected: boolean;
  isVideoMode: boolean;
  title: string;
  subtitle: string;
  sourceUrl: string | undefined;
  currentTime: number;
  duration: number;
  isPlaying: boolean;
  volume: number;
  isMuted: boolean;
  videoLoop: boolean;
  accentColor: 'emerald' | 'accent';
}

/**
 * Formata segundos numéricos no padrão tabular `mm:ss`.
 *
 * @param seconds - Total de segundos a formatar.
 * @returns Texto formatado em `mm:ss`.
 */
export function formatPlaybackTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '00:00';
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = Math.floor(seconds % 60);
  return `${String(minutes).padStart(2, '0')}:${String(remainingSeconds).padStart(2, '0')}`;
}

function sanitizePlaybackNumber(rawValue: number | undefined, strictPositive = false): number {
  if (typeof rawValue !== 'number' || !Number.isFinite(rawValue)) return 0;
  return strictPositive ? (rawValue > 0 ? rawValue : 0) : rawValue >= 0 ? rawValue : 0;
}

function deriveVideoViewModel(state: ScreenState, snapshot: MediaPlaybackSnapshot): UnifiedPlayerViewModel {
  const videoStatus = snapshot.videoStatus?.source === state.background.source ? snapshot.videoStatus : null;
  const videoMuted = videoStatus?.muted ?? Boolean(state.background.muted);
  return {
    isVideoProjected: true,
    isVideoMode: true,
    title: state.foreground.title || 'Vídeo em Tela Cheia',
    subtitle: videoMuted ? 'Vídeo no telão (áudio mudo)' : 'Reproduzindo no telão',
    sourceUrl: state.background.source,
    currentTime: sanitizePlaybackNumber(videoStatus?.currentTime),
    duration: sanitizePlaybackNumber(videoStatus?.duration, true),
    isPlaying: videoStatus?.isPlaying ?? true,
    volume: videoStatus?.volume ?? 1,
    isMuted: videoMuted,
    videoLoop: videoStatus?.loop ?? Boolean(state.background.loop),
    accentColor: 'emerald',
  };
}

function deriveAudioViewModel(isVideoProjected: boolean, snapshot: MediaPlaybackSnapshot): UnifiedPlayerViewModel {
  return {
    isVideoProjected,
    isVideoMode: false,
    title: snapshot.currentTrack?.title || 'Nenhuma faixa carregada',
    subtitle: snapshot.currentTrack?.artist || 'Clique em uma faixa na aba Áudio',
    sourceUrl: snapshot.currentTrack?.url,
    currentTime: snapshot.audioCurrentTime,
    duration: snapshot.audioDuration,
    isPlaying: snapshot.isAudioPlaying,
    volume: snapshot.audioVolume,
    isMuted: snapshot.audioVolume === 0,
    videoLoop: false,
    accentColor: 'accent',
  };
}

/**
 * Deriva os campos prontos para exibição do player unificado conforme o modo ativo.
 * Quando há vídeo em tela cheia projetado, o player controla exclusivamente o vídeo; caso contrário, controla áudio.
 *
 * @param state - Estado atual da projeção.
 * @param snapshot - Snapshot da store de reprodução.
 * @returns Modelo consolidado sem ramificações para a UI.
 */
export function deriveUnifiedPlayerViewModel(
  state: ScreenState,
  snapshot: MediaPlaybackSnapshot,
): UnifiedPlayerViewModel {
  const isVideoProjected = state.mode === 'MEDIA' && state.background.type === 'video';
  return isVideoProjected ? deriveVideoViewModel(state, snapshot) : deriveAudioViewModel(false, snapshot);
}

/** Ação suportada para controle remoto de vídeo em tela cheia. */
export type VideoControlAction = 'play' | 'pause' | 'seek' | 'setVolume' | 'setMuted' | 'setLoop' | 'requestStatus';

/** Parâmetros opcionais para comandos remotos de vídeo. */
export interface VideoCommandOptions {
  source?: string;
  time?: number;
  volume?: number;
  muted?: boolean;
  loop?: boolean;
}

/**
 * Converte um `MediaItem` de áudio em uma faixa reproduzível `AudioTrack`.
 *
 * @param item - Item de mídia de áudio da biblioteca local.
 * @returns Faixa configurada para o motor Web Audio.
 */
export function toAudioTrack(item: MediaItem): AudioTrack {
  return {
    id: item.id,
    title: item.name,
    artist: item.folder ? item.folder : 'Biblioteca de Áudio',
    durationSeconds: item.durationSeconds ?? 0,
    url: getMediaStreamUrl(item.id),
    tags: item.tags,
  };
}

/**
 * Mescla valores parciais de equalizador impondo limites seguros entre -12 dB e +12 dB.
 *
 * @param prev - Configuração atual das bandas.
 * @param partial - Alterações solicitadas.
 * @returns Configuração de equalizador normalizada.
 */
export function clampEqualizerSettings(
  prev: EqualizerSettings,
  partial: Partial<EqualizerSettings>,
): EqualizerSettings {
  return {
    low: partial.low !== undefined ? Math.max(-12, Math.min(12, partial.low)) : prev.low,
    mid: partial.mid !== undefined ? Math.max(-12, Math.min(12, partial.mid)) : prev.mid,
    high: partial.high !== undefined ? Math.max(-12, Math.min(12, partial.high)) : prev.high,
  };
}

/**
 * Aplica atualização otimista ao status de vídeo em tela cheia conforme o comando enviado.
 *
 * @param current - Status atual do vídeo (ou `null` antes da primeira telemetria).
 * @param action - Ação executada.
 * @param options - Parâmetros opcionais do comando.
 * @returns Novo objeto de status atualizado.
 */
export function applyOptimisticVideoStatus(
  current: MediaPlaybackStatus | null,
  action: VideoControlAction,
  options: VideoCommandOptions,
): MediaPlaybackStatus {
  const nextStatus: MediaPlaybackStatus = current
    ? { ...current }
    : {
        source: options.source ?? '',
        isPlaying: true,
        currentTime: 0,
        duration: 0,
        volume: 1,
        muted: false,
        loop: false,
      };
  if (action === 'play') nextStatus.isPlaying = true;
  if (action === 'pause') nextStatus.isPlaying = false;
  if (action === 'seek' && typeof options.time === 'number') nextStatus.currentTime = options.time;
  if (action === 'setVolume' && typeof options.volume === 'number') nextStatus.volume = options.volume;
  if (action === 'setMuted' && typeof options.muted === 'boolean') nextStatus.muted = options.muted;
  if (action === 'setLoop' && typeof options.loop === 'boolean') nextStatus.loop = options.loop;
  return nextStatus;
}

/**
 * Calcula a próxima faixa da fila ao término da faixa atual.
 *
 * @param queue - Fila de faixas carregadas.
 * @param currentTrackId - ID da faixa que terminou.
 * @param repeatMode - Modo de repetição ativo.
 * @param shuffle - Indica se o modo aleatório está ativo.
 * @returns Próxima faixa ou null se a reprodução deve encerrar.
 */
export function resolveNextTrackOnEnd(
  queue: AudioTrack[],
  currentTrackId: string | undefined,
  repeatMode: RepeatMode,
  shuffle: boolean,
): AudioTrack | null {
  if (queue.length === 0) return null;
  const currentIdx = queue.findIndex(entry => entry.id === currentTrackId);
  let nextIdx = shuffle ? Math.floor(Math.random() * queue.length) : currentIdx + 1;
  if (nextIdx >= queue.length) {
    if (repeatMode === 'all') nextIdx = 0;
    else return null;
  }
  return queue[nextIdx] ?? null;
}

/**
 * Converte o snapshot atual do player no payload JSON persistível em disco.
 *
 * @param snapshot - Snapshot atual da store de reprodução.
 * @returns Objeto validável por `MediaPlayerStateSchema`.
 */
export function buildPlayerStatePayload(snapshot: MediaPlaybackSnapshot): MediaPlayerState {
  return {
    lastAudioTrack: snapshot.currentTrack,
    audioQueue: snapshot.audioQueue,
    lastIntroVideo: snapshot.lastIntroVideo,
    repeatMode: snapshot.repeatMode,
    shuffle: snapshot.shuffle,
    volume: snapshot.audioVolume,
    updatedAt: new Date().toISOString(),
  };
}

/**
 * Converte um estado persistido em um patch parcial de snapshot sem iniciar autoplay.
 *
 * @param saved - Estado carregado de `media-player-state.json`.
 * @returns Patch seguro para hidratação da store.
 */
export function hydratedStateToSnapshotPatch(saved: MediaPlayerState): Partial<MediaPlaybackSnapshot> {
  return {
    audioQueue: saved.audioQueue,
    currentTrack: saved.lastAudioTrack,
    audioDuration: saved.lastAudioTrack?.durationSeconds ?? 0,
    audioCurrentTime: 0,
    isAudioPlaying: false,
    lastIntroVideo: saved.lastIntroVideo,
    repeatMode: saved.repeatMode,
    shuffle: saved.shuffle,
    audioVolume: saved.volume,
  };
}
