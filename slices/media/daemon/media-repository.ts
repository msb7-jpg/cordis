/**
 * @module slices/media/daemon/media-repository
 * @description Repositório em disco e memória para indexação isolada de mídias de culto e fundos de tema (`backgrounds/worship`, `backgrounds/bible`).
 */

import { copyFileSync, existsSync, mkdirSync, renameSync, rmSync, unlinkSync, writeFileSync } from 'node:fs';
import { basename, dirname, extname, join, relative, resolve, sep } from 'node:path';
import { createLogger } from '@cordis/core';
import {
  BACKGROUND_SCOPE_DIRS,
  DEFAULT_MEDIA_ITEMS,
  MEDIA_CATEGORY_DIRS,
  type AudioPlaylist,
  type AudioTrack,
  type BackgroundMediaScope,
  type MediaItem,
  type MediaScope,
  type MediaType,
} from '../contracts/media-contracts';
import {
  buildDeterministicMediaId,
  ensureMediaDirectory,
  listSubfolders,
  migrateLegacyRootFiles,
  resolveMediaType,
  resolveMimeType,
  resolveSafeMediaPath,
  sanitizeMediaFolderPath,
  scanMediaCategories,
} from './media-fs-helpers';
import { loadPlaylistsFromDisk, savePlaylistsAtomically } from './media-playlists-store';

const logger = createLogger('media-repo');

interface MediaFilterOptions {
  type?: MediaType;
  scope?: MediaScope;
  query?: string;
}

/** Repositório atômico e indexador isolado de mídias e fundos do ecossistema Cordis. */
export class MediaRepository {
  private mediaItems: MediaItem[] = [];
  private playlists: AudioPlaylist[] = [];
  private playlistsFilePath: string;
  private mediaDirectory: string;

  /**
   * Inicializa o repositório garantindo subdiretórios isolados e migrando arquivos da raiz.
   *
   * @param customPlaylistsPath - Caminho opcional do arquivo `media-playlists.json`.
   * @param customMediaDirectory - Caminho opcional do diretório raiz de mídias.
   */
  constructor(customPlaylistsPath?: string, customMediaDirectory?: string) {
    this.playlistsFilePath = customPlaylistsPath ?? join(process.cwd(), 'media-playlists.json');
    this.mediaDirectory = customMediaDirectory ?? join(process.cwd(), 'assets', 'media');
    this.mediaItems = [...DEFAULT_MEDIA_ITEMS];
    this.ensureCategoryDirectories();
    migrateLegacyRootFiles(this.mediaDirectory);
    this.loadPlaylists();
    this.scanMediaDirectory();
  }

  /**
   * Carrega as playlists salvas em disco ou inicializa com os padrões de fábrica.
   *
   * @returns Lista de playlists carregadas.
   */
  public loadPlaylists(): AudioPlaylist[] {
    this.playlists = loadPlaylistsFromDisk(this.playlistsFilePath);
    return this.playlists;
  }

  /**
   * Salva as playlists de áudio de forma atômica no disco.
   *
   * @param playlists - Lista de playlists atualizada.
   */
  public savePlaylists(playlists: AudioPlaylist[]): void {
    this.playlists = savePlaylistsAtomically(this.playlistsFilePath, playlists);
  }

  /**
   * Retorna o diretório raiz absoluto da biblioteca de mídias, categoria ou escopo.
   *
   * @param category - Tipo de mídia opcional.
   * @param scope - Escopo lógico opcional.
   * @returns Caminho absoluto validado no disco.
   */
  public getMediaDirectory(category?: MediaType, scope: MediaScope = 'MEDIA'): string {
    return ensureMediaDirectory(this.mediaDirectory, category, scope);
  }

  private ensureCategoryDirectories(): void {
    this.getMediaDirectory();
    for (const category of Object.keys(MEDIA_CATEGORY_DIRS) as MediaType[]) {
      this.getMediaDirectory(category, 'MEDIA');
    }
    for (const scope of Object.keys(BACKGROUND_SCOPE_DIRS) as BackgroundMediaScope[]) {
      this.getMediaDirectory(undefined, scope);
    }
  }

  /**
   * Realiza a varredura isolada de mídias e fundos de tema e indexa os arquivos.
   *
   * @param reset - Se verdadeiro, limpa o índice em memória antes de reindexar.
   */
  public scanMediaDirectory(reset = false): void {
    if (reset) this.mediaItems = [...DEFAULT_MEDIA_ITEMS];
    this.ensureCategoryDirectories();
    scanMediaCategories(this.mediaDirectory, this.mediaItems);
  }

