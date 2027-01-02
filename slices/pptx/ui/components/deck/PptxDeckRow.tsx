/**
 * @module slices/pptx/ui/components/PptxDeckRow
 * @description Card visual de apresentação PPTX/PDF padronizado com a grade de mídias (miniatura do slide 1, badge e drag-and-drop).
 */

import { useSignal } from '@preact/signals-react';
import { FrozenIndicatorIcon } from '@slices/navigation/ui/components/live-strip/FrozenIndicatorIcon';
import { isFrozenPptxDeck, useFrozenSnapshot } from '@slices/navigation/ui/store/frozen-snapshot-store';
import { Card } from '@ui/components/ui/card';
import { AlertTriangle, Check, GalleryVerticalEnd, Loader2, Presentation } from '@ui/components/ui/icons';
import { Surface } from '@ui/components/ui/surface';
import { splitDisplayFileName } from '@slices/media/ui/utils/media-grid-card-helpers';
import type { PptxPresentation } from '../../../contracts/pptx-contracts';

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
  onProjectDeck?: (deck: PptxPresentation) => void;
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
        draggable={false}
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

  return <Presentation className="h-5 w-5 text-muted-foreground" />;
}

const FALLBACK_BADGE_TOOLTIP =
  'Renderizado apenas como texto. Instale o LibreOffice gratuito para ver miniaturas e slides com visual fiel.';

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
  onProjectDeck,
  onOpenContextMenu,
}: PptxDeckRowProps) {
  const isTextFallback = deck.renderEngine === 'text_fallback';
  const frozenSnapshot = useFrozenSnapshot();
  const isFrozenDeck = isFrozenPptxDeck(frozenSnapshot, deck.id);
  const { stem, extension } = splitDisplayFileName(deck.title, deck.filename, deck.format.toLowerCase());
  const slidesCount = deck.slides.length;
  const slidesTooltip = `${slidesCount} ${slidesCount === 1 ? 'slide' : 'slides'}`;

  return (
    <Card
      role="group"
      data-selectable-id={deck.id}
      data-selected={isDeckSelected ? 'true' : undefined}
      variant={isDeckSelected ? 'selected' : 'default'}
      ring={isDeckSelected ? 'accent' : 'none'}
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
      onDoubleClick={() => {
        if (isMarqueeActive) return;
        onProjectDeck?.(deck);
      }}
      className="group relative flex flex-col overflow-hidden"
    >
      <Surface tone="canvas" overflow="hidden" className="relative flex h-20 w-full items-center justify-center">
        <DeckCoverThumb key={deck.slides[0]?.imageUrl ?? 'none'} deck={deck} isRerendering={isRerendering} />

        <Surface
          tone="canvas-subtle"
          radius="md"
          padding="xs"
          gap="xs"
          className="absolute top-1 left-1 z-10 flex items-center"
        >
          <Presentation className="h-3 w-3 text-foreground" aria-hidden="true" />
          {isTextFallback && (
            <span
              title={FALLBACK_BADGE_TOOLTIP}
              aria-label={FALLBACK_BADGE_TOOLTIP}
              data-testid="pptx-fallback-badge"
              className="inline-flex cursor-help items-center"
            >
              <AlertTriangle className="h-3 w-3 text-warning-foreground" aria-hidden="true" />
            </span>
          )}
        </Surface>

        {(isFrozenDeck || isDeckSelected) && (
          <div className="pointer-events-none absolute top-1 right-1 z-10 flex items-center gap-1">
            {isFrozenDeck && (
              <Surface tone="canvas-subtle" radius="md" padding="xs" className="flex items-center justify-center">
                <FrozenIndicatorIcon className="h-3 w-3" />
              </Surface>
            )}
            {isDeckSelected && (
              <Surface
                tone="accent-solid"
                radius="full"
                padding="2xs"
                data-testid="pptx-deck-selected-badge"
                aria-hidden="true"
                className="flex items-center justify-center"
              >
                <Check className="h-2.5 w-2.5" />
              </Surface>
            )}
          </div>
        )}

        <Surface
          tone="glass-card"
          padding="px-xs"
          gap="xs"
          className="absolute inset-x-0 bottom-0 z-10 flex h-6 items-center justify-between"
        >
          <span className="flex min-w-0 items-baseline">
            <span className="min-w-0 truncate text-caption font-medium leading-none text-foreground-strong">
              {stem}
            </span>
            {extension && (
              <span className="shrink-0 text-2xs font-medium leading-none text-muted-foreground">{extension}</span>
            )}
          </span>
          <span
            title={slidesTooltip}
            aria-label={slidesTooltip}
            className="inline-flex shrink-0 items-center gap-0.5 text-2xs font-medium leading-none tabular-nums text-muted-foreground"
          >
            <GalleryVerticalEnd className="h-2.5 w-2.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
            <span>{slidesCount}</span>
          </span>
        </Surface>
      </Surface>
    </Card>
  );
}
