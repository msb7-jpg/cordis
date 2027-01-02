/**
 * @module slices/liturgy/ui/components/LiturgyRoteiroTab
 * @description Conteúdo da aba Roteiro com reordenação em tempo real (`ReorderList`) e drop externo de itens/arquivos.
 */

import { useSignal } from '@preact/signals-react';
import { Calendar } from '@ui/components/ui/icons';
import { Card } from '@ui/components/ui/card';
import { EmptyState } from '@ui/components/ui/empty-state';
import { Label } from '@ui/components/ui/label';
import { isInternalCordisDrag } from '@slices/media/ui/utils/media-grid-card-helpers';
import { MarqueeSelectionBox } from '@ui/components/ui/marquee-selection-box';
import { ReorderList, ReorderListItem } from '@ui/components/ui/motion/reorder-list';
import { ScrollArea } from '@ui/components/ui/scroll-area';
import { Skeleton } from '@ui/components/ui/skeleton';
import { Surface } from '@ui/components/ui/surface';
import type { LiturgyItem } from '../../../contracts/liturgy-schema';
import { useLiturgyMarquee } from '../../hooks/useLiturgyMarquee';
import { LiturgyItemCard } from './LiturgyItemCard';

const ROTEIRO_SKELETON_SLOTS = [0, 1, 2, 3, 4] as const;

/** Callbacks de Drag & Drop agrupados para a lista do roteiro litúrgico. */
interface LiturgyRoteiroDragHandlers {
  onDragStart: (event: React.DragEvent, index: number) => void;
  onDragOver: (event: React.DragEvent, index?: number) => void;
  onDragEnd?: () => void;
  onDrop: (event: React.DragEvent, dropIndex?: number) => void;
  onOsFilesDrop: (files: FileList) => Promise<void>;
  onReorderItems?: (orderedIds: string[], onError?: () => void) => void;
}

/**
 * Propriedades da aba de ordem do culto (Roteiro).
 */
interface LiturgyRoteiroTabProps {
  items: LiturgyItem[];
  isLoading: boolean;
  draggedIndex: number | null;
  dropTargetIndex?: number | null;
  selectedLiturgyItemId?: string | null;
  isItemLive: (item: LiturgyItem) => boolean;
  onSelectItem?: (item: LiturgyItem) => void;
  onProjectItem?: (item: LiturgyItem) => void;
  onRemoveItem?: (itemId: string) => void;
  onOpenContextMenu: (event: React.MouseEvent, item?: LiturgyItem | null) => void;
  drag: LiturgyRoteiroDragHandlers;
}

function sameOrder(first: readonly LiturgyItem[], second: readonly LiturgyItem[]): boolean {
  return first.length === second.length && first.every((entry, idx) => entry.id === second[idx]?.id);
}

function haveSameItemIds(first: readonly LiturgyItem[], second: readonly LiturgyItem[]): boolean {
  if (first.length !== second.length) return false;
  const ids = new Set(first.map(item => item.id));
  return second.every(item => ids.has(item.id));
}

/**
 * Lista interativa de itens do roteiro com reordenação fluida em tempo real e drop externo HTML5.
 */
export function LiturgyRoteiroTab({
  items,
  isLoading,
  draggedIndex,
  dropTargetIndex = null,
  selectedLiturgyItemId,
  isItemLive,
  onSelectItem,
  onProjectItem,
  onRemoveItem,
  onOpenContextMenu,
  drag,
}: LiturgyRoteiroTabProps) {
  const previewItems = useSignal<LiturgyItem[] | null>(null);
  const marquee = useLiturgyMarquee(items, onRemoveItem);

  if (previewItems.value && (sameOrder(previewItems.value, items) || !haveSameItemIds(previewItems.value, items))) {
    previewItems.value = null;
  }

  const displayItems = previewItems.value ?? items;

  const commitReorder = () => {
    const pending = previewItems.value;
    if (!pending) return;
    if (!sameOrder(pending, items)) {
      drag.onReorderItems?.(
        pending.map(entry => entry.id),
        () => {
          previewItems.value = null;
        },
      );
    } else {
      previewItems.value = null;
    }
  };

  return (
    <ScrollArea
      viewportRef={marquee.containerRef}
      onPointerDown={marquee.handlePointerDown}
      className="relative flex flex-1 min-h-0 flex-col"
      onDragOver={event => drag.onDragOver(event)}
      onDrop={event => {
        if (!isInternalCordisDrag(event.dataTransfer) && event.dataTransfer.files?.length > 0) {
          event.preventDefault();
          void drag.onOsFilesDrop(event.dataTransfer.files);
          return;
        }
        drag.onDrop(event);
      }}
    >
      <div className="relative flex min-h-full flex-col">
        <div className="mb-2.5 flex items-center justify-between shrink-0 pr-2">
          <Label size="caption" tone="muted" uppercase>
            Ordem do Culto ({items.length})
          </Label>
        </div>

        <div className="flex flex-1 flex-col gap-1 pr-2 text-xs">
          {isLoading ? (
            <div
              data-testid="liturgy-roteiro-skeleton"
              aria-busy="true"
              aria-label="Carregando roteiro"
              className="flex flex-col gap-1.5"
            >
              {ROTEIRO_SKELETON_SLOTS.map(slot => (
                <Card key={slot} variant="default" padding="sm" gap="sm" className="flex items-center">
                  <Skeleton className="h-4 w-4 shrink-0" />
                  <div className="flex flex-1 flex-col gap-1">
                    <Skeleton className="h-3 w-3/4" />
                    <Skeleton className="h-2.5 w-1/3" />
                  </div>
                </Card>
              ))}
            </div>
          ) : items.length === 0 ? (
            <EmptyState
              variant="dashed"
              onClick={event => onOpenContextMenu(event, null)}
              icon={<Calendar className="h-7 w-7 text-subtle-foreground" />}
              title="Roteiro vazio"
              description="Arraste músicas, imagens, vídeos ou arquivos para cá, ou clique para adicionar"
              className="flex-1"
            />
          ) : (
            <>
              <ReorderList
                values={displayItems}
                gap="sm"
                onReorder={nextItems => {
                  previewItems.value = nextItems;
                }}
              >
                {displayItems.map((item, index) => (
                  <ReorderListItem key={item.id} value={item} onDragEnd={commitReorder}>
                    <LiturgyItemCard
                      item={item}
                      index={index}
                      isLive={isItemLive(item)}
                      isSelected={selectedLiturgyItemId === item.id || marquee.isSelected(item.id)}
                      isDragging={draggedIndex === index}
                      isDropTarget={dropTargetIndex === index && draggedIndex !== index}
                      onSelect={selected => onSelectItem?.(selected)}
                      onProject={projected => onProjectItem?.(projected)}
                      onContextMenu={onOpenContextMenu}
                      drag={{
                        onDragStart: drag.onDragStart,
                        onDragOver: (event, hoverIdx) => {
                          event.stopPropagation();
                          drag.onDragOver(event, hoverIdx);
                        },
                        onDragEnd: drag.onDragEnd,
                        onDrop: (event, dropIdx) => {
                          event.stopPropagation();
                          drag.onDrop(event, dropIdx);
                        },
                      }}
                    />
                  </ReorderListItem>
                ))}
              </ReorderList>
              {dropTargetIndex === items.length && (
                <Surface
                  tone="accent-solid"
                  radius="full"
                  aria-hidden="true"
                  data-testid="liturgy-drop-indicator-end"
                  className="h-0.5"
                />
              )}
            </>
          )}
        </div>
        <MarqueeSelectionBox rect={marquee.marqueeRect} />
      </div>
    </ScrollArea>
  );
}
