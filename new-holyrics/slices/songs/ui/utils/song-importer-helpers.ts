/**
 * @module slices/songs/ui/utils/song-importer-helpers
 * @description Funções auxiliares puras e chamadas de API para o editor e importador de músicas.
 */

import { httpClient } from '@ui/core/network/http-client';
import type { MediaItem } from '@slices/media/contracts/media-contracts';
import { extractMediaIdFromSrc } from '@slices/media/ui/services/media-urls';
import type { Song } from '../../contracts/song-contracts';

/**
 * Item retornado pela busca online de letras.
 */
export interface OnlineSearchResult {
  id: string;
  title: string;
  band: string;
  url: string;
  source?: string;
}

/**
 * Parâmetros para construção do payload `Song` a partir do formulário do editor.
 */
interface EditorSongDraft {
  title: string;
  artist: string;
  slides: string[][];
  chosenBg: MediaItem | null;
  songToEdit?: Song | null;
}

/**
 * Quebra texto bruto em blocos/slides por linha em branco (Enter duplo).
 *
 * @param rawText - Letra bruta digitada no editor.
 * @returns Matriz de slides com suas respectivas linhas limpas.
 */
export function parseLyricsToBlocks(rawText: string): string[][] {
  return rawText
    .split(/\n\s*\n/)
    .map(block =>
      block
        .split('\n')
        .map(line => line.trim())
        .filter(Boolean),
    )
    .filter(lines => lines.length > 0);
}

/**
 * Codifica um array de bytes em string Base64 compatível com o navegador.
 *
 * @param bytes - Bytes binários do arquivo `.zip`.
 * @returns Representação Base64 do conteúdo binário.
 */
export function encodeBytesToBase64(bytes: Uint8Array): string {
  let binaryStr = '';
  for (let idx = 0; idx < bytes.length; idx++) {
    binaryStr += String.fromCharCode(bytes[idx] ?? 0);
  }
  return btoa(binaryStr);
}

/**
 * Constrói o payload validável de `Song` a partir dos dados preenchidos no editor.
 *
 * @param draft - Campos atuais do editor visual.
 * @returns Objeto `Song` pronto para persistência via API.
 */
export function buildEditorSongPayload(draft: EditorSongDraft): Song {
  const sections = draft.slides.map((lines, idx) => ({ id: `sec-${idx + 1}`, index: idx + 1, lines }));
  const cleanTitle = draft.title.trim();
  const songId = draft.songToEdit
    ? draft.songToEdit.id
    : `song-${cleanTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Date.now()}`;

  const defaultBackground = draft.chosenBg
    ? {
        type: draft.chosenBg.type === 'VIDEO' ? ('video' as const) : ('image' as const),
        source: `/api/media/stream/${encodeURIComponent(draft.chosenBg.id)}`,
        loop: draft.chosenBg.type === 'VIDEO',
        muted: true,
      }
    : undefined;

  return {
    id: songId,
    title: cleanTitle,
    artist: draft.artist.trim() || undefined,
    sections,
    defaultArrangement: sections.map(sec => sec.id),
    defaultBackground,
  };
}

/**
 * Consulta músicas online através da rota `/api/vagalume/search`.
 *
 * @param query - Termo de busca digitado pelo operador.
 * @returns Lista de resultados encontrados online.
 */
export async function searchOnlineSongs(query: string): Promise<OnlineSearchResult[]> {
  return httpClient.get<OnlineSearchResult[]>('/api/vagalume/search', {
    searchParams: { q: query.trim() },
  });
}

/**
 * Obtém a letra completa de uma música online através da rota `/api/vagalume/fetch`.
 *
 * @param musId - Identificador retornado pela busca online.
 * @returns Música estruturada pronta para pré-visualização ou importação.
 */
export async function fetchOnlineSong(musId: string): Promise<Song> {
  return httpClient.get<Song>('/api/vagalume/fetch', {
    searchParams: { musId },
  });
}

/**
 * Converte as seções estruturadas de uma música em texto plano separado por linhas em branco.
 *
 * @param song - Música a ser exibida no editor.
 * @returns Letra formatada para o campo de texto do editor.
 */
export function formatSongLyrics(song: Song): string {
  return song.sections.map(section => section.lines.join('\n')).join('\n\n');
}

/**
 * Extrai o ID da mídia de fundo padrão configurada para a música, se houver.
 *
 * @param song - Música em edição (opcional).
 * @returns ID da mídia ou string vazia.
 */
export function resolveSongBackgroundId(song: Song | null | undefined): string {
  const source = song?.defaultBackground?.source;
  if (!source) return '';
  return extractMediaIdFromSrc(source) ?? '';
}
