/**
 * @module slices/liturgy/ui/components/LiturgyRoteiroTab
 * @description Conteúdo da aba Roteiro com lista reordenável de itens litúrgicos e área de drop.
 */

import { Calendar } from 'lucide-react';
import type { LiturgyItem } from '../../contracts/liturgy-schema';
import { LiturgyItemCard } from './LiturgyItemCard';

const ROTEIRO_SKELETON_SLOTS = [0, 1, 2, 3, 4] as const;

/**
 * Propriedades da aba de ordem do culto (Roteiro).
 */
interface LiturgyRoteiroTabProps {
  items: LiturgyItem[];
  isLoading: boolean;
  draggedIndex: number | null;
  selectedLiturgyItemId?: string | null;
  isItemLive: (item: LiturgyItem) => boolean;
  onSelectItem?: (item: LiturgyItem) => void;
  onProjectItem?: (item: LiturgyItem) => void;
  onOpenContextMenu: (event: React.MouseEvent, item?: LiturgyItem | null) => void;
  onDragStart: (event: React.DragEvent, index: number) => void;
  onDragOver: (event: React.DragEvent, index?: number) => void;
  onDrop: (event: React.DragEvent, dropIndex?: number) => void;
  onOsFilesDrop: (files: FileList) => Promise<void>;
}

/**
 * Lista interativa de itens do roteiro de culto com suporte a Drag & Drop.
 *
 * @param props - Propriedades da aba Roteiro.
 * @returns Elemento JSX da aba de roteiro.
 */
export function LiturgyRoteiroTab({
  items,
  isLoading,
  draggedIndex,
  selectedLiturgyItemId,
  isItemLive,
  onSelectItem,
  onProjectItem,
  onOpenContextMenu,
  onDragStart,
  onDragOver,
  onDrop,
  onOsFilesDrop,
}: LiturgyRoteiroTabProps) {
  return (
    <div
      className="flex flex-1 min-h-0 flex-col overflow-y-auto"
      onDragOver={event => onDragOver(event)}
      onDrop={event => {
        if (event.dataTransfer.files && event.dataTransfer.files.length > 0) {
          event.preventDefault();
          void onOsFilesDrop(event.dataTransfer.files);
          return;
        }
        onDrop(event);
      }}
    >
      <div className="mb-2.5 flex items-center justify-between text-xs font-semibold text-zinc-300 shrink-0">
        <span className="text-[11px] uppercase tracking-wider text-zinc-400">Ordem do Culto ({items.length})</span>
      </div>

      <div className="flex flex-1 flex-col gap-1 text-xs">
        {isLoading ? (
          <div
            data-testid="liturgy-roteiro-skeleton"
            aria-busy="true"
            aria-label="Carregando roteiro"
            className="flex flex-col gap-1.5"
          >
            {ROTEIRO_SKELETON_SLOTS.map(slot => (
              <div
                key={slot}
                className="flex items-center gap-2 rounded-lg border border-zinc-800/60 bg-zinc-900/50 p-2.5"
              >
                <div className="h-4 w-4 animate-pulse rounded bg-zinc-800/80 shrink-0" />
                <div className="flex flex-1 flex-col gap-1">
                  <div className="h-3 w-3/4 animate-pulse rounded bg-zinc-800/80" />
                  <div className="h-2.5 w-1/3 animate-pulse rounded bg-zinc-800/70" />
                </div>
              </div>
            ))}
          </div>
        ) : items.length === 0 ? (
          <div
            onClick={event => onOpenContextMenu(event, null)}
            className="flex flex-1 flex-col items-center justify-center py-10 px-3 text-center text-xs text-zinc-400 border border-dashed border-zinc-800 rounded-lg cursor-pointer hover:border-zinc-700 transition"
          >
            <Calendar className="h-7 w-7 mb-2 text-zinc-500" />
            <p className="font-medium text-zinc-300">Roteiro vazio</p>
            <p className="text-[11px] text-zinc-500 mt-1">
              Arraste músicas, imagens, vídeos ou arquivos para cá, ou clique com o botão direito para adicionar
            </p>
          </div>
        ) : (
          items.map((item, index) => (
            <LiturgyItemCard
              key={item.id}
              item={item}
              index={index}
              isLive={isItemLive(item)}
              isSelected={selectedLiturgyItemId === item.id}
              isDragging={draggedIndex === index}
              onSelect={selected => onSelectItem?.(selected)}
              onProject={projected => onProjectItem?.(projected)}
              onContextMenu={onOpenContextMenu}
              onDragStart={onDragStart}
              onDragOver={onDragOver}
              onDrop={(event, dropIdx) => {
                event.stopPropagation();
                onDrop(event, dropIdx);
              }}
            />
          ))
        )}
      </div>
    </div>
  );
}
