/**
 * @module slices/liturgy/ui/components/LiturgyContextMenu
 * @description Menu de contexto completo (botão direito) no roteiro litúrgico para adição, reordenação, duplicação e remoção de itens.
 */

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
  onDuplicateItem?: (item: LiturgyItem) => void;
  onMoveItemUp?: (item: LiturgyItem) => void;
  onMoveItemDown?: (item: LiturgyItem) => void;
  onDeleteItem?: (itemId: string) => void;
  onAddSelectedSong?: () => void;
  onAddSelectedBible?: () => void;
  onOpenQuickText?: () => void;
  onAddCountdown?: () => void;
  onAddNote?: () => void;
  onAddMediaTab?: () => void;
  onAddFileTab?: () => void;
}

/**
 * Menu suspenso sob o cursor para ações rápidas de montagem e operação do roteiro de culto.
 *
 * @param props - Propriedades do menu de contexto.
 * @returns Elemento JSX do menu flutuante.
 */
export function LiturgyContextMenu(props: LiturgyContextMenuProps) {
  const { posX, posY, targetItem, onClose } = props;
  const targetActions = targetItem ? buildTargetItemActions(props, targetItem) : [];
  const addActions = buildAddActions(props);

  const renderActionButton = (action: MenuActionEntry) => {
    const Icon = action.icon;
    return (
      <button
        key={action.key}
        type="button"
        className={`flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left transition ${action.buttonClass}`}
        onClick={() => {
          action.onClick();
          onClose();
        }}
      >
        <Icon className={`h-3.5 w-3.5 ${action.iconClass}`} />
        <span>{action.label}</span>
      </button>
    );
  };

  return (
    <>
      <div
        className="fixed inset-0 z-40"
        onClick={onClose}
        onContextMenu={event => {
          event.preventDefault();
          onClose();
        }}
      />
      <div
        data-testid="liturgy-context-menu"
        className="fixed z-50 min-w-56 rounded-xl border border-zinc-800 bg-zinc-950/98 p-1.5 shadow-2xl backdrop-blur-md text-xs text-zinc-200"
        style={{
          left: Math.min(posX, window.innerWidth - 240),
          top: Math.min(posY, window.innerHeight - 340),
        }}
      >
        {targetItem && (
          <>
            <div className="px-2.5 py-1 text-[10px] font-semibold text-zinc-400 uppercase tracking-wider border-b border-zinc-800 mb-1 truncate max-w-[210px]">
              {targetItem.title}
            </div>
            {targetActions.map(renderActionButton)}
            <div className="my-1 border-t border-zinc-800" />
          </>
        )}

        <div className="px-2.5 py-1 text-[10px] font-semibold text-zinc-400 uppercase tracking-wider">
          Adicionar ao Roteiro
        </div>
        {addActions.map(renderActionButton)}
      </div>
    </>
  );
}
