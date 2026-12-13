/**
 * @module slices/media/daemon/media-fs-helpers
 * @description Utilitários de sistema de arquivos, resolução MIME/tipo e varredura isolada de mídias.
 */

import { existsSync, mkdirSync, readdirSync, renameSync, statSync } from 'node:fs';
import { basename, dirname, extname, join, relative, resolve, sep } from 'node:path';
import { createLogger } from '@lumen/core';
import { MEDIA_CATEGORY_DIRS, type MediaItem, type MediaType } from '../contracts/media-contracts';

const logger = createLogger('media-repo');

const MEDIA_TYPE_BY_EXT: Record<string, MediaType> = {
  '.mp4': 'VIDEO',
  '.webm': 'VIDEO',
  '.mov': 'VIDEO',
  '.mkv': 'VIDEO',
  '.png': 'IMAGE',
  '.jpg': 'IMAGE',
  '.jpeg': 'IMAGE',
  '.webp': 'IMAGE',
  '.svg': 'IMAGE',
  '.mp3': 'AUDIO',
  '.wav': 'AUDIO',
  '.ogg': 'AUDIO',
  '.flac': 'AUDIO',
  '.m4a': 'AUDIO',
  '.aac': 'AUDIO',
};

const MIME_TYPE_BY_EXT: Record<string, string> = {
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.mov': 'video/quicktime',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.ogg': 'audio/ogg',
  '.flac': 'audio/flac',
  '.m4a': 'audio/mp4',
  '.aac': 'audio/mp4',
};

/**
 * Determina a categoria de mídia a partir da extensão do arquivo.
 *
 * @param extension - Extensão do arquivo com ponto (ex: `.mp4`).
 * @returns Tipo de mídia reconhecido ou null.
 */
export function resolveMediaType(extension: string): MediaType | null {
  return MEDIA_TYPE_BY_EXT[extension] ?? null;
}

/**
 * Determina o tipo MIME correspondente para streaming HTTP.
 *
 * @param extension - Extensão do arquivo com ponto (ex: `.mp4`).
 * @returns String representando o MIME type.
 */
export function resolveMimeType(extension: string): string {
  return MIME_TYPE_BY_EXT[extension] ?? 'application/octet-stream';
}

/**
 * Sanitiza um caminho relativo de subpasta removendo caracteres inválidos.
 *
 * @param folderPath - Caminho relativo de entrada.
 * @returns Caminho sanitizado separado por `/`.
 */
