/**
 * @module ui/operator/hooks/useOperatorController
 * @description Headless Controller principal da tela do operador (`OperatorView`).
 */

import { useEffect, useCallback } from 'react';
import { useSignal } from '@preact/signals-react';
import { useDebounce } from '@reactuses/core';
import type { ActionCommand, ScreenState, SlideItem } from '@cordis/core';
import { useSongSearchQuery, useSongDetailQuery } from '@slices/songs/ui/queries/songs-queries';
import { songsService } from '@slices/songs/ui/services/songs-service';
import { useBibleLookupQuery } from '@slices/bible/ui/queries/bible-queries';
import { bibleService } from '@slices/bible/ui/services/bible-service';
import { useAddLiturgyItemMutation } from '@slices/liturgy/ui/queries/liturgy-queries';
import { useOperatorShortcuts } from '@slices/keymap/ui/hooks/useOperatorShortcuts';
import type { BibleLookupResponse } from '@slices/bible/contracts/bible-contracts';
import type { LiturgyItem } from '@slices/liturgy/contracts/liturgy-schema';
import type { Song } from '@slices/songs/contracts/song-contracts';
import type { PptxPresentation } from '@slices/pptx/contracts/pptx-contracts';
import { mediaPlaybackStore } from '@slices/media/ui/store/media-playback-store';
import {
  buildBiblePresentCommand,
  buildMediaPresentCommand,
  buildSongPresentCommand,
  buildTextNotePresentCommand,
  type MediaProjectInput,
  type WorkspaceItem,
} from './operator-projection-helpers';
import {
  buildPptxWorkspaceItem,
  buildTextNoteWorkspaceItem,
  resolveWorkspacePresentCommand,
} from './operator-workspace-helpers';

/** Opções de configuração do controlador principal do operador. */
interface UseOperatorControllerOptions {
  state: ScreenState;
  dispatch: (cmd: ActionCommand) => void;
}

/**
 * Hook orquestrador do console do operador com Workspace e Live desacoplados.
 *
 * @param options - Estado atual da projeção e despachante de comandos para a FSM.
 * @returns Estados e manipuladores de seleção, projeção e navegação.
 */
