/**
 * @module slices/bible/daemon/bible-online-sources
 * @description Fontes públicas verificadas de traduções bíblicas (bolls.life e thiagobodruk/biblia), parsers e sanitização (RF-17).
 *
 * ## Notas:
 * - `NVI` em português vem de `thiagobodruk/biblia` — `bolls.life` `NVIPT.json` foi removido por DMCA e `NVI.json` é espanhol.
 * - Os textos de `bolls.life` contêm marcações (`<S>` Strong em KJV, `<sup>` notas em NAA) removidas por `sanitizeBibleVerseText`.
 */

import { CANONICAL_BOOK_LIST } from '../contracts/bible-books-catalog';
import type { ExtractedBibleData, ExtractedBibleVerse } from '../contracts/bible-contracts';

type OnlineSourceFormat = 'BOLLS' | 'THIAGO_BODRUK';

interface OnlineBibleSource {
  format: OnlineSourceFormat;
  url: string;
  language: string;
}

interface BollsVerseRow {
  book: number;
  chapter: number;
  verse: number;
  text: string;
}

const BOLLS_BASE_URL = 'https://bolls.life/static/translations';
const DOWNLOAD_TIMEOUT_MS = 25_000;
const MIN_FULL_BIBLE_VERSES = 20_000;

export const ONLINE_BIBLE_SOURCES: Readonly<Record<string, OnlineBibleSource>> = {
  NVI: {
    format: 'THIAGO_BODRUK',
    url: 'https://raw.githubusercontent.com/thiagobodruk/biblia/master/json/nvi.json',
    language: 'pt-BR',
  },
  ARA: { format: 'BOLLS', url: `${BOLLS_BASE_URL}/ARA.json`, language: 'pt-BR' },
  NAA: { format: 'BOLLS', url: `${BOLLS_BASE_URL}/NAA.json`, language: 'pt-BR' },
  NVT: { format: 'BOLLS', url: `${BOLLS_BASE_URL}/NVT.json`, language: 'pt-BR' },
  ARC: { format: 'BOLLS', url: `${BOLLS_BASE_URL}/ARC09.json`, language: 'pt-BR' },
  NTLH: { format: 'BOLLS', url: `${BOLLS_BASE_URL}/NTLH.json`, language: 'pt-BR' },
  KJA: { format: 'BOLLS', url: `${BOLLS_BASE_URL}/KJA.json`, language: 'pt-BR' },
  KJV: { format: 'BOLLS', url: `${BOLLS_BASE_URL}/KJV.json`, language: 'en-US' },
};

const HTML_ENTITIES: Readonly<Record<string, string>> = {
  '&amp;': '&',
  '&lt;': '<',
  '&gt;': '>',
  '&quot;': '"',
  '&#39;': "'",
  '&nbsp;': ' ',
};

/**
 * Remove números Strong (`<S>…</S>`), notas (`<sup>…</sup>`), demais tags HTML e entidades, colapsando espaços.
 *
 * @param rawText - Texto bruto do versículo.
 * @returns Texto limpo pronto para projeção e indexação FTS5.
 */
