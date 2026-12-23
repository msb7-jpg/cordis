/**
 * @module slices/media/daemon/media-playlists-store
 * @description Persistência atômica de playlists de áudio em `media-playlists.json`.
 */

import { existsSync, readFileSync, renameSync, unlinkSync, writeFileSync } from 'node:fs';
import { createLogger } from '@cordis/core';
import { AudioPlaylistSchema, DEFAULT_AUDIO_PLAYLISTS, type AudioPlaylist } from '../contracts/media-contracts';

const logger = createLogger('media-repo');

/**
 * Grava playlists de áudio atomicamente em disco (`.tmp` seguido de rename).
 *
 * @param filePath - Caminho absoluto do arquivo `media-playlists.json`.
 * @param playlists - Lista de playlists a persistir.
 * @returns Lista de playlists validada com Zod.
 */
export function savePlaylistsAtomically(filePath: string, playlists: AudioPlaylist[]): AudioPlaylist[] {
  const validated = playlists.map(entry => AudioPlaylistSchema.parse(entry));
  const tempPath = `${filePath}.tmp`;

  try {
    writeFileSync(tempPath, JSON.stringify(validated, null, 2), 'utf-8');
    renameSync(tempPath, filePath);
    logger.info({ count: validated.length }, 'media-playlists.json salvo com sucesso');
    return validated;
  } catch (error) {
    if (existsSync(tempPath)) {
      unlinkSync(tempPath);
    }
    logger.error({ error }, 'Erro crítico ao gravar media-playlists.json atomicamente');
    throw error;
  }
}

/**
 * Carrega playlists salvas em disco ou inicializa o arquivo com padrões seguros.
 *
 * @param filePath - Caminho absoluto do arquivo `media-playlists.json`.
 * @returns Lista de playlists carregadas.
 */
export function loadPlaylistsFromDisk(filePath: string): AudioPlaylist[] {
  if (!existsSync(filePath)) {
    return savePlaylistsAtomically(filePath, [...DEFAULT_AUDIO_PLAYLISTS]);
  }

  try {
    const rawContent = readFileSync(filePath, 'utf-8');
    const parsedJson = JSON.parse(rawContent) as unknown[];
    return parsedJson.map(entry => AudioPlaylistSchema.parse(entry));
  } catch (error) {
    logger.error({ error, path: filePath }, 'Falha ao carregar media-playlists.json. Restaurando padrões.');
    return [...DEFAULT_AUDIO_PLAYLISTS];
  }
}
