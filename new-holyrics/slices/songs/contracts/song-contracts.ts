/**
 * @module slices/songs/contracts/song-contracts
 * @description Contratos Zod v4 para músicas, busca FTS5, importação legada do Holyrics (RF-11) e histórico de execução (RF-12).
 */

import { z } from 'zod';

const SongSectionSchema = z.object({
  id: z.string(),
  index: z.number().int().positive(),
  lines: z.array(z.string()),
  tags: z.array(z.string()).optional(),
});

/**
 * Estrofe ou seção numerada de uma música.
 */
export type SongSection = z.infer<typeof SongSectionSchema>;

const SongBackgroundSchema = z.object({
  type: z.enum(['color', 'image', 'video']),
  source: z.string(),
  muted: z.boolean().optional(),
  loop: z.boolean().optional(),
});

export const SongSchema = z.object({
  id: z.string(),
  title: z.string(),
  artist: z.string().optional(),
  bpm: z.number().optional(),
  timeSignature: z.string().optional(),
  sections: z.array(SongSectionSchema),
  defaultArrangement: z.array(z.string()).optional(),
  defaultBackground: SongBackgroundSchema.optional(),
});

/**
 * Entidade canônica de música no LumenLite.
 */
export type Song = z.infer<typeof SongSchema>;

export const SongSearchResultSchema = z.object({
  id: z.string(),
  title: z.string(),
  artist: z.string().optional(),
  snippet: z.string().optional(),
});

/**
 * Resultado resumido de busca FTS5 no acervo de músicas.
 */
export type SongSearchResult = z.infer<typeof SongSearchResultSchema>;

/**
 * Estrutura bruta de música legada exportada pelo Holyrics (`Music.java`).
 */
export const LegacyHolyricsSongSchema = z.object({
  id: z.union([z.number(), z.string()]).optional(),
  title: z.string(),
  artist: z.string().optional().default(''),
  lyrics: z.string(),
  formatting: z.string().optional().default(''),
  order: z.array(z.number()).optional().default([]),
  note: z.string().optional().default(''),
  language: z.string().optional().default('pt-BR'),
});

/**
 * Música no formato bruto legado exportado pelo Holyrics.
 */
export type LegacyHolyricsSong = z.infer<typeof LegacyHolyricsSongSchema>;

/**
 * Relatório de importação em lote de músicas do Holyrics (RF-11).
 */
export const SongImportReportSchema = z.object({
  importedCount: z.number(),
  skippedCount: z.number(),
  songs: z.array(SongSchema),
});

/**
 * Relatório sumarizado de uma importação em lote de músicas.
 */
export type SongImportReport = z.infer<typeof SongImportReportSchema>;

/**
 * Registro individual de histórico de execução de hino/música (RF-12 - `History.java`).
 */
export const SongHistoryEntrySchema = z.object({
  id: z.string(),
  songId: z.string(),
  title: z.string(),
  artist: z.string().optional(),
  playedAt: z.number(),
});

/**
 * Registro cronológico de uma execução de música no culto.
 */
export type SongHistoryEntry = z.infer<typeof SongHistoryEntrySchema>;

/**
 * Estatística agregada de frequência de uso de cada música no culto (RF-12).
 */
export const SongUsageStatSchema = z.object({
  songId: z.string(),
  title: z.string(),
  artist: z.string().optional(),
  playCount: z.number(),
  lastPlayedAt: z.number(),
});

/**
 * Estatística agregada de frequência de uso de uma música.
 */
export type SongUsageStat = z.infer<typeof SongUsageStatSchema>;