function sanitizeBibleVerseText(rawText: string): string {
  return rawText
    .replace(/<S>.*?<\/S>/gis, '')
    .replace(/<sup[^>]*>.*?<\/sup>/gis, '')
    .replace(/<[^>]+>/g, '')
    .replace(/&(?:amp|lt|gt|quot|#39|nbsp);/g, entity => HTML_ENTITIES[entity] ?? entity)
    .replace(/\s+/g, ' ')
    .replace(/\s+([,.;:!?])/g, '$1')
    .trim();
}

function buildCanonicalBooks(): ExtractedBibleData['books'] {
  return CANONICAL_BOOK_LIST.map(entry => ({
    number: entry.number,
    name: entry.name,
    abbreviation: entry.abbreviation,
    testament: entry.testament === 'AT' ? 'Antigo Testamento' : 'Novo Testamento',
    testamentAbbreviation: entry.testament,
  }));
}

function isBollsVerseRow(value: unknown): value is BollsVerseRow {
  if (typeof value !== 'object' || value === null) return false;
  const row = value as Record<string, unknown>;
  return (
    typeof row.book === 'number' &&
    typeof row.chapter === 'number' &&
    typeof row.verse === 'number' &&
    typeof row.text === 'string'
  );
}

/**
 * Converte o JSON de `bolls.life` (`[{ book, chapter, verse, text }]`) em `ExtractedBibleData` canônico.
 *
 * @param rawJson - JSON já decodificado.
 * @param versionId - Sigla da tradução.
 * @param language - Idioma da tradução.
 * @returns Dados prontos para `BibleRepository.seedFromExtractedData`.
 */
function parseBollsTranslationJson(rawJson: unknown, versionId: string, language: string): ExtractedBibleData {
  if (!Array.isArray(rawJson)) throw new Error(`Formato inválido recebido para ${versionId}.`);
  const verses: ExtractedBibleVerse[] = rawJson
    .filter(isBollsVerseRow)
    .filter(row => row.book >= 1 && row.book <= 66)
    .map(row => ({
      bookNumber: row.book,
      chapter: row.chapter,
      verse: row.verse,
      text: sanitizeBibleVerseText(row.text),
    }))
    .filter(item => item.text.length > 0);
  return { language, version: versionId, books: buildCanonicalBooks(), verses };
}

/**
 * Converte o JSON de `thiagobodruk/biblia` (`[{ abbrev, chapters: string[][] }]`, com BOM opcional) em `ExtractedBibleData`.
 *
 * @param rawPayload - Texto bruto (com BOM) ou JSON já decodificado.
 * @param versionId - Sigla da tradução.
 * @param language - Idioma da tradução.
 * @returns Dados prontos para `BibleRepository.seedFromExtractedData`.
 */
function parseThiagoBodrukTranslationJson(
  rawPayload: unknown,
  versionId: string,
  language: string,
): ExtractedBibleData {
  const decoded: unknown = typeof rawPayload === 'string' ? JSON.parse(rawPayload.replace(/^\uFEFF/, '')) : rawPayload;
  if (!Array.isArray(decoded)) throw new Error(`Formato inválido recebido para ${versionId}.`);
  const verses: ExtractedBibleVerse[] = [];
  decoded.slice(0, 66).forEach((bookEntry: unknown, bookIndex) => {
    const chapters = (bookEntry as { chapters?: unknown }).chapters;
    if (!Array.isArray(chapters)) return;
    chapters.forEach((chapterVerses: unknown, chapterIndex) => {
      if (!Array.isArray(chapterVerses)) return;
      chapterVerses.forEach((text: unknown, verseIndex) => {
        const clean = typeof text === 'string' ? sanitizeBibleVerseText(text) : '';
        if (clean)
          verses.push({ bookNumber: bookIndex + 1, chapter: chapterIndex + 1, verse: verseIndex + 1, text: clean });
      });
    });
  });
  return { language, version: versionId, books: buildCanonicalBooks(), verses };
}

async function requestSourcePayload(versionId: string, source: OnlineBibleSource, fetcher: typeof fetch) {
  let response: Response;
  try {
    response = await fetcher(source.url, { signal: AbortSignal.timeout(DOWNLOAD_TIMEOUT_MS) });
  } catch (error: unknown) {
    const reason = error instanceof Error ? error.message : String(error);
    throw new Error(`Não foi possível baixar ${versionId}: verifique a conexão com a internet (${reason}).`, {
      cause: error,
    });
  }
  if (!response.ok) {
    throw new Error(`Servidor de download respondeu HTTP ${response.status} ao baixar ${versionId}.`);
  }
  return response.text();
}

/**
 * Baixa, valida e converte uma tradução do catálogo online.
 *
 * @param versionId - Sigla da tradução (ex: `NAA`).
 * @param fetcher - Implementação de `fetch` (injetável em testes).
 * @returns Dados completos da tradução (≥ 20.000 versículos).
 */
export async function fetchOnlineBibleData(
  versionId: string,
  fetcher: typeof fetch = fetch,
): Promise<ExtractedBibleData> {
  const targetId = versionId.trim().toUpperCase();
  const source = ONLINE_BIBLE_SOURCES[targetId];
  if (!source) throw new Error(`A tradução ${targetId} não possui download online. Importe um arquivo .bib.`);

  const payload = await requestSourcePayload(targetId, source, fetcher);
  let extracted: ExtractedBibleData;
  try {
    extracted =
      source.format === 'BOLLS'
        ? parseBollsTranslationJson(JSON.parse(payload), targetId, source.language)
        : parseThiagoBodrukTranslationJson(payload, targetId, source.language);
  } catch (error: unknown) {
    const reason = error instanceof Error ? error.message : String(error);
    throw new Error(`Arquivo baixado para ${targetId} está corrompido (${reason}).`, { cause: error });
  }
  if (extracted.verses.length < MIN_FULL_BIBLE_VERSES) {
    throw new Error(`Download de ${targetId} incompleto: apenas ${extracted.verses.length} versículos recebidos.`);
  }
  return extracted;
}
