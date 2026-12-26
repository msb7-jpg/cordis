/**
 * @module slices/trash/ui/components/TrashModal
 * @description Modal da Lixeira recuperável com lista limpa (`divide-y`), restauração e exclusão permanente confirmada.
 */

import { RotateCcw, Trash2 } from '@ui/components/ui/icons';
import { Badge } from '@ui/components/ui/badge';
import { Button } from '@ui/components/ui/button';
import { EmptyState } from '@ui/components/ui/empty-state';
import { Modal, ModalBody, ModalHeader } from '@ui/components/ui/modal';
import { AnimatedHeight } from '@ui/components/ui/motion/animated-height';
import { Surface } from '@ui/components/ui/surface';
import { confirmDialog } from '@ui/core/dialog/dialog-store';
import type { TrashItem, TrashItemKind } from '../../contracts/trash-contracts';
import {
  useDeleteTrashItemMutation,
  useEmptyTrashMutation,
  useRestoreTrashItemMutation,
  useTrashListQuery,
} from '../queries/trash-queries';

/** Propriedades do modal de Lixeira. */
interface TrashModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const KIND_LABELS: Record<TrashItemKind, string> = {
  MEDIA: 'Mídia',
  DECK: 'Apresentação',
  FLOW: 'Automação',
};

interface TrashItemRowProps {
  item: TrashItem;
  isBusy: boolean;
  onRestore: (item: TrashItem) => void;
  onDelete: (item: TrashItem) => void;
}

function TrashItemRow({ item, isBusy, onRestore, onDelete }: TrashItemRowProps) {
  return (
    <div className="flex items-center justify-between gap-3 px-2 py-2.5">
      <div className="flex min-w-0 flex-col">
        <div className="flex items-center gap-2">
          <span className="truncate text-xs font-semibold text-foreground-strong">{item.name}</span>
          <Badge variant="default" size="xs">
            {KIND_LABELS[item.kind]}
          </Badge>
        </div>
        <span className="mt-0.5 truncate text-caption text-muted-foreground">
          Excluído em {new Date(item.deletedAt).toLocaleString('pt-BR')}
        </span>
      </div>
      <div className="flex shrink-0 items-center gap-1.5">
        <Button
          size="xs"
          variant="ghost"
          disabled={isBusy}
          onClick={() => onRestore(item)}
          title="Restaurar item"
          aria-label={`Restaurar ${item.name}`}
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>Restaurar</span>
        </Button>
        <Button
          size="icon-xs"
          variant="ghost"
          disabled={isBusy}
          onClick={() => onDelete(item)}
          title="Excluir permanentemente"
          aria-label={`Excluir permanentemente ${item.name}`}
        >
          <Trash2 className="h-3.5 w-3.5 text-destructive-foreground" />
        </Button>
      </div>
    </div>
  );
}

/**
 * Renderiza o modal da Lixeira recuperável com ações de restauração e limpeza confirmada.
 */
export function TrashModal({ isOpen, onClose }: TrashModalProps) {
  const trashQuery = useTrashListQuery(isOpen);
  const restoreMutation = useRestoreTrashItemMutation();
  const deleteMutation = useDeleteTrashItemMutation();
  const emptyMutation = useEmptyTrashMutation();

  const items = trashQuery.data ?? [];
  const isBusy = restoreMutation.isPending || deleteMutation.isPending || emptyMutation.isPending;

  const handleDeletePermanently = async (item: TrashItem) => {
    const confirmed = await confirmDialog({
      title: 'Excluir Permanentemente',
      description: `Remover "${item.name}" definitivamente da lixeira? Esta ação não pode ser desfeita.`,
      confirmLabel: 'Excluir Definitivamente',
      destructive: true,
    });
    if (!confirmed) return;
    await deleteMutation.mutateAsync(item.id);
  };

  const handleEmptyTrash = async () => {
    const confirmed = await confirmDialog({
      title: 'Esvaziar Lixeira',
      description: `Excluir permanentemente todos os ${items.length} itens da lixeira? Esta ação não pode ser desfeita.`,
      confirmLabel: 'Esvaziar Lixeira',
      destructive: true,
    });
    if (!confirmed) return;
    await emptyMutation.mutateAsync();
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="lg" height="content" align="top" testId="trash-modal">
      <ModalHeader
        icon={<Trash2 className="h-4 w-4" />}
        title="Lixeira"
        description="Itens excluídos recentemente disponíveis para restauração"
        onClose={onClose}
        actions={
          items.length > 0 ? (
            <Button
              size="xs"
              variant="destructive"
              disabled={isBusy}
              onClick={() => void handleEmptyTrash()}
              title="Esvaziar toda a lixeira"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Esvaziar Lixeira</span>
            </Button>
          ) : undefined
        }
      />

      <ModalBody padding="lg">
        <AnimatedHeight>
          {trashQuery.isLoading ? (
            <EmptyState size="sm" title="Carregando itens da lixeira..." />
          ) : items.length === 0 ? (
            <EmptyState
              size="sm"
              title="A lixeira está vazia."
              description="Mídias e arquivos excluídos aparecerão aqui."
            />
          ) : (
            <Surface divided className="flex flex-col">
              {items.map(item => (
                <TrashItemRow
                  key={item.id}
                  item={item}
                  isBusy={isBusy}
                  onRestore={entry => void restoreMutation.mutateAsync(entry.id)}
                  onDelete={entry => void handleDeletePermanently(entry)}
                />
              ))}
            </Surface>
          )}
        </AnimatedHeight>
      </ModalBody>
    </Modal>
  );
}
