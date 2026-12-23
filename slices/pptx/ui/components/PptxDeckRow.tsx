/**
 * @module slices/pptx/ui/components/PptxDeckRow
 * @description Item individual de apresentação PPTX/PDF na lista com drag-and-drop e menu de contexto.
 */

import { AlertTriangle, RefreshCw, Trash2 } from '@ui/components/ui/icons';
import { Button } from '@ui/components/ui/button';
import { ListItem } from '@ui/components/ui/list-item';
import type { PptxPresentation } from '../../contracts/pptx-contracts';

/** Propriedades da linha de apresentação PPTX/PDF. */
interface PptxDeckRowProps {
  deck: PptxPresentation;
  isDeckSelected: boolean;
  isRerendering?: boolean;
  selectedIds: Set<string>;
  filteredDecks: PptxPresentation[];
  isMarqueeActive: boolean;
  onItemClick: (id: string, event: React.MouseEvent) => { handledAsMultiSelect: boolean };
  onSelectDeck?: (deck: PptxPresentation) => void;
  onAddToLiturgy?: (deck: PptxPresentation) => void;
  onDeleteDeck: (deckId: string) => void;
  onRerenderDeck?: (deckId: string) => void;
  onOpenContextMenu: (posX: number, posY: number, isBatch: boolean) => void;
}

/**
 * Renderiza uma linha clicável e arrastável para uma apresentação PPTX ou PDF.
 */
export function PptxDeckRow({
  deck,
  isDeckSelected,
  isRerendering = false,
  selectedIds,
  filteredDecks,
  isMarqueeActive,
  onItemClick,
  onSelectDeck,
  onAddToLiturgy,
  onDeleteDeck,
  onRerenderDeck,
  onOpenContextMenu,
}: PptxDeckRowProps) {
  const isTextFallback = deck.renderEngine === 'text_fallback';

  return (
    <ListItem
      data-selectable-id={deck.id}
      variant="bordered"
      size="md"
      active={isDeckSelected}
      draggable
      onDragStart={event => {
        const dragDecks =
          isDeckSelected && selectedIds.size > 1 ? filteredDecks.filter(entry => selectedIds.has(entry.id)) : [deck];
        event.dataTransfer.effectAllowed = 'copyMove';
        event.dataTransfer.setData(
          'application/cordis-items',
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
          'application/cordis-item',
          JSON.stringify({
            type: 'PPTX',
            title: deck.title,
            fileSrc: deck.id,
            slidesCount: deck.slides.length,
          }),
        );
        event.dataTransfer.setData(
          'application/cordis-move-ids',
          JSON.stringify({
            kind: 'PPTX',
            ids: dragDecks.map(entry => entry.id),
          }),
        );
      }}
      onContextMenu={event => {
        event.preventDefault();
        event.stopPropagation();
        onOpenContextMenu(event.clientX, event.clientY, isDeckSelected && selectedIds.size > 1);
      }}
      onSelect={event => {
        if (isMarqueeActive) return;
        const { handledAsMultiSelect } = onItemClick(deck.id, event);
        if (handledAsMultiSelect) return;
        onSelectDeck?.(deck);
      }}
      trailing={
        <>
          {isTextFallback && onRerenderDeck && (
            <Button
              variant="warning"
              size="icon-xs"
              disabled={isRerendering}
              onClick={() => onRerenderDeck(deck.id)}
              title="Tentar re-renderizar slides com fidelidade visual"
              aria-label="Re-renderizar apresentação"
            >
              <RefreshCw className={isRerendering ? 'h-3.5 w-3.5 animate-spin' : 'h-3.5 w-3.5'} />
            </Button>
          )}
          <Button variant="subtle" size="xs" onClick={() => onAddToLiturgy?.(deck)} title="Adicionar ao Roteiro">
            + Roteiro
          </Button>
          <Button
            variant="ghost"
            size="icon-xs"
            onClick={() => onDeleteDeck(deck.id)}
            aria-label={`Excluir ${deck.title}`}
            title="Excluir apresentação"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </Button>
        </>
      }
    >
      <div className="min-w-0 pr-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <p className="truncate text-xs font-medium text-foreground">{deck.title}</p>
          {isTextFallback && (
            <span
              title={deck.renderWarning || 'Renderizado em modo texto fallback sem motor gráfico'}
              aria-label="Modo texto sem renderização visual"
              className="shrink-0 text-warning-foreground"
            >
              <AlertTriangle className="h-3.5 w-3.5" strokeWidth={1.75} />
            </span>
          )}
        </div>
        <p className="text-caption text-muted-foreground">
          {deck.slides.length} slides • {deck.format}
        </p>
      </div>
    </ListItem>
  );
}
