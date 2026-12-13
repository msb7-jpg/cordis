/**
 * @module @slices/media/daemon/media-repository
 * @description Repositório em disco e memória para indexação isolada de mídias (`images/`, `videos/`, `audios/`) e playlists litúrgicas.
 *
 * ## Responsabilidades:
 * - Persistência atômica e leitura de playlists em `media-playlists.json`.
 * - Isolamento físico de diretórios por categoria (`images/`, `videos/`, `audios/`).
 * - Migração automática de arquivos legados da raiz de `assets/media/` para suas subpastas tipadas.
 * - Varredura, upload, movimentação, renomeação e exclusão em lote com proteção contra path traversal.
 */

import {
  existsSync,
  mkdirSync,
  readFileSync,
  renameSync,
  rmSync,
  unlinkSync,
  writeFileSync,
  readdirSync,
  statSync,
} from 'node:fs'
import { join, extname, basename, dirname, relative, resolve, sep } from 'node:path'
import { createLogger } from '@lumen/core'
import {
  type MediaItem,
  type AudioPlaylist,
  type AudioTrack,
  type MediaType,
  MEDIA_CATEGORY_DIRS,
  DEFAULT_MEDIA_ITEMS,
  DEFAULT_AUDIO_PLAYLISTS,
  AudioPlaylistSchema,
} from '../contracts/media-contracts'

const logger = createLogger('media-repo')

export interface MediaFilterOptions {
  type?: MediaType
  query?: string
}

/**
 * Repositório atômico e indexador isolado de mídias do ecossistema LumenLite.
 */
export class MediaRepository {
  private mediaItems: MediaItem[] = []
  private playlists: AudioPlaylist[] = []
  private playlistsFilePath: string
  private mediaDirectory: string

  /**
   * Inicializa o repositório de mídias, garantindo subdiretórios isolados e migrando arquivos da raiz.
   *
   * @param customPlaylistsPath - Caminho opcional do arquivo `media-playlists.json`.
   * @param customMediaDirectory - Caminho opcional do diretório raiz de mídias (`assets/media`).
   */
  constructor(customPlaylistsPath?: string, customMediaDirectory?: string) {
    this.playlistsFilePath = customPlaylistsPath ?? join(process.cwd(), 'media-playlists.json')
    this.mediaDirectory = customMediaDirectory ?? join(process.cwd(), 'assets', 'media')
    this.mediaItems = [...DEFAULT_MEDIA_ITEMS]
    this.ensureCategoryDirectories()
    this.migrateLegacyRootFiles()
    this.loadPlaylists()
    this.scanMediaDirectory()
  }

  /**
   * Carrega as playlists salvas em disco ou inicializa com os padrões de fábrica.
   *
   * @returns Lista de playlists de áudio carregadas.
   */
  public loadPlaylists(): AudioPlaylist[] {
    if (!existsSync(this.playlistsFilePath)) {
      this.playlists = [...DEFAULT_AUDIO_PLAYLISTS]
      this.savePlaylists(this.playlists)
      return this.playlists
    }

    try {
      const rawContent = readFileSync(this.playlistsFilePath, 'utf-8')
      const parsedJson = JSON.parse(rawContent) as unknown[]
      this.playlists = parsedJson.map((entry) => AudioPlaylistSchema.parse(entry))
      return this.playlists
    } catch (error) {
      logger.error(
        { error, path: this.playlistsFilePath },
        'Falha ao carregar media-playlists.json. Restaurando padrões.',
      )
      this.playlists = [...DEFAULT_AUDIO_PLAYLISTS]
      return this.playlists
    }
  }

  /**
   * Salva as playlists de áudio de forma atômica no disco (.tmp -> rename).
   *
   * @param playlists - Lista de playlists atualizada.
   */
  public savePlaylists(playlists: AudioPlaylist[]): void {
    const validated = playlists.map((entry) => AudioPlaylistSchema.parse(entry))
    const tempPath = `${this.playlistsFilePath}.tmp`

    try {
      writeFileSync(tempPath, JSON.stringify(validated, null, 2), 'utf-8')
      renameSync(tempPath, this.playlistsFilePath)
      this.playlists = validated
      logger.info({ count: validated.length }, 'media-playlists.json salvo com sucesso')
    } catch (error) {
      if (existsSync(tempPath)) {
        unlinkSync(tempPath)
      }
      logger.error({ error }, 'Erro crítico ao gravar media-playlists.json atomicamente')
      throw error
    }
  }

