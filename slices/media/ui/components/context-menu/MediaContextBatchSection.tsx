/**
 * @module slices/media/ui/components/MediaContextBatchSection
 * @description Seção de ações em lote (mover para pasta / excluir seleção) do menu de contexto de mídia.
 */

import { FolderInput, Trash2 } from '@ui/components/ui/icons';
import { ContextMenuItem, ContextMenuLabel, ContextMenuSeparator } from '@ui/components/ui/context-menu';

/** Propriedades da seção de ações em lote do menu de contexto. */
interface MediaContextBatchSectionProps {
  selectedCount: number;
  currentFolder: string;
  targetFolders: string[];
  onClose: () => void;
  onMoveBatch?: (targetFolder: string) => void;
  onDeleteBatch?: () => void;
}

/**
 * Renderiza ações de movimentação e exclusão em lote para múltiplos itens selecionados.
 */
export function MediaContextBatchSection({
  selectedCount,
  currentFolder,
  targetFolders,
  onClose,
  onMoveBatch,
  onDeleteBatch,
}: MediaContextBatchSectionProps) {
  return (
    <>
      <ContextMenuLabel>{selectedCount} itens selecionados</ContextMenuLabel>
      <ContextMenuSeparator />
      {onMoveBatch && (
        <div className="max-h-40 overflow-y-auto py-0.5">
          <div className="flex items-center gap-1.5 px-3 py-1 text-2xs text-muted-foreground">
            <FolderInput className="h-3 w-3 text-muted-foreground" />
            <span>Mover {selectedCount} itens para...</span>
          </div>
          {currentFolder !== '' && (
            <ContextMenuItem
              onClick={() => {
                onClose();
                onMoveBatch('');
              }}
            >
              Pasta principal
            </ContextMenuItem>
          )}
          {targetFolders.map(folder => (
            <ContextMenuItem
              key={folder}
              onClick={() => {
                onClose();
                onMoveBatch(folder);
              }}
            >
              {folder}
            </ContextMenuItem>
          ))}
          {currentFolder === '' && targetFolders.length === 0 && (
            <div className="px-5 py-1 text-2xs italic text-subtle-foreground">Crie uma subpasta para mover</div>
          )}
          <ContextMenuSeparator />
        </div>
      )}
      {onDeleteBatch && (
        <ContextMenuItem
          destructive
          icon={<Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />}
          onClick={() => {
            onClose();
            onDeleteBatch();
          }}
        >
          Excluir {selectedCount} itens
        </ContextMenuItem>
      )}
    </>
  );
}
