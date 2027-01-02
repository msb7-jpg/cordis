/**
 * @module slices/liturgy/ui/components/LiturgyContextMenu
 * @description Menu de contexto completo (botão direito) no roteiro litúrgico para adição, reordenação, duplicação e remoção de itens.
 */

import { ContextMenu, ContextMenuItem, ContextMenuLabel, ContextMenuSeparator } from '@ui/components/ui/context-menu';
import type { LiturgyMenuActions, LiturgyMenuTarget } from '../../types/liturgy-context-menu-types';
import { buildAddActions, buildTargetItemActions, type MenuActionEntry } from '../../utils/liturgy-context-actions';

/**
 * Propriedades do menu de contexto do roteiro litúrgico.
 */
export interface LiturgyContextMenuProps {
  target: LiturgyMenuTarget;
  actions: LiturgyMenuActions;
}

/**
 * Menu suspenso sob o cursor para ações rápidas de montagem e operação do roteiro de culto.
 */
export function LiturgyContextMenu({ target, actions }: LiturgyContextMenuProps) {
  const { posX, posY, targetItem } = target;
  const { onClose } = actions;
  const targetActions = targetItem ? buildTargetItemActions({ target, actions }, targetItem) : [];
  const addActions = buildAddActions({ target, actions });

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

  const viewportWidth = typeof window !== 'undefined' ? window.innerWidth : 1280;
  const viewportHeight = typeof window !== 'undefined' ? window.innerHeight : 800;

  return (
    <ContextMenu
      testId="liturgy-context-menu"
      width="lg"
      left={Math.min(posX, viewportWidth - 240)}
      top={Math.min(posY, viewportHeight - 340)}
      onClose={onClose}
    >
      {targetItem ? (
        <>
          <ContextMenuLabel>{targetItem.title}</ContextMenuLabel>
          <ContextMenuSeparator />
          {targetActions.map(renderActionItem)}
        </>
      ) : (
        <>
          <ContextMenuLabel>Adicionar ao Roteiro</ContextMenuLabel>
          {addActions.map(renderActionItem)}
        </>
      )}
    </ContextMenu>
  );
}
