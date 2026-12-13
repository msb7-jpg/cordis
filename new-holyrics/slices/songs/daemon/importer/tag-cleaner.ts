/**
 * @module slices/songs/daemon/importer/tag-cleaner
 * @description Higienizador léxico de tags proprietárias do Holyrics (`<c>`, `<t>`, `<p>`, `##`) e conversor para `SongSchema` (RF-11).
 *
 * ## Referência no Código Original:
 * - `src/com/limagiran/holyrics/model/Music.java` (`getParagraphs()`, `getFormatting()`, `getOrder()`)
 * - `src/com/limagiran/holyrics/control/MusicController.java` (`Paragraph.TOKEN = "##"`, `getFormattingLabel()`)
 */

import type { LegacyHolyricsSong, Song, SongSection } from '../../contracts/song-contracts';

/**
 * Remove tags proprietárias inline do Holyrics (`<c>`, `</c>`, `<t>`, `</t>`, `<p>`, `</p>`, `<b>`, `<i>`)
 * e cabeçalhos de formatação `##...` de um bloco de letra.
 *
 * @param rawText - Texto bruto contendo marcações legadas do Holyrics.
 * @returns Texto limpo e normalizado para projeção.
 */
export function cleanHolyricsTags(rawText: string): string {
  return rawText
    .replace(/<\/?(?:c|t|p|b|i|u|font|span|color)(?:\s[^>]*)?>/gi, '')
    .replace(/<[ct][^>]*>/gi, '')
    .replace(/^##[^\n]*$/gm, '')
    .replace(/<#4\(\|<-?\|3\|_@>/g, '\n')
    .replace(/\r\n/g, '\n')
    .trim();
}

function extractFormattingTag(formatLine?: string): string | undefined {
  if (!formatLine) return undefined;
  const match = formatLine.match(/\(([^)]+)\)/);
  return match?.[1] ? match[1].trim().toUpperCase() : undefined;
}

function buildSectionsFromParagraphs(rawParagraphs: string[], formatLines: string[]): SongSection[] {
  const sections: SongSection[] = [];
  for (let idx = 0; idx < rawParagraphs.length; idx++) {
    const rawParagraph = rawParagraphs[idx];
    if (!rawParagraph) continue;
    const cleanedBlock = cleanHolyricsTags(rawParagraph);
    if (!cleanedBlock) continue;

    const lines = cleanedBlock
      .split('\n')
      .map(line => line.trim())
      .filter(line => line.length > 0);
    if (lines.length === 0) continue;

    const sectionIndex = sections.length + 1;
    const tagLabel = extractFormattingTag(formatLines[idx]);
    sections.push({
      id: `s${sectionIndex}`,
      index: sectionIndex,
      lines,
      tags: tagLabel ? [tagLabel] : undefined,
    });
  }
  return sections;
}

function resolveDefaultArrangement(order: number[] | undefined, sections: SongSection[]): string[] | undefined {
  if (!order || order.length === 0) return undefined;
  const mappedOrder = order
    .map(orderIdx => sections[orderIdx]?.id)
    .filter((sectionId): sectionId is string => Boolean(sectionId));
  return mappedOrder.length > 0 ? mappedOrder : undefined;
}

/**
 * Converte uma estrutura `LegacyHolyricsSong` (de JSON ou arquivo `.txt`/`.muf`) para o modelo canônico `Song` do LumenLite.
 *
 * @param legacy - Objeto de música no formato do Holyrics original.
 * @returns Entidade `Song` higienizada e pronta para o SQLite FTS5.
 */
export function convertLegacySongToLumenSong(legacy: LegacyHolyricsSong): Song {
  const rawParagraphs = legacy.lyrics.replace(/\r\n/g, '\n').split(/\n{2,}/);
  const formatLines = (legacy.formatting || '').replace(/\r\n/g, '\n').split('\n');
  const sections = buildSectionsFromParagraphs(rawParagraphs, formatLines);
  const defaultArrangement = resolveDefaultArrangement(legacy.order, sections);

  const slugTitle = legacy.title
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

  const songId = legacy.id ? `holyrics-${String(legacy.id)}` : `holyrics-${slugTitle || Date.now()}`;
  const cleanTitle = cleanHolyricsTags(legacy.title);

  return {
    id: songId,
    title: cleanTitle || 'Sem Título',
    artist: cleanHolyricsTags(legacy.artist || '') || 'Desconhecido',
    sections: sections.length > 0 ? sections : [{ id: 's1', index: 1, lines: [cleanTitle || 'Letra vazia'] }],
    defaultArrangement,
  };
}

/**
 * Faz parsing de um arquivo de texto exportado pelo Holyrics (`Music.getMusic()`):
 * Formato:
 * Artista: Nome do Artista
 * Título: Nome da Música
 *
 * Estrofe 1...
 *
 * @param textContent - Conteúdo do arquivo `.txt` exportado pelo Holyrics.
 * @param fallbackFilename - Nome do arquivo caso o cabeçalho não esteja presente.
 * @returns Objeto `LegacyHolyricsSong` extraído.
 */
export function parseHolyricsTxtSong(textContent: string, fallbackFilename = 'Musica Importada'): LegacyHolyricsSong {
  const normalized = textContent.replace(/\r\n/g, '\n').trim();
  const lines = normalized.split('\n');

  let artist = '';
  let title = '';
  let bodyStartIndex = 0;

  for (let idx = 0; idx < Math.min(lines.length, 6); idx++) {
    const line = (lines[idx] ?? '').trim();
    const artistMatch = line.match(/^(?:Artista|Artist|Autor)\s*:\s*(.+)$/i);
    const titleMatch = line.match(/^(?:T[íi]tulo|Title)\s*:\s*(.+)$/i);

    if (artistMatch?.[1]) {
      artist = artistMatch[1].trim();
      bodyStartIndex = idx + 1;
    } else if (titleMatch?.[1]) {
      title = titleMatch[1].trim();
      bodyStartIndex = idx + 1;
    } else if (line.startsWith('Nota:') || line.startsWith('Note:')) {
      bodyStartIndex = idx + 1;
    }
  }

  const lyricsBody = lines.slice(bodyStartIndex).join('\n').trim();
  const fallbackClean = fallbackFilename.replace(/\.(txt|json|muf)$/i, '');

  return {
    title: title || fallbackClean,
    artist: artist || 'Importado Holyrics',
    lyrics: lyricsBody || normalized,
    formatting: '',
    order: [],
    note: '',
    language: 'pt-BR',
  };
}
