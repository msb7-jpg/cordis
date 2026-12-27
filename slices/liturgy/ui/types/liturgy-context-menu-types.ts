/**
 * @module slices/liturgy/ui/types/liturgy-context-menu-types
 * @description Tipos de alvo e ações agrupadas para o menu de contexto do roteiro litúrgico.
 */

import type { LiturgyItem } from '../../contracts/liturgy-schema';

/**
 * Propriedades de localização e seleção que definem o alvo do menu de contexto da liturgia.
 */
export interface LiturgyMenuTarget {
  posX: number;
  posY: number;
  targetItem?: LiturgyItem | null;
  hasSelectedSong?: boolean;
  hasSelectedBible?: boolean;
}

/**
 * Ações e callbacks executados através do menu de contexto da liturgia.
 */
export interface LiturgyMenuActions {
  onClose: () => void;
  onProjectItem?: (item: LiturgyItem) => void;
  onOpenInBible?: (item: Extract<LiturgyItem, { type: 'BIBLE' }>) => void;
  onEditNote?: (item: Extract<LiturgyItem, { type: 'TEXT' }>) => void;
  onDuplicateItem?: (item: LiturgyItem) => void;
  onMoveItemUp?: (item: LiturgyItem) => void;
  onMoveItemDown?: (item: LiturgyItem) => void;
  onDeleteItem?: (itemId: string) => void;
  onAddSelectedSong?: () => void;
  onAddSelectedBible?: () => void;
  onOpenBibleExplorer?: () => void;
  onOpenQuickText?: () => void;
  onAddCountdown?: () => void;
  onAddNote?: () => void;
  onAddMediaTab?: () => void;
  onAddFileTab?: () => void;
}
