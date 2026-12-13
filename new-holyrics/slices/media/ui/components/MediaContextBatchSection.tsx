/**
 * @module slices/media/ui/components/MediaContextBatchSection
 * @description Seção de ações em lote (mover para pasta / excluir seleção) do menu de contexto de mídia.
 */

import { FolderInput, Trash2 } from 'lucide-react';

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
      <div className="px-3 py-1 text-[10px] font-mono uppercase tracking-wider text-zinc-500 border-b border-zinc-800/80">
        {selectedCount} itens selecionados
      </div>
      {onMoveBatch && (
        <div className="max-h-40 overflow-y-auto py-0.5 border-b border-zinc-800/80">
          <div className="px-3 py-1 text-[10px] text-zinc-400 flex items-center gap-1.5">
            <FolderInput className="h-3 w-3 text-sky-400" />
            <span>Mover {selectedCount} itens para...</span>
          </div>
          {currentFolder !== '' && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onMoveBatch('');
              }}
              className="flex w-full items-center gap-2 px-5 py-1 text-left text-zinc-200 hover:bg-zinc-900"
            >
              <span>Raiz</span>
            </button>
          )}
          {targetFolders.map(folder => (
            <button
              key={folder}
              type="button"
              onClick={() => {
                onClose();
                onMoveBatch(folder);
              }}
              className="flex w-full items-center gap-2 px-5 py-1 text-left text-zinc-200 hover:bg-zinc-900 truncate"
            >
              <span className="truncate">{folder}</span>
            </button>
          ))}
          {currentFolder === '' && targetFolders.length === 0 && (
            <div className="px-5 py-1 text-[10px] text-zinc-500 italic">Crie uma subpasta para mover</div>
          )}
        </div>
      )}
      {onDeleteBatch && (
        <button
          type="button"
          onClick={() => {
            onClose();
            onDeleteBatch();
          }}
          className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-rose-300 hover:bg-rose-500/10"
        >
          <Trash2 className="h-3.5 w-3.5 text-rose-400" strokeWidth={1.75} />
          <span>Excluir {selectedCount} itens</span>
        </button>
      )}
    </>
  );
}