export function useOperatorController(options: UseOperatorControllerOptions) {
  const { dispatch } = options;
  const query = useSignal('');
  const debouncedQuery = useDebounce(query.value, 120);
  const selectedSongId = useSignal<string | null>(null);
  const activeBible = useSignal<BibleLookupResponse | null>(null);
  const dualBibleVersion = useSignal<string | null>(null);
  const isSpotlightOpen = useSignal(false);
  const isBibleStudioOpen = useSignal(false);
  const workspaceItem = useSignal<WorkspaceItem | null>(null);
  const workspaceFocusedIndex = useSignal(0);

  const { data: songs = [], isLoading: isLoadingSongs } = useSongSearchQuery(debouncedQuery);
  const { mutate: addLiturgyItem } = useAddLiturgyItemMutation();
  const activeSongId = workspaceItem.value?.type === 'SONG' ? workspaceItem.value.songId : selectedSongId.value;
  const { data: currentSong, isLoading: isLoadingSongDetail } = useSongDetailQuery(activeSongId);
  const { data: bibleLookupResult } = useBibleLookupQuery(debouncedQuery, 'ACF');

  useEffect(() => {
    const firstSong = songs[0];
    if (!workspaceItem.value && !selectedSongId.value && !activeBible.value && firstSong) {
      selectedSongId.value = firstSong.id;
      workspaceItem.value = { type: 'SONG', songId: firstSong.id };
      workspaceFocusedIndex.value = 0;
    }
  }, [songs, selectedSongId, activeBible, workspaceItem, workspaceFocusedIndex]);

  const setWorkspace = (
    next: WorkspaceItem,
    songId: string | null = null,
    bible: BibleLookupResponse | null = null,
  ) => {
    selectedSongId.value = songId;
    activeBible.value = bible;
    workspaceItem.value = next;
    workspaceFocusedIndex.value = 0;
  };

  const handleSelectSong = (songId: string) => setWorkspace({ type: 'SONG', songId }, songId, null);
  const handleSelectBible = (lookup: BibleLookupResponse, focusVerseIndex = 0) => {
    setWorkspace({ type: 'BIBLE', lookup }, null, lookup);
    workspaceFocusedIndex.value = focusVerseIndex;
  };
  const handleAddBibleToLiturgy = (reference: string, version = 'ACF', dualVersion?: string) =>
    addLiturgyItem({
      item: {
        id: `item-bible-${Date.now()}`,
        type: 'BIBLE',
        title: `Leitura: ${reference}`,
        reference,
        version,
        dualVersion: dualVersion || undefined,
      },
    });
  const handleSelectTextNote = (item: Extract<LiturgyItem, { type: 'TEXT' }>) =>
    setWorkspace(buildTextNoteWorkspaceItem(item));
  const handleInspectPptxDeck = (deck: PptxPresentation | { id?: string; title?: string; slides: SlideItem[] }) =>
    setWorkspace(buildPptxWorkspaceItem(deck));

  const handleProjectSongStanza = useCallback(
    (song: Song, stanzaIndex: number) => {
      const command = buildSongPresentCommand(song, stanzaIndex);
      if (command) dispatch(command);
    },
    [dispatch],
  );

  const handleProjectSongById = async (songId: string) => {
    handleSelectSong(songId);
    const cached = currentSong?.id === songId ? currentSong : null;
    const songToProject = cached ?? (await songsService.getById(songId).catch(() => null));
    if (songToProject) handleProjectSongStanza(songToProject, 0);
  };

  const handleProjectBibleVerse = useCallback(
    (lookup: BibleLookupResponse, verseIndex: number) => {
      const command = buildBiblePresentCommand(lookup, verseIndex);
      if (command) dispatch(command);
    },
    [dispatch],
  );

  const handleProjectTextSlide = useCallback(
    (item: Extract<WorkspaceItem, { type: 'TEXT' }>, slideIndex: number) => {
      const command = buildTextNotePresentCommand(item, slideIndex);
      if (command) dispatch(command);
    },
    [dispatch],
  );

  const handleProjectMediaFullscreen = (media: MediaProjectInput) => {
    const built = buildMediaPresentCommand(media);
    if (!built) return;
    if (built.isVideo) mediaPlaybackStore.pauseAudio();
    dispatch(built.command);
  };

  const handleProjectWorkspaceCurrent = useCallback(() => {
    const command = resolveWorkspacePresentCommand(workspaceItem.value, currentSong, workspaceFocusedIndex.value);
    if (command) dispatch(command);
  }, [workspaceItem, currentSong, workspaceFocusedIndex, dispatch]);

  const handleChangeDualVersion = async (nextDualVersion: string | null) => {
    dualBibleVersion.value = nextDualVersion;
    const currentBible = workspaceItem.value?.type === 'BIBLE' ? workspaceItem.value.lookup : activeBible.value;
    if (!currentBible) return;
    const updated = await bibleService.lookup(
      currentBible.reference,
      currentBible.version,
      undefined,
      nextDualVersion || undefined,
    );
    if (updated) handleSelectBible(updated);
  };

  const handleSelectLiturgyItem = (item: LiturgyItem) => {
    if (item.type === 'SONG') handleSelectSong(item.songId);
    else if (item.type === 'TEXT') handleSelectTextNote(item);
    else if (item.type === 'BIBLE') {
      void bibleService
        .lookup(item.reference, item.version || 'ACF', undefined, item.dualVersion)
        .then(lookup => {
          if (!lookup) return;
          dualBibleVersion.value = item.dualVersion || null;
          handleSelectBible(lookup);
        })
        .catch(() => undefined);
    }
  };

  useOperatorShortcuts({
    isSpotlightOpen: isSpotlightOpen.value,
    isModalOpen: isBibleStudioOpen.value,
    onToggleSpotlight: () => (isSpotlightOpen.value = !isSpotlightOpen.value),
    onOpenBible: () => (isBibleStudioOpen.value = !isBibleStudioOpen.value),
    onNavNext: () => dispatch({ type: 'NAV_NEXT' }),
    onNavPrev: () => dispatch({ type: 'NAV_PREV' }),
    onOutputBlackout: () => dispatch({ type: 'TOGGLE_OUTPUT_CONTROL', target: 'blackout' }),
    onOutputClearText: () => dispatch({ type: 'TOGGLE_OUTPUT_CONTROL', target: 'clearText' }),
    onOutputFreeze: () => dispatch({ type: 'TOGGLE_OUTPUT_CONTROL', target: 'freeze' }),
    onClearScreen: () => dispatch({ type: 'CLEAR_SCREEN' }),
  });

  return {
    query: query.value,
    setQuery: (value: string) => (query.value = value),
    songs,
    isLoadingSongs,
    currentSong,
    isLoadingSongDetail,
    selectedSongId: selectedSongId.value,
    activeBible: activeBible.value,
    dualBibleVersion: dualBibleVersion.value,
    bibleLookupResult,
    isSpotlightOpen: isSpotlightOpen.value,
    setIsSpotlightOpen: (open: boolean) => (isSpotlightOpen.value = open),
    isBibleStudioOpen: isBibleStudioOpen.value,
    setIsBibleStudioOpen: (open: boolean) => (isBibleStudioOpen.value = open),
    workspaceItem: workspaceItem.value,
    workspaceFocusedIndex: workspaceFocusedIndex.value,
    setWorkspaceFocusedIndex: (updater: number | ((prev: number) => number)) => {
      workspaceFocusedIndex.value = typeof updater === 'function' ? updater(workspaceFocusedIndex.value) : updater;
    },
    handleSelectSong,
    handleSelectBible,
    handleAddBibleToLiturgy,
    handleSelectTextNote,
    handleChangeDualVersion,
    handleInspectPptxDeck,
    handleProjectSongById,
    handleProjectSongStanza,
    handleProjectBibleVerse,
    handleProjectTextSlide,
    handleProjectMediaFullscreen,
    handleProjectWorkspaceCurrent,
    handleSelectLiturgyItem,
  };
}