  /**
   * Lista subpastas existentes exclusivamente na raiz isolada da categoria informada.
   *
   * @param category - Categoria de mídia opcional.
   * @returns Lista ordenada de subpastas relativas.
   */
  public listFolders(category?: MediaType): string[] {
    if (!category) {
      const combined = new Set<string>();
      for (const cat of Object.keys(MEDIA_CATEGORY_DIRS) as MediaType[]) {
        for (const folder of this.listFolders(cat)) combined.add(folder);
      }
      return Array.from(combined).sort();
    }
    return listSubfolders(this.getMediaDirectory(category));
  }

  /**
   * Cria uma nova subpasta isolada dentro da categoria de mídia especificada.
   *
   * @param folderPath - Caminho relativo da nova pasta.
   * @param category - Categoria isolada proprietária.
   * @returns Caminho relativo sanitizado da pasta criada.
   */
  public createFolder(folderPath: string, category: MediaType = 'IMAGE'): string {
    const safeName = sanitizeMediaFolderPath(folderPath);
    if (!safeName) throw new Error('Nome de pasta inválido');
    mkdirSync(resolveSafeMediaPath(this.getMediaDirectory(category), safeName), { recursive: true });
    return safeName;
  }

  /**
   * Renomeia um item de mídia no disco e atualiza seu identificador de forma determinística.
   *
   * @param itemId - Identificador do item.
   * @param newName - Novo nome desejado.
   * @returns Item atualizado ou null caso não exista.
   */
  public renameMediaItem(itemId: string, newName: string): MediaItem | null {
    const item = this.getMediaById(itemId);
    if (!item) return null;
    const cleanName = newName.trim().replace(/[<>:"/\\|?*]/g, '_');
    if (!cleanName) throw new Error('Nome inválido');

    if (existsSync(item.path)) {
      const ext = extname(item.path);
      const targetName = cleanName.endsWith(ext) ? cleanName : `${cleanName}${ext}`;
      const nextPath = join(dirname(item.path), targetName);
      if (nextPath !== item.path && existsSync(nextPath)) {
        throw new Error(`Já existe um arquivo chamado "${targetName}" nesta pasta`);
      }
      renameSync(item.path, nextPath);
      item.path = nextPath;
    }
    const cleanBaseName = cleanName.replace(extname(item.path), '');
    item.name = cleanBaseName;
    item.id = buildDeterministicMediaId(
      this.mediaItems,
      item.folder ?? '',
      cleanBaseName,
      item.type,
      item.path,
      item.scope,
    );
    return item;
  }

  /**
   * Renomeia uma subpasta existente dentro da categoria informada.
   *
   * @param folderPath - Caminho relativo atual.
   * @param newName - Novo nome da pasta.
   * @param category - Categoria isolada proprietária.
   * @returns Novo caminho relativo após renomeação.
   */
  public renameFolder(folderPath: string, newName: string, category: MediaType = 'IMAGE'): string {
    const categoryRoot = this.getMediaDirectory(category);
    const source = resolveSafeMediaPath(categoryRoot, folderPath);
    if (!existsSync(source)) throw new Error('Pasta não encontrada');
    const cleanName = newName.trim().replace(/[<>:"/\\|?*]/g, '_');
    if (!cleanName) throw new Error('Nome de pasta inválido');
    const target = join(dirname(source), cleanName);
    renameSync(source, target);
    this.scanMediaDirectory(true);
    return relative(categoryRoot, target).split(sep).join('/');
  }

  /**
   * Remove uma subpasta e todo o seu conteúdo dentro da categoria especificada.
   *
   * @param folderPath - Caminho relativo da pasta.
   * @param category - Categoria isolada proprietária.
   * @returns Verdadeiro se a pasta foi removida.
   */
  public deleteFolder(folderPath: string, category: MediaType = 'IMAGE'): boolean {
    const categoryRoot = resolve(this.getMediaDirectory(category));
    const target = resolveSafeMediaPath(categoryRoot, folderPath);
    if (!existsSync(target) || target === categoryRoot) return false;
    rmSync(target, { recursive: true, force: true });
    this.scanMediaDirectory(true);
    return true;
  }

  /**
   * Move um ou mais itens de mídia para outra subpasta dentro da sua respectiva categoria/escopo.
   *
   * @param itemIds - Lista de IDs de mídia a mover.
   * @param targetFolder - Pasta de destino.
   * @returns Catálogo completo atualizado.
   */
  public moveMediaItems(itemIds: string[], targetFolder: string): MediaItem[] {
    const cleanFolder = sanitizeMediaFolderPath(targetFolder);
    for (const itemId of itemIds) {
      const item = this.getMediaById(itemId);
      if (!item || !existsSync(item.path)) continue;
      const baseDir = this.getMediaDirectory(item.type, item.scope);
      const destDir = cleanFolder ? resolveSafeMediaPath(baseDir, cleanFolder) : baseDir;
      if (!existsSync(destDir)) mkdirSync(destDir, { recursive: true });
      const fileName = basename(item.path);
      let destPath = join(destDir, fileName);
      if (destPath === item.path) continue;
      if (existsSync(destPath)) {
        const ext = extname(fileName);
        destPath = join(destDir, `${basename(fileName, ext)}-${Date.now()}${ext}`);
      }
      renameSync(item.path, destPath);
      item.path = destPath;
      item.folder = cleanFolder;
    }
    return this.listMedia();
  }

  /**
   * Remove em lote múltiplos itens de mídia do catálogo e do disco.
   *
   * @param itemIds - IDs dos itens a remover.
   * @returns Quantidade de itens removidos.
   */
  public deleteMediaItems(itemIds: string[]): number {
    let removedCount = 0;
    for (const itemId of itemIds) {
      if (this.deleteMediaItem(itemId)) removedCount += 1;
    }
    return removedCount;
  }

  /**
   * Lista itens de mídia aplicando filtros opcionais por tipo, escopo e busca textual.
   *
   * @param options - Filtros opcionais de consulta.
   * @returns Array de itens correspondentes.
   */
  public listMedia(options?: MediaFilterOptions): MediaItem[] {
    let results = [...this.mediaItems];
    if (options?.scope) results = results.filter(item => item.scope === options.scope);
    if (options?.type) results = results.filter(item => item.type === options.type);
    if (options?.query) {
      const queryLower = options.query.toLowerCase().trim();
      results = results.filter(
        item =>
          item.name.toLowerCase().includes(queryLower) ||
          basename(item.path).toLowerCase().includes(queryLower) ||
          item.id.toLowerCase().includes(queryLower) ||
          (item.folder?.toLowerCase().includes(queryLower) ?? false) ||
          item.tags.some(tag => tag.toLowerCase().includes(queryLower)),
      );
    }
    return results;
  }

  /**
   * Obtém um item de mídia pelo seu identificador único.
   *
   * @param itemId - Identificador da mídia.
   * @returns Item encontrado ou undefined.
   */
  public getMediaById(itemId: string): MediaItem | undefined {
    return this.mediaItems.find(item => item.id === itemId);
  }

  /**
   * Cadastra ou substitui um item de mídia dinamicamente.
   *
   * @param item - Objeto de mídia validado.
   */
  public upsertMediaItem(item: MediaItem): void {
    const existingIndex = this.mediaItems.findIndex(existing => existing.id === item.id);
    if (existingIndex >= 0) this.mediaItems[existingIndex] = item;
    else this.mediaItems.push(item);
  }

  /**
   * Salva um arquivo binário enviado no diretório isolado da categoria/escopo e indexa no catálogo.
   *
   * @param fileName - Nome original do arquivo enviado.
   * @param contentBuffer - Bytes do arquivo.
   * @param subFolder - Subpasta relativa dentro da categoria.
   * @param category - Categoria explícita opcional.
   * @param scope - Escopo lógico de destino.
   * @returns Item indexado e pronto para uso.
   */
  public saveUploadedMedia(
    fileName: string,
    contentBuffer: Uint8Array,
    subFolder = '',
    category?: MediaType,
    scope: MediaScope = 'MEDIA',
  ): MediaItem {
    const sanitizedFileName = fileName.replace(/[^a-zA-Z0-9._-]/g, '_');
    const fileExt = extname(sanitizedFileName).toLowerCase();
    const mediaType = category ?? resolveMediaType(fileExt) ?? 'IMAGE';
    if (scope !== 'MEDIA' && mediaType === 'AUDIO') {
      throw new Error('Arquivos de áudio não podem ser usados como fundo de tema');
    }
    const baseDir = this.getMediaDirectory(mediaType, scope);
    const targetDir = subFolder ? resolveSafeMediaPath(baseDir, subFolder) : baseDir;
    if (!existsSync(targetDir)) mkdirSync(targetDir, { recursive: true });
    const filePath = join(targetDir, sanitizedFileName);
    writeFileSync(filePath, contentBuffer);

    const fileBaseName = basename(sanitizedFileName, fileExt);
    const createdItem: MediaItem = {
      id: buildDeterministicMediaId(this.mediaItems, subFolder, fileBaseName, mediaType, filePath, scope),
      name: fileBaseName.replace(/[-_]/g, ' '),
      path: filePath,
      folder: subFolder,
      type: mediaType,
      scope,
      sizeBytes: contentBuffer.byteLength,
      mimeType: resolveMimeType(fileExt),
      tags: [mediaType.toLowerCase(), scope.toLowerCase(), fileExt.replace('.', '')],
    };
    this.upsertMediaItem(createdItem);
    return createdItem;
  }

  /**
   * Copia uma imagem ou vídeo existente para uma biblioteca de fundo (`WORSHIP_BG` ou `BIBLE_BG`).
   *
   * @param itemId - Identificador do item de origem.
   * @param targetScope - Biblioteca de fundo de destino.
   * @returns Item copiado ou null se origem não existir.
   */
  public copyMediaToScope(itemId: string, targetScope: BackgroundMediaScope): MediaItem | null {
    const source = this.getMediaById(itemId);
    if (!source || !existsSync(source.path)) return null;
    if (source.type === 'AUDIO') throw new Error('Apenas imagens e vídeos podem ser copiados como fundo de tema');

    const destDir = this.getMediaDirectory(undefined, targetScope);
    const fileName = basename(source.path);
    const ext = extname(fileName).toLowerCase();
    let destPath = join(destDir, fileName);
    if (existsSync(destPath)) {
      destPath = join(destDir, `${basename(fileName, ext)}-${Date.now()}${ext}`);
    }
    copyFileSync(source.path, destPath);
    const baseName = basename(destPath, ext);
    const copied: MediaItem = {
      ...source,
      id: buildDeterministicMediaId(this.mediaItems, '', baseName, source.type, destPath, targetScope),
      name: baseName.replace(/[-_]/g, ' '),
      path: destPath,
      folder: '',
      scope: targetScope,
      tags: [source.type.toLowerCase(), targetScope.toLowerCase(), ext.replace('.', '')],
    };
    this.upsertMediaItem(copied);
    return copied;
  }

  /**
   * Remove um item de mídia do catálogo e do disco se existir.
   *
   * @param itemId - Identificador do item de mídia.
   * @returns Verdadeiro se foi removido.
   */
  public deleteMediaItem(itemId: string): boolean {
    const target = this.getMediaById(itemId);
    if (!target) return false;
    if (existsSync(target.path)) {
      try {
        unlinkSync(target.path);
      } catch (error) {
        logger.warn({ error, path: target.path }, 'Não foi possível excluir arquivo físico de mídia');
      }
    }
    this.mediaItems = this.mediaItems.filter(item => item.id !== itemId);
    return true;
  }

  /**
   * Retorna todas as playlists de áudio ativas.
   *
   * @returns Lista de playlists.
   */
  public listPlaylists(): AudioPlaylist[] {
    return [...this.playlists];
  }

  /**
   * Busca uma playlist específica pelo identificador.
   *
   * @param playlistId - Identificador da playlist.
   * @returns Playlist encontrada ou undefined.
   */
  public getPlaylistById(playlistId: string): AudioPlaylist | undefined {
    return this.playlists.find(playlist => playlist.id === playlistId);
  }

  /**
   * Adiciona ou atualiza uma playlist de áudio no catálogo.
   *
   * @param playlist - Objeto da playlist.
   */
  public upsertPlaylist(playlist: AudioPlaylist): void {
    const existingIndex = this.playlists.findIndex(entry => entry.id === playlist.id);
    const updated = [...this.playlists];
    if (existingIndex >= 0) updated[existingIndex] = playlist;
    else updated.push(playlist);
    this.savePlaylists(updated);
  }

  /**
   * Cria uma nova faixa dentro de uma playlist existente.
   *
   * @param playlistId - Identificador da playlist alvo.
   * @param track - Faixa de áudio a inserir.
   * @returns Playlist atualizada.
   */
  public addTrackToPlaylist(playlistId: string, track: AudioTrack): AudioPlaylist {
    const playlist = this.getPlaylistById(playlistId);
    if (!playlist) throw new Error(`Playlist não encontrada: ${playlistId}`);
    const updatedPlaylist: AudioPlaylist = { ...playlist, tracks: [...playlist.tracks, track] };
    this.upsertPlaylist(updatedPlaylist);
    return updatedPlaylist;
  }
}
