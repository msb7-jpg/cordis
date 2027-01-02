/**
 * @module slices/media/daemon/media-fs-helpers
 * @description Utilitários de sistema de arquivos, resolução MIME/tipo e varredura isolada de mídias e fundos de tema.
 */

import { existsSync, mkdirSync, readdirSync, renameSync, statSync } from 'node:fs';
import { basename, dirname, extname, join, relative, resolve, sep } from 'node:path';
import { createLogger } from '@cordis/core';
import {
  BACKGROUND_SCOPE_DIRS,
  MEDIA_CATEGORY_DIRS,
  type BackgroundMediaScope,
  type MediaItem,
  type MediaScope,
  type MediaType,
} from '../contracts/media-contracts';

const logger = createLogger('media-repo');
const POSTER_SIDECAR_EXTS = new Set<string>(['.jpg']);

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
 * Garante e retorna o diretório raiz de mídias, categoria ou escopo de fundo isolado.
 *
 * @param mediaDirectory - Diretório base de mídias.
 * @param category - Categoria opcional (`IMAGE`, `VIDEO`, `AUDIO`).
 * @param scope - Escopo lógico (`MEDIA`, `WORSHIP_BG`, `BIBLE_BG`).
 * @returns Caminho absoluto validado no disco.
 */
export function ensureMediaDirectory(
  mediaDirectory: string,
  category?: MediaType,
  scope: MediaScope = 'MEDIA',
): string {
  if (!existsSync(mediaDirectory)) mkdirSync(mediaDirectory, { recursive: true });
  if (scope !== 'MEDIA') {
    const scopeDir = join(mediaDirectory, BACKGROUND_SCOPE_DIRS[scope]);
    if (!existsSync(scopeDir)) mkdirSync(scopeDir, { recursive: true });
    return scopeDir;
  }
  if (!category) return mediaDirectory;
  const categoryDir = join(mediaDirectory, MEDIA_CATEGORY_DIRS[category]);
  if (!existsSync(categoryDir)) mkdirSync(categoryDir, { recursive: true });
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
    for (const entry of readdirSync(mediaDirectory, { withFileTypes: true })) {
      if (!entry.isFile()) continue;
      const fileExt = extname(entry.name).toLowerCase();
      const mediaType = resolveMediaType(fileExt);
      if (!mediaType) continue;
      const sourcePath = join(mediaDirectory, entry.name);
      const targetDir = ensureMediaDirectory(mediaDirectory, mediaType);
      let targetPath = join(targetDir, entry.name);
      if (existsSync(targetPath)) {
        targetPath = join(targetDir, `${basename(entry.name, fileExt)}-${Date.now()}${fileExt}`);
      }
      renameSync(sourcePath, targetPath);
      logger.info({ from: sourcePath, to: targetPath }, 'Arquivo de mídia migrado para pasta isolada');
    }
  } catch (error) {
    logger.warn({ error }, 'Falha ao migrar arquivos legados da raiz de mídias');
  }
}

/**
 * Gera um identificador determinístico para um item de mídia com prefixo isolado por escopo.
 *
 * @param existingItems - Itens já indexados no catálogo.
 * @param folder - Subpasta relativa.
 * @param fileBaseName - Nome do arquivo sem extensão.
 * @param category - Categoria de mídia.
 * @param excludePath - Caminho opcional a ignorar ao verificar colisões.
 * @param scope - Escopo lógico (`MEDIA`, `WORSHIP_BG`, `BIBLE_BG`).
 * @returns Identificador determinístico estável entre upload e rescan.
 */
export function buildDeterministicMediaId(
  existingItems: MediaItem[],
  folder: string,
  fileBaseName: string,
  category: MediaType,
  excludePath?: string,
  scope: MediaScope = 'MEDIA',
): string {
  const prefix = scope === 'WORSHIP_BG' ? 'bg-worship' : scope === 'BIBLE_BG' ? 'bg-bible' : 'media';
  const baseId = `${prefix}-${folder ? `${folder}-` : ''}${fileBaseName}`.toLowerCase().replace(/[^a-z0-9_-]/g, '-');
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
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      if (!entry.isDirectory()) continue;
      const full = join(dir, entry.name);
      folders.push(relative(rootDir, full).split(sep).join('/'));
      walk(full);
    }
  };
  walk(rootDir);
  return folders.sort();
}

function scanDirectoryIntoCatalog(
  rootDir: string,
  scope: MediaScope,
  targetItems: MediaItem[],
  fixedCategory?: MediaType,
): void {
  if (!existsSync(rootDir)) return;
  for (const entry of readdirSync(rootDir, { recursive: true, withFileTypes: true })) {
    if (!entry.isFile()) continue;
    const filePath = join(entry.parentPath ?? rootDir, entry.name);
    const fileExt = extname(entry.name).toLowerCase();
    const detectedType = resolveMediaType(fileExt);
    if (!detectedType) continue;
    if (scope !== 'MEDIA' && detectedType === 'AUDIO') continue;
    if (targetItems.some(item => item.path === filePath)) continue;

    const category = fixedCategory ?? detectedType;
    const fileBaseName = basename(entry.name, fileExt);
    if (POSTER_SIDECAR_EXTS.has(fileExt) && existsSync(join(dirname(filePath), `${fileBaseName}.webm`))) continue;
    const stats = statSync(filePath);
    const folder = relative(rootDir, dirname(filePath)).split(sep).join('/').replace(/^\.$/, '');

    targetItems.push({
      id: buildDeterministicMediaId(targetItems, folder, fileBaseName, category, filePath, scope),
      name: fileBaseName.replace(/[-_]/g, ' '),
      path: filePath,
      folder,
      type: category,
      scope,
      sizeBytes: stats.size,
      mimeType: resolveMimeType(fileExt),
      tags: [category.toLowerCase(), scope.toLowerCase(), fileExt.replace('.', '')],
    });
  }
}

/**
 * Varre todas as categorias de culto (`images/`, `videos/`, `audios/`) e os escopos de fundo isolados (`backgrounds/`).
 *
 * @param mediaDirectory - Diretório base de mídias.
 * @param targetItems - Lista mutável onde novos itens serão adicionados.
 */
export function scanMediaCategories(mediaDirectory: string, targetItems: MediaItem[]): void {
  try {
    for (const category of Object.keys(MEDIA_CATEGORY_DIRS) as MediaType[]) {
      scanDirectoryIntoCatalog(ensureMediaDirectory(mediaDirectory, category, 'MEDIA'), 'MEDIA', targetItems, category);
    }
    for (const scope of Object.keys(BACKGROUND_SCOPE_DIRS) as BackgroundMediaScope[]) {
      scanDirectoryIntoCatalog(ensureMediaDirectory(mediaDirectory, undefined, scope), scope, targetItems);
    }
    logger.info({ totalMedia: targetItems.length }, 'Varredura de mídias e fundos isolados concluída');
  } catch (error) {
    logger.warn({ error, dir: mediaDirectory }, 'Varredura de diretório de mídias não pôde ser completada');
  }
}
