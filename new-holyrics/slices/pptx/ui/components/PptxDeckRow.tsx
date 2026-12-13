/**
 * @module slices/pptx/ui/components/PptxDeckRow
 * @description Item individual de apresentação PPTX/PDF na lista com drag-and-drop e menu de contexto.
 */

import { Trash2 } from 'lucide-react';
import type { PptxPresentation } from '../../contracts/pptx-contracts';

/** Propriedades da linha de apresentação PPTX/PDF. */
interface PptxDeckRowProps {
  deck: PptxPresentation;
  isDeckSelected: boolean;
  selectedIds: Set<string>;
  filteredDecks: PptxPresentation[];
  isMarqueeActive: boolean;
  onItemClick: (id: string, event: React.MouseEvent) => { handledAsMultiSelect: boolean };
  onSelectDeck?: (deck: PptxPresentation) => void;
  onAddToLiturgy?: (deck: PptxPresentation) => void;
  onDeleteDeck: (deckId: string) => void;
  onOpenContextMenu: (posX: number, posY: number, isBatch: boolean) => void;
}

/**
 * Renderiza uma linha clicável e arrastável para uma apresentação PPTX ou PDF.
 */
export function PptxDeckRow({
  deck,
  isDeckSelected,
  selectedIds,
  filteredDecks,
  isMarqueeActive,
  onItemClick,
  onSelectDeck,
  onAddToLiturgy,
  onDeleteDeck,
  onOpenContextMenu,
}: PptxDeckRowProps) {
  return (
    <div
      data-selectable-id={deck.id}
      draggable
      onDragStart={event => {
        const dragDecks =
          isDeckSelected && selectedIds.size > 1 ? filteredDecks.filter(entry => selectedIds.has(entry.id)) : [deck];
        event.dataTransfer.effectAllowed = 'copyMove';
        event.dataTransfer.setData(
          'application/lumen-items',
          JSON.stringify(
            dragDecks.map(entry => ({
              type: 'PPTX',
              title: entry.title,
              fileSrc: entry.id,
              slidesCount: entry.slides.length,
            })),
          ),
        );
        event.dataTransfer.setData(
          'application/lumen-item',
          JSON.stringify({
            type: 'PPTX',
            title: deck.title,
            fileSrc: deck.id,
            slidesCount: deck.slides.length,
          }),
        );
        event.dataTransfer.setData(
          'application/lumen-move-ids',
          JSON.stringify({
            kind: 'PPTX',
            ids: dragDecks.map(entry => entry.id),
          }),
        );
      }}
      onClick={event => {
        if (isMarqueeActive) return;
        const { handledAsMultiSelect } = onItemClick(deck.id, event);
        if (handledAsMultiSelect) return;
        onSelectDeck?.(deck);
      }}
      onContextMenu={event => {
        event.preventDefault();
        event.stopPropagation();
        onOpenContextMenu(event.clientX, event.clientY, isDeckSelected && selectedIds.size > 1);
      }}
      className={`group flex items-center justify-between rounded-md border p-2.5 cursor-pointer transition ${
        isDeckSelected
          ? 'border-sky-400/80 ring-2 ring-sky-400/70 bg-sky-950/25'
          : 'bg-zinc-900/60 hover:bg-zinc-900 border-zinc-800/80'
      }`}
    >
      <div className="min-w-0 pr-2">
        <p className="text-xs font-medium text-zinc-100 truncate">{deck.title}</p>
        <p className="text-[11px] text-zinc-400">
          {deck.slides.length} slides • {deck.format}
        </p>
      </div>
      <div className="flex items-center gap-1 shrink-0">
        <button
          type="button"
          onClick={event => {
            event.stopPropagation();
            onAddToLiturgy?.(deck);
          }}
          title="Adicionar ao Roteiro"
          className="rounded-md bg-zinc-800/80 hover:bg-zinc-800 border border-zinc-700/60 px-2 py-0.5 text-[11px] font-medium text-zinc-200 transition"
        >
          + Roteiro
        </button>
        <button
          type="button"
          onClick={event => {
            event.stopPropagation();
            onDeleteDeck(deck.id);
          }}
          title="Excluir apresentação"
          className="rounded p-1 text-zinc-500 hover:text-red-400 transition"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
