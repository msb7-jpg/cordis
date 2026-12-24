/**
 * @module slices/media/ui/context/MediaGridContext
 * @description Contexto compartilhado da grade de mídias para eliminação de prop drilling entre painel e cards.
 */

import { createContext, useContext, type ReactNode } from 'react';
import type { BackgroundLayer } from '@cordis/core';
import type { MediaItem } from '../../contracts/media-contracts';

/** Estado mínimo de seleção usado pelos cards da grade de mídias. */
interface MediaGridCardSelection {
  selectedIds: Set<string>;
  isMarqueeActive: boolean;
  isSelected: (id: string) => boolean;
}

/** Ações de interação com cards e itens da grade de mídias. */
export interface MediaGridCardActionHandlers {
  onItemClick: (id: string, event: React.MouseEvent) => { handledAsMultiSelect: boolean };
  onApplyBackground: (item: MediaItem) => void;
  onProjectMedia?: (item: MediaItem) => void;
  onDragMediaItem?: (event: React.DragEvent, item: MediaItem) => void;
  onPreviewItem: (item: MediaItem) => void;
  onDeleteMedia: (itemId: string) => void;
  onOpenCardContextMenu: (item: MediaItem, posX: number, posY: number, isBatch: boolean) => void;
}

/** Contrato estreito compartilhado pela grade de mídias com os cards. */
export interface MediaGridContextValue {
  selection: MediaGridCardSelection;
  filteredMedia: MediaItem[];
  cardActions: MediaGridCardActionHandlers;
  activeBackground?: BackgroundLayer;
  currentAudioTrackId: string | null;
}

/** Propriedades do provedor de contexto da grade de mídias. */
interface MediaGridProviderProps {
  value: MediaGridContextValue;
  children: ReactNode;
}

const MediaGridContext = createContext<MediaGridContextValue | null>(null);

/**
 * Provedor do contexto da grade de mídias para eliminação de prop drilling.
 *
 * @param props - Propriedades contendo o valor do contexto e elementos filhos.
 * @returns Elemento JSX do provedor de contexto.
 */
export function MediaGridProvider(props: MediaGridProviderProps) {
  const { value, children } = props;
  return <MediaGridContext.Provider value={value}>{children}</MediaGridContext.Provider>;
}

/**
 * Hook de consumo do contexto da grade de mídias.
 *
 * @returns Valor compartilhado do contexto da grade de mídias.
 */
export function useMediaGridContext(): MediaGridContextValue {
  const ctx = useContext(MediaGridContext);
  if (!ctx) {
    throw new Error('useMediaGridContext must be used within a MediaGridProvider');
  }
  return ctx;
}
