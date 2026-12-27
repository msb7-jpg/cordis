/**
 * @module ui/operator/hooks/useOperatorController
 * @description Headless Controller principal da tela do operador (`OperatorView`).
 */

import { useEffect, useCallback } from 'react';
import { useSignal } from '@preact/signals-react';
import { useDebounce } from '@reactuses/core';
import type { ActionCommand, ScreenState, SlideItem } from '@cordis/core';
import { useSongSearchQuery, useSongDetailQuery } from '@slices/songs/ui/queries/songs-queries';
import { useBibleLookupQuery } from '@slices/bible/ui/queries/bible-queries';
import { useAddLiturgyItemMutation } from '@slices/liturgy/ui/queries/liturgy-queries';
import type { LiturgyItem } from '@slices/liturgy/contracts/liturgy-schema';
import { useOperatorShortcuts } from '@slices/keymap/ui/hooks/useOperatorShortcuts';
import type { BibleLookupResponse } from '@slices/bible/contracts/bible-contracts';
import type { Song } from '@slices/songs/contracts/song-contracts';
import type { PptxPresentation } from '@slices/pptx/contracts/pptx-contracts';
import { useSettingsSelect } from '@slices/navigation/ui/queries/settings-queries';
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
  addBibleLiturgyItemWithConfirm,
  buildBibleLiturgyItem,
  buildPptxWorkspaceItem,
  buildTextNoteWorkspaceItem,
  loadLiturgyBibleItem,
  reloadBibleWithDualVersion,
  resolveSongForProjection,
  resolveWorkspacePresentCommand,
} from './operator-workspace-helpers';

/** Opções de configuração do controlador principal do operador. */
interface UseOperatorControllerOptions {
  state: ScreenState;
  dispatch: (cmd: ActionCommand) => void;
}

function dispatchIfCommand(dispatch: (cmd: ActionCommand) => void, command: ActionCommand | null): void {
  if (command) dispatch(command);
}

function resolveActiveSongId(workspaceItem: WorkspaceItem | null, selectedSongId: string | null): string | null {
  return workspaceItem?.type === 'SONG' ? workspaceItem.songId : selectedSongId;
}

/**
 * Hook orquestrador do console do operador com Workspace e Live desacoplados.
 *
 * @param options - Estado atual da projeção e despachante de comandos para a FSM.
 * @returns Estados e manipuladores de seleção, projeção e navegação.
 */
export function useOperatorController(options: UseOperatorControllerOptions) {
  const { dispatch } = options;
  const { data: bibleSettings } = useSettingsSelect(settings => settings.bible);
  const defaultBibleVersion = bibleSettings.defaultVersion;
  const query = useSignal('');
  const debouncedQuery = useDebounce(query.value, 120);
  const selectedSongId = useSignal<string | null>(null);
  const activeBible = useSignal<BibleLookupResponse | null>(null);
  const dualBibleVersion = useSignal<string | null>(bibleSettings.defaultDualVersion);
  const isSpotlightOpen = useSignal(false);
  const isBibleStudioOpen = useSignal(false);
  const workspaceItem = useSignal<WorkspaceItem | null>(null);
  const workspaceFocusedIndex = useSignal(0);

  const { data: songs = [], isLoading: isLoadingSongs } = useSongSearchQuery(debouncedQuery);
  const { mutate: addLiturgyItem } = useAddLiturgyItemMutation();
  const activeSongId = resolveActiveSongId(workspaceItem.value, selectedSongId.value);
  const { data: currentSong, isLoading: isLoadingSongDetail } = useSongDetailQuery(activeSongId);
  const { data: bibleLookupResult } = useBibleLookupQuery(debouncedQuery, defaultBibleVersion);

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
  const handleAddBibleToLiturgy = (reference: string, version = defaultBibleVersion, dualVersion?: string) => {
    addBibleLiturgyItemWithConfirm(buildBibleLiturgyItem(reference, version, dualVersion), addLiturgyItem);
  };
  const handleSelectTextNote = (item: Extract<LiturgyItem, { type: 'TEXT' }>) =>
    setWorkspace(buildTextNoteWorkspaceItem(item));
  const handleInspectPptxDeck = (deck: PptxPresentation | { id?: string; title?: string; slides: SlideItem[] }) =>
    setWorkspace(buildPptxWorkspaceItem(deck));

  const handleProjectSongStanza = useCallback(
    (song: Song, stanzaIndex: number) => dispatchIfCommand(dispatch, buildSongPresentCommand(song, stanzaIndex)),
    [dispatch],
  );

  const handleProjectSongById = async (songId: string) => {
    handleSelectSong(songId);
    const songToProject = await resolveSongForProjection(songId, currentSong);
    if (songToProject) handleProjectSongStanza(songToProject, 0);
  };

  const handleProjectBibleVerse = useCallback(
    (lookup: BibleLookupResponse, verseIndex: number) =>
      dispatchIfCommand(dispatch, buildBiblePresentCommand(lookup, verseIndex)),
    [dispatch],
  );

  const handleProjectTextSlide = useCallback(
    (item: Extract<WorkspaceItem, { type: 'TEXT' }>, slideIndex: number) =>
      dispatchIfCommand(dispatch, buildTextNotePresentCommand(item, slideIndex)),
    [dispatch],
  );

  const handleProjectMediaFullscreen = (media: MediaProjectInput) => {
    const built = buildMediaPresentCommand(media);
    if (!built) return;
    if (built.isVideo) mediaPlaybackStore.pauseAudio();
    dispatch(built.command);
  };

  const handleProjectWorkspaceCurrent = useCallback(
    () =>
      dispatchIfCommand(
        dispatch,
        resolveWorkspacePresentCommand(workspaceItem.value, currentSong, workspaceFocusedIndex.value),
      ),
    [workspaceItem, currentSong, workspaceFocusedIndex, dispatch],
  );

  const handleChangeDualVersion = async (nextDualVersion: string | null) => {
    dualBibleVersion.value = nextDualVersion;
    const currentBible = workspaceItem.value?.type === 'BIBLE' ? workspaceItem.value.lookup : activeBible.value;
    const updated = await reloadBibleWithDualVersion(currentBible, nextDualVersion);
    if (updated) handleSelectBible(updated);
  };

  const handleSelectLiturgyItem = (item: LiturgyItem) => {
    if (item.type === 'SONG') handleSelectSong(item.songId);
    else if (item.type === 'TEXT') handleSelectTextNote(item);
    else if (item.type === 'BIBLE') {
      loadLiturgyBibleItem(item, (lookup, nextDual) => {
        dualBibleVersion.value = nextDual;
        handleSelectBible(lookup);
      });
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
