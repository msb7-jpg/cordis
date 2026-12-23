/**
 * @module slices/media/daemon/media-player-state-repository
 * @description Persistência atômica em JSON (Zod v4) do estado do player de mídia (`data/media-player-state.json`).
 */

import { existsSync, mkdirSync, readFileSync, renameSync, unlinkSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { createLogger } from '@cordis/core';
import {
  DEFAULT_MEDIA_PLAYER_STATE,
  MediaPlayerStateSchema,
  type MediaPlayerState,
} from '../contracts/media-contracts';

const logger = createLogger('media-player-state-repo');

/**
 * Repositório atômico para persistir a última faixa de áudio, fila e último vídeo de introdução do player.
 */
export class MediaPlayerStateRepository {
  private readonly filePath: string;

  /**
   * Inicializa o repositório apontando para o arquivo JSON configurado.
   *
   * @param customPath - Caminho absoluto opcional para `media-player-state.json`.
   */
  constructor(customPath?: string) {
    this.filePath = customPath ?? join(process.cwd(), 'data', 'media-player-state.json');
  }

  /**
   * Carrega e valida o estado salvo do player de mídia ou retorna os padrões seguros.
   *
   * @returns Estado validado do player de mídia.
   */
  public load(): MediaPlayerState {
    if (!existsSync(this.filePath)) {
      return { ...DEFAULT_MEDIA_PLAYER_STATE, audioQueue: [] };
    }

    try {
      const rawContent = readFileSync(this.filePath, 'utf-8');
      const parsedJson: unknown = JSON.parse(rawContent);
      return MediaPlayerStateSchema.parse(parsedJson);
    } catch (error) {
      logger.error({ error, path: this.filePath }, 'Falha ao ler media-player-state.json. Retornando padrão.');
      return { ...DEFAULT_MEDIA_PLAYER_STATE, audioQueue: [] };
    }
  }

  /**
   * Valida e grava o estado do player de mídia atomicamente (`.tmp` seguido de `rename`).
   *
   * @param state - Estado do player a persistir.
   * @returns Estado validado efetivamente salvo em disco.
   */
  public save(state: MediaPlayerState): MediaPlayerState {
    const validated = MediaPlayerStateSchema.parse(state);
    const parentDir = dirname(this.filePath);
    if (!existsSync(parentDir)) {
      mkdirSync(parentDir, { recursive: true });
    }

    const tempPath = `${this.filePath}.tmp`;
    try {
      writeFileSync(tempPath, JSON.stringify(validated, null, 2), 'utf-8');
      renameSync(tempPath, this.filePath);
      logger.debug({ path: this.filePath, queueSize: validated.audioQueue.length }, 'Estado do player persistido');
      return validated;
    } catch (error) {
      if (existsSync(tempPath)) {
        unlinkSync(tempPath);
      }
      logger.error({ error, path: this.filePath }, 'Erro crítico ao gravar media-player-state.json atomicamente');
      throw error;
    }
  }
}
