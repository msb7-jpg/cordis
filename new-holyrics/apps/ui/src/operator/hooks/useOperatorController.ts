/**
 * @module ui/operator/hooks/useOperatorController
 * @description Headless Controller principal da tela do operador (`OperatorView`).
 */

import { useEffect, useCallback } from 'react';
import { useSignal } from '@preact/signals-react';
import { useDebounce } from '@reactuses/core';
import type { ActionCommand, ScreenState, SlideItem } from '@lumen/core';
import { useSongSearchQuery, useSongDetailQuery } from '@slices/songs/ui/queries/songs-queries';
import { songsService } from '@slices/songs/ui/services/songs-service';
import { useBibleLookupQuery } from '@slices/bible/ui/queries/bible-queries';
import { bibleService } from '@slices/bible/ui/services/bible-service';
import { useOperatorShortcuts } from '@slices/keymap/ui/hooks/useOperatorShortcuts';
import type { BibleLookupResponse } from '@slices/bible/contracts/bible-contracts';
import type { LiturgyItem } from '@slices/liturgy/contracts/liturgy-schema';
import type { Song } from '@slices/songs/contracts/song-contracts';
import type { PptxPresentation } from '@slices/pptx/contracts/pptx-contracts';
import { mediaPlaybackStore } from '@slices/media/ui/store/media-playback-store';
import {
  buildBiblePresentCommand,
  buildMediaPresentCommand,
  buildPptxPresentCommand,
  buildSongPresentCommand,
  convertPptxDeckSlides,
  type MediaProjectInput,
  type WorkspaceItem,
} from './operator-projection-helpers';

