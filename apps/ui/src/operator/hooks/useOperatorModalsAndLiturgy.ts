/**
 * @module ui/operator/hooks/useOperatorModalsAndLiturgy
 * @description Gerencia estado dos modais secundários, atalho Enter de projeção e ações de roteiro litúrgico.
 */

import { useEffect } from 'react';
import { useSignal } from '@preact/signals-react';
import type { ActionCommand } from '@cordis/core';
import type { BibleLookupResponse } from '@slices/bible/contracts/bible-contracts';
import type { LiturgyFile, LiturgyItem } from '@slices/liturgy/contracts/liturgy-schema';
import { useOperatorShortcuts } from '@slices/keymap/ui/hooks/useOperatorShortcuts';
import {
  useCurrentLiturgyQuery,
  useSaveLiturgyMutation,
  useUpdateLiturgyTitleMutation,
} from '@slices/liturgy/ui/queries/liturgy-queries';
import { useMultiMonitor } from '@slices/navigation/ui/hooks/useMultiMonitor';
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
  isSpotlightOpen: boolean;
  setIsSpotlightOpen: (open: boolean) => void;
  isBibleStudioOpen: boolean;
  setIsBibleStudioOpen: (open: boolean) => void;
  handleProjectWorkspaceCurrent: () => void;
  handleSelectLiturgyItem: (item: LiturgyItem) => void;
  handleProjectMediaFullscreen: (media: MediaProjectInput) => void;
  handleProjectSongById: (songId: string) => Promise<void>;
  handleChangeDualVersion: (nextDualVersion: string | null) => Promise<void>;
  handleSelectBible: (lookup: BibleLookupResponse) => void;
  handleSelectTextNote: (item: Extract<LiturgyItem, { type: 'TEXT' }>) => void;
  handleProjectBibleVerse: (lookup: BibleLookupResponse, verseIndex: number) => void;
}

function useOperatorModalSignals() {
  return {
    isMonitorConfigOpen: useSignal(false),
    isAutomationOpen: useSignal(false),
    isKeymapOpen: useSignal(false),
    isStageControlOpen: useSignal(false),
    stageControlTab: useSignal<StageModalTab>('stage'),
    isRemotePairingOpen: useSignal(false),
    isPptxOpen: useSignal(false),
    isBibleDownloadsOpen: useSignal(false),
    isSongHistoryOpen: useSignal(false),
    isSongImporterOpen: useSignal(false),
    songBeingEdited: useSignal<Song | null>(null),
    isNoteModalOpen: useSignal(false),
    noteBeingEdited: useSignal<Extract<LiturgyItem, { type: 'TEXT' }> | null>(null),
    isDiagnosticsOpen: useSignal(false),
    isTrashOpen: useSignal(false),
    isCliModalOpen: useSignal(false),
    isHolyricsImportOpen: useSignal(false),
    isThemeModalOpen: useSignal(false),
    isSettingsOpen: useSignal(false),
  };
}

/**
 * Orquestra estado de abertura de modais, atalho Enter e ações de seleção/projeção do roteiro litúrgico.
 *
 * @param options - Callbacks do controlador principal e despachante da FSM.
 * @returns Estado dos modais e manipuladores de roteiro.
 */
