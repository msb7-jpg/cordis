/**
 * @module slices/bible/contracts
 * @description Contratos de dados e schemas Zod v4 para o motor bíblico, Dual Version (RF-14) e Gerenciador de Downloads (RF-17).
 */

import { z } from 'zod';

/**
 * Candidato de livro bíblico retornado em casos de ambiguidade léxica (ex: "jo" → João / Jó).
 */
export interface AmbiguousBookCandidate {
  number: number;
  name: string;
  abbreviation: string;
}

/**
 * Referência bíblica estruturada retornada pelo micro-parser léxico.
 */
export interface ParsedVerseRef {
  raw: string;
  normalized: string;
  book: string;
  bookNumber?: number;
  chapter: number;
  verseStart: number;
  verseEnd?: number;
  isChapterOnly?: boolean;
  isAmbiguous?: boolean;
  ambiguousBooks?: AmbiguousBookCandidate[];
}

const BibleVerseSchema = z.object({
  id: z.string(),
  bibleId: z.string(),
  bookNumber: z.number().int().positive(),
  bookName: z.string(),
  bookAbbrev: z.string(),
  chapter: z.number().int().positive(),
  verse: z.number().int().positive(),
  text: z.string(),
});

/**
 * Versículo bíblico persistido no repositório SQLite.
 */
export type BibleVerse = z.infer<typeof BibleVerseSchema>;

export const BibleSearchResultSchema = z.object({
  id: z.string(),
  bibleId: z.string(),
  reference: z.string(),
  bookName: z.string(),
  chapter: z.number().int().positive(),
  verse: z.number().int().positive(),
  text: z.string(),
  snippet: z.string().optional(),
});

/**
 * Resultado de busca textual FTS5 na Bíblia.
 */
export type BibleSearchResult = z.infer<typeof BibleSearchResultSchema>;

export const BibleVersionSummarySchema = z.object({
  id: z.string(),
  name: z.string(),
  abbrev: z.string(),
  language: z.string(),
  verseCount: z.number().int(),
});

/**
 * Resumo de uma tradução bíblica instalada.
 */
export type BibleVersionSummary = z.infer<typeof BibleVersionSummarySchema>;

export const BibleLookupResponseSchema = z.object({
  reference: z.string(),
  book: z.string(),
  chapter: z.number().int().positive(),
  verseStart: z.number().int().positive(),
  verseEnd: z.number().int().positive().optional(),
  version: z.string(),
  verses: z.array(BibleVerseSchema),
  dualVersion: z.string().optional(),
  secondaryVerses: z.array(BibleVerseSchema).optional(),
});

/**
 * Resposta de consulta por referência bíblica, incluindo suporte a Dual Version.
 */
export type BibleLookupResponse = z.infer<typeof BibleLookupResponseSchema>;

/**
 * Resumo de um livro bíblico instalado com a contagem de capítulos.
 */
export const BibleBookSummarySchema = z.object({
  number: z.number().int().positive(),
  name: z.string(),
  abbrev: z.string(),
  testament: z.string(),
  chaptersCount: z.number().int().nonnegative(),
});

/** Metadados resumidos de um livro bíblico para navegação guiada. */
export type BibleBookSummary = z.infer<typeof BibleBookSummarySchema>;

/**
 * Resposta de sugestão progressiva unificada (livros compatíveis, versículos e referência resolvida).
 */
export const BibleSuggestResponseSchema = z.object({
  query: z.string(),
  version: z.string(),
  books: z.array(BibleBookSummarySchema),
  verses: z.array(BibleSearchResultSchema),
  resolvedLookup: BibleLookupResponseSchema.optional(),
  isAmbiguousBook: z.boolean().optional(),
  selectedBookNumber: z.number().int().positive().optional(),
  parsedChapter: z.number().int().positive().optional(),
  parsedVerseStart: z.number().int().positive().optional(),
  parsedVerseEnd: z.number().int().positive().optional(),
});

/** Resposta de sugestão inteligente para busca bíblica desktop e móvel. */
export type BibleSuggestResponse = z.infer<typeof BibleSuggestResponseSchema>;

/**
 * Item do catálogo de traduções bíblicas disponíveis para download/instalação (baseado em `AvailableDownloads.java` - RF-17).
 */
export const AvailableBibleDownloadItemSchema = z.object({
  id: z.string(),
  name: z.string(),
  abbrev: z.string(),
  language: z.string(),
  installed: z.boolean(),
  verseCount: z.number().int(),
  source: z.enum(['BUNDLED', 'ONLINE', 'CUSTOM']).optional(),
});

/**
 * Item do catálogo de downloads de traduções bíblicas.
 */
export type AvailableBibleDownloadItem = z.infer<typeof AvailableBibleDownloadItemSchema>;

/**
 * Metadados de um livro extraído de um arquivo `.bib` legado.
 */
export interface ExtractedBibleBook {
  number: number;
  name: string;
  abbreviation: string;
  testament: string;
  testamentAbbreviation: string;
}

/**
 * Versículo bruto extraído de um arquivo `.bib` legado.
 */
export interface ExtractedBibleVerse {
  bookNumber: number;
  chapter: number;
  verse: number;
  text: string;
}

/**
 * Estrutura completa extraída de um arquivo `.bib` legado do Holyrics.
 */
export interface ExtractedBibleData {
  language: string;
  version: string;
  books: ExtractedBibleBook[];
  verses: ExtractedBibleVerse[];
}