/**
 * Opções de configuração do controlador principal do operador.
 */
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
  const workspaceItem = useSignal<WorkspaceItem | null>(null);
  const workspaceFocusedIndex = useSignal(0);

  const { data: songs = [], isLoading: isLoadingSongs } = useSongSearchQuery(debouncedQuery);

  const currentWorkspace = workspaceItem.value;
  const activeSongId = currentWorkspace?.type === 'SONG' ? currentWorkspace.songId : selectedSongId.value;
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

  const handleSelectSong = (songId: string) => {
    activeBible.value = null;
    selectedSongId.value = songId;
    workspaceItem.value = { type: 'SONG', songId };
    workspaceFocusedIndex.value = 0;
  };

  const handleSelectBible = (lookup: BibleLookupResponse) => {
    selectedSongId.value = null;
    activeBible.value = lookup;
    workspaceItem.value = { type: 'BIBLE', lookup };
    workspaceFocusedIndex.value = 0;
  };

  const handleInspectPptxDeck = (deck: PptxPresentation | { id?: string; title?: string; slides: SlideItem[] }) => {
    selectedSongId.value = null;
    activeBible.value = null;
    workspaceItem.value = {
      type: 'PPTX',
      deckId: deck.id,
      slides: convertPptxDeckSlides(deck),
      title: deck.title,
      renderEngine: 'renderEngine' in deck ? deck.renderEngine : undefined,
      renderWarning: 'renderWarning' in deck ? deck.renderWarning : undefined,
    };
    workspaceFocusedIndex.value = 0;
  };

  const handleProjectSongStanza = useCallback(
    (song: Song, stanzaIndex: number) => {
      const command = buildSongPresentCommand(song, stanzaIndex);
      if (command) dispatch(command);
    },
    [dispatch],
  );

  const handleProjectSongById = async (songId: string) => {
    handleSelectSong(songId);
    let songToProject: Song | null = currentSong && currentSong.id === songId ? currentSong : null;
    if (!songToProject) {
      try {
        songToProject = await songsService.getById(songId);
      } catch {
        // Fallback silencioso em caso de falha de rede/busca
      }
    }
    if (songToProject) handleProjectSongStanza(songToProject, 0);
  };

  const handleProjectBibleVerse = useCallback(
    (lookup: BibleLookupResponse, verseIndex: number) => {
      const command = buildBiblePresentCommand(lookup, verseIndex);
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
    const item = workspaceItem.value;
    if (!item) return;

    if (item.type === 'SONG') {
      if (currentSong) handleProjectSongStanza(currentSong, workspaceFocusedIndex.value);
    } else if (item.type === 'BIBLE') {
      handleProjectBibleVerse(item.lookup, workspaceFocusedIndex.value);
    } else if (item.type === 'PPTX') {
      const command = buildPptxPresentCommand(item, workspaceFocusedIndex.value);
      if (command) dispatch(command);
    }
  }, [workspaceItem, currentSong, workspaceFocusedIndex, handleProjectSongStanza, handleProjectBibleVerse, dispatch]);

  const handleChangeDualVersion = async (nextDualVersion: string | null) => {
    dualBibleVersion.value = nextDualVersion;
    const item = workspaceItem.value;
    const currentBible = item?.type === 'BIBLE' ? item.lookup : activeBible.value;
    if (!currentBible) return;

    const updatedLookup = await bibleService.lookup(
      currentBible.reference,
      currentBible.version,
      undefined,
      nextDualVersion || undefined,
    );
    if (updatedLookup) {
      handleSelectBible(updatedLookup);
    }
  };

  const handleSelectLiturgyItem = (item: LiturgyItem) => {
    if (item.type === 'SONG') {
      handleSelectSong(item.songId);
    } else if (item.type === 'BIBLE') {
      bibleService
        .lookup(item.reference, item.version || 'ACF', undefined, item.dualVersion)
        .then(lookup => {
          if (lookup) {
            dualBibleVersion.value = item.dualVersion || null;
            handleSelectBible(lookup);
          }
        })
        .catch(() => {
          // Fallback local silencioso
        });
    }
  };

  useOperatorShortcuts({
    isSpotlightOpen: isSpotlightOpen.value,
    onToggleSpotlight: () => (isSpotlightOpen.value = !isSpotlightOpen.value),
    onNavNext: () => dispatch({ type: 'NAV_NEXT' }),
    onNavPrev: () => dispatch({ type: 'NAV_PREV' }),
    onOutputBlackout: () => dispatch({ type: 'TOGGLE_OUTPUT_CONTROL', target: 'blackout' }),
    onOutputClearText: () => dispatch({ type: 'TOGGLE_OUTPUT_CONTROL', target: 'clearText' }),
    onOutputFreeze: () => dispatch({ type: 'TOGGLE_OUTPUT_CONTROL', target: 'freeze' }),
  });

  const setQuery = (value: string) => {
    query.value = value;
  };
  const setIsSpotlightOpen = (open: boolean) => {
    isSpotlightOpen.value = open;
  };
  const setWorkspaceFocusedIndex = (updater: number | ((prev: number) => number)) => {
    workspaceFocusedIndex.value = typeof updater === 'function' ? updater(workspaceFocusedIndex.value) : updater;
  };

  return {
    query: query.value,
    setQuery,
    songs,
    isLoadingSongs,
    currentSong,
    isLoadingSongDetail,
    selectedSongId: selectedSongId.value,
    activeBible: activeBible.value,
    dualBibleVersion: dualBibleVersion.value,
    bibleLookupResult,
    isSpotlightOpen: isSpotlightOpen.value,
    setIsSpotlightOpen,
    workspaceItem: workspaceItem.value,
    workspaceFocusedIndex: workspaceFocusedIndex.value,
    setWorkspaceFocusedIndex,
    handleSelectSong,
    handleSelectBible,
    handleChangeDualVersion,
    handleInspectPptxDeck,
    handleProjectSongById,
    handleProjectSongStanza,
    handleProjectBibleVerse,
    handleProjectMediaFullscreen,
    handleProjectWorkspaceCurrent,
    handleSelectLiturgyItem,
  };
}