  /**
   * Retorna o diretório raiz absoluto da biblioteca de mídias ou da categoria especificada.
   *
   * @param category - Tipo de mídia opcional (`IMAGE`, `VIDEO`, `AUDIO`).
   * @returns Caminho absoluto no disco.
   */
  public getMediaDirectory(category?: MediaType): string {
    if (!existsSync(this.mediaDirectory)) {
      mkdirSync(this.mediaDirectory, { recursive: true })
    }
    if (!category) {
      return this.mediaDirectory
    }
    const categoryDir = join(this.mediaDirectory, MEDIA_CATEGORY_DIRS[category])
    if (!existsSync(categoryDir)) {
      mkdirSync(categoryDir, { recursive: true })
    }
    return categoryDir
  }

  /**
   * Garante a existência das raízes isoladas (`images/`, `videos/`, `audios/`).
   */
  private ensureCategoryDirectories(): void {
    this.getMediaDirectory()
    for (const category of Object.keys(MEDIA_CATEGORY_DIRS) as MediaType[]) {
      this.getMediaDirectory(category)
    }
  }

  /**
   * Move arquivos soltos na raiz legada `assets/media/` para suas subpastas isoladas por tipo.
   */
  private migrateLegacyRootFiles(): void {
    if (!existsSync(this.mediaDirectory)) return
    try {
      const entries = readdirSync(this.mediaDirectory, { withFileTypes: true })
      for (const entry of entries) {
        if (!entry.isFile()) continue
        const fileExt = extname(entry.name).toLowerCase()
        const mediaType = this.resolveMediaType(fileExt)
        if (!mediaType) continue

        const sourcePath = join(this.mediaDirectory, entry.name)
        const targetDir = this.getMediaDirectory(mediaType)
        let targetPath = join(targetDir, entry.name)
        if (existsSync(targetPath)) {
          const base = basename(entry.name, fileExt)
          targetPath = join(targetDir, `${base}-${Date.now()}${fileExt}`)
        }
        renameSync(sourcePath, targetPath)
        logger.info({ from: sourcePath, to: targetPath }, 'Arquivo de mídia migrado para pasta isolada')
      }
    } catch (error) {
      logger.warn({ error }, 'Falha ao migrar arquivos legados da raiz de mídias')
    }
  }

  /**
   * Resolve um caminho relativo dentro da raiz da categoria com proteção contra path traversal.
   *
   * @param relativePath - Subcaminho relativo dentro da raiz.
   * @param category - Categoria isolada opcional.
   * @returns Caminho absoluto validado.
   */
  private resolveSafeMediaPath(relativePath: string, category?: MediaType): string {
    const baseDir = resolve(this.getMediaDirectory(category))
    const cleaned = relativePath.replace(/^[/\\]+/, '')
    const target = resolve(baseDir, cleaned)
    if (target !== baseDir && !target.startsWith(baseDir + sep)) {
      throw new Error('Caminho inválido fora do diretório de mídias')
    }
    return target
  }

