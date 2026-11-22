/**
 * @module @slices/media/daemon/routes/media-router
 * @description Roteador REST modular para o catálogo de mídias, playlists de áudio e streaming local (`/api/media/*`).
 *
 * ## Responsabilidades:
 * - Listagem e filtragem do acervo de loops de vídeo e imagens (`GET /api/media`).
 * - Gestão de playlists litúrgicas de áudio (`GET/POST /api/media/audio/playlists`).
 * - Streaming de arquivos locais com suporte a cabeçalhos `Range` para reprodução suave (`GET /api/media/stream/:id`).
 */

import { spawn } from 'node:child_process'
import { existsSync, statSync, createReadStream, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { jsonResponse } from '../../../../apps/daemon/src/api/context'
import type { ApiContext } from '../../../../apps/daemon/src/api/context'
import { openFolderInOs, revealFileInOs } from '../../../../apps/daemon/src/utils/os-explorer'
import {
  AudioPlaylistSchema,
  AudioTrackSchema,
  MediaTypeSchema,
  type MediaType,
} from '../../contracts/media-contracts'

/**
 * Normaliza e valida um parâmetro de categoria de mídia.
 *
 * @param rawValue - Valor textual recebido por query string ou payload JSON.
 * @returns Categoria tipada ou undefined quando ausente ou inválida.
 */
function parseCategory(rawValue: unknown): MediaType | undefined {
  if (typeof rawValue !== 'string' || !rawValue.trim()) return undefined
  const parsed = MediaTypeSchema.safeParse(rawValue.toUpperCase())
  return parsed.success ? parsed.data : undefined
}

const THUMB_CACHE_DIR = join(process.cwd(), '.lumen-cache', 'thumbs')
const inflightThumbJobs = new Map<string, Promise<boolean>>()

/**
 * Executa ferramenta externa para geração assíncrona de miniatura em cache.
 *
 * @param cmd - Nome do binário (`convert` ou `ffmpeg`).
 * @param args - Argumentos CLI da geração.
 * @returns Verdadeiro quando o processo termina com código zero.
 */
function runThumbCommand(cmd: string, args: string[]): Promise<boolean> {
  return new Promise((resolve) => {
    try {
      const child = spawn(cmd, args, { stdio: 'ignore' })
      child.on('error', () => resolve(false))
      child.on('close', (code) => resolve(code === 0))
    } catch {
      resolve(false)
    }
  })
}

/**
 * Gera ou reaproveita miniatura JPEG em cache para imagens e vídeos locais.
 *
 * @param mediaId - Identificador do item de mídia.
 * @param sourcePath - Caminho absoluto do arquivo original.
 * @param mediaType - Categoria da mídia (`IMAGE` ou `VIDEO`).
 * @returns Caminho da miniatura em cache ou null caso não seja possível gerar.
 */
async function ensureThumbnail(mediaId: string, sourcePath: string, mediaType: string): Promise<string | null> {
  if (!existsSync(THUMB_CACHE_DIR)) {
    mkdirSync(THUMB_CACHE_DIR, { recursive: true })
  }
  const safeId = mediaId.replace(/[^a-zA-Z0-9_-]/g, '_')
  const thumbPath = join(THUMB_CACHE_DIR, `${safeId}.jpg`)

  if (existsSync(thumbPath)) {
    const srcMtime = statSync(sourcePath).mtimeMs
    const thumbMtime = statSync(thumbPath).mtimeMs
    if (thumbMtime >= srcMtime) {
      return thumbPath
    }
  }

  let job = inflightThumbJobs.get(safeId)
  if (!job) {
    job = (async () => {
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
          thumbPath,
        ])
      }
      if (mediaType === 'VIDEO') {
        return runThumbCommand('ffmpeg', [
          '-y',
          '-ss',
          '1',
          '-i',
          sourcePath,
          '-frames:v',
          '1',
          '-vf',
          'scale=480:-1',
          '-q:v',
          '5',
          thumbPath,
        ])
      }
      return false
    })().finally(() => {
      inflightThumbJobs.delete(safeId)
    })
    inflightThumbJobs.set(safeId, job)
  }

  const succeeded = await job
  return succeeded && existsSync(thumbPath) ? thumbPath : null
}

