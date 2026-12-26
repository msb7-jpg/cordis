/**
 * @module slices/pptx/ui/components/PptxDeckRow
 * @description Card visual de apresentação PPTX/PDF padronizado com a grade de mídias (miniatura do slide 1, badge e drag-and-drop).
 */

import { useSignal } from '@preact/signals-react';
import { Card } from '@ui/components/ui/card';
import { AlertTriangle, Loader2, Presentation } from '@ui/components/ui/icons';
import { Surface } from '@ui/components/ui/surface';
import type { PptxPresentation } from '../../contracts/pptx-contracts';

/** Propriedades do card visual de apresentação PPTX/PDF. */
interface PptxDeckRowProps {
  deck: PptxPresentation;
  isDeckSelected: boolean;
  isRerendering?: boolean;
  selectedIds: Set<string>;
  filteredDecks: PptxPresentation[];
  isMarqueeActive: boolean;
  onItemClick: (id: string, event: React.MouseEvent) => { handledAsMultiSelect: boolean };
  onSelectDeck?: (deck: PptxPresentation) => void;
  onDeleteDeck: (deckId: string) => void;
  onRerenderDeck?: (deckId: string) => void;
  onOpenContextMenu: (posX: number, posY: number, isBatch: boolean) => void;
}

function DeckCoverThumb({ deck, isRerendering }: { deck: PptxPresentation; isRerendering: boolean }) {
  const isLoaded = useSignal(false);
  const hasError = useSignal(false);
  const coverUrl = deck.slides[0]?.imageUrl;

  if (isRerendering) {
    return <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />;
  }

  if (coverUrl && !hasError.value) {
    return (
      <img
        src={coverUrl}
        alt={deck.title}
        loading="lazy"
        decoding="async"
        data-loaded={isLoaded.value ? 'true' : 'false'}
        onLoad={() => {
          isLoaded.value = true;
        }}
        onError={() => {
          hasError.value = true;
        }}
        className="h-full w-full object-cover opacity-0 transition-opacity duration-150 data-[loaded=true]:opacity-100"
      />
    );
  }

  return <Presentation className="h-5 w-5 text-muted-foreground" strokeWidth={1.5} />;
}

/**
 * Renderiza um card interativo com miniatura do primeiro slide, consistente com `MediaGridCard`.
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
  onOpenContextMenu,
}: PptxDeckRowProps) {
  const isTextFallback = deck.renderEngine === 'text_fallback';

  return (
    <Card
      role="group"
      data-selectable-id={deck.id}
      variant={isDeckSelected ? 'selected' : 'default'}
      padding="none"
      interactive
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
      onClick={event => {
        if (isMarqueeActive) return;
        const { handledAsMultiSelect } = onItemClick(deck.id, event);
        if (handledAsMultiSelect) return;
        onSelectDeck?.(deck);
      }}
      className="group relative flex flex-col overflow-hidden"
    >
      <Surface tone="canvas" overflow="hidden" className="relative flex h-20 w-full items-center justify-center">
        <DeckCoverThumb deck={deck} isRerendering={isRerendering} />

        <Surface
          tone="canvas-subtle"
          radius="md"
          padding="xs"
          gap="xs"
          className="pointer-events-none absolute top-1 left-1 z-10 flex items-center"
          aria-hidden="true"
        >
          <Presentation className="h-3 w-3 text-foreground" strokeWidth={1.75} />
          {isTextFallback && <AlertTriangle className="h-3 w-3 text-warning-foreground" strokeWidth={1.75} />}
        </Surface>

        <Surface
          tone="canvas-subtle"
          padding="px-xs"
          gap="xs"
          className="pointer-events-none absolute inset-x-0 bottom-0 z-10 flex h-6 items-center justify-between"
        >
          <span className="min-w-0 truncate text-caption font-medium text-foreground-strong">{deck.title}</span>
          <span className="shrink-0 text-2xs tabular-nums text-muted-foreground">{deck.slides.length}</span>
        </Surface>
      </Surface>
    </Card>
  );
}
