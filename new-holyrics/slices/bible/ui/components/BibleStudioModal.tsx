/**
 * @module slices/bible/ui/components/BibleStudioModal
 * @description Diálogo amplo e padronizado (Slate Pro Studio) para busca inteligente, navegação 3 cliques, Busca Rápida e seleção X–Y da Bíblia Sagrada.
 */

import type { KeyboardEvent } from 'react';
import type { ScreenState } from '@lumen/core';
import { useSignal } from '@preact/signals-react';
import { Button } from '@ui/components/ui/button';
import { Modal, ModalBody, ModalHeader } from '@ui/components/ui/modal';
import { Select } from '@ui/components/ui/select';
import { Surface } from '@ui/components/ui/surface';
import { BookOpen, Download } from '@ui/components/ui/icons';
import type { BibleLookupResponse } from '../../contracts/bible-contracts';
import { resolveLiveVerseNumber } from '../hooks/bible-studio-helpers';
import { useBibleStudioController } from '../hooks/useBibleStudioController';
import { BibleFastLookupOverlay } from './BibleFastLookupOverlay';
import { BibleStudioFooter } from './BibleStudioFooter';
import { BibleStudioReadingPane } from './BibleStudioReadingPane';
import { BibleStudioSearchBar } from './BibleStudioSearchBar';
import { BibleThreeClickNavigator } from './BibleThreeClickNavigator';

/**
 * Propriedades do diálogo dedicado `BibleStudioModal` (aberto via `F7` ou botão `Bíblia` na barra superior).
 */
interface BibleStudioModalProps {
  isOpen: boolean;
  state: ScreenState;
  initialLookup: BibleLookupResponse | null;
  dualVersion: string | null;
  onClose: () => void;
  onSelectWorkspaceLookup: (lookup: BibleLookupResponse, focusVerseIndex?: number) => void;
  onProjectLookup: (lookup: BibleLookupResponse, verseIndex: number) => void;
  onAddToLiturgy: (reference: string, version: string, dualVersion?: string) => void;
  onChangeDualVersion: (nextDualVersion: string | null) => void;
  onOpenBibleDownloads: () => void;
}

/**
 * Modal studio dedicado à Bíblia Sagrada (2 colunas: Leitura/Projeção + Navegador 3 cliques).
 */