/**
 * Processa requisições HTTP direcionadas à fatia de mídias e áudio.
 *
 * @param request - Requisição HTTP recebida pelo servidor Bun.
 * @param targetUrl - Objeto URL contendo rota e query params.
 * @param context - Contexto global injetado da API.
 * @returns Response formatada ou null se a rota não corresponder a esta fatia.
 */
export async function handleMediaRoutes(
  request: Request,
  targetUrl: URL,
  context: ApiContext,
): Promise<Response | null> {
  const pathname = targetUrl.pathname

  if (!pathname.startsWith('/api/media')) {
    return null
  }

  // 1. GET /api/media/audio/playlists - Lista todas as playlists de áudio
  if (pathname === '/api/media/audio/playlists' && request.method === 'GET') {
    const playlists = context.mediaRepo.listPlaylists()
    return jsonResponse({
      ok: true,
      data: playlists,
    })
  }

  // 2. POST /api/media/audio/playlists - Cadastra ou atualiza uma playlist
  if (pathname === '/api/media/audio/playlists' && request.method === 'POST') {
    try {
      const payload = await request.json()
      const validatedPlaylist = AudioPlaylistSchema.parse(payload)
      context.mediaRepo.upsertPlaylist(validatedPlaylist)

      return jsonResponse({
        ok: true,
        data: validatedPlaylist,
        message: 'Playlist salva com sucesso.',
      })
    } catch (error: unknown) {
      return jsonResponse(
        {
          ok: false,
          error: error instanceof Error ? error.message : 'Dados da playlist inválidos',
        },
        400,
      )
    }
  }

  // 3. POST /api/media/audio/playlists/:id/tracks - Adiciona faixa à playlist
  if (pathname.startsWith('/api/media/audio/playlists/') && pathname.endsWith('/tracks') && request.method === 'POST') {
    const segments = pathname.split('/')
    const playlistId = segments[segments.length - 2]

    try {
      const trackPayload = await request.json()
      const validatedTrack = AudioTrackSchema.parse(trackPayload)
      const updatedPlaylist = context.mediaRepo.addTrackToPlaylist(playlistId, validatedTrack)

      return jsonResponse({
        ok: true,
        data: updatedPlaylist,
        message: 'Faixa adicionada à playlist.',
      })
    } catch (error: unknown) {
      return jsonResponse(
        {
          ok: false,
          error: error instanceof Error ? error.message : 'Falha ao adicionar faixa',
        },
        400,
      )
    }
  }

  // 4a. GET /api/media/thumb/:id - Miniatura leve com cache em disco
  if (pathname.startsWith('/api/media/thumb/') && request.method === 'GET') {
    const mediaId = decodeURIComponent(pathname.replace('/api/media/thumb/', ''))
    const mediaItem = context.mediaRepo.getMediaById(mediaId)

    if (!mediaItem || !existsSync(mediaItem.path)) {
      return jsonResponse({ ok: false, error: 'Arquivo de mídia não encontrado' }, 404)
    }

    if (mediaItem.type === 'AUDIO') {
      return new Response(null, { status: 204 })
    }

    const thumbPath = await ensureThumbnail(mediaItem.id, mediaItem.path, mediaItem.type)
    if (thumbPath) {
      return new Response(Bun.file(thumbPath), {
        status: 200,
        headers: {
          'Content-Type': 'image/jpeg',
          'Cache-Control': 'public, max-age=86400',
          'Access-Control-Allow-Origin': '*',
        },
      })
    }

    if (mediaItem.type === 'IMAGE') {
      return new Response(Bun.file(mediaItem.path), {
        status: 200,
        headers: {
          'Content-Type': mediaItem.mimeType,
          'Cache-Control': 'public, max-age=3600',
          'Access-Control-Allow-Origin': '*',
        },
      })
    }

    return new Response(null, { status: 204 })
  }

  // 4. GET /api/media/stream/:id - Streaming de arquivos locais com suporte a Range
  if (pathname.startsWith('/api/media/stream/') && request.method === 'GET') {
    const mediaId = pathname.replace('/api/media/stream/', '')
    const mediaItem = context.mediaRepo.getMediaById(mediaId)

    if (!mediaItem || !existsSync(mediaItem.path)) {
      return jsonResponse({ ok: false, error: 'Arquivo de mídia não encontrado para streaming' }, 404)
    }

    const stats = statSync(mediaItem.path)
    const fileSize = stats.size
    const rangeHeader = request.headers.get('range')

    if (rangeHeader) {
      const parts = rangeHeader.replace(/bytes=/, '').split('-')
      const startByte = parseInt(parts[0], 10)
      const endByte = parts[1] ? parseInt(parts[1], 10) : fileSize - 1
      const chunkSize = endByte - startByte + 1

      const nodeStream = createReadStream(mediaItem.path, { start: startByte, end: endByte })
      // @ts-expect-error - Readable.toWeb do Node está disponível no Bun
      const webStream = typeof nodeStream.toWeb === 'function' ? nodeStream.toWeb() : (nodeStream as unknown as ReadableStream)

      return new Response(webStream as BodyInit, {
        status: 206,
        headers: {
          'Content-Range': `bytes ${startByte}-${endByte}/${fileSize}`,
          'Accept-Ranges': 'bytes',
          'Content-Length': String(chunkSize),
          'Content-Type': mediaItem.mimeType,
          'Access-Control-Allow-Origin': '*',
        },
      })
    }

    const fullFileStream = Bun.file(mediaItem.path)
    return new Response(fullFileStream, {
      status: 200,
      headers: {
        'Content-Length': String(fileSize),
        'Content-Type': mediaItem.mimeType,
        'Accept-Ranges': 'bytes',
        'Access-Control-Allow-Origin': '*',
      },
    })
  }

  // 5. POST /api/media/upload - Upload de arquivo de mídia via JSON (base64) ou FormData
  if (pathname === '/api/media/upload' && request.method === 'POST') {
    try {
      const contentType = request.headers.get('content-type') || ''
      const queryFolder = targetUrl.searchParams.get('folder') || ''
      const queryType = parseCategory(targetUrl.searchParams.get('type'))
      if (contentType.includes('multipart/form-data')) {
        const formData = await request.formData()
        const uploadedFile = formData.get('file')
        const formFolder =
          typeof formData.get('folder') === 'string'
            ? (formData.get('folder') as string)
            : queryFolder
        const formCategory = parseCategory(formData.get('type')) ?? queryType
        if (!uploadedFile || typeof uploadedFile === 'string') {
          return jsonResponse({ ok: false, error: 'Arquivo não fornecido no formulário' }, 400)
        }
        const arrayBuffer = await uploadedFile.arrayBuffer()
        const savedItem = context.mediaRepo.saveUploadedMedia(
          uploadedFile.name,
          new Uint8Array(arrayBuffer),
          formFolder,
          formCategory,
        )
        return jsonResponse({ ok: true, data: savedItem })
      }

      const payload = (await request.json()) as {
        filename?: string
        base64Data?: string
        folder?: string
        type?: string
      }
      if (!payload.filename || !payload.base64Data) {
        return jsonResponse({ ok: false, error: 'Campos filename e base64Data são obrigatórios' }, 400)
      }
      const cleanBase64 = payload.base64Data.includes(',')
        ? payload.base64Data.split(',')[1] || ''
        : payload.base64Data
      const binaryBuffer = Buffer.from(cleanBase64, 'base64')
      const savedItem = context.mediaRepo.saveUploadedMedia(
        payload.filename,
        new Uint8Array(binaryBuffer),
        payload.folder ?? queryFolder,
        parseCategory(payload.type) ?? queryType,
      )
      return jsonResponse({ ok: true, data: savedItem })
    } catch (error: unknown) {
      return jsonResponse(
        { ok: false, error: error instanceof Error ? error.message : 'Falha no upload de mídia' },
        400,
      )
    }
  }

  // 5b. GET /api/media/folders - Lista subpastas de mídia isoladas por tipo
  if (pathname === '/api/media/folders' && request.method === 'GET') {
    const category = parseCategory(targetUrl.searchParams.get('type'))
    return jsonResponse({ ok: true, data: context.mediaRepo.listFolders(category) })
  }

  // 5c. POST /api/media/folders - Cria nova subpasta de mídia isolada por tipo
  if (pathname === '/api/media/folders' && request.method === 'POST') {
    try {
      const body = (await request.json()) as { path?: string; type?: string }
      if (!body.path) {
        return jsonResponse({ ok: false, error: 'Caminho da pasta obrigatório' }, 400)
      }
      const category = parseCategory(body.type) ?? 'IMAGE'
      const created = context.mediaRepo.createFolder(body.path, category)
      return jsonResponse({ ok: true, data: { path: created } })
    } catch (error: unknown) {
      return jsonResponse(
        { ok: false, error: error instanceof Error ? error.message : 'Falha ao criar pasta' },
        400,
      )
    }
  }

  // 5d. DELETE /api/media/folders - Remove uma subpasta de mídia isolada por tipo
  if (pathname === '/api/media/folders' && request.method === 'DELETE') {
    try {
      const folderPath = targetUrl.searchParams.get('path') || ''
      const category = parseCategory(targetUrl.searchParams.get('type')) ?? 'IMAGE'
      const deleted = context.mediaRepo.deleteFolder(folderPath, category)
      return jsonResponse({ ok: deleted, data: { path: folderPath } }, deleted ? 200 : 404)
    } catch (error: unknown) {
      return jsonResponse(
        { ok: false, error: error instanceof Error ? error.message : 'Falha ao remover pasta' },
        400,
      )
    }
  }

  // 5e. POST /api/media/rename - Renomeia arquivo ou pasta
  if (pathname === '/api/media/rename' && request.method === 'POST') {
    try {
      const body = (await request.json()) as {
        itemId?: string
        folderPath?: string
        newName?: string
        type?: string
      }
      if (!body.newName) {
        return jsonResponse({ ok: false, error: 'Novo nome obrigatório' }, 400)
      }
      if (body.itemId) {
        const updated = context.mediaRepo.renameMediaItem(body.itemId, body.newName)
        if (!updated) return jsonResponse({ ok: false, error: 'Mídia não encontrada' }, 404)
        return jsonResponse({ ok: true, data: updated })
      }
      if (body.folderPath) {
        const category = parseCategory(body.type) ?? 'IMAGE'
        const renamedPath = context.mediaRepo.renameFolder(body.folderPath, body.newName, category)
        return jsonResponse({ ok: true, data: { path: renamedPath } })
      }
      return jsonResponse({ ok: false, error: 'Informe itemId ou folderPath' }, 400)
    } catch (error: unknown) {
      return jsonResponse(
        { ok: false, error: error instanceof Error ? error.message : 'Falha ao renomear' },
        400,
      )
    }
  }

  // 5f. POST /api/media/rescan - Reescaneia diretórios de mídias
  if (pathname === '/api/media/rescan' && request.method === 'POST') {
    const body = (await request.json().catch(() => ({}))) as { type?: string }
    const category = parseCategory(body.type ?? targetUrl.searchParams.get('type'))
    context.mediaRepo.scanMediaDirectory(true)
    return jsonResponse({
      ok: true,
      data: {
        items: context.mediaRepo.listMedia(category ? { type: category } : undefined),
        folders: context.mediaRepo.listFolders(category),
      },
    })
  }

  // 5g. POST /api/media/open-folder - Abre pasta local isolada de mídias no explorador do SO
  if (pathname === '/api/media/open-folder' && request.method === 'POST') {
    try {
      const body = (await request.json().catch(() => ({}))) as { folder?: string; type?: string }
      const category = parseCategory(body.type)
      const baseDir = context.mediaRepo.getMediaDirectory(category)
      const targetDir = body.folder ? join(baseDir, body.folder) : baseDir
      openFolderInOs(targetDir)
      return jsonResponse({ ok: true, data: { path: targetDir } })
    } catch (error: unknown) {
      return jsonResponse(
        { ok: false, error: error instanceof Error ? error.message : 'Falha ao abrir pasta local' },
        500,
      )
    }
  }

  // 5h. POST /api/media/reveal-file - Revela arquivo específico no explorador do SO
  if (pathname === '/api/media/reveal-file' && request.method === 'POST') {
    try {
      const body = (await request.json()) as { itemId?: string }
      const item = body.itemId ? context.mediaRepo.getMediaById(body.itemId) : undefined
      if (!item) {
        return jsonResponse({ ok: false, error: 'Item de mídia não encontrado' }, 404)
      }
      revealFileInOs(item.path)
      return jsonResponse({ ok: true, data: { path: item.path } })
    } catch (error: unknown) {
      return jsonResponse(
        { ok: false, error: error instanceof Error ? error.message : 'Falha ao revelar arquivo' },
        500,
      )
    }
  }

  // 5i. POST /api/media/move - Move múltiplos itens de mídia para outra pasta
  if (pathname === '/api/media/move' && request.method === 'POST') {
    try {
      const body = (await request.json()) as { itemIds?: string[]; targetFolder?: string }
      if (!Array.isArray(body.itemIds) || body.itemIds.length === 0) {
        return jsonResponse({ ok: false, error: 'itemIds obrigatório' }, 400)
      }
      const items = context.mediaRepo.moveMediaItems(body.itemIds, body.targetFolder ?? '')
      return jsonResponse({ ok: true, data: items })
    } catch (error: unknown) {
      return jsonResponse(
        { ok: false, error: error instanceof Error ? error.message : 'Falha ao mover itens' },
        400,
      )
    }
  }

  // 5j. POST /api/media/delete-batch - Remove múltiplos itens de mídia em lote
  if (pathname === '/api/media/delete-batch' && request.method === 'POST') {
    try {
      const body = (await request.json()) as { itemIds?: string[] }
      if (!Array.isArray(body.itemIds) || body.itemIds.length === 0) {
        return jsonResponse({ ok: false, error: 'itemIds obrigatório' }, 400)
      }
      const deletedCount = context.mediaRepo.deleteMediaItems(body.itemIds)
      return jsonResponse({ ok: true, data: { deletedCount } })
    } catch (error: unknown) {
      return jsonResponse(
        { ok: false, error: error instanceof Error ? error.message : 'Falha na exclusão em lote' },
        400,
      )
    }
  }

  // 6. DELETE /api/media/:id - Remove uma mídia do catálogo
  if (pathname.startsWith('/api/media/') && request.method === 'DELETE') {
    const mediaId = decodeURIComponent(pathname.replace('/api/media/', ''))
    const deleted = context.mediaRepo.deleteMediaItem(mediaId)
    if (!deleted) {
      return jsonResponse({ ok: false, error: 'Item de mídia não encontrado' }, 404)
    }
    return jsonResponse({ ok: true, data: { deletedId: mediaId } })
  }

  // 7. GET /api/media/:id - Detalhes de uma mídia específica
  if (pathname.startsWith('/api/media/') && request.method === 'GET') {
    const mediaId = pathname.replace('/api/media/', '')
    const mediaItem = context.mediaRepo.getMediaById(mediaId)

    if (!mediaItem) {
      return jsonResponse({ ok: false, error: 'Item de mídia não encontrado' }, 404)
    }

    return jsonResponse({
      ok: true,
      data: mediaItem,
    })
  }

  // 6. GET /api/media - Listagem geral de mídias com filtros
  if (pathname === '/api/media' && request.method === 'GET') {
    const rawType = targetUrl.searchParams.get('type')
    const query = targetUrl.searchParams.get('q') || undefined

    let filteredType: import('../../contracts/media-contracts').MediaType | undefined
    if (rawType) {
      const parsedType = MediaTypeSchema.safeParse(rawType.toUpperCase())
      if (parsedType.success) {
        filteredType = parsedType.data
      }
    }

    const items = context.mediaRepo.listMedia({ type: filteredType, query })

    return jsonResponse({
      ok: true,
      data: items,
      total: items.length,
    })
  }

  return null
}
