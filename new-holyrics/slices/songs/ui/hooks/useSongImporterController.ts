/**
 * @module slices/songs/ui/hooks/useSongImporterController
 * @description Headless Controller para edição visual de músicas, busca online sem API key e importação de backup `.zip`.
 */

import { useEffect, useRef } from 'react';
import { useSignal, useComputed } from '@preact/signals-react';
import type { MediaItem } from '@slices/media/contracts/media-contracts';
import { mediaService } from '@slices/media/ui/services/media-service';
import { extractMediaIdFromSrc } from '@slices/media/ui/services/media-urls';
import type { Song } from '../../contracts/song-contracts';
import { songsService } from '../services/songs-service';
import {
  buildEditorSongPayload,
  encodeBytesToBase64,
  fetchOnlineSong,
  parseLyricsToBlocks,
  searchOnlineSongs,
  type OnlineSearchResult,
} from '../utils/song-importer-helpers';

/**
 * Identificador das abas do modal de importação e edição de músicas.
 */
export type SongImporterTab = 'EDITOR' | 'ONLINE' | 'BACKUP';

interface ImporterStatus {
  type: 'success' | 'error';
  text: string;
}

/**
 * Controla o estado e as operações de rede do `SongImporterModal`.
 *
 * @param isOpen - Indica se o modal está aberto.
 * @param songToEdit - Música opcional carregada para edição.
 * @param onImported - Callback opcional executado após salvar ou importar músicas.
 * @returns Sinais reativos e manipuladores do modal.
 */
export function useSongImporterController(isOpen: boolean, songToEdit?: Song | null, onImported?: () => void) {
  const activeTab = useSignal<SongImporterTab>('EDITOR');
  const title = useSignal('');
  const artist = useSignal('');
  const rawLyrics = useSignal('');
  const selectedBgId = useSignal('');
  const mediaItems = useSignal<MediaItem[]>([]);

  const onlineQuery = useSignal('');
  const onlineResults = useSignal<OnlineSearchResult[]>([]);
  const isSearchingOnline = useSignal(false);
  const isFetchingLyrics = useSignal(false);
  const previewOnlineSong = useSignal<Song | null>(null);

  const status = useSignal<ImporterStatus | null>(null);
  const isSaving = useSignal(false);
  const zipInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    title.value = songToEdit ? songToEdit.title : '';
    artist.value = songToEdit?.artist || '';
    rawLyrics.value = songToEdit ? songToEdit.sections.map(section => section.lines.join('\n')).join('\n\n') : '';
    selectedBgId.value = songToEdit?.defaultBackground?.source
      ? (extractMediaIdFromSrc(songToEdit.defaultBackground.source) ?? '')
      : '';
    if (songToEdit) activeTab.value = 'EDITOR';
    status.value = null;
  }, [isOpen, songToEdit, activeTab, artist, rawLyrics, selectedBgId, status, title]);

  useEffect(() => {
    if (!isOpen) return;
    mediaService
      .listMedia(undefined, undefined, 'WORSHIP_BG')
      .then(items => {
        mediaItems.value = items.filter(item => item.type === 'IMAGE' || item.type === 'VIDEO');
      })
      .catch(() => {
        mediaItems.value = [];
      });
  }, [isOpen, mediaItems]);

  const liveSlides = useComputed(() => parseLyricsToBlocks(rawLyrics.value));
  const selectedMediaBg = useComputed(() => mediaItems.value.find(item => item.id === selectedBgId.value) ?? null);

  const handleSaveEditorSong = async () => {
    if (!title.value.trim() || liveSlides.value.length === 0) {
      status.value = { type: 'error', text: 'Preencha o título e pelo menos uma estrofe para salvar a música.' };
      return;
    }

    isSaving.value = true;
    status.value = null;
    try {
      const payload = buildEditorSongPayload({
        title: title.value,
        artist: artist.value,
        slides: liveSlides.value,
        chosenBg: selectedMediaBg.value,
        songToEdit,
      });
      await songsService.upsert(payload);
      status.value = {
        type: 'success',
        text: songToEdit
          ? `Música "${payload.title}" atualizada com sucesso!`
          : `Música "${payload.title}" salva no acervo com sucesso!`,
      };
      if (!songToEdit) {
        title.value = '';
        artist.value = '';
        rawLyrics.value = '';
        selectedBgId.value = '';
      }
      onImported?.();
    } catch (error) {
      status.value = {
        type: 'error',
        text: error instanceof Error ? error.message : 'Erro ao salvar a música no acervo.',
      };
    } finally {
      isSaving.value = false;
    }
  };

  const handleSearchOnline = async (event?: React.FormEvent) => {
    event?.preventDefault();
    if (!onlineQuery.value.trim()) return;
    isSearchingOnline.value = true;
    status.value = null;
    previewOnlineSong.value = null;
    try {
      const results = await searchOnlineSongs(onlineQuery.value);
      onlineResults.value = results;
      if (results.length === 0) {
        status.value = { type: 'error', text: 'Nenhuma letra encontrada para essa busca.' };
      }
    } catch (error) {
      status.value = {
        type: 'error',
        text: error instanceof Error ? error.message : 'Erro ao consultar busca online.',
      };
    } finally {
      isSearchingOnline.value = false;
    }
  };

  const handleFetchOnlineSong = async (musId: string) => {
    isFetchingLyrics.value = true;
    status.value = null;
    try {
      previewOnlineSong.value = await fetchOnlineSong(musId);
    } catch (error) {
      status.value = {
        type: 'error',
        text: error instanceof Error ? error.message : 'Erro ao baixar letra selecionada.',
      };
    } finally {
      isFetchingLyrics.value = false;
    }
  };

  const handleLoadOnlineIntoEditor = (song: Song) => {
    title.value = song.title;
    artist.value = song.artist || '';
    rawLyrics.value = song.sections.map(section => section.lines.join('\n')).join('\n\n');
    activeTab.value = 'EDITOR';
    status.value = { type: 'success', text: `Letra "${song.title}" carregada no editor!` };
  };

  const handleSaveOnlineDirect = async (song: Song) => {
    isSaving.value = true;
    status.value = null;
    try {
      await songsService.upsert(song);
      status.value = { type: 'success', text: `"${song.title}" importada para o acervo!` };
      onImported?.();
    } catch {
      status.value = { type: 'error', text: 'Erro ao salvar música no acervo.' };
    } finally {
      isSaving.value = false;
    }
  };

  const handleZipFileSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    isSaving.value = true;
    status.value = null;
    try {
      const zipBase64 = encodeBytesToBase64(new Uint8Array(await file.arrayBuffer()));
      const report = await songsService.importHolyrics({ zipBase64 });
      status.value = {
        type: 'success',
        text: `${report.importedCount} música(s) importada(s) do pacote ZIP com sucesso!`,
      };
      onImported?.();
    } catch {
      status.value = {
        type: 'error',
        text: 'Falha ao importar pacote ZIP. Verifique se o arquivo é um backup válido.',
      };
    } finally {
      isSaving.value = false;
    }
  };

  return {
    activeTab,
    title,
    artist,
    rawLyrics,
    selectedBgId,
    mediaItems,
    liveSlides,
    selectedMediaBg,
    onlineQuery,
    onlineResults,
    isSearchingOnline,
    isFetchingLyrics,
    previewOnlineSong,
    status,
    isSaving,
    zipInputRef,
    handleSaveEditorSong,
    handleSearchOnline,
    handleFetchOnlineSong,
    handleLoadOnlineIntoEditor,
    handleSaveOnlineDirect,
    handleZipFileSelect,
  };
}
