/**
 * @module slices/media/daemon/routes/media-thumb-jobs
 * @description Fila de concorrência e geração em cache de miniaturas (`default` e `tiny` para blur-up).
 */

import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import type { MediaType } from '../../contracts/media-contracts';

const MAX_CONCURRENT_THUMB_JOBS = 4;
const inflightThumbJobs = new Map<string, Promise<boolean>>();
const waitQueue: Array<() => void> = [];
let activeThumbJobs = 0;

/** Tamanho da miniatura solicitada ao endpoint `/api/media/thumb/:id`. */
export type MediaThumbSize = 'default' | 'tiny';

/**
 * Sanitiza um identificador de mídia para uso seguro como nome de arquivo de cache.
 *
 * @param mediaId - Identificador bruto da mídia.
 * @returns Identificador sanitizado para uso em caminho de arquivo.
 */
export function sanitizeThumbId(mediaId: string): string {
  return mediaId.replace(/[^a-zA-Z0-9_-]/g, '_');
}

function acquireThumbSlot(): Promise<void> {
  if (activeThumbJobs < MAX_CONCURRENT_THUMB_JOBS) {
    activeThumbJobs += 1;
    return Promise.resolve();
  }
  return new Promise(resolve => {
    waitQueue.push(() => {
      activeThumbJobs += 1;
      resolve();
    });
  });
}

function releaseThumbSlot(): void {
  activeThumbJobs = Math.max(0, activeThumbJobs - 1);
  const next = waitQueue.shift();
  if (next) next();
}

function runThumbCommand(cmd: string, args: string[]): Promise<boolean> {
  return new Promise(resolve => {
    try {
      const child = spawn(cmd, args, { stdio: 'ignore' });
      child.on('error', () => resolve(false));
      child.on('close', code => resolve(code === 0));
    } catch {
      resolve(false);
    }
  });
}

async function runLimitedThumbJob(jobKey: string, task: () => Promise<boolean>): Promise<boolean> {
  let job = inflightThumbJobs.get(jobKey);
  if (!job) {
    job = (async () => {
      await acquireThumbSlot();
      try {
        return await task();
      } finally {
        releaseThumbSlot();
      }
    })().finally(() => {
      inflightThumbJobs.delete(jobKey);
    });
    inflightThumbJobs.set(jobKey, job);
  }
  return job;
}

function isCacheFresh(cachePath: string, sourcePath: string): boolean {
  if (!existsSync(cachePath)) return false;
  return statSync(cachePath).mtimeMs >= statSync(sourcePath).mtimeMs;
}

/**
 * Garante a existência em cache da miniatura no tamanho solicitado (`default` 480x270 ou `tiny` 32x18).
 *
 * @param mediaId - Identificador da mídia.
 * @param sourcePath - Caminho absoluto do arquivo original em disco.
 * @param mediaType - Tipo da mídia (`IMAGE`, `VIDEO` ou `AUDIO`).
 * @param cacheDir - Diretório de cache de miniaturas.
 * @param ffmpegBinary - Binário `ffmpeg` utilizado para extrair poster de vídeo.
 * @param size - Variante solicitada (`default` ou `tiny`).
 * @returns Caminho absoluto da miniatura em cache ou `null` quando indisponível.
 */
export async function ensureThumbnail(
  mediaId: string,
  sourcePath: string,
  mediaType: MediaType,
  cacheDir: string,
  ffmpegBinary: string,
  size: MediaThumbSize = 'default',
): Promise<string | null> {
  if (!existsSync(cacheDir)) {
    mkdirSync(cacheDir, { recursive: true });
  }

  const safeId = sanitizeThumbId(mediaId);
  const defaultThumbPath = join(cacheDir, `${safeId}.jpg`);

  if (mediaType === 'VIDEO' && size === 'default') {
    const sidecarPosterPath = sourcePath.replace(/\.[^.]+$/, '.jpg');
    if (sidecarPosterPath !== sourcePath && existsSync(sidecarPosterPath)) {
      return sidecarPosterPath;
    }
  }

  if (size === 'tiny') {
    const tinyPath = join(cacheDir, `${safeId}.tiny.jpg`);
    if (isCacheFresh(tinyPath, sourcePath)) {
      return tinyPath;
    }
    const baseSource = isCacheFresh(defaultThumbPath, sourcePath) ? defaultThumbPath : sourcePath;
    const succeeded = await runLimitedThumbJob(`${safeId}:tiny`, () => {
      if (mediaType === 'IMAGE' || baseSource === defaultThumbPath) {
        return runThumbCommand('convert', [
          `${baseSource}[0]`,
          '-auto-orient',
          '-thumbnail',
          '32x18^',
          '-gravity',
          'center',
          '-extent',
          '32x18',
          '-strip',
          '-quality',
          '35',
          tinyPath,
        ]);
      }
      return runThumbCommand(ffmpegBinary, [
        '-y',
        '-ss',
        '1',
        '-i',
        sourcePath,
        '-frames:v',
        '1',
        '-vf',
        'scale=32:-1',
        '-q:v',
        '20',
        tinyPath,
      ]);
    });
    return succeeded && existsSync(tinyPath) ? tinyPath : null;
  }

  if (isCacheFresh(defaultThumbPath, sourcePath)) {
    return defaultThumbPath;
  }

  const succeeded = await runLimitedThumbJob(safeId, async () => {
    if (mediaType === 'IMAGE') {
      return runThumbCommand('convert', [
        `${sourcePath}[0]`,
        '-auto-orient',
        '-thumbnail',
        '480x270^',
        '-gravity',
        'center',
        '-extent',
        '480x270',
        '-strip',
        '-quality',
        '75',
        defaultThumbPath,
      ]);
    }
    if (mediaType === 'VIDEO') {
      const buildFfmpegArgs = (seekSeconds: string) => [
        '-y',
        '-ss',
        seekSeconds,
        '-i',
        sourcePath,
        '-frames:v',
        '1',
        '-vf',
        'scale=480:-1',
        '-q:v',
        '5',
        defaultThumbPath,
      ];
      const firstAttempt = await runThumbCommand(ffmpegBinary, buildFfmpegArgs('1'));
      if (firstAttempt && existsSync(defaultThumbPath)) return true;
      return runThumbCommand(ffmpegBinary, buildFfmpegArgs('0'));
    }
    return false;
  });

  return succeeded && existsSync(defaultThumbPath) ? defaultThumbPath : null;
}
