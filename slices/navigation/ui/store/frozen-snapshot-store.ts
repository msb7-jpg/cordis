/**
 * @module slices/navigation/ui/store/frozen-snapshot-store
 * @description Store externo compartilhado (via `useSyncExternalStore`) que preserva o snapshot exato do item/slide congelado mesmo ao navegar para outros itens.
 */

import { useSyncExternalStore } from 'react';
import type { MasterMode, ScreenState } from '@cordis/core';
import { wsStore } from '@ui/core/sync/ws-client';

/** Snapshot imutável capturado no instante em que `outputControl.freeze` é ativado. */
interface FrozenSnapshot {
  activeItemId: string | null;
  mode: MasterMode;
  slideIndex: number;
  title: string;
  reference: string;
  mediaSource: string | null;
}

type FrozenSnapshotListener = () => void;

const listeners = new Set<FrozenSnapshotListener>();
let currentSnapshot: FrozenSnapshot | null = null;
let isSubscribed = false;

function buildSnapshotFromState(state: ScreenState): FrozenSnapshot {
  const mediaSource =
    state.mode === 'MEDIA'
      ? state.background.type !== 'color'
        ? state.background.source
        : (state.foreground.imageUrl ?? null)
      : null;

  return {
    activeItemId: state.activeItemId,
    mode: state.mode,
    slideIndex: state.foreground.slideIndex,
    title: state.foreground.title ?? '',
    reference: state.foreground.reference ?? '',
    mediaSource,
  };
}

function syncFromScreenState(state: ScreenState): void {
  if (!state.outputControl.freeze) {
    if (currentSnapshot !== null) {
      currentSnapshot = null;
      for (const listener of listeners) listener();
    }
    return;
  }

  if (currentSnapshot === null) {
    currentSnapshot = buildSnapshotFromState(state);
    for (const listener of listeners) listener();
  }
}

function ensureWsSubscription(): void {
  if (isSubscribed) return;
  isSubscribed = true;
  syncFromScreenState(wsStore.getSnapshot());
  wsStore.subscribeState(syncFromScreenState);
}

function subscribe(listener: FrozenSnapshotListener): () => void {
  ensureWsSubscription();
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot(): FrozenSnapshot | null {
  ensureWsSubscription();
  return currentSnapshot;
}

/**
 * Assina o snapshot congelado global sem prop drilling ou remounts.
 *
 * @returns Snapshot congelado ativo ou `null` quando a saída não está congelada.
 */
export function useFrozenSnapshot(): FrozenSnapshot | null {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}

/** Subconjunto tipado de um item do roteiro litúrgico usado para detectar o quadro congelado. */
interface FrozenLiturgyItemRef {
  id: string;
  type: MasterMode | 'COUNTDOWN';
  songId?: string;
  reference?: string;
  mediaSrc?: string;
  fileSrc?: string;
}

function matchesFrozenBibleRef(snapshot: FrozenSnapshot, reference?: string): boolean {
  if (!reference || snapshot.mode !== 'BIBLE') return false;
  return (
    snapshot.title === reference || snapshot.reference === reference || snapshot.reference.startsWith(`${reference} `)
  );
}

function matchesFrozenMediaRef(snapshot: FrozenSnapshot, mediaSrc?: string): boolean {
  if (!mediaSrc || !snapshot.mediaSource) return false;
  return snapshot.mediaSource.includes(mediaSrc) || mediaSrc.includes(snapshot.mediaSource);
}

/**
 * Verifica se o item congelado corresponde a um item do roteiro litúrgico.
 *
 * @param snapshot - Snapshot congelado atual (ou `null` se descongelado).
 * @param item - Item litúrgico a verificar.
 * @returns Verdadeiro quando o item contém o quadro congelado.
 */
export function isFrozenLiturgyItem(snapshot: FrozenSnapshot | null, item: FrozenLiturgyItemRef): boolean {
  if (!snapshot) return false;
  if (snapshot.activeItemId && snapshot.activeItemId === item.id) return true;
  switch (item.type) {
    case 'SONG':
      return Boolean(item.songId && snapshot.activeItemId === item.songId);
    case 'BIBLE':
      return matchesFrozenBibleRef(snapshot, item.reference);
    case 'MEDIA':
      return matchesFrozenMediaRef(snapshot, item.mediaSrc);
    case 'PPTX':
      return Boolean(item.fileSrc && snapshot.activeItemId === item.fileSrc);
    default:
      return false;
  }
}

/**
 * Verifica se um card de mídia (`IMAGE` ou `VIDEO`) representa a saída congelada atual.
 *
 * @param snapshot - Snapshot congelado atual (ou `null` se descongelado).
 * @param mediaId - Identificador do item de mídia.
 * @returns Verdadeiro quando a mídia está congelada no telão.
 */
export function isFrozenMediaItem(snapshot: FrozenSnapshot | null, mediaId: string): boolean {
  if (!snapshot || snapshot.mode !== 'MEDIA' || !snapshot.mediaSource) return false;
  return snapshot.mediaSource.endsWith(`/${mediaId}`) || snapshot.mediaSource === mediaId;
}

/**
 * Verifica se uma apresentação PPTX/PDF corresponde ao item congelado atual.
 *
 * @param snapshot - Snapshot congelado atual (ou `null` se descongelado).
 * @param deckId - Identificador da apresentação PPTX/PDF.
 * @returns Verdadeiro quando a apresentação contém o slide congelado.
 */
export function isFrozenPptxDeck(snapshot: FrozenSnapshot | null, deckId: string): boolean {
  if (!snapshot || snapshot.mode !== 'PPTX') return false;
  return snapshot.activeItemId === deckId;
}
