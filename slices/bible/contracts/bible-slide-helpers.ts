/**
 * @module slices/bible/contracts/bible-slide-helpers
 * @description Utilitário puro compartilhado para formatar slides e referências bíblicas (`Livro C:V · Versão`).
 */

import type { SlideItem } from '@cordis/core';
import type { BibleLookupResponse } from './bible-contracts';

/**
 * Formata a referência de um único versículo no padrão canônico de projeção.
 *
 * @param book - Nome do livro bíblico.
 * @param chapter - Número do capítulo.
 * @param verseNumber - Número do versículo.
 * @param version - Sigla da versão bíblica (ex: `ACF`).
 * @returns Referência formatada (ex: `João 3:2 · ACF`).
 */
export function formatSingleVerseReference(
  book: string,
  chapter: number,
  verseNumber: number,
  version: string,
): string {
  return `${book} ${chapter}:${verseNumber} · ${version}`;
}

/**
 * Constrói o vetor `SlideItem[]` canônico a partir de uma consulta bíblica, preservando versão secundária.
 *
 * @param lookup - Resposta da consulta bíblica.
 * @returns Slides prontos para projeção no telão.
 */
export function buildBiblePresentationSlides(lookup: BibleLookupResponse): SlideItem[] {
  return lookup.verses.map((verseItem, verseIndex) => {
    const secondaryVerse = lookup.secondaryVerses?.[verseIndex];
    return {
      content: [verseItem.text],
      secondaryContent: secondaryVerse ? [secondaryVerse.text] : undefined,
      reference: formatSingleVerseReference(lookup.book, lookup.chapter, verseItem.verse, lookup.version),
      secondaryReference:
        secondaryVerse && lookup.dualVersion
          ? formatSingleVerseReference(lookup.book, lookup.chapter, secondaryVerse.verse, lookup.dualVersion)
          : undefined,
    };
  });
}
