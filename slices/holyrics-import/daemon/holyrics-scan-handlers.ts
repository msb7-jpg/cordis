/**
 * @module slices/holyrics-import/daemon/holyrics-scan-handlers
 * @description Handlers especializados por tipo de arquivo para a varredura de backups/pastas do Holyrics.
 */

import { basename, extname } from 'node:path';
import { Database } from 'bun:sqlite';
import { strFromU8 } from 'fflate';
import { createLogger } from '@cordis/core';
import type { LegacyHolyricsSong } from '@slices/songs/contracts/song-contracts';
import type { ImportCategoryId, ImportItemPreview, UnsupportedFileEntry } from '../contracts/holyrics-import-contracts';
import { HOLYRICS_HLY_PASSPHRASE, decryptHolyricsBytes, decryptHolyricsMusicBase64 } from './holyrics-crypto';
import {
  mapJavaAnnouncements,
  mapJavaMusicToLegacySong,
  mapJavaSettingsToPatch,
  mapJavaThemeToPatch,
  parseJavaProperties,
  type MappedAnnouncement,
  type MappedSettingsPatch,
  type MappedThemePatch,
} from './holyrics-mappers';
import { classifyAssetOrUnsupportedFile } from './holyrics-media-handlers';
import { parseJavaSerializedStream } from './java-serialization';

const logger = createLogger('holyrics-scan-handlers');
const THEME_EXTS = new Set(['.thf']);

/** Payload preparado em memória aguardando confirmação em `POST /api/holyrics-import/apply`. */
export interface StagedImportItem {
  id: string;
  category: ImportCategoryId;
  label: string;
  sourcePath: string;
  songs?: LegacyHolyricsSong[];
  songHistory?: Record<string, string[]>;
  bibBytes?: Uint8Array;
  bibFileName?: string;
  mediaBytes?: Uint8Array;
  mediaFileName?: string;
  mediaScope?: 'MEDIA' | 'WORSHIP_BG';
  settingsPatch?: MappedSettingsPatch;
  themePatch?: MappedThemePatch;
  announcements?: MappedAnnouncement[];
}

/** Arquivo bruto carregado de `.hbac`, `.zip`, upload ou pasta local. */
export interface RawScannedFile {
  path: string;
  bytes: Uint8Array;
}

/** Contexto acumulador compartilhado pelos handlers de varredura. */
export interface ScanCollector {
  scanId: string;
  items: ImportItemPreview[];
  warnings: string[];
  skippedUnsupportedFiles: UnsupportedFileEntry[];
  registerItem: (preview: ImportItemPreview, staged?: StagedImportItem) => void;
}

function extractSongsFromSqliteDb(dbBytes: Uint8Array): LegacyHolyricsSong[] {
  const database = Database.deserialize(dbBytes);
  try {
    const rows = database.query('SELECT _id, music FROM music').all() as Array<{ _id: number; music: string }>;
    const songs: LegacyHolyricsSong[] = [];
    for (const row of rows) {
      if (!row.music || typeof row.music !== 'string') continue;
      try {
        const song = mapJavaMusicToLegacySong(parseJavaSerializedStream(decryptHolyricsMusicBase64(row.music)));
        if (song) songs.push(song);
      } catch (err) {
        logger.debug({ songId: row._id, err }, 'Falha ao desserializar música individual do database.db');
      }
    }
    return songs;
  } finally {
    database.close();
  }
}

function handleDatabaseFile(file: RawScannedFile, normalizedPath: string, collector: ScanCollector): void {
  try {
    const songs = extractSongsFromSqliteDb(file.bytes);
    if (songs.length === 0) return;
    const itemId = `songs-db-${collector.scanId.slice(0, 6)}`;
    collector.registerItem(
      {
        id: itemId,
        category: 'songs',
        status: 'importable',
        label: `Banco de músicas (${songs.length} música${songs.length === 1 ? '' : 's'})`,
        sourcePath: normalizedPath,
        detail: 'Extraído e descriptografado de database.db (tabela music).',
        selectedByDefault: true,
        count: songs.length,
      },
      { id: itemId, category: 'songs', label: 'Banco de músicas (database.db)', sourcePath: normalizedPath, songs },
    );
  } catch (err) {
    collector.warnings.push(`Não foi possível ler database.db: ${err instanceof Error ? err.message : String(err)}`);
  }
}