export function useOperatorModalsAndLiturgy(options: UseOperatorModalsAndLiturgyOptions) {
  const { currentLiturgy, updateLiturgyTitle, saveLiturgy } = useLiturgyMutations();
  const { monitors, openProjectorWindow } = useMultiMonitor();
  const modalSignals = useOperatorModalSignals();
  const selectedLiturgyItemId = useSignal<string | null>(null);

  useOperatorShortcuts({
    isSpotlightOpen: options.isSpotlightOpen,
    isModalOpen:
      options.isBibleStudioOpen ||
      modalSignals.isAutomationOpen.value ||
      modalSignals.isKeymapOpen.value ||
      modalSignals.isSettingsOpen.value,
    onToggleSpotlight: () => options.setIsSpotlightOpen(!options.isSpotlightOpen),
    onOpenBible: () => options.setIsBibleStudioOpen(!options.isBibleStudioOpen),
    onNavNext: () => options.dispatch({ type: 'NAV_NEXT' }),
    onNavPrev: () => options.dispatch({ type: 'NAV_PREV' }),
    onOutputBlackout: () => options.dispatch({ type: 'TOGGLE_OUTPUT_CONTROL', target: 'blackout' }),
    onOutputClearText: () => options.dispatch({ type: 'TOGGLE_OUTPUT_CONTROL', target: 'clearText' }),
    onOutputWallpaper: () => options.dispatch({ type: 'TOGGLE_OUTPUT_CONTROL', target: 'showWallpaper' }),
    onOutputFreeze: () => options.dispatch({ type: 'TOGGLE_OUTPUT_CONTROL', target: 'freeze' }),
    onOpenAutomation: () => (modalSignals.isAutomationOpen.value = !modalSignals.isAutomationOpen.value),
    onOpenKeymap: () => (modalSignals.isKeymapOpen.value = !modalSignals.isKeymapOpen.value),
    onClearScreen: () => options.dispatch({ type: 'CLEAR_SCREEN' }),
  });

  useWorkspaceEnterShortcut(
    options,
    modalSignals.isBibleDownloadsOpen,
    modalSignals.isPptxOpen,
    modalSignals.isSettingsOpen,
  );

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
      modalSignals.isPptxOpen.value = true;
      return;
    }
    options.handleSelectLiturgyItem(item);
  };

  const handleProjectItemFromRoteiro = (item: LiturgyItem) => {
    selectedLiturgyItemId.value = item.id;
    projectRoteiroItem(item, {
      ...options,
      openPptxModal: () => {
        modalSignals.isPptxOpen.value = true;
      },
    });
  };

  return {
    currentLiturgy,
    updateLiturgyTitle,
    selectedLiturgyItemId: selectedLiturgyItemId.value,
    monitors,
    openProjectorWindow,
    ...modalSignals,
    openStageControl: (tab: StageModalTab = 'stage') => {
      modalSignals.stageControlTab.value = tab;
      modalSignals.isStageControlOpen.value = true;
    },
    openSongImporter: (song: Song | null = null) => {
      modalSignals.songBeingEdited.value = song;
      modalSignals.isSongImporterOpen.value = true;
    },
    openNoteEditor: (note: Extract<LiturgyItem, { type: 'TEXT' }>) => {
      modalSignals.noteBeingEdited.value = note;
      modalSignals.isNoteModalOpen.value = true;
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

function isEditableOrDialogTarget(target: EventTarget | null): boolean {
  const element = target as HTMLElement | null;
  if (!element) return false;
  return EDITABLE_TAGS.has(element.tagName) || element.isContentEditable || Boolean(element.closest('[role="dialog"]'));
}

function useWorkspaceEnterShortcut(
  options: UseOperatorModalsAndLiturgyOptions,
  isBibleDownloadsOpen: { value: boolean },
  isPptxOpen: { value: boolean },
  isSettingsOpen: { value: boolean },
) {
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== ENTER_KEY) return;
      const isBlockingModalOpen =
        options.isBibleStudioOpen || isBibleDownloadsOpen.value || isPptxOpen.value || isSettingsOpen.value;
      if (isBlockingModalOpen || isEditableOrDialogTarget(event.target)) return;
      event.preventDefault();
      options.handleProjectWorkspaceCurrent();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [options, isBibleDownloadsOpen, isPptxOpen, isSettingsOpen]);
}

function useLiturgyMutations() {
  const { data: currentLiturgy } = useCurrentLiturgyQuery();
  const { mutate: updateLiturgyTitle } = useUpdateLiturgyTitleMutation();
  const { mutate: saveLiturgy } = useSaveLiturgyMutation();
  return { currentLiturgy, updateLiturgyTitle, saveLiturgy };
}
