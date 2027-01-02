/**
 * @module slices/bible/ui/hooks/verse-range-helpers
 * @description Funções puras para normalização, formatação e recorte de intervalos contíguos de versículos (X–Y).
 */

import type { BibleLookupResponse } from '../../contracts/bible-contracts';

/**
 * Intervalo contíguo normalizado de versículos (`start <= end`, 1-indexed).
 */
export interface VerseRangeBounds {
  start: number;
  end: number;
}

/**
 * Restringe um número de versículo ao intervalo válido `[1, maxVerse]`.
 *
 * @param verseNumber - Número do versículo informado.
 * @param maxVerse - Quantidade total de versículos do capítulo.
 * @returns Número clamped válido.
 */
export function clampVerseNumber(verseNumber: number, maxVerse: number): number {
  const safeMax = Math.max(1, maxVerse);
  return Math.max(1, Math.min(safeMax, Math.trunc(verseNumber)));
}

/**
 * Normaliza e ordena um intervalo entre um versículo âncora e um alvo (`Shift+Clique`).
 *
 * @param anchor - Primeiro versículo selecionado.
 * @param target - Segundo versículo selecionado.
 * @param maxVerse - Quantidade máxima de versículos do capítulo.
 * @returns Limites ordenados `{ start, end }`.
 */
export function normalizeVerseRange(anchor: number, target: number, maxVerse: number): VerseRangeBounds {
  const safeAnchor = clampVerseNumber(anchor, maxVerse);
  const safeTarget = clampVerseNumber(target, maxVerse);
  return {
    start: Math.min(safeAnchor, safeTarget),
    end: Math.max(safeAnchor, safeTarget),
  };
}

/**
 * Formata a referência humana de um capítulo, versículo único ou intervalo `X–Y`.
 *
 * @param bookName - Nome canônico do livro.
 * @param chapter - Número do capítulo.
 * @param range - Intervalo selecionado ou null para o capítulo inteiro.
 * @param totalVerses - Total de versículos do capítulo.
 * @returns Referência formatada (ex: "Jó 3:1-10", "João 3:16" ou "Salmos 23:1-6").
 */
export function formatVerseSelectionReference(
  bookName: string,
  chapter: number,
  range: VerseRangeBounds | null,
  totalVerses: number,
): string {
  if (!range) {
    return totalVerses > 0 ? `${bookName} ${chapter}:1-${totalVerses}` : `${bookName} ${chapter}`;
  }
  if (range.start === range.end) {
    return `${bookName} ${chapter}:${range.start}`;
  }
  return `${bookName} ${chapter}:${range.start}-${range.end}`;
}

/**
 * Constrói um `BibleLookupResponse` recortado para um intervalo específico (preservando Dual Version alinhada).
 *
 * @param chapterLookup - Consulta do capítulo completo ou passagem carregada.
 * @param range - Intervalo desejado ou null para retornar a consulta original.
 * @returns Resposta pronta para projeção ou adição ao roteiro.
 */
export function buildRangeLookup(
  chapterLookup: BibleLookupResponse,
  range: VerseRangeBounds | null,
): BibleLookupResponse {
  if (!range) return chapterLookup;

  const filteredIndices: number[] = [];
  for (let index = 0; index < chapterLookup.verses.length; index++) {
    const verseItem = chapterLookup.verses[index];
    if (verseItem && verseItem.verse >= range.start && verseItem.verse <= range.end) {
      filteredIndices.push(index);
    }
  }

  const verses = filteredIndices
    .map(index => chapterLookup.verses[index])
    .filter((entry): entry is NonNullable<typeof entry> => entry !== undefined);
  if (verses.length === 0) return chapterLookup;

  const secondaryVerses = chapterLookup.secondaryVerses
    ? filteredIndices
        .map(index => chapterLookup.secondaryVerses?.[index])
        .filter((entry): entry is NonNullable<typeof entry> => entry !== undefined)
    : undefined;

  const firstVerse = verses[0];
  const lastVerse = verses[verses.length - 1];
  const verseStart = firstVerse ? firstVerse.verse : range.start;
  const verseEnd = lastVerse && lastVerse.verse > verseStart ? lastVerse.verse : undefined;
  const reference =
    verseEnd !== undefined
      ? `${chapterLookup.book} ${chapterLookup.chapter}:${verseStart}-${verseEnd}`
      : `${chapterLookup.book} ${chapterLookup.chapter}:${verseStart}`;

  return {
    ...chapterLookup,
    reference,
    verseStart,
    verseEnd,
    verses,
    secondaryVerses: secondaryVerses && secondaryVerses.length > 0 ? secondaryVerses : undefined,
  };
}

/**
 * Payload de referência bíblica gravado em `DataTransfer` durante operações de Drag & Drop.
 */
interface BibleDragPayload {
  reference: string;
  version: string;
  dualVersion?: string;
}

/**
 * Serializa uma passagem bíblica (`application/cordis-item`) no `DataTransfer` para inserção no Roteiro.
 *
 * @param dataTransfer - Objeto nativo de transferência do evento `dragstart`.
 * @param payload - Referência, versão principal e tradução secundária opcional.
 */
export function writeBibleDragData(dataTransfer: DataTransfer, payload: BibleDragPayload): void {
  dataTransfer.effectAllowed = 'copyMove';
  dataTransfer.setData(
    'application/cordis-item',
    JSON.stringify({
      type: 'BIBLE',
      title: `Leitura: ${payload.reference}`,
      reference: payload.reference,
      version: payload.version,
      dualVersion: payload.dualVersion || undefined,
    }),
  );
}

/**
 * Resolve a referência efetiva ao iniciar o arraste de um versículo (intervalo completo ou versículo único).
 *
 * @param bookName - Nome canônico do livro.
 * @param chapter - Número do capítulo.
 * @param verseNumber - Versículo onde o arraste começou.
 * @param selectedRange - Intervalo selecionado atualmente (se houver).
 * @param maxVerse - Último versículo do capítulo.
 * @returns Referência formatada a enviar no payload de Drag & Drop.
 */
export function resolveBibleDragReference(
  bookName: string,
  chapter: number,
  verseNumber: number,
  selectedRange: VerseRangeBounds | null,
  maxVerse: number,
): string {
  const isMultiRangeDrag =
    selectedRange !== null &&
    selectedRange.start < selectedRange.end &&
    verseNumber >= selectedRange.start &&
    verseNumber <= selectedRange.end;
  if (isMultiRangeDrag) {
    return formatVerseSelectionReference(bookName, chapter, selectedRange, maxVerse);
  }
  return `${bookName} ${chapter}:${verseNumber}`;
}