function handleHistoryFile(file: RawScannedFile, normalizedPath: string, collector: ScanCollector): void {
  try {
    const parsed = JSON.parse(strFromU8(file.bytes)) as Record<string, unknown>;
    const historyMap: Record<string, string[]> = {};
    let totalPlays = 0;
    for (const [songId, dates] of Object.entries(parsed)) {
      if (!Array.isArray(dates)) continue;
      const validDates = dates.filter((entry): entry is string => typeof entry === 'string');
      if (validDates.length === 0) continue;
      historyMap[songId] = validDates;
      totalPlays += validDates.length;
    }
    if (totalPlays === 0) return;
    const itemId = `history-${collector.scanId.slice(0, 6)}`;
    collector.registerItem(
      {
        id: itemId,
        category: 'songHistory',
        status: 'importable',
        label: `Histórico de execuções (${totalPlays} registro${totalPlays === 1 ? '' : 's'})`,
        sourcePath: normalizedPath,
        detail: `${Object.keys(historyMap).length} música(s) com histórico em history.json.`,
        selectedByDefault: true,
        count: totalPlays,
      },
      {
        id: itemId,
        category: 'songHistory',
        label: 'Histórico de músicas',
        sourcePath: normalizedPath,
        songHistory: historyMap,
      },
    );
  } catch {
    collector.warnings.push(`Arquivo history.json inválido em ${normalizedPath}.`);
  }
}

function handleSettingsFile(file: RawScannedFile, normalizedPath: string, collector: ScanCollector): void {
  try {
    const patch = mapJavaSettingsToPatch(
      parseJavaSerializedStream(decryptHolyricsBytes(file.bytes, HOLYRICS_HLY_PASSPHRASE)),
    );
    const itemId = `settings-${collector.scanId.slice(0, 6)}`;
    collector.registerItem(
      {
        id: itemId,
        category: 'projectorDisplay',
        status: 'partial',
        label: 'Configurações globais (set.hly)',
        sourcePath: normalizedPath,
        detail:
          patch.mappedFields.length > 0
            ? `Campos compatíveis: ${patch.mappedFields.join(', ')}.`
            : 'Arquivo lido; poucos parâmetros possuem equivalente direto no Cordis.',
        warning:
          patch.unmappedFields.length > 0
            ? `Ignorados por segurança/escopo legado: ${patch.unmappedFields.slice(0, 5).join(', ')}.`
            : 'Credenciais, senhas remotas e caminhos locais do Swing não são importados.',
        selectedByDefault: Object.keys(patch.projectorPatch).length > 0,
        count: patch.mappedFields.length,
      },
      {
        id: itemId,
        category: 'projectorDisplay',
        label: 'Configurações globais (set.hly)',
        sourcePath: normalizedPath,
        settingsPatch: patch,
      },
    );
  } catch (err) {
    collector.registerItem({
      id: `settings-err-${collector.scanId.slice(0, 6)}`,
      category: 'unsupported',
      status: 'unsupported',
      label: 'Configurações globais (set.hly)',
      sourcePath: normalizedPath,
      detail: 'Falha ao descriptografar/desserializar set.hly.',
      warning: err instanceof Error ? err.message : 'Formato de versão incompatível.',
      selectedByDefault: false,
    });
  }
}

