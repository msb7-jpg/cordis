/**
 * @module slices/pptx/ui/components/PptxDeckRow
 * @description Card visual de apresentação PPTX/PDF padronizado com a grade de mídias (miniatura do slide 1, badge e drag-and-drop).
 */

import { FrozenIndicatorIcon } from '@ui/components/ui/frozen-indicator-icon';
import { isFrozenPptxDeck, useFrozenSnapshot } from '@slices/navigation/ui/store/frozen-snapshot-store';
import { Card } from '@ui/components/ui/card';
import { AlertTriangle, Check, GalleryVerticalEnd, Presentation } from '@ui/components/ui/icons';
import { Surface } from '@ui/components/ui/surface';
import { splitDisplayFileName } from '@ui/core/utils/drag-and-file-helpers';
import type { PptxPresentation } from '../../../contracts/pptx-contracts';
import type { PptxDeckRenderState, PptxSlideProgress } from '../../types/pptx-files-types';
import { PptxDeckCover } from './PptxDeckCover';

/** Propriedades do card visual de apresentação PPTX/PDF. */
interface PptxDeckRowProps {
  deck: PptxPresentation;
  isDeckSelected: boolean;
  renderState?: PptxDeckRenderState;
  slideProgress?: PptxSlideProgress;
  selectedIds: Set<string>;
  filteredDecks: PptxPresentation[];
  isMarqueeActive: boolean;
  onItemClick: (id: string, event: React.MouseEvent) => { handledAsMultiSelect: boolean };
  onSelectDeck?: (deck: PptxPresentation) => void;
  onProjectDeck?: (deck: PptxPresentation) => void;
  onOpenContextMenu: (posX: number, posY: number, isBatch: boolean) => void;
}

const FALLBACK_BADGE_TOOLTIP =
  'Renderizado apenas como texto. Instale o LibreOffice gratuito para ver miniaturas e slides com visual fiel.';

/**
 * Renderiza um card interativo com miniatura do primeiro slide, consistente com `MediaGridCard`.
 */
export function PptxDeckRow({
  deck,
  isDeckSelected,
  renderState = 'idle',
  slideProgress,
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
        <PptxDeckCover
          key={deck.slides[0]?.imageUrl ?? 'none'}
          deck={deck}
          renderState={renderState}
          slideProgress={slideProgress}
        />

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
            <GalleryVerticalEnd className="h-2.5 w-2.5 shrink-0" aria-hidden="true" />
            <span>{slidesCount}</span>
          </span>
        </Surface>
      </Surface>
    </Card>
  );
}