export function sanitizeMediaFolderPath(folderPath: string): string {
  return folderPath
    .split('/')
    .map(seg => seg.trim().replace(/[<>:"|?*\\]/g, '_'))
    .filter(Boolean)
    .join('/');
}

/**
 * Garante e retorna o diretório raiz de mídias ou da categoria especificada.
 *
 * @param mediaDirectory - Diretório base de mídias.
 * @param category - Categoria opcional (`IMAGE`, `VIDEO`, `AUDIO`).
 * @returns Caminho absoluto validado no disco.
 */
export function ensureMediaDirectory(mediaDirectory: string, category?: MediaType): string {
  if (!existsSync(mediaDirectory)) {
    mkdirSync(mediaDirectory, { recursive: true });
  }
  if (!category) {
    return mediaDirectory;
  }
  const categoryDir = join(mediaDirectory, MEDIA_CATEGORY_DIRS[category]);
  if (!existsSync(categoryDir)) {
    mkdirSync(categoryDir, { recursive: true });
  }
  return categoryDir;
}

/**
 * Resolve um caminho relativo dentro de um diretório base com proteção contra path traversal.
 *
 * @param baseDirectory - Diretório raiz permitido.
 * @param relativePath - Subcaminho relativo.
 * @returns Caminho absoluto seguro.
 */
export function resolveSafeMediaPath(baseDirectory: string, relativePath: string): string {
  const baseDir = resolve(baseDirectory);
  const cleaned = relativePath.replace(/^[/\\]+/, '');
  const target = resolve(baseDir, cleaned);
  if (target !== baseDir && !target.startsWith(baseDir + sep)) {
    throw new Error('Caminho inválido fora do diretório de mídias');
  }
  return target;
}

/**
 * Move arquivos soltos na raiz legada `assets/media/` para suas subpastas isoladas por tipo.
 *
 * @param mediaDirectory - Diretório base de mídias.
 */
export function migrateLegacyRootFiles(mediaDirectory: string): void {
  if (!existsSync(mediaDirectory)) return;
  try {
    const entries = readdirSync(mediaDirectory, { withFileTypes: true });
    for (const entry of entries) {
      if (!entry.isFile()) continue;
      const fileExt = extname(entry.name).toLowerCase();
      const mediaType = resolveMediaType(fileExt);
      if (!mediaType) continue;

      const sourcePath = join(mediaDirectory, entry.name);
      const targetDir = ensureMediaDirectory(mediaDirectory, mediaType);
      let targetPath = join(targetDir, entry.name);
      if (existsSync(targetPath)) {
        const base = basename(entry.name, fileExt);
        targetPath = join(targetDir, `${base}-${Date.now()}${fileExt}`);
      }
      renameSync(sourcePath, targetPath);
      logger.info({ from: sourcePath, to: targetPath }, 'Arquivo de mídia migrado para pasta isolada');
    }
  } catch (error) {
    logger.warn({ error }, 'Falha ao migrar arquivos legados da raiz de mídias');
  }
}

/**
 * Gera um identificador determinístico para um item de mídia com base em pasta, nome base e categoria.
 *
 * @param existingItems - Itens já indexados no catálogo.
 * @param folder - Subpasta relativa dentro da categoria.
 * @param fileBaseName - Nome do arquivo sem extensão.
 * @param category - Categoria de mídia (`IMAGE`, `VIDEO`, `AUDIO`).
 * @param excludePath - Caminho opcional a ignorar ao verificar colisões de ID.
 * @returns Identificador determinístico estável entre upload e rescan.
 */
export function buildDeterministicMediaId(
  existingItems: MediaItem[],
  folder: string,
  fileBaseName: string,
  category: MediaType,
  excludePath?: string,
): string {
  const baseId = `media-${folder ? `${folder}-` : ''}${fileBaseName}`.toLowerCase().replace(/[^a-z0-9_-]/g, '-');
  const hasCollision = existingItems.some(item => item.id === baseId && (!excludePath || item.path !== excludePath));
  return hasCollision ? `${baseId}-${category.toLowerCase()}` : baseId;
}

/**
 * Lista recursivamente todas as subpastas de um diretório raiz de categoria.
 *
 * @param rootDir - Diretório raiz da categoria.
 * @returns Lista ordenada de caminhos relativos.
 */
export function listSubfolders(rootDir: string): string[] {
  const folders: string[] = [];
  const walk = (dir: string) => {
    const entries = readdirSync(dir, { withFileTypes: true });
    for (const entry of entries) {
      if (!entry.isDirectory()) continue;
      const full = join(dir, entry.name);
      folders.push(relative(rootDir, full).split(sep).join('/'));
      walk(full);
    }
  };
  walk(rootDir);
  return folders.sort();
}

/**
 * Varre todas as categorias isoladas (`images/`, `videos/`, `audios/`) anexando novos arquivos ao catálogo.
 *
 * @param mediaDirectory - Diretório base de mídias.
 * @param targetItems - Lista mutável onde novos itens serão adicionados.
 */
export function scanMediaCategories(mediaDirectory: string, targetItems: MediaItem[]): void {
  try {
    for (const category of Object.keys(MEDIA_CATEGORY_DIRS) as MediaType[]) {
      const categoryRoot = ensureMediaDirectory(mediaDirectory, category);
      if (!existsSync(categoryRoot)) continue;

      const entries = readdirSync(categoryRoot, { recursive: true, withFileTypes: true });
      for (const entry of entries) {
        if (!entry.isFile()) continue;

        const filePath = join(entry.parentPath ?? categoryRoot, entry.name);
        const fileExt = extname(entry.name).toLowerCase();
        if (!resolveMediaType(fileExt)) continue;
        if (targetItems.some(item => item.path === filePath)) continue;

        const stats = statSync(filePath);
        const fileBaseName = basename(entry.name, fileExt);
        const relDir = relative(categoryRoot, dirname(filePath)).split(sep).join('/');
        const folder = relDir.replace(/^\.$/, '');

        targetItems.push({
          id: buildDeterministicMediaId(targetItems, folder, fileBaseName, category, filePath),
          name: fileBaseName.replace(/[-_]/g, ' '),
          path: filePath,
          folder,
          type: category,
          sizeBytes: stats.size,
          mimeType: resolveMimeType(fileExt),
          resolution: category === 'AUDIO' ? undefined : '1920x1080',
          tags: [category.toLowerCase(), fileExt.replace('.', '')],
        });
      }
    }
    logger.info({ totalMedia: targetItems.length }, 'Varredura de mídias isoladas concluída');
  } catch (error) {
    logger.warn({ error, dir: mediaDirectory }, 'Varredura de diretório de mídias não pôde ser completada');
  }
}
