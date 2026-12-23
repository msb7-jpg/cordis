/**
 * @module slices/holyrics-import/daemon/holyrics-applier
 * @description Aplica seletivamente os itens aprovados de um scan do Holyrics nos repositórios reais do Cordis.
 */

import { basename, extname } from 'node:path';
import { createLogger } from '@cordis/core';
import type { BibleRepository } from '@slices/bible/daemon/bible-repository';
import { extractHolyricsBibBuffer } from '@slices/bible/daemon/bib-extractor';
import type { LiturgyRepository } from '@slices/liturgy/daemon/liturgy-repository';
import type { MediaRepository } from '@slices/media/daemon/media-repository';
import type { DisplayRepository } from '@slices/navigation/daemon/display-repository';
import type { SongHistoryRepository } from '@slices/songs/daemon/song-history-repository';
import type { SongRepository } from '@slices/songs/daemon/song-repository';
import { convertLegacySongToCordisSong } from '@slices/songs/daemon/importer/tag-cleaner';
import type { HolyricsApplyResult, ImportCategoryId } from '../contracts/holyrics-import-contracts';
import { applyThemeBackgroundHex } from './holyrics-mappers';
import { deleteStagedScan, getStagedScan, type StagedImportItem } from './holyrics-scanner';

const logger = createLogger('holyrics-applier');

interface HolyricsApplierDeps {
  songRepo: SongRepository;
  songHistoryRepo?: SongHistoryRepository;
  bibleRepo: BibleRepository;
  mediaRepo: MediaRepository;
  displayRepo: DisplayRepository;
  liturgyRepo?: LiturgyRepository;
}

interface ApplyOutcome {
  count: number;
  skippedReason?: string;
}

function applySongs(staged: StagedImportItem, deps: HolyricsApplierDeps, overwriteExisting: boolean): ApplyOutcome {
  let importedCount = 0;
  for (const rawSong of staged.songs ?? []) {
    const song = convertLegacySongToCordisSong(rawSong);
    if (!song.title || song.sections.length === 0) continue;
    if (!overwriteExisting && deps.songRepo.getById(song.id)) continue;
    deps.songRepo.upsertSong(song);
    importedCount += 1;
  }
  return importedCount === 0
    ? { count: 0, skippedReason: 'Todas as músicas já existiam ou estavam vazias.' }
    : { count: importedCount };
}

function applySongHistory(staged: StagedImportItem, deps: HolyricsApplierDeps): ApplyOutcome {
  const historyRepo = deps.songHistoryRepo;
  if (!historyRepo || !staged.songHistory) {
    return { count: 0, skippedReason: 'Repositório de histórico indisponível.' };
  }
  let importedPlays = 0;
  for (const [songId, dates] of Object.entries(staged.songHistory)) {
    const existingSong = deps.songRepo.getById(songId);
    const title = existingSong?.title ?? `Música Holyrics #${songId}`;
    const artist = existingSong?.artist ?? '';
    for (const isoDate of dates) {
      const playedAt = Date.parse(isoDate);
      if (Number.isNaN(playedAt)) continue;
      historyRepo.recordPlay(songId, title, artist, playedAt);
      importedPlays += 1;
    }
  }
  return { count: importedPlays };
}

function applyBibFile(staged: StagedImportItem, deps: HolyricsApplierDeps): ApplyOutcome {
  if (!staged.bibBytes || !staged.bibFileName) {
    return { count: 0, skippedReason: 'Arquivo .bib ausente.' };
  }
  const versionId = basename(staged.bibFileName, extname(staged.bibFileName)).toUpperCase().slice(0, 12);
  const extracted = extractHolyricsBibBuffer(Buffer.from(staged.bibBytes));
  deps.bibleRepo.seedFromExtractedData(extracted, versionId, extracted.version || versionId);
  return { count: extracted.verses.length };
}

function applyMediaFile(staged: StagedImportItem, deps: HolyricsApplierDeps): ApplyOutcome {
  if (!staged.mediaBytes || !staged.mediaFileName) {
    return { count: 0, skippedReason: 'Arquivo de mídia ausente.' };
  }
  deps.mediaRepo.saveUploadedMedia(
    staged.mediaFileName,
    Buffer.from(staged.mediaBytes),
    '',
    undefined,
    staged.mediaScope ?? 'MEDIA',
  );
  return { count: 1 };
}

function applySettings(staged: StagedImportItem, deps: HolyricsApplierDeps): ApplyOutcome {
  const patch = staged.settingsPatch;
  if (!patch || Object.keys(patch.projectorPatch).length === 0) {
    return { count: 0, skippedReason: 'Nenhum parâmetro compatível para aplicar.' };
  }
  const current = deps.displayRepo.getProjectorConfig();
  deps.displayRepo.saveProjectorConfig({ ...current, ...patch.projectorPatch });
  return { count: patch.mappedFields.length || 1 };
}