  /**
   * Realiza a varredura isolada de `images/`, `videos/` e `audios/` e indexa os arquivos.
   *
   * @param reset - Se verdadeiro, limpa a lista em memória antes de reindexar.
   */
  public scanMediaDirectory(reset = false): void {
    if (reset) {
      this.mediaItems = [...DEFAULT_MEDIA_ITEMS]
    }
    this.ensureCategoryDirectories()

    try {
      for (const category of Object.keys(MEDIA_CATEGORY_DIRS) as MediaType[]) {
        const categoryRoot = this.getMediaDirectory(category)
        if (!existsSync(categoryRoot)) continue

        const entries = readdirSync(categoryRoot, { recursive: true, withFileTypes: true })
        for (const entry of entries) {
          if (!entry.isFile()) continue

          const filePath = join(entry.parentPath ?? categoryRoot, entry.name)
          const fileExt = extname(entry.name).toLowerCase()
          const resolvedType = this.resolveMediaType(fileExt)
          if (!resolvedType) continue

          const stats = statSync(filePath)
          const fileBaseName = basename(entry.name, fileExt)
          const relDir = relative(categoryRoot, dirname(filePath)).split(sep).join('/')
          const folder = relDir === '.' ? '' : relDir

          const alreadyIndexed = this.mediaItems.some((item) => item.path === filePath)
          if (alreadyIndexed) continue

          const mediaId = this.buildDeterministicMediaId(folder, fileBaseName, category, filePath)

          this.mediaItems.push({
            id: mediaId,
            name: fileBaseName.replace(/[-_]/g, ' '),
            path: filePath,
            folder,
            type: category,
            sizeBytes: stats.size,
            mimeType: this.resolveMimeType(fileExt),
            resolution: category === 'AUDIO' ? undefined : '1920x1080',
            tags: [category.toLowerCase(), fileExt.replace('.', '')],
          })
        }
      }
      logger.info({ totalMedia: this.mediaItems.length }, 'Varredura de mídias isoladas concluída')
    } catch (error) {
      logger.warn(
        { error, dir: this.mediaDirectory },
        'Varredura de diretório de mídias não pôde ser completada',
      )
    }
  }

  /**
   * Gera um identificador determinístico para um item de mídia com base em pasta, nome base e categoria.
   *
   * @param folder - Subpasta relativa dentro da categoria.
   * @param fileBaseName - Nome do arquivo sem extensão.
   * @param category - Categoria de mídia (`IMAGE`, `VIDEO`, `AUDIO`).
   * @param excludePath - Caminho opcional a ignorar ao verificar colisões de ID.
   * @returns Identificador determinístico estável entre upload e rescan.
   */
  private buildDeterministicMediaId(
    folder: string,
    fileBaseName: string,
    category: MediaType,
    excludePath?: string,
  ): string {
    const baseId = `media-${folder ? `${folder}-` : ''}${fileBaseName}`
      .toLowerCase()
      .replace(/[^a-z0-9_-]/g, '-')

    const hasCollision = this.mediaItems.some(
      (item) => item.id === baseId && (!excludePath || item.path !== excludePath),
    )
    return hasCollision ? `${baseId}-${category.toLowerCase()}` : baseId
  }

  /**
   * Lista subpastas existentes exclusivamente na raiz isolada da categoria informada.
   *
   * @param category - Categoria de mídia (`IMAGE`, `VIDEO`, `AUDIO`).
   * @returns Lista ordenada de caminhos relativos de subpastas.
   */
  public listFolders(category?: MediaType): string[] {
    if (!category) {
      const combined = new Set<string>()
      for (const cat of Object.keys(MEDIA_CATEGORY_DIRS) as MediaType[]) {
        for (const folder of this.listFolders(cat)) {
          combined.add(folder)
        }
      }
      return Array.from(combined).sort()
    }

    const root = this.getMediaDirectory(category)
    const folders: string[] = []
    const walk = (dir: string) => {
      const entries = readdirSync(dir, { withFileTypes: true })
      for (const entry of entries) {
        if (!entry.isDirectory()) continue
        const full = join(dir, entry.name)
        const rel = relative(root, full).split(sep).join('/')
        folders.push(rel)
        walk(full)
      }
    }
    walk(root)
    return folders.sort()
  }

