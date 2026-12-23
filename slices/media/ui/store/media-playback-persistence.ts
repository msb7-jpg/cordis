/**
 * @module slices/media/ui/store/media-playback-persistence
 * @description Hidratação inicial e persistência com debounce do estado do player de mídia.
 */

import type { ScreenState } from '@cordis/core';
import {
  DEFAULT_EQUALIZER_SETTINGS,
  type AudioTrack,
  type LastIntroVideo,
  type MediaItem,
  type MediaPlayerState,
} from '../../contracts/media-contracts';
import { mediaService } from '../services/media-service';
import { buildPlayerStatePayload, toAudioTrack } from './media-playback-helpers';
import type { MediaPlaybackSnapshot } from './media-playback-store';

const PERSIST_DEBOUNCE_MS = 400;

/** Estado inicial padrão da store unificada de reprodução. */
export const INITIAL_MEDIA_PLAYBACK_SNAPSHOT: MediaPlaybackSnapshot = {
  audioQueue: [],
  currentTrack: null,
  isAudioPlaying: false,
  audioCurrentTime: 0,
  audioDuration: 0,
  audioVolume: 0.8,
  equalizer: { ...DEFAULT_EQUALIZER_SETTINGS },
  repeatMode: 'all',
  shuffle: false,
  lastIntroVideo: null,
  videoStatus: null,
};

/**
 * Monta a fila contínua de áudio e a faixa inicial a partir de um item clicado.
 *
 * @param item - Item de áudio selecionado.
 * @param siblingItems - Demais itens visíveis na listagem.
 * @returns Fila normalizada e faixa alvo.
 */
export function buildAudioQueueFromSelection(
  item: MediaItem,
  siblingItems: MediaItem[],
): { queue: AudioTrack[]; targetTrack: AudioTrack } {
  const rawTracks = siblingItems.length > 0 ? siblingItems.filter(entry => entry.type === 'AUDIO') : [item];
  const tracks = rawTracks.map(toAudioTrack);
  const targetTrack = tracks.find(entry => entry.id === item.id) ?? toAudioTrack(item);
  const queue = tracks.some(entry => entry.id === targetTrack.id) ? tracks : [targetTrack, ...tracks];
  return { queue, targetTrack };
}

/**
 * Calcula o próximo ou anterior item da fila de áudio.
 *
 * @param queue - Fila atual de faixas.
 * @param currentTrackId - Identificador da faixa ativa.
 * @param direction - Direção de navegação (`next` ou `prev`).
 * @param shuffle - Indica se modo aleatório está ativo.
 * @returns Faixa selecionada ou `null` se a fila estiver vazia.
 */
export function resolveAdjacentTrack(
  queue: AudioTrack[],
  currentTrackId: string | undefined,
  direction: 'next' | 'prev',
  shuffle: boolean,
): AudioTrack | null {
  if (queue.length === 0) return null;
  const currentIdx = queue.findIndex(entry => entry.id === currentTrackId);
  if (direction === 'prev') return queue[currentIdx <= 0 ? queue.length - 1 : currentIdx - 1] ?? null;
  const nextIdx = shuffle ? Math.floor(Math.random() * queue.length) : (currentIdx + 1) % queue.length;
  return queue[nextIdx] ?? null;
}

/**
 * Avalia atualizações de `ScreenState` para extrair um novo vídeo de introdução projetado.
 *
 * @param nextState - Novo estado vindo do WebSocket.
 * @param currentIntro - Último vídeo de introdução registrado.
 * @returns Novo vídeo detectado ou `null` se não houve alteração.
 */
export function extractProjectedIntroVideo(
  nextState: ScreenState,
  currentIntro: LastIntroVideo | null,
): LastIntroVideo | null {
  if (nextState.mode !== 'MEDIA' || nextState.background.type !== 'video') return null;
  const { source, loop } = nextState.background;
  if (!source || source === currentIntro?.source) return null;
  return { source, title: nextState.foreground.title || 'Vídeo em Tela Cheia', loop: Boolean(loop) };
}

/** Controlador leve de hidratação única e gravação debounced em `/api/media/player-state`. */
export class MediaPlayerPersistenceController {
  private hydrated = false;
  private hasLocalMutation = false;
  private persistTimer: ReturnType<typeof setTimeout> | null = null;

  /**
   * Hidrata o estado do player uma única vez no navegador sem iniciar autoplay.
   *
   * @param onLoaded - Callback executado com o estado carregado caso não haja mutação local.
   */
  public hydrateOnce(onLoaded: (saved: MediaPlayerState) => void): void {
    if (this.hydrated || typeof window === 'undefined') return;
    this.hydrated = true;
    mediaService
      .getPlayerState()
      .then(saved => {
        if (!this.hasLocalMutation) onLoaded(saved);
      })
      .catch((error: unknown) => console.warn('[media-playback-store] Falha ao hidratar:', error));
  }

  /**
   * Indica se o operador já alterou o estado localmente nesta sessão.
   *
   * @returns `true` quando uma mutação local já ocorreu.
   */
  public isDirty(): boolean {
    return this.hasLocalMutation;
  }

  /**
   * Marca estado como alterado e agenda persistência debounced no daemon.
   *
   * @param getSnapshot - Leitor do snapshot atual da store.
   */
  public schedule(getSnapshot: () => MediaPlaybackSnapshot): void {
    this.hasLocalMutation = true;
    if (typeof window === 'undefined') return;
    if (this.persistTimer) clearTimeout(this.persistTimer);
    this.persistTimer = setTimeout(() => {
      this.persistTimer = null;
      mediaService
        .savePlayerState(buildPlayerStatePayload(getSnapshot()))
        .catch((error: unknown) => console.warn('[media-playback-store] Falha ao persistir:', error));
    }, PERSIST_DEBOUNCE_MS);
  }
}
