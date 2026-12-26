/**
 * @module slices/bible/ui/components/BibleStudioModal
 * @description Diálogo amplo e padronizado (Slate Pro Studio) para busca inteligente, navegação 3 cliques e seleção X–Y da Bíblia Sagrada.
 */

import type { KeyboardEvent } from 'react';
import type { ScreenState } from '@cordis/core';
import { useSignal } from '@preact/signals-react';
import { Button } from '@ui/components/ui/button';
import { Modal, ModalBody, ModalHeader } from '@ui/components/ui/modal';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@ui/components/ui/select';
import { Surface } from '@ui/components/ui/surface';
import { BookOpen, Download } from '@ui/components/ui/icons';
import type { BibleLookupResponse } from '../../contracts/bible-contracts';
import { resolveLiveVerseNumber } from '../hooks/bible-studio-helpers';
import { useBibleStudioController } from '../hooks/useBibleStudioController';
import { BibleStudioProvider, type BibleStudioContextValue } from '../context/BibleStudioContext';
import { BibleStudioFooter } from './BibleStudioFooter';
import { BibleStudioReadingPane } from './BibleStudioReadingPane';
import { BibleStudioSearchBar } from './BibleStudioSearchBar';
import { BibleThreeClickNavigator } from './BibleThreeClickNavigator';

/**
 * Propriedades do diálogo dedicado `BibleStudioModal` (aberto via `Ctrl+B` ou botão `Bíblia` na barra superior).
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

const NO_DUAL_VERSION = '__NONE__' as const;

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
    if (event.ctrlKey || event.metaKey || event.altKey || event.key.length !== 1) return;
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
    <Modal isOpen={isOpen} onClose={onClose} size="2xl" height="fixed-xl" testId="bible-studio-modal">
      <Surface tone="transparent" onKeyDown={handleTypeToSearch} className="flex min-h-0 flex-1 flex-col">
        <ModalHeader
          icon={<BookOpen className="h-4 w-4" />}
          title="Bíblia Sagrada"
          description="Busca inteligente, navegação em 3 cliques e seleção X–Y para o roteiro"
          onClose={onClose}
          closeLabel="Fechar Bíblia"
          bordered={false}
          actions={
            <>
              <Select value={ctrl.selectedVersion} onValueChange={ctrl.handleChangeVersion}>
                <SelectTrigger size="sm" aria-label="Versão principal da Bíblia" className="w-24">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {installedVersions.map(ver => (
                    <SelectItem key={ver.id} value={ver.id}>
                      {ver.abbrev}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select
                value={ctrl.dualVersion ?? NO_DUAL_VERSION}
                disabled={dualCandidates.length === 0}
                onValueChange={nextValue =>
                  ctrl.handleChangeDualVersion(nextValue === NO_DUAL_VERSION ? null : nextValue)
                }
              >
                <SelectTrigger
                  size="sm"
                  aria-label="Segunda versão da Bíblia"
                  title={
                    dualCandidates.length === 0
                      ? 'Instale outra tradução no botão Versões para comparar'
                      : 'Selecione a segunda tradução para comparar'
                  }
                  className="w-40"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={NO_DUAL_VERSION}>
                    {dualCandidates.length === 0 ? 'Instale 2ª versão' : 'Sem 2ª versão'}
                  </SelectItem>
                  {dualCandidates.map(ver => (
                    <SelectItem key={ver.id} value={ver.id}>
                      + {ver.abbrev}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button variant="ghost" size="sm" onClick={onOpenBibleDownloads} title="Gerenciar traduções instaladas">
                <Download className="h-3.5 w-3.5" />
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
          inputRef={node => {
            searchInputSignal.value = node;
          }}
          autoFocus
          onChangeQuery={ctrl.setSearchQuery}
          onClearQuery={ctrl.clearSearch}
          onPickBook={ctrl.handlePickDisambiguationBook}
        />

        <ModalBody padding="none" scrollable={false} className="grid min-h-0 flex-1 grid-cols-12">
          <BibleStudioProvider
            value={
              {
                reading: {
                  currentLookup: ctrl.currentLookup,
                  activeBook: ctrl.activeBook,
                  activeChapter: ctrl.activeChapter,
                  hasKeywordSearch: ctrl.hasKeywordSearch,
                  isLoadingChapter: ctrl.isLoadingChapter,
                  isLoadingSuggest: ctrl.isLoadingSuggest,
                  suggestedVerses: ctrl.suggestedVerses,
                  targetReferenceLabel: ctrl.targetReferenceLabel,
                  feedbackMessage: ctrl.feedbackMessage,
                  range: ctrl.range,
                  liveVerseNumber,
                },
                navigator: {
                  filteredBooks: ctrl.filteredBooks,
                  testamentFilter: ctrl.testamentFilter,
                  bookDisplayMode: ctrl.bookDisplayMode,
                  isLoadingBooks: ctrl.isLoadingBooks,
                },
                actions: {
                  openChapter: ctrl.openChapter,
                  handleStepChapter: ctrl.handleStepChapter,
                  handleStepVerse: ctrl.handleStepVerse,
                  handleClickVerse: ctrl.handleClickVerse,
                  handleProjectVerse: ctrl.handleProjectVerse,
                  handleProjectSelection: ctrl.handleProjectSelection,
                  handleAddSelectionToLiturgy: ctrl.handleAddSelectionToLiturgy,
                  handleAddReferenceToLiturgy: ctrl.handleAddReferenceToLiturgy,
                  handleSelectKeywordResult: ctrl.handleSelectKeywordResult,
                  clearSearch: ctrl.clearSearch,
                  setTestamentFilter: ctrl.setTestamentFilter,
                  setBookDisplayMode: ctrl.setBookDisplayMode,
                },
              } satisfies BibleStudioContextValue
            }
          >
            <div className="col-span-7 min-h-0 min-w-0">
              <BibleStudioReadingPane />
            </div>
            <div className="col-span-5 min-h-0 min-w-0">
              <BibleThreeClickNavigator />
            </div>
          </BibleStudioProvider>
        </ModalBody>
        <BibleStudioFooter />
      </Surface>
    </Modal>
  );
}