export function BibleStudioModal(props: BibleStudioModalProps) {
  const { isOpen, state, onClose, onOpenBibleDownloads } = props;
  const ctrl = useBibleStudioController({
    isOpen,
    initialLookup: props.initialLookup,
    initialDualVersion: props.dualVersion,
    onSelectWorkspaceLookup: props.onSelectWorkspaceLookup,
    onProjectLookup: props.onProjectLookup,
    onAddToLiturgy: props.onAddToLiturgy,
    onChangeDualVersion: props.onChangeDualVersion,
  });

  const searchInputSignal = useSignal<HTMLInputElement | null>(null);
  const installedVersions =
    ctrl.versions.length > 0
      ? ctrl.versions
      : [{ id: 'ACF', abbrev: 'ACF', name: 'ACF', language: 'pt', verseCount: 0 }];
  const dualCandidates = installedVersions.filter(ver => ver.id !== ctrl.selectedVersion);
  const liveVerseNumber = resolveLiveVerseNumber(state, ctrl.currentLookup);

  const handleTypeToSearch = (event: KeyboardEvent<HTMLElement>) => {
    if (ctrl.isFastLookupOpen || event.ctrlKey || event.metaKey || event.altKey || event.key.length !== 1) return;
    const target = event.target;
    if (
      target instanceof HTMLInputElement ||
      target instanceof HTMLTextAreaElement ||
      target instanceof HTMLSelectElement ||
      (target instanceof HTMLElement && target.isContentEditable)
    ) {
      return;
    }
    event.preventDefault();
    searchInputSignal.value?.focus();
    ctrl.setSearchQuery(`${ctrl.searchQuery}${event.key}`);
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      closeOnEscape={!ctrl.isFastLookupOpen}
      size="2xl"
      height="fixed-xl"
      testId="bible-studio-modal"
    >
      <Surface tone="transparent" onKeyDown={handleTypeToSearch} className="flex min-h-0 flex-1 flex-col">
        <ModalHeader
          icon={<BookOpen className="h-4 w-4" strokeWidth={1.75} />}
          title="Bíblia Sagrada"
          description="Busca inteligente, navegação em 3 cliques e seleção X–Y para o roteiro"
          onClose={onClose}
          closeLabel="Fechar Bíblia"
          bordered={false}
          actions={
            <>
              <Select
                size="sm"
                aria-label="Versão principal da Bíblia"
                value={ctrl.selectedVersion}
                onChange={event => ctrl.handleChangeVersion(event.target.value)}
                className="w-24"
              >
                {installedVersions.map(ver => (
                  <option key={ver.id} value={ver.id}>
                    {ver.abbrev}
                  </option>
                ))}
              </Select>
              <Select
                size="sm"
                aria-label="Segunda versão da Bíblia"
                value={ctrl.dualVersion ?? ''}
                onChange={event => ctrl.handleChangeDualVersion(event.target.value || null)}
                className="w-32"
              >
                <option value="">Sem 2ª versão</option>
                {dualCandidates.map(ver => (
                  <option key={ver.id} value={ver.id}>
                    + {ver.abbrev}
                  </option>
                ))}
              </Select>
              <Button variant="ghost" size="sm" onClick={onOpenBibleDownloads} title="Gerenciar traduções instaladas">
                <Download className="h-3.5 w-3.5" strokeWidth={1.75} />
                <span>Versões</span>
              </Button>
            </>
          }
        />

        <BibleStudioSearchBar
          query={ctrl.searchQuery}
          suggestedBooks={ctrl.suggestedBooks}
          isAmbiguousBook={ctrl.isAmbiguousBook}
          selectedBookNumber={ctrl.preferredBookNumber}
          isFastLookupOpen={ctrl.isFastLookupOpen}
          inputRef={node => {
            searchInputSignal.value = node;
          }}
          autoFocus
          onChangeQuery={ctrl.setSearchQuery}
          onClearQuery={ctrl.clearSearch}
          onPickBook={ctrl.handlePickDisambiguationBook}
          onToggleFastLookup={() => ctrl.setFastLookupOpen(!ctrl.isFastLookupOpen)}
        />

        <BibleFastLookupOverlay
          isOpen={ctrl.isFastLookupOpen}
          books={ctrl.allBooks}
          version={ctrl.selectedVersion}
          onClose={() => ctrl.setFastLookupOpen(false)}
          onCommit={ctrl.handleCommitFastLookup}
        />

        <ModalBody padding="none" scrollable={false} className="grid min-h-0 flex-1 grid-cols-12">
          <div className="col-span-7 min-h-0 min-w-0">
            <BibleStudioReadingPane
              lookup={ctrl.currentLookup}
              activeBook={ctrl.activeBook}
              hasKeywordSearch={ctrl.hasKeywordSearch}
              keywordResults={ctrl.suggestedVerses}
              isLoadingChapter={ctrl.isLoadingChapter}
              isLoadingSuggest={ctrl.isLoadingSuggest}
              selectedRange={ctrl.range.selectedRange}
              targetReferenceLabel={ctrl.targetReferenceLabel}
              liveVerseNumber={liveVerseNumber}
              feedbackMessage={ctrl.feedbackMessage}
              onStepChapter={ctrl.handleStepChapter}
              onClickVerse={ctrl.handleClickVerse}
              onProjectVerse={ctrl.handleProjectVerse}
              onProjectSelection={ctrl.handleProjectSelection}
              onSetRange={ctrl.range.setRange}
              onClearRange={ctrl.range.clearRange}
              onAddSelectionToLiturgy={ctrl.handleAddSelectionToLiturgy}
              onAddReferenceToLiturgy={ctrl.handleAddReferenceToLiturgy}
              onSelectKeywordResult={ctrl.handleSelectKeywordResult}
              onClearSearch={ctrl.clearSearch}
            />
          </div>
          <div className="col-span-5 min-h-0 min-w-0">
            <BibleThreeClickNavigator
              books={ctrl.filteredBooks}
              activeBook={ctrl.activeBook}
              activeChapter={ctrl.activeChapter}
              verses={ctrl.currentLookup?.verses ?? []}
              testamentFilter={ctrl.testamentFilter}
              bookDisplayMode={ctrl.bookDisplayMode}
              isLoadingBooks={ctrl.isLoadingBooks}
              liveVerseNumber={liveVerseNumber}
              isVerseInRange={ctrl.range.isVerseInRange}
              onChangeTestament={ctrl.setTestamentFilter}
              onChangeDisplayMode={ctrl.setBookDisplayMode}
              onSelectBook={book => void ctrl.openChapter(book.number, 1)}
              onSelectChapter={chapter => {
                if (ctrl.activeBook) void ctrl.openChapter(ctrl.activeBook.number, chapter);
              }}
              onClickVerse={ctrl.handleClickVerse}
              onDoubleClickVerse={ctrl.handleProjectVerse}
            />
          </div>
        </ModalBody>
        <BibleStudioFooter />
      </Surface>
    </Modal>
  );
}
