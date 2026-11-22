/**
 * @module @slices/pptx/daemon/routes/pptx-router
 * @description Roteador REST para ingestão, pastas isoladas em `assets/media/files/` e consulta de apresentações PPTX/PDF (`/api/pptx/*`).
 */

import { jsonResponse } from '../../../../apps/daemon/src/api/context'
import type { ApiContext } from '../../../../apps/daemon/src/api/context'
import { openFolderInOs, revealFileInOs } from '../../../../apps/daemon/src/utils/os-explorer'
import { extractPdfFromBuffer, extractPptxFromBuffer } from '../pptx-extractor'
import { PptxPresentationSchema } from '../../contracts/pptx-contracts'

/**
 * Processa requisições HTTP direcionadas a `/api/pptx/*`.
 *
 * @param request - Requisição HTTP recebida.
 * @param targetUrl - Objeto URL decomposto.
 * @param context - Contexto de dependências do daemon.
 * @returns Resposta HTTP ou null caso a rota não pertença a esta fatia.
 */
export async function handlePptxRoutes(
  request: Request,
  targetUrl: URL,
  context: ApiContext,
): Promise<Response | null> {
  const { pathname } = targetUrl

  if (!pathname.startsWith('/api/pptx')) {
    return null
  }

  const pptxRepo = context.pptxRepo
  if (!pptxRepo) {
    return jsonResponse({ ok: false, error: 'PptxRepository não inicializado' }, 500)
  }

  // 1. GET /api/pptx - Lista todas as apresentações ingeridas
  if (pathname === '/api/pptx' && request.method === 'GET') {
    return jsonResponse({
      ok: true,
      data: pptxRepo.listAll(),
    })
  }

  // 2. POST /api/pptx/ingest - Ingere um arquivo .pptx ou .pdf em memória e grava cópia em assets/media/files/
  if (pathname === '/api/pptx/ingest' && request.method === 'POST') {
    try {
      const body = (await request.json()) as {
        filename?: string
        fileBase64?: string
        folder?: string
        presentation?: unknown
      }

      const rawBytes = body.fileBase64
        ? new Uint8Array(Buffer.from(body.fileBase64, 'base64'))
        : undefined

      if (body.presentation) {
        const parsed = PptxPresentationSchema.parse(body.presentation)
        if (body.folder && !parsed.folder) {
          parsed.folder = body.folder
        }
        const saved = pptxRepo.savePresentation(parsed, rawBytes)
        return jsonResponse({ ok: true, data: saved }, 201)
      }

      if (!rawBytes) {
        return jsonResponse({ ok: false, error: 'fileBase64 ou presentation obrigatório' }, 400)
      }

      const filename = body.filename || 'Apresentacao.pptx'
      const isPdf = filename.toLowerCase().endsWith('.pdf')

      const extracted = isPdf
        ? extractPdfFromBuffer(rawBytes, filename)
        : extractPptxFromBuffer(rawBytes, filename)
      if (body.folder) {
        extracted.folder = body.folder
      }

      const saved = pptxRepo.savePresentation(extracted, rawBytes)
      return jsonResponse({ ok: true, data: saved }, 201)
    } catch (error: unknown) {
      return jsonResponse(
        {
          ok: false,
          error: error instanceof Error ? error.message : 'Falha ao ingerir arquivo PPTX/PDF',
        },
        400,
      )
    }
  }

  // 2b. POST /api/pptx/rename - Renomeia uma apresentação ou pasta
  if (pathname === '/api/pptx/rename' && request.method === 'POST') {
    try {
      const body = (await request.json()) as {
        id?: string
        newTitle?: string
        folderPath?: string
        newName?: string
      }
      if (body.folderPath && (body.newName || body.newTitle)) {
        const nextPath = pptxRepo.renameFolder(
          body.folderPath,
          body.newName || body.newTitle || '',
        )
        return jsonResponse({ ok: true, data: { path: nextPath } })
      }
      if (!body.id || !body.newTitle) {
        return jsonResponse({ ok: false, error: 'id e newTitle são obrigatórios' }, 400)
      }
      const updated = pptxRepo.renamePresentation(body.id, body.newTitle)
      if (!updated) {
        return jsonResponse({ ok: false, error: 'Apresentação não encontrada' }, 404)
      }
      return jsonResponse({ ok: true, data: updated })
    } catch (error: unknown) {
      return jsonResponse(
        { ok: false, error: error instanceof Error ? error.message : 'Falha ao renomear' },
        400,
      )
    }
  }

  // 2c. GET/POST/DELETE /api/pptx/folders - Gerenciamento de pastas reais em assets/media/files/
  if (pathname === '/api/pptx/folders' && request.method === 'GET') {
    return jsonResponse({ ok: true, data: pptxRepo.listFolders() })
  }

  if (pathname === '/api/pptx/folders' && request.method === 'POST') {
    try {
      const body = (await request.json()) as { path?: string }
      if (!body.path) {
        return jsonResponse({ ok: false, error: 'Caminho da pasta obrigatório' }, 400)
      }
      const created = pptxRepo.createFolder(body.path)
      return jsonResponse({ ok: true, data: { path: created } })
    } catch (error: unknown) {
      return jsonResponse(
        { ok: false, error: error instanceof Error ? error.message : 'Falha ao criar pasta' },
        400,
      )
    }
  }

  if (pathname === '/api/pptx/folders' && request.method === 'DELETE') {
    try {
      const folderPath = targetUrl.searchParams.get('path') || ''
      const deleted = pptxRepo.deleteFolder(folderPath)
      return jsonResponse({ ok: deleted, data: { path: folderPath } }, deleted ? 200 : 404)
    } catch (error: unknown) {
      return jsonResponse(
        { ok: false, error: error instanceof Error ? error.message : 'Falha ao remover pasta' },
        400,
      )
    }
  }

  // 2d. POST /api/pptx/move - Move apresentações selecionadas para outra pasta
  if (pathname === '/api/pptx/move' && request.method === 'POST') {
    try {
      const body = (await request.json()) as { ids?: string[]; targetFolder?: string }
      if (!Array.isArray(body.ids) || body.ids.length === 0) {
        return jsonResponse({ ok: false, error: 'ids obrigatório' }, 400)
      }
      const updated = pptxRepo.movePresentations(body.ids, body.targetFolder ?? '')
      return jsonResponse({ ok: true, data: updated })
    } catch (error: unknown) {
      return jsonResponse(
        { ok: false, error: error instanceof Error ? error.message : 'Falha ao mover arquivos' },
        400,
      )
    }
  }

  // 2e. POST /api/pptx/delete-batch - Remove apresentações em lote
  if (pathname === '/api/pptx/delete-batch' && request.method === 'POST') {
    try {
      const body = (await request.json()) as { ids?: string[] }
      if (!Array.isArray(body.ids) || body.ids.length === 0) {
        return jsonResponse({ ok: false, error: 'ids obrigatório' }, 400)
      }
      const remaining = pptxRepo.deletePresentations(body.ids)
      return jsonResponse({ ok: true, data: remaining })
    } catch (error: unknown) {
      return jsonResponse(
        { ok: false, error: error instanceof Error ? error.message : 'Falha na exclusão em lote' },
        400,
      )
    }
  }

  // 2f. POST /api/pptx/rescan - Atualiza lista e pastas do repositório de arquivos
  if (pathname === '/api/pptx/rescan' && request.method === 'POST') {
    return jsonResponse({
      ok: true,
      data: {
        decks: pptxRepo.listAll(),
        folders: pptxRepo.listFolders(),
      },
    })
  }

  // 2g. POST /api/pptx/open-folder - Abre pasta de arquivos no explorador do SO
  if (pathname === '/api/pptx/open-folder' && request.method === 'POST') {
    try {
      const body = (await request.json().catch(() => ({}))) as { folder?: string }
      const targetDir = pptxRepo.getFilesDirectory(body.folder)
      openFolderInOs(targetDir)
      return jsonResponse({ ok: true, data: { path: targetDir } })
    } catch (error: unknown) {
      return jsonResponse(
        { ok: false, error: error instanceof Error ? error.message : 'Falha ao abrir pasta local' },
        500,
      )
    }
  }

  // 2h. POST /api/pptx/reveal-file - Revela o arquivo físico no explorador do SO
  if (pathname === '/api/pptx/reveal-file' && request.method === 'POST') {
    try {
      const body = (await request.json()) as { id?: string }
      const deck = body.id ? pptxRepo.getById(body.id) : null
      if (!deck) {
        return jsonResponse({ ok: false, error: 'Apresentação não encontrada' }, 404)
      }
      if (deck.filePath) {
        revealFileInOs(deck.filePath)
        return jsonResponse({ ok: true, data: { path: deck.filePath } })
      }
      const fallbackDir = pptxRepo.getFilesDirectory(deck.folder)
      openFolderInOs(fallbackDir)
      return jsonResponse({ ok: true, data: { path: fallbackDir } })
    } catch (error: unknown) {
      return jsonResponse(
        { ok: false, error: error instanceof Error ? error.message : 'Falha ao revelar arquivo' },
        500,
      )
    }
  }

  // 3. GET /api/pptx/:id - Detalhes de uma apresentação específica
  if (pathname.startsWith('/api/pptx/') && request.method === 'GET') {
    const id = pathname.replace('/api/pptx/', '').trim()
    const presentation = pptxRepo.getById(id)
    if (!presentation) {
      return jsonResponse({ ok: false, error: 'Apresentação não encontrada' }, 404)
    }
    return jsonResponse({ ok: true, data: presentation })
  }

  // 4. DELETE /api/pptx/:id - Remove uma apresentação
  if (pathname.startsWith('/api/pptx/') && request.method === 'DELETE') {
    const id = pathname.replace('/api/pptx/', '').trim()
    const remaining = pptxRepo.deletePresentation(id)
    return jsonResponse({ ok: true, data: remaining })
  }

  return null
}
