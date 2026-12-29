/**
 * @module slices/bible/ui/__tests__/bible-studio-actions.test
 * @description Testes unitários para navegação de versículos ao vivo (`handleStepVerse`) no `BibleStudioModal`.
 */

import { describe, expect, it, mock } from 'bun:test';
import type { BibleBookSummary, BibleLookupResponse } from '../../contracts/bible-contracts';
import { buildBibleStudioActions } from '../hooks/bible-studio-actions';

const SAMPLE_BOOK: BibleBookSummary = {
  number: 43,
  name: 'João',
  abbrev: 'Jo',
  testament: 'NT',
  chaptersCount: 21,
};

const SAMPLE_LOOKUP: BibleLookupResponse = {
  reference: 'João 2:1-3',
  book: 'João',
  chapter: 2,
  verseStart: 1,
  verseEnd: 3,
  version: 'ACF',
  verses: [
    {
      id: 'ACF_43_2_1',
      bibleId: 'ACF',
      bookNumber: 43,
      bookName: 'João',
      bookAbbrev: 'Jo',
      chapter: 2,
      verse: 1,
      text: 'Versículo 1',
    },
    {
      id: 'ACF_43_2_2',
      bibleId: 'ACF',
      bookNumber: 43,
      bookName: 'João',
      bookAbbrev: 'Jo',
      chapter: 2,
      verse: 2,
      text: 'Versículo 2',
    },
    {
      id: 'ACF_43_2_3',
      bibleId: 'ACF',
      bookNumber: 43,
      bookName: 'João',
      bookAbbrev: 'Jo',
      chapter: 2,
      verse: 3,
      text: 'Versículo 3',
    },
  ],
};

function createActions(overrides?: { selectedStart?: number; selectedEnd?: number; liveVerseNumber?: number | null }) {
  const selectSingleVerse = mock(() => undefined);
  const setOptimisticLiveVerse = mock(() => undefined);
  const openChapter = mock(async () => undefined);
  const onSelectWorkspaceLookup = mock(() => undefined);
  const onProjectLookup = mock(() => undefined);
  const selectedRange =
    overrides?.selectedStart !== undefined
      ? { start: overrides.selectedStart, end: overrides.selectedEnd ?? overrides.selectedStart }
      : null;

  const actions = buildBibleStudioActions({
    currentLookup: SAMPLE_LOOKUP,
    activeBook: SAMPLE_BOOK,
    activeChapter: 2,
    allBooks: [SAMPLE_BOOK],
    selectedRange,
    liveVerseNumber: overrides?.liveVerseNumber ?? null,
    totalVerses: SAMPLE_LOOKUP.verses.length,
    targetReferenceLabel: 'João 2:1',
    setSearchQuery: () => undefined,
    setPreferredBookNumber: () => undefined,
    setSelectedVersion: () => undefined,
    setDualVersion: () => undefined,
    selectSingleVerse,
    extendVerseRange: () => undefined,
    setOptimisticLiveVerse,
    openChapter,
    onSelectWorkspaceLookup,
    onProjectLookup,
    onChangeDualVersion: () => undefined,
    onAddReferenceToLiturgy: () => undefined,
  });

  return { actions, selectSingleVerse, setOptimisticLiveVerse, openChapter, onSelectWorkspaceLookup, onProjectLookup };
}

describe('buildBibleStudioActions.handleStepVerse', () => {
  it('avança a partir do versículo ao vivo e projeta imediatamente o próximo versículo', () => {
    const { actions, selectSingleVerse, setOptimisticLiveVerse, onSelectWorkspaceLookup, onProjectLookup } =
      createActions({
        liveVerseNumber: 2,
        selectedStart: 1,
      });

    actions.handleStepVerse(1);

    expect(setOptimisticLiveVerse).toHaveBeenCalledWith(3);
    expect(selectSingleVerse).toHaveBeenCalledWith(3);
    expect(onSelectWorkspaceLookup).toHaveBeenCalledWith(SAMPLE_LOOKUP, 2);
    expect(onProjectLookup).toHaveBeenCalledWith(SAMPLE_LOOKUP, 2);
  });

  it('retrocede a partir do versículo ao vivo e projeta imediatamente o versículo anterior', () => {
    const { actions, selectSingleVerse, onSelectWorkspaceLookup, onProjectLookup } = createActions({
      liveVerseNumber: 2,
      selectedStart: 3,
    });

    actions.handleStepVerse(-1);

    expect(selectSingleVerse).toHaveBeenCalledWith(1);
    expect(onSelectWorkspaceLookup).toHaveBeenCalledWith(SAMPLE_LOOKUP, 0);
    expect(onProjectLookup).toHaveBeenCalledWith(SAMPLE_LOOKUP, 0);
  });

  it('usa o versículo selecionado quando nenhum versículo do capítulo está ao vivo', () => {
    const { actions, selectSingleVerse, onProjectLookup } = createActions({
      liveVerseNumber: null,
      selectedStart: 1,
    });

    actions.handleStepVerse(1);

    expect(selectSingleVerse).toHaveBeenCalledWith(2);
    expect(onProjectLookup).toHaveBeenCalledWith(SAMPLE_LOOKUP, 1);
  });

  it('ao cruzar limite do capítulo abre o próximo/anterior projetando imediatamente', () => {
    const nextCase = createActions({ liveVerseNumber: 3 });
    nextCase.actions.handleStepVerse(1);
    expect(nextCase.openChapter).toHaveBeenCalledWith(43, 3, { focusVerse: 1, projectSelection: true });

    const prevCase = createActions({ liveVerseNumber: 1 });
    prevCase.actions.handleStepVerse(-1);
    expect(prevCase.openChapter).toHaveBeenCalledWith(43, 1, { focusVerse: 999, projectSelection: true });
  });

  it('não troca de capítulo automaticamente enquanto a tecla está sendo segurada (isRepeat=true)', () => {
    const nextCase = createActions({ liveVerseNumber: 3 });
    nextCase.actions.handleStepVerse(1, true);
    expect(nextCase.openChapter).not.toHaveBeenCalled();

    const prevCase = createActions({ liveVerseNumber: 1 });
    prevCase.actions.handleStepVerse(-1, true);
    expect(prevCase.openChapter).not.toHaveBeenCalled();
  });
});
