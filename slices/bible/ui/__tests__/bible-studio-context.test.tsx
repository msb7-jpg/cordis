/**
 * @module slices/bible/ui/__tests__/bible-studio-context.test
 * @description Testes unitários do contexto scoped `BibleStudioContext` em `happy-dom`.
 */

import { describe, expect, it } from 'bun:test';
import { renderInHappyDom } from '@ui/core/testing/happy-dom-harness';
import {
  BibleStudioProvider,
  useBibleStudioContext,
  type BibleStudioContextValue,
} from '../context/BibleStudioContext';

function ConsumerTest() {
  const { reading } = useBibleStudioContext();
  return <div data-testid="live-verse">{reading.liveVerseNumber}</div>;
}

describe('BibleStudioContext', () => {
  it('fornece o contexto corretamente para componentes filhos', async () => {
    const noop = () => undefined;
    const mockValue: BibleStudioContextValue = {
      reading: {
        currentLookup: null,
        activeBook: null,
        activeChapter: 1,
        hasKeywordSearch: false,
        isLoadingChapter: false,
        isLoadingSuggest: false,
        suggestedVerses: [],
        targetReferenceLabel: '',
        feedbackMessage: null,
        range: {
          anchorVerse: null,
          endVerse: null,
          selectedRange: null,
          selectedCount: 0,
          isVerseInRange: () => false,
          selectSingle: noop,
          extendTo: noop,
          setRange: noop,
          clearRange: noop,
        },
        liveVerseNumber: 42,
      },
      navigator: {
        filteredBooks: [],
        testamentFilter: 'ALL',
        bookDisplayMode: 'ABBREV',
        isLoadingBooks: false,
      },
      actions: {
        openChapter: async () => undefined,
        handleStepChapter: noop,
        handleStepVerse: noop,
        handleClickVerse: noop,
        handleProjectVerse: noop,
        handleProjectSelection: noop,
        handleAddSelectionToLiturgy: noop,
        handleAddReferenceToLiturgy: noop,
        handleSelectKeywordResult: noop,
        clearSearch: noop,
        setTestamentFilter: noop,
        setBookDisplayMode: noop,
      },
    };

    await renderInHappyDom(
      <BibleStudioProvider value={mockValue}>
        <ConsumerTest />
      </BibleStudioProvider>,
      ({ container }) => {
        const badge = container.querySelector('[data-testid="live-verse"]');
        expect(badge?.textContent).toBe('42');
      },
    );
  });

  it('lança erro quando useBibleStudioContext é consumido fora do BibleStudioProvider', async () => {
    await expect(renderInHappyDom(<ConsumerTest />, () => undefined)).rejects.toThrow(
      'useBibleStudioContext must be used within a BibleStudioProvider',
    );
  });
});
