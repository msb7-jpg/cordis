/**
 * @module ui/operator/spotlight/useSpotlightController
 * @description Headless Controller para a Command Palette universal (`SpotlightDialog`).
 */

import { useEffect } from 'react';
import { useSignal } from '@preact/signals-react';
import { useDebounce } from '@reactuses/core';
import { useQueryClient } from '@tanstack/react-query';
import { useSongSearchQuery } from '@slices/songs/ui/queries/songs-queries';
import {
  useBibleLookupQuery,
  useBibleSearchQuery,
  bibleLookupQueryOptions,
} from '@slices/bible/ui/queries/bible-queries';
import type { BibleLookupResponse } from '@slices/bible/contracts/bible-contracts';

const ESCAPE_KEY = 'Escape' as const;

/**
 * Opções de configuração e callbacks para o controlador do Spotlight Dialog.
 */
interface UseSpotlightControllerOptions {
  isOpen: boolean;
  onClose: () => void;
  onSelectSong: (songId: string) => void;
  onSelectBible: (lookup: BibleLookupResponse) => void;
  onToggleOutputControl?: (target: 'blackout' | 'clearText' | 'freeze') => void;
  onOpenTrash?: () => void;
}

/**
 * Hook headless com a lógica de busca e controle do Spotlight Dialog.
 *
 * @param options - Opções de visibilidade e callbacks de seleção/controle.
 * @returns Estado da busca, listas filtradas e manipuladores de ação.
 */
export function useSpotlightController(options: UseSpotlightControllerOptions) {
  const { isOpen, onClose, onSelectSong, onSelectBible, onToggleOutputControl, onOpenTrash } = options;

  const searchTerm = useSignal('');
  const debouncedSearch = useDebounce(searchTerm.value, 120);
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!isOpen) return;

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === ESCAPE_KEY) {
        event.preventDefault();
        onClose();
      }
    };

    window.addEventListener('keydown', handleEscape);
    return () => window.removeEventListener('keydown', handleEscape);
  }, [isOpen, onClose]);

  const cleanQuery = debouncedSearch.trim();
  const isEnabled = isOpen && Boolean(cleanQuery);

  const { data: bibleLookup, isLoading: isLookupLoading } = useBibleLookupQuery(cleanQuery, 'ACF', isEnabled);
  const { data: songsData = [], isLoading: isSongsLoading } = useSongSearchQuery(
    cleanQuery,
    8,
    isEnabled && !bibleLookup,
  );
  const { data: bibleSearchData = [], isLoading: isBibleSearchLoading } = useBibleSearchQuery(
    cleanQuery,
    8,
    'ACF',
    isEnabled && !bibleLookup,
  );

  const isLoading = isEnabled && (isLookupLoading || isSongsLoading || isBibleSearchLoading);

  const handleExecuteBibleLookup = () => {
    if (!bibleLookup) return;
    onSelectBible(bibleLookup);
    onClose();
  };

  const handleSelectSongItem = (songId: string) => {
    onSelectSong(songId);
    onClose();
  };

  const handleSelectBibleSearchItem = async (reference: string) => {
    try {
      const lookup = await queryClient.fetchQuery(bibleLookupQueryOptions(reference));
      if (lookup) {
        onSelectBible(lookup as BibleLookupResponse);
        onClose();
      }
    } catch (err) {
      console.error('Erro ao projetar passagem bíblica:', err);
    }
  };

  const handleExecuteOutputControl = (target: 'blackout' | 'clearText' | 'freeze') => {
    if (onToggleOutputControl) {
      onToggleOutputControl(target);
    }
    onClose();
  };

  const handleOpenTrash = () => {
    onClose();
    onOpenTrash?.();
  };

  return {
    searchTerm: searchTerm.value,
    setSearchTerm: (value: string) => {
      searchTerm.value = value;
    },
    isLoading,
    bibleLookup,
    songResults: songsData,
    bibleResults: bibleSearchData,
    handleExecuteBibleLookup,
    handleSelectSongItem,
    handleSelectBibleSearchItem,
    handleExecuteOutputControl,
    handleOpenTrash: onOpenTrash ? handleOpenTrash : undefined,
  };
}