  /**
   * Cria uma nova subpasta isolada dentro da categoria de mídia especificada.
   *
   * @param folderPath - Caminho relativo da nova pasta.
   * @param category - Categoria isolada de destino.
   * @returns Caminho relativo sanitizado da pasta criada.
   */
  public createFolder(folderPath: string, category: MediaType = 'IMAGE'): string {
    const safeName = folderPath
      .split('/')
      .map((seg) => seg.trim().replace(/[<>:"|?*\\]/g, '_'))
      .filter(Boolean)
      .join('/')
    if (!safeName) {
      throw new Error('Nome de pasta inválido')
    }
    const target = this.resolveSafeMediaPath(safeName, category)
    mkdirSync(target, { recursive: true })
    return safeName
  }

  /**
   * Renomeia um item de mídia no disco e atualiza seu título no catálogo.
   *
   * @param itemId - Identificador do item.
   * @param newName - Novo nome desejado.
   * @returns Item atualizado ou null caso não exista.
   */
  public renameMediaItem(itemId: string, newName: string): MediaItem | null {
    const item = this.getMediaById(itemId)
    if (!item) return null
    const cleanName = newName.trim().replace(/[<>:"/\\|?*]/g, '_')
    if (!cleanName) throw new Error('Nome inválido')

    if (existsSync(item.path)) {
      const ext = extname(item.path)
      const targetName = cleanName.endsWith(ext) ? cleanName : `${cleanName}${ext}`
      const nextPath = join(dirname(item.path), targetName)
      if (nextPath !== item.path && existsSync(nextPath)) {
        throw new Error(`Já existe um arquivo chamado "${targetName}" nesta pasta`)
      }
      renameSync(item.path, nextPath)
      item.path = nextPath
    }
    const cleanBaseName = cleanName.replace(extname(item.path), '')
    item.name = cleanBaseName
    item.id = this.buildDeterministicMediaId(item.folder ?? '', cleanBaseName, item.type, item.path)
    return item
  }

  /**
   * Renomeia uma subpasta existente dentro da categoria informada.
   *
   * @param folderPath - Caminho relativo atual da pasta.
   * @param newName - Novo nome da pasta.
   * @param category - Categoria isolada proprietária da pasta.
   * @returns Novo caminho relativo após a renomeação.
   */
  public renameFolder(folderPath: string, newName: string, category: MediaType = 'IMAGE'): string {
    const categoryRoot = this.getMediaDirectory(category)
    const source = this.resolveSafeMediaPath(folderPath, category)
    if (!existsSync(source)) {
      throw new Error('Pasta não encontrada')
    }
    const cleanName = newName.trim().replace(/[<>:"/\\|?*]/g, '_')
    if (!cleanName) throw new Error('Nome de pasta inválido')
    const target = join(dirname(source), cleanName)
    renameSync(source, target)
    this.scanMediaDirectory(true)
    return relative(categoryRoot, target).split(sep).join('/')
  }

  /**
   * Remove uma subpasta e todo o seu conteúdo dentro da categoria especificada.
   *
   * @param folderPath - Caminho relativo da pasta.
   * @param category - Categoria isolada proprietária da pasta.
   * @returns Verdadeiro se a pasta foi removida.
   */
  public deleteFolder(folderPath: string, category: MediaType = 'IMAGE'): boolean {
    const categoryRoot = resolve(this.getMediaDirectory(category))
    const target = this.resolveSafeMediaPath(folderPath, category)
    if (!existsSync(target) || target === categoryRoot) {
      return false
    }
    rmSync(target, { recursive: true, force: true })
    this.scanMediaDirectory(true)
    return true
  }

  /**
   * Move um ou mais itens de mídia para outra subpasta dentro da sua respectiva categoria.
   *
   * @param itemIds - Lista de IDs de mídia a mover.
   * @param targetFolder - Pasta de destino (`''` para raiz da categoria).
   * @returns Lista completa atualizada de itens após reindexação.
   */
  public moveMediaItems(itemIds: string[], targetFolder: string): MediaItem[] {
    const cleanFolder = targetFolder
      .split('/')
      .map((seg) => seg.trim().replace(/[<>:"|?*\\]/g, '_'))
      .filter(Boolean)
      .join('/')

    for (const itemId of itemIds) {
      const item = this.getMediaById(itemId)
      if (!item || !existsSync(item.path)) continue

      const destDir = cleanFolder
        ? this.resolveSafeMediaPath(cleanFolder, item.type)
        : this.getMediaDirectory(item.type)
      if (!existsSync(destDir)) {
        mkdirSync(destDir, { recursive: true })
      }

      const fileName = basename(item.path)
      let destPath = join(destDir, fileName)
      if (destPath === item.path) continue
      if (existsSync(destPath)) {
        const ext = extname(fileName)
        const base = basename(fileName, ext)
        destPath = join(destDir, `${base}-${Date.now()}${ext}`)
      }
      renameSync(item.path, destPath)
      item.path = destPath
      item.folder = cleanFolder
    }

    return this.listMedia()
  }

  /**
   * Remove em lote múltiplos itens de mídia do catálogo e do disco.
   *
   * @param itemIds - IDs dos itens a remover.
   * @returns Quantidade de itens removidos.
   */
  public deleteMediaItems(itemIds: string[]): number {
    let removedCount = 0
    for (const itemId of itemIds) {
      if (this.deleteMediaItem(itemId)) {
        removedCount += 1
      }
    }
    return removedCount
  }

  /**
   * Lista itens de mídia aplicando filtros opcionais por tipo e busca textual.
   *
   * @param options - Opções de filtragem.
   * @returns Array de itens de mídia correspondentes.
   */
  public listMedia(options?: MediaFilterOptions): MediaItem[] {
    let results = [...this.mediaItems]

    if (options?.type) {
      results = results.filter((item) => item.type === options.type)
    }

    if (options?.query) {
      const queryLower = options.query.toLowerCase().trim()
      results = results.filter(
        (item) =>
          item.name.toLowerCase().includes(queryLower) ||
          item.tags.some((tag) => tag.toLowerCase().includes(queryLower)),
      )
    }

    return results
  }

  /**
   * Obtém um item de mídia pelo seu identificador único.
   *
   * @param itemId - Identificador da mídia.
   * @returns O item de mídia encontrado ou undefined.
   */
  public getMediaById(itemId: string): MediaItem | undefined {
    return this.mediaItems.find((item) => item.id === itemId)
  }

  /**
   * Cadastra ou substitui um item de mídia dinamicamente.
   *
   * @param item - Objeto da mídia validado.
   */
  public upsertMediaItem(item: MediaItem): void {
    const existingIndex = this.mediaItems.findIndex((existing) => existing.id === item.id)
    if (existingIndex >= 0) {
      this.mediaItems[existingIndex] = item
    } else {
      this.mediaItems.push(item)
    }
  }

  /**
   * Salva um arquivo binário enviado pelo operador no diretório isolado da categoria e indexa no catálogo.
   *
   * @param fileName - Nome original do arquivo enviado.
   * @param contentBuffer - Bytes do arquivo de mídia.
   * @param subFolder - Subpasta relativa dentro da categoria.
   * @param category - Categoria explícita de destino (opcional; inferida pela extensão se omitida).
   * @returns O item de mídia indexado e pronto para uso.
   */
  public saveUploadedMedia(
    fileName: string,
    contentBuffer: Uint8Array,
    subFolder = '',
    category?: MediaType,
  ): MediaItem {
    const sanitizedFileName = fileName.replace(/[^a-zA-Z0-9._-]/g, '_')
    const fileExt = extname(sanitizedFileName).toLowerCase()
    const mediaType = category ?? this.resolveMediaType(fileExt) ?? 'IMAGE'
    const targetDir = subFolder
      ? this.resolveSafeMediaPath(subFolder, mediaType)
      : this.getMediaDirectory(mediaType)

    if (!existsSync(targetDir)) {
      mkdirSync(targetDir, { recursive: true })
    }

    const filePath = join(targetDir, sanitizedFileName)
    writeFileSync(filePath, contentBuffer)

    const fileBaseName = basename(sanitizedFileName, fileExt)
    const mediaId = this.buildDeterministicMediaId(subFolder, fileBaseName, mediaType, filePath)

    const createdItem: MediaItem = {
      id: mediaId,
      name: fileBaseName.replace(/[-_]/g, ' '),
      path: filePath,
      folder: subFolder,
      type: mediaType,
      sizeBytes: contentBuffer.byteLength,
      mimeType: this.resolveMimeType(fileExt),
      resolution: mediaType === 'AUDIO' ? undefined : '1920x1080',
      tags: [mediaType.toLowerCase(), fileExt.replace('.', '')],
    }

    this.upsertMediaItem(createdItem)
    return createdItem
  }

  /**
   * Remove um item de mídia do catálogo e do disco se existir.
   *
   * @param itemId - Identificador do item de mídia.
   * @returns Verdadeiro se foi removido.
   */
  public deleteMediaItem(itemId: string): boolean {
    const target = this.getMediaById(itemId)
    if (!target) return false

    if (existsSync(target.path)) {
      try {
        unlinkSync(target.path)
      } catch (error) {
        logger.warn({ error, path: target.path }, 'Não foi possível excluir arquivo físico de mídia')
      }
    }

    this.mediaItems = this.mediaItems.filter((item) => item.id !== itemId)
    return true
  }

  /**
   * Retorna todas as playlists de áudio ativas.
   *
   * @returns Lista de playlists.
   */
  public listPlaylists(): AudioPlaylist[] {
    return [...this.playlists]
  }

  /**
   * Busca uma playlist específica pelo identificador.
   *
   * @param playlistId - ID da playlist.
   * @returns A playlist correspondente ou undefined.
   */
  public getPlaylistById(playlistId: string): AudioPlaylist | undefined {
    return this.playlists.find((playlist) => playlist.id === playlistId)
  }

  /**
   * Adiciona ou atualiza uma playlist de áudio no catálogo.
   *
   * @param playlist - Objeto da playlist.
   */
  public upsertPlaylist(playlist: AudioPlaylist): void {
    const existingIndex = this.playlists.findIndex((entry) => entry.id === playlist.id)
    const updated = [...this.playlists]

    if (existingIndex >= 0) {
      updated[existingIndex] = playlist
    } else {
      updated.push(playlist)
    }

    this.savePlaylists(updated)
  }

  /**
   * Cria uma nova faixa dentro de uma playlist existente.
   *
   * @param playlistId - ID da playlist alvo.
   * @param track - Faixa de áudio a ser inserida.
   * @returns A playlist atualizada.
   */
  public addTrackToPlaylist(playlistId: string, track: AudioTrack): AudioPlaylist {
    const playlist = this.getPlaylistById(playlistId)
    if (!playlist) {
      throw new Error(`Playlist não encontrada: ${playlistId}`)
    }

    const updatedTracks = [...playlist.tracks, track]
    const updatedPlaylist: AudioPlaylist = {
      ...playlist,
      tracks: updatedTracks,
    }

    this.upsertPlaylist(updatedPlaylist)
    return updatedPlaylist
  }

  /**
   * Determina a categoria de mídia a partir da extensão do arquivo.
   *
   * @param extension - Extensão do arquivo com ponto (ex: '.mp4').
   * @returns Tipo de mídia reconhecido ou null.
   */
  private resolveMediaType(extension: string): MediaType | null {
    switch (extension) {
      case '.mp4':
      case '.webm':
      case '.mov':
      case '.mkv':
        return 'VIDEO'
      case '.png':
      case '.jpg':
      case '.jpeg':
      case '.webp':
      case '.svg':
        return 'IMAGE'
      case '.mp3':
      case '.wav':
      case '.ogg':
      case '.flac':
      case '.m4a':
      case '.aac':
        return 'AUDIO'
      default:
        return null
    }
  }

  /**
   * Determina o tipo MIME correspondente para streaming HTTP.
   *
   * @param extension - Extensão do arquivo com ponto (ex: '.mp4').
   * @returns String representando o MIME type.
   */
  private resolveMimeType(extension: string): string {
    switch (extension) {
      case '.mp4':
        return 'video/mp4'
      case '.webm':
        return 'video/webm'
      case '.mov':
        return 'video/quicktime'
      case '.png':
        return 'image/png'
      case '.jpg':
      case '.jpeg':
        return 'image/jpeg'
      case '.webp':
        return 'image/webp'
      case '.svg':
        return 'image/svg+xml'
      case '.mp3':
        return 'audio/mpeg'
      case '.wav':
        return 'audio/wav'
      case '.ogg':
        return 'audio/ogg'
      case '.flac':
        return 'audio/flac'
      case '.m4a':
      case '.aac':
        return 'audio/mp4'
      default:
        return 'application/octet-stream'
    }
  }
}
