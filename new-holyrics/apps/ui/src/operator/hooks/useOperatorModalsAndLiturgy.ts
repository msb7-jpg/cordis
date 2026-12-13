/**
 * @module ui/operator/hooks/useOperatorModalsAndLiturgy
 * @description Gerencia estado dos modais secundários, atalho Enter de projeção e ações de roteiro litúrgico.
 */

import { useEffect } from 'react';
import { useSignal } from '@preact/signals-react';
import type { ActionCommand } from '@lumen/core';
import { bibleService } from '@slices/bible/ui/services/bible-service';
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
  startRoteiroCountdown,
} from './liturgy-action-helpers';

type StageModalTab = NonNullable<StageControlModalProps['initialTab']>;

const ENTER_KEY = 'Enter' as const;
const EDITABLE_TAGS: ReadonlySet<string> = new Set(['INPUT', 'TEXTAREA']);

/**
 * Dependências externas do hook de modais e ações litúrgicas do operador.
 */
interface UseOperatorModalsAndLiturgyOptions {
  dispatch: (cmd: ActionCommand) => void;
  handleProjectWorkspaceCurrent: () => void;
  handleSelectLiturgyItem: (item: LiturgyItem) => void;
  handleProjectMediaFullscreen: (media: MediaProjectInput) => void;
  handleProjectSongById: (songId: string) => Promise<void>;
  handleChangeDualVersion: (nextDualVersion: string | null) => Promise<void>;
  handleSelectBible: (lookup: BibleLookupResponse) => void;
  handleProjectBibleVerse: (lookup: BibleLookupResponse, verseIndex: number) => void;
}

/**
 * Orquestra estado de abertura de modais, atalho Enter e ações de seleção/projeção do roteiro litúrgico.
 *
 * @param options - Callbacks do controlador principal e despachante da FSM.
 * @returns Estado dos modais e manipuladores de roteiro.
 */
export function useOperatorModalsAndLiturgy(options: UseOperatorModalsAndLiturgyOptions) {
  const {
    dispatch,
    handleProjectWorkspaceCurrent,
    handleSelectLiturgyItem,
    handleProjectMediaFullscreen,
    handleProjectSongById,
    handleChangeDualVersion,
    handleSelectBible,
    handleProjectBibleVerse,
  } = options;

  const { data: currentLiturgy } = useCurrentLiturgyQuery();
  const { mutate: updateLiturgyTitle } = useUpdateLiturgyTitleMutation();
  const { mutate: saveLiturgy } = useSaveLiturgyMutation();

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
  const isDiagnosticsOpen = useSignal(false);
  const selectedLiturgyItemId = useSignal<string | null>(null);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== ENTER_KEY) return;
      const target = event.target as HTMLElement | null;
      if ((target !== null && EDITABLE_TAGS.has(target.tagName)) || target?.isContentEditable) {
        return;
      }
      event.preventDefault();
      handleProjectWorkspaceCurrent();
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleProjectWorkspaceCurrent]);

  const handleExportLiturgy = () => {
    if (currentLiturgy) downloadLiturgyFile(currentLiturgy);
  };

  const handleImportLiturgy = async (file: File) => {
    try {
      const parsed = JSON.parse(await file.text()) as LiturgyFile;
      saveLiturgy(parsed);
    } catch {
      // Arquivo JSON inválido ignorado silenciosamente
    }
  };

  const handleNewLiturgy = () => {
    saveLiturgy(createEmptyLiturgy());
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
    handleSelectLiturgyItem(item);
  };

  const projectRoteiroMedia = (item: Extract<LiturgyItem, { type: 'MEDIA' }>) => {
    if (item.mediaType === 'AUDIO') {
      playRoteiroAudio(item);
      return;
    }
    handleProjectMediaFullscreen({
      id: item.id,
      title: item.title,
      mediaSrc: item.mediaSrc,
      mediaType: item.mediaType,
    });
  };

  const projectRoteiroBible = (item: Extract<LiturgyItem, { type: 'BIBLE' }>) => {
    bibleService
      .lookup(item.reference, item.version || 'ACF', undefined, item.dualVersion)
      .then(lookup => {
        if (!lookup) return;
        void handleChangeDualVersion(item.dualVersion || null);
        handleSelectBible(lookup);
        handleProjectBibleVerse(lookup, 0);
      })
      .catch(() => {
        // Fallback silencioso
      });
  };

  const handleProjectItemFromRoteiro = (item: LiturgyItem) => {
    selectedLiturgyItemId.value = item.id;
    switch (item.type) {
      case 'MEDIA':
        projectRoteiroMedia(item);
        return;
      case 'SONG':
        void handleProjectSongById(item.songId);
        return;
      case 'BIBLE':
        projectRoteiroBible(item);
        return;
      case 'PPTX':
        isPptxOpen.value = true;
        return;
      case 'TEXT':
        dispatch({
          type: 'PRESENT_ITEM',
          itemId: item.id,
          mode: 'EMPTY',
          foreground: { title: item.title, content: item.content, slideIndex: 0, totalSlides: 1 },
        });
        return;
      case 'COUNTDOWN':
        startRoteiroCountdown(item);
        return;
    }
  };

  const openStageControl = (tab: StageModalTab = 'stage') => {
    stageControlTab.value = tab;
    isStageControlOpen.value = true;
  };

  const openSongImporter = (song: Song | null = null) => {
    songBeingEdited.value = song;
    isSongImporterOpen.value = true;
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
    isDiagnosticsOpen,
    openStageControl,
    openSongImporter,
    handleExportLiturgy,
    handleImportLiturgy,
    handleNewLiturgy,
    handleSelectItemFromRoteiro,
    handleProjectItemFromRoteiro,
  };
}
