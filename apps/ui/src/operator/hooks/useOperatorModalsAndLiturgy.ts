/**
 * @module ui/operator/hooks/useOperatorModalsAndLiturgy
 * @description Gerencia estado dos modais secundários, atalho Enter de projeção e ações de roteiro litúrgico.
 */

import { useEffect } from 'react';
import { useSignal } from '@preact/signals-react';
import type { ActionCommand } from '@cordis/core';
import type { BibleLookupResponse } from '@slices/bible/contracts/bible-contracts';
import type { LiturgyFile, LiturgyItem } from '@slices/liturgy/contracts/liturgy-schema';
import {
  useCurrentLiturgyQuery,
  useSaveLiturgyMutation,
  useUpdateLiturgyTitleMutation,
} from '@slices/liturgy/ui/queries/liturgy-queries';
import type { Song } from '@slices/songs/contracts/song-contracts';
import type { StageControlModalProps } from '@slices/stage/ui/components/StageControlModal';
import type { MediaProjectInput } from './operator-projection-helpers';
import {
  createEmptyLiturgy,
  downloadLiturgyFile,
  playRoteiroAudio,
  projectRoteiroItem,
  upsertTextNoteInLiturgy,
} from './liturgy-action-helpers';

type StageModalTab = NonNullable<StageControlModalProps['initialTab']>;

const ENTER_KEY = 'Enter' as const;
const EDITABLE_TAGS: ReadonlySet<string> = new Set(['INPUT', 'TEXTAREA']);

/** Dependências externas do hook de modais e ações litúrgicas do operador. */
interface UseOperatorModalsAndLiturgyOptions {
  dispatch: (cmd: ActionCommand) => void;
  isBibleStudioOpen: boolean;
  handleProjectWorkspaceCurrent: () => void;
  handleSelectLiturgyItem: (item: LiturgyItem) => void;
  handleProjectMediaFullscreen: (media: MediaProjectInput) => void;
  handleProjectSongById: (songId: string) => Promise<void>;
  handleChangeDualVersion: (nextDualVersion: string | null) => Promise<void>;
  handleSelectBible: (lookup: BibleLookupResponse) => void;
  handleSelectTextNote: (item: Extract<LiturgyItem, { type: 'TEXT' }>) => void;
  handleProjectBibleVerse: (lookup: BibleLookupResponse, verseIndex: number) => void;
}

/**
 * Orquestra estado de abertura de modais, atalho Enter e ações de seleção/projeção do roteiro litúrgico.
 *
 * @param options - Callbacks do controlador principal e despachante da FSM.
 * @returns Estado dos modais e manipuladores de roteiro.
 */
export function useOperatorModalsAndLiturgy(options: UseOperatorModalsAndLiturgyOptions) {
  const { currentLiturgy, updateLiturgyTitle, saveLiturgy } = useLiturgyMutations();
  const isAutomationOpen = useSignal(false);
  const isKeymapOpen = useSignal(false);
  const isStageControlOpen = useSignal(false);
  const stageControlTab = useSignal<StageModalTab>('stage');
  const isRemotePairingOpen = useSignal(false);
  const isPptxOpen = useSignal(false);
  const isBibleDownloadsOpen = useSignal(false);
  const isSongHistoryOpen = useSignal(false);
  const isSongImporterOpen = useSignal(false);
  const songBeingEdited = useSignal<Song | null>(null);
  const isNoteModalOpen = useSignal(false);
  const noteBeingEdited = useSignal<Extract<LiturgyItem, { type: 'TEXT' }> | null>(null);
  const isDiagnosticsOpen = useSignal(false);
  const isTrashOpen = useSignal(false);
  const isCliModalOpen = useSignal(false);
  const isHolyricsImportOpen = useSignal(false);
  const isThemeModalOpen = useSignal(false);
  const selectedLiturgyItemId = useSignal<string | null>(null);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== ENTER_KEY) return;
      if (options.isBibleStudioOpen || isBibleDownloadsOpen.value || isPptxOpen.value) return;
      const target = event.target as HTMLElement | null;
      if ((target !== null && EDITABLE_TAGS.has(target.tagName)) || target?.isContentEditable) return;
      event.preventDefault();
      options.handleProjectWorkspaceCurrent();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [options, isBibleDownloadsOpen, isPptxOpen]);

  const handleImportLiturgy = async (file: File) => {
    try {
      saveLiturgy(JSON.parse(await file.text()) as LiturgyFile);
    } catch {
      // Arquivo JSON inválido ignorado silenciosamente
    }
  };

  const handleSelectItemFromRoteiro = (item: LiturgyItem) => {
    selectedLiturgyItemId.value = item.id;
    if (item.type === 'MEDIA') {
      if (item.mediaType === 'AUDIO') playRoteiroAudio(item);
      return;
    }
    if (item.type === 'PPTX') {
      isPptxOpen.value = true;
      return;
    }
    options.handleSelectLiturgyItem(item);
  };

  const handleProjectItemFromRoteiro = (item: LiturgyItem) => {
    selectedLiturgyItemId.value = item.id;
    projectRoteiroItem(item, {
      ...options,
      openPptxModal: () => {
        isPptxOpen.value = true;
      },
    });
  };

  return {
    currentLiturgy,
    updateLiturgyTitle,
    selectedLiturgyItemId: selectedLiturgyItemId.value,
    isAutomationOpen,
    isKeymapOpen,
    isStageControlOpen,
    stageControlTab,
    isRemotePairingOpen,
    isPptxOpen,
    isBibleDownloadsOpen,
    isSongHistoryOpen,
    isSongImporterOpen,
    songBeingEdited,
    isNoteModalOpen,
    noteBeingEdited,
    isDiagnosticsOpen,
    isTrashOpen,
    isCliModalOpen,
    isHolyricsImportOpen,
    isThemeModalOpen,
    openStageControl: (tab: StageModalTab = 'stage') => {
      stageControlTab.value = tab;
      isStageControlOpen.value = true;
    },
    openSongImporter: (song: Song | null = null) => {
      songBeingEdited.value = song;
      isSongImporterOpen.value = true;
    },
    openNoteEditor: (note: Extract<LiturgyItem, { type: 'TEXT' }>) => {
      noteBeingEdited.value = note;
      isNoteModalOpen.value = true;
    },
    handleSaveEditedNote: (noteItem: Extract<LiturgyItem, { type: 'TEXT' }>) => {
      if (currentLiturgy) saveLiturgy(upsertTextNoteInLiturgy(currentLiturgy, noteItem));
      options.handleSelectTextNote(noteItem);
    },
    handleExportLiturgy: () => {
      if (currentLiturgy) downloadLiturgyFile(currentLiturgy);
    },
    handleImportLiturgy,
    handleNewLiturgy: () => saveLiturgy(createEmptyLiturgy()),
    handleSelectItemFromRoteiro,
    handleProjectItemFromRoteiro,
  };
}

function useLiturgyMutations() {
  const { data: currentLiturgy } = useCurrentLiturgyQuery();
  const { mutate: updateLiturgyTitle } = useUpdateLiturgyTitleMutation();
  const { mutate: saveLiturgy } = useSaveLiturgyMutation();
  return { currentLiturgy, updateLiturgyTitle, saveLiturgy };
}