function handleThemeFile(
  file: RawScannedFile,
  normalizedPath: string,
  fileName: string,
  collector: ScanCollector,
): void {
  try {
    const parsed = parseJavaSerializedStream(decryptHolyricsBytes(file.bytes, HOLYRICS_HLY_PASSPHRASE));
    const rawThemes = Array.isArray(parsed) ? parsed : [parsed];
    rawThemes.forEach((rawTheme, index) => {
      const patch = mapJavaThemeToPatch(rawTheme, `Tema ${fileName} ${index + 1}`);
      if (!patch) return;
      const itemId = `theme-${collector.items.length}`;
      collector.registerItem(
        {
          id: itemId,
          category: 'themes',
          status: 'partial',
          label: patch.themeName,
          sourcePath: normalizedPath,
          detail: `Fonte: ${patch.projectorPatch.fontFamily ?? 'padrão'}, cor: ${patch.projectorPatch.textColor ?? '#FFFFFF'}${patch.backgroundColorHex ? `, fundo: ${patch.backgroundColorHex}` : ''}.`,
          warning:
            patch.warnings.join(' ') ||
            'O Cordis aplica um Tema Global único; o tema selecionado sobrescreverá o atual.',
          selectedByDefault: index === 0,
          count: 1,
        },
        { id: itemId, category: 'themes', label: patch.themeName, sourcePath: normalizedPath, themePatch: patch },
      );
    });
  } catch (err) {
    collector.warnings.push(
      `Não foi possível ler ${normalizedPath}: ${err instanceof Error ? err.message : String(err)}`,
    );
  }
}

function handleAnnouncementFile(file: RawScannedFile, normalizedPath: string, collector: ScanCollector): void {
  try {
    const announcements = mapJavaAnnouncements(
      parseJavaSerializedStream(decryptHolyricsBytes(file.bytes, HOLYRICS_HLY_PASSPHRASE)),
    );
    if (announcements.length === 0) return;
    const itemId = `announcements-${collector.scanId.slice(0, 6)}`;
    collector.registerItem(
      {
        id: itemId,
        category: 'announcements',
        status: 'partial',
        label: `Avisos e textos rápidos (${announcements.length})`,
        sourcePath: normalizedPath,
        detail: 'Extraídos como anotações de texto para o Roteiro Litúrgico.',
        warning: 'Animações/imagens específicas do banner Swing não são preservadas.',
        selectedByDefault: false,
        count: announcements.length,
      },
      {
        id: itemId,
        category: 'announcements',
        label: 'Avisos (announcement.hly)',
        sourcePath: normalizedPath,
        announcements,
      },
    );
  } catch {
    collector.skippedUnsupportedFiles.push({
      path: normalizedPath,
      reason: 'Não foi possível ler announcement.hly nesta versão do formato.',
    });
  }
}

/**
 * Classifica e registra um arquivo individual encontrado durante a análise do Holyrics.
 *
 * @param file - Arquivo bruto com caminho relativo e bytes.
 * @param collector - Acumulador de itens, avisos e staging.
 */
export function classifyScannedFile(file: RawScannedFile, collector: ScanCollector): void {
  const normalizedPath = file.path.replace(/\\/g, '/');
  const fileName = basename(normalizedPath);
  const lowerName = fileName.toLowerCase();
  const ext = extname(lowerName);

  if (lowerName.endsWith('/database.db') || lowerName === 'database.db'.toString()) {
    handleDatabaseFile(file, normalizedPath, collector);
    return;
  }
  if (lowerName.endsWith('/history.json') || lowerName === 'history.json'.toString()) {
    handleHistoryFile(file, normalizedPath, collector);
    return;
  }
  if (lowerName.endsWith('/set.hly') || lowerName === 'set.hly'.toString()) {
    handleSettingsFile(file, normalizedPath, collector);
    return;
  }
  if (lowerName.endsWith('themes.hly') || THEME_EXTS.has(ext)) {
    handleThemeFile(file, normalizedPath, fileName, collector);
    return;
  }
  if (lowerName.endsWith('announcement.hly')) {
    handleAnnouncementFile(file, normalizedPath, collector);
    return;
  }
  if (lowerName.endsWith('config.properties')) {
    const propKeys = Object.keys(parseJavaProperties(strFromU8(file.bytes)));
    collector.registerItem({
      id: `props-${collector.scanId.slice(0, 6)}`,
      category: 'projectorDisplay',
      status: 'partial',
      label: `config.properties (${propKeys.length} chave${propKeys.length === 1 ? '' : 's'})`,
      sourcePath: normalizedPath,
      detail: `Chaves detectadas: ${propKeys.slice(0, 6).join(', ') || 'nenhuma'}.`,
      warning: 'A maioria das chaves em config.properties é exclusiva da interface Java Swing.',
      selectedByDefault: false,
      count: propKeys.length,
    });
    return;
  }
  classifyAssetOrUnsupportedFile(file, normalizedPath, collector);
}
