/**
 * @module slices/bible/ui/context/BibleStudioContext
 * @description Contexto compartilhado do estúdio bíblico para evitar prop drilling entre modal e painéis.
 */

import { createContext, useContext, type ReactNode } from 'react';
import type { BibleBookSummary, BibleLookupResponse, BibleSearchResult } from '../../contracts/bible-contracts';
import type { BibleBookDisplayMode, BibleTestamentFilter } from '../hooks/bible-studio-helpers';
import type { useVerseRangeSelection } from '../hooks/useVerseRangeSelection';

/** Estado de leitura e seleção compartilhado com os painéis do estúdio bíblico. */
interface BibleStudioReadingState {
  currentLookup: BibleLookupResponse | null;
  activeBook: BibleBookSummary | null;
  activeChapter: number | null;
  hasKeywordSearch: boolean;
  isLoadingChapter: boolean;
  isLoadingSuggest: boolean;
  suggestedVerses: BibleSearchResult[];
  targetReferenceLabel: string;
  feedbackMessage: string | null;
  range: ReturnType<typeof useVerseRangeSelection>;
  liveVerseNumber: number | null;
}

/** Estado de navegação dos livros bíblicos. */
interface BibleStudioNavigatorState {
  filteredBooks: BibleBookSummary[];
  testamentFilter: BibleTestamentFilter;
  bookDisplayMode: BibleBookDisplayMode;
  isLoadingBooks: boolean;
}

/** Ações expostas aos painéis filhos do estúdio bíblico. */
interface BibleStudioActions {
  openChapter: (bookNumber: number, chapter: number) => Promise<void>;
  handleStepChapter: (delta: -1 | 1) => void;
  handleStepVerse: (delta: -1 | 1, isRepeat?: boolean) => void;
  handleClickVerse: (verseNumber: number, shiftKey: boolean) => void;
  handleProjectVerse: (verseIndex: number) => void;
  handleProjectSelection: () => void;
  handleAddSelectionToLiturgy: () => void;
  handleAddReferenceToLiturgy: (reference: string) => void;
  handleSelectKeywordResult: (result: BibleSearchResult, projectImmediately: boolean) => void;
  clearSearch: () => void;
  setTestamentFilter: (next: BibleTestamentFilter) => void;
  setBookDisplayMode: (next: BibleBookDisplayMode) => void;
}

/** Contrato estreito compartilhado pelo contexto do estúdio bíblico. */
export interface BibleStudioContextValue {
  reading: BibleStudioReadingState;
  navigator: BibleStudioNavigatorState;
  actions: BibleStudioActions;
}

/** Propriedades do provedor de contexto do estúdio bíblico. */
interface BibleStudioProviderProps {
  value: BibleStudioContextValue;
  children: ReactNode;
}

const BibleStudioContext = createContext<BibleStudioContextValue | null>(null);

/**
 * Provedor do contexto do estúdio bíblico para evitar prop drilling entre modal e painéis.
 *
 * @param props - Propriedades contendo o valor do contexto e elementos filhos.
 * @returns Elemento JSX do provedor de contexto.
 */
export function BibleStudioProvider(props: BibleStudioProviderProps) {
  const { value, children } = props;
  return <BibleStudioContext.Provider value={value}>{children}</BibleStudioContext.Provider>;
}

/**
 * Hook de consumo do contexto do estúdio bíblico.
 *
 * @returns Valor compartilhado do contexto do estúdio bíblico.
 */
export function useBibleStudioContext(): BibleStudioContextValue {
  const ctx = useContext(BibleStudioContext);
  if (!ctx) {
    throw new Error('useBibleStudioContext must be used within a BibleStudioProvider');
  }
  return ctx;
}