function applyTheme(staged: StagedImportItem, deps: HolyricsApplierDeps): ApplyOutcome {
  const patch = staged.themePatch;
  if (!patch) return { count: 0, skippedReason: 'Tema ausente.' };
  const currentProjector = deps.displayRepo.getProjectorConfig();
  deps.displayRepo.saveProjectorConfig({ ...currentProjector, ...patch.projectorPatch });
  if (patch.backgroundColorHex) {
    const currentTheme = deps.displayRepo.getGlobalTheme();
    deps.displayRepo.saveGlobalTheme(applyThemeBackgroundHex(currentTheme, patch.backgroundColorHex));
  }
  return { count: 1 };
}

function applyAnnouncements(staged: StagedImportItem, deps: HolyricsApplierDeps): ApplyOutcome {
  if (!deps.liturgyRepo || !staged.announcements) {
    return { count: 0, skippedReason: 'Roteiro indisponível para receber avisos.' };
  }
  deps.liturgyRepo.getCurrentLiturgy();
  for (const notice of staged.announcements) {
    deps.liturgyRepo.addItem({
      id: crypto.randomUUID(),
      type: 'TEXT',
      title: notice.title,
      content: notice.text
        .split(/\n\s*\n/)
        .map(block => block.trim())
        .filter(Boolean),
      category: 'ANNOUNCEMENT',
    });
  }
  logger.info({ count: staged.announcements.length }, 'Avisos do Holyrics adicionados ao roteiro.');
  return { count: staged.announcements.length };
}

function applySingleItem(
  staged: StagedImportItem,
  deps: HolyricsApplierDeps,
  overwriteExisting: boolean,
): ApplyOutcome {
  if (staged.songs && staged.songs.length > 0) return applySongs(staged, deps, overwriteExisting);
  if (staged.songHistory) return applySongHistory(staged, deps);
  if (staged.bibBytes && staged.bibFileName) return applyBibFile(staged, deps);
  if (staged.mediaBytes && staged.mediaFileName) return applyMediaFile(staged, deps);
  if (staged.settingsPatch) return applySettings(staged, deps);
  if (staged.themePatch) return applyTheme(staged, deps);
  if (staged.announcements) return applyAnnouncements(staged, deps);
  return { count: 0, skippedReason: 'Item sem ação de importação aplicável.' };
}

/**
 * Executa a importação efetiva dos itens selecionados de um `scanId` prévio.
 *
 * @param scanId - Identificador retornado na etapa de análise.
 * @param selectedItemIds - Lista de IDs de itens aprovados pelo operador.
 * @param overwriteExisting - Se verdadeiro, sobrescreve músicas já existentes com o mesmo ID.
 * @param deps - Repositórios ativos do daemon.
 * @returns Relatório detalhado com itens importados, ignorados e erros.
 */
export function applyHolyricsImport(
  scanId: string,
  selectedItemIds: string[],
  overwriteExisting: boolean,
  deps: HolyricsApplierDeps,
): HolyricsApplyResult {
  const stagedScan = getStagedScan(scanId);
  if (!stagedScan) {
    throw new Error('Sessão de importação expirada ou não encontrada. Execute uma nova análise.');
  }

  const imported: HolyricsApplyResult['imported'] = [];
  const skipped: HolyricsApplyResult['skipped'] = [];
  const errors: HolyricsApplyResult['errors'] = [];

  for (const itemId of selectedItemIds) {
    const preview = stagedScan.result.items.find(entry => entry.id === itemId);
    const staged = stagedScan.stagedItems.get(itemId);
    const category: ImportCategoryId = preview?.category ?? 'unsupported';
    const label = preview?.label ?? itemId;

    if (!staged || preview?.status === 'unsupported') {
      skipped.push({
        itemId,
        category,
        label,
        reason: preview?.warning ?? 'Item não suportado para importação automática.',
      });
      continue;
    }

    try {
      const outcome = applySingleItem(staged, deps, overwriteExisting);
      if (outcome.skippedReason) {
        skipped.push({ itemId, category, label, reason: outcome.skippedReason });
      } else {
        imported.push({ itemId, category, label, count: outcome.count });
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      logger.warn({ itemId, category, err }, 'Falha ao aplicar item importado do Holyrics');
      errors.push({ itemId, category, label, error: message });
    }
  }

  deleteStagedScan(scanId);

  return {
    imported,
    skipped,
    errors,
    totals: {
      importedItems: imported.length,
      importedRecords: imported.reduce((sum, entry) => sum + entry.count, 0),
      skippedItems: skipped.length,
      errorItems: errors.length,
    },
  };
}
