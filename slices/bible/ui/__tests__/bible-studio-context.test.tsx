/**
 * @module slices/bible/ui/__tests__/bible-studio-context.test
 * @description Testes unitários do contexto scoped `BibleStudioContext`.
 */

import { describe, expect, it } from 'bun:test';
import { renderToString } from 'react-dom/server';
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
  it('fornece o contexto corretamente para componentes filhos', () => {
    const noop = () => {};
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
        openChapter: async () => {},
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

    const html = renderToString(
      <BibleStudioProvider value={mockValue}>
        <ConsumerTest />
      </BibleStudioProvider>,
    );

    expect(html).toContain('data-testid="live-verse"');
    expect(html).toContain('42');
  });

  it('lança erro quando useBibleStudioContext é consumido fora do BibleStudioProvider', () => {
    expect(() => {
      renderToString(<ConsumerTest />);
    }).toThrow('useBibleStudioContext must be used within a BibleStudioProvider');
  });
});
