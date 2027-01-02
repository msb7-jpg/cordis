/**
 * @module slices/pptx/ui/__tests__/pptx-deck-row.test
 * @description Testes interativos de comportamento observável para `PptxDeckRow` (clique simples vs duplo clique).
 */

import { describe, expect, it, mock } from 'bun:test';
import { renderInHappyDom } from '@ui/core/testing/happy-dom-harness';
import type { PptxPresentation } from '../../contracts/pptx-contracts';
import { PptxDeckRow } from '../components/deck/PptxDeckRow';

const mockDeck: PptxPresentation = {
  id: 'deck-natal',
  title: 'PPT 13.12',
  filename: 'PPT 13.12.pptx',
  format: 'PPTX',
  folder: '',
  createdAt: 1_700_000_000_000,
  slides: [
    { index: 0, title: 'Capa', textLines: ['A Grande História do Natal'] },
    { index: 1, title: 'Slide 2', textLines: ['Deus se aproximou de nós'] },
  ],
};

describe('PptxDeckRow', () => {
  it('dispara onSelectDeck no clique simples e onProjectDeck no duplo clique', async () => {
    const onSelect = mock((_deck: PptxPresentation) => undefined);
    const onProject = mock((_deck: PptxPresentation) => undefined);

    await renderInHappyDom(
      <PptxDeckRow
        deck={mockDeck}
        isDeckSelected={false}
        selectedIds={new Set()}
        filteredDecks={[mockDeck]}
        isMarqueeActive={false}
        onItemClick={() => ({ handledAsMultiSelect: false })}
        onSelectDeck={onSelect}
        onProjectDeck={onProject}
        onOpenContextMenu={() => undefined}
      />,
      ({ container, click, doubleClick }) => {
        const card = container.querySelector('[data-selectable-id="deck-natal"]');
        expect(card).not.toBeNull();

        click(card!);
        expect(onSelect).toHaveBeenCalledTimes(1);
        expect(onSelect).toHaveBeenCalledWith(mockDeck);

        doubleClick(card!);
        expect(onProject).toHaveBeenCalledTimes(1);
        expect(onProject).toHaveBeenCalledWith(mockDeck);
      },
    );
  });

  it('ignora duplo clique enquanto a seleção por marquee está ativa', async () => {
    const onProject = mock((_deck: PptxPresentation) => undefined);

    await renderInHappyDom(
      <PptxDeckRow
        deck={mockDeck}
        isDeckSelected={false}
        selectedIds={new Set()}
        filteredDecks={[mockDeck]}
        isMarqueeActive={true}
        onItemClick={() => ({ handledAsMultiSelect: false })}
        onProjectDeck={onProject}
        onOpenContextMenu={() => undefined}
      />,
      ({ container, doubleClick }) => {
        const card = container.querySelector('[data-selectable-id="deck-natal"]');
        expect(card).not.toBeNull();

        doubleClick(card!);
        expect(onProject).toHaveBeenCalledTimes(0);
      },
    );
  });

  it('exibe badge de checkmark e data-selected quando o deck está selecionado', async () => {
    await renderInHappyDom(
      <PptxDeckRow
        deck={mockDeck}
        isDeckSelected={true}
        selectedIds={new Set(['deck-natal'])}
        filteredDecks={[mockDeck]}
        isMarqueeActive={false}
        onItemClick={() => ({ handledAsMultiSelect: false })}
        onOpenContextMenu={() => undefined}
      />,
      ({ container }) => {
        const card = container.querySelector('[data-selectable-id="deck-natal"]');
        expect(card?.getAttribute('data-selected')).toBe('true');
        expect(container.querySelector('[data-testid="pptx-deck-selected-badge"]')).not.toBeNull();
      },
    );
  });

  it('exibe overlay shimmer de renderização sem contador numérico quando renderState é rendering', async () => {
    await renderInHappyDom(
      <PptxDeckRow
        deck={mockDeck}
        isDeckSelected={false}
        renderState="rendering"
        slideProgress={{ current: 4, total: 12 }}
        selectedIds={new Set()}
        filteredDecks={[mockDeck]}
        isMarqueeActive={false}
        onItemClick={() => ({ handledAsMultiSelect: false })}
        onOpenContextMenu={() => undefined}
      />,
      ({ container }) => {
        const badge = container.querySelector('[data-testid="pptx-deck-rendering-badge"]');
        expect(badge).not.toBeNull();
        expect(badge?.className).toContain('animate-pulse');
        expect(badge?.textContent).not.toContain('4/12');
      },
    );
  });

  it('exibe badge "Na fila" quando renderState é queued', async () => {
    await renderInHappyDom(
      <PptxDeckRow
        deck={mockDeck}
        isDeckSelected={false}
        renderState="queued"
        selectedIds={new Set()}
        filteredDecks={[mockDeck]}
        isMarqueeActive={false}
        onItemClick={() => ({ handledAsMultiSelect: false })}
        onOpenContextMenu={() => undefined}
      />,
      ({ container }) => {
        const badge = container.querySelector('[data-testid="pptx-deck-queued-badge"]');
        expect(badge).not.toBeNull();
        expect(badge?.textContent).toContain('Na fila');
      },
    );
  });
});
