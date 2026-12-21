/**
 * @module slices/liturgy/ui/components/LiturgyContextMenu
 * @description Menu de contexto completo (botão direito) no roteiro litúrgico para adição, reordenação, duplicação e remoção de itens.
 */

import { ContextMenu, ContextMenuItem, ContextMenuLabel, ContextMenuSeparator } from '@ui/components/ui/context-menu';
import type { LiturgyItem } from '../../contracts/liturgy-schema';
import { buildAddActions, buildTargetItemActions, type MenuActionEntry } from '../utils/liturgy-context-actions';

/**
 * Propriedades do menu de contexto do roteiro litúrgico.
 */
export interface LiturgyContextMenuProps {
  posX: number;
  posY: number;
  targetItem?: LiturgyItem | null;
  hasSelectedSong?: boolean;
  hasSelectedBible?: boolean;
  onClose: () => void;
  onProjectItem?: (item: LiturgyItem) => void;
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

/**
 * Menu suspenso sob o cursor para ações rápidas de montagem e operação do roteiro de culto.
 */
export function LiturgyContextMenu(props: LiturgyContextMenuProps) {
  const { posX, posY, targetItem, onClose } = props;
  const targetActions = targetItem ? buildTargetItemActions(props, targetItem) : [];
  const addActions = buildAddActions(props);

  const renderActionItem = (action: MenuActionEntry) => {
    const Icon = action.icon;
    return (
      <ContextMenuItem
        key={action.key}
        destructive={action.destructive}
        icon={<Icon className={`h-3.5 w-3.5 ${action.iconClass}`} />}
        onClick={() => {
          action.onClick();
          onClose();
        }}
      >
        {action.label}
      </ContextMenuItem>
    );
  };

  return (
    <ContextMenu
      testId="liturgy-context-menu"
      width="lg"
      left={Math.min(posX, window.innerWidth - 240)}
      top={Math.min(posY, window.innerHeight - 340)}
      onClose={onClose}
    >
      {targetItem && (
        <>
          <ContextMenuLabel>{targetItem.title}</ContextMenuLabel>
          <ContextMenuSeparator />
          {targetActions.map(renderActionItem)}
          <ContextMenuSeparator />
        </>
      )}

      <ContextMenuLabel>Adicionar ao Roteiro</ContextMenuLabel>
      {addActions.map(renderActionItem)}
    </ContextMenu>
  );
}
