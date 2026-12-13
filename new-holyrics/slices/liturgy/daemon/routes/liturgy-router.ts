/**
 * @module slices/liturgy/daemon/routes/liturgy-router
 * @description Roteador REST modular para operações da liturgia de culto (`/api/liturgy/*`).
 *
 * ## Responsabilidades:
 * - GET `/api/liturgy/current`: Retorna o arquivo de culto ativo (`culto.json`).
 * - POST `/api/liturgy/save`: Salva e valida a liturgia completa com preflight.
 * - POST `/api/liturgy/reorder`: Reordena itens litúrgicos (suporte a Drag & Drop).
 * - POST `/api/liturgy/item`: Adiciona um item polimórfico (louvor, versículo, mídia, texto avulso).
 * - DELETE `/api/liturgy/item/:id`: Remove um item pelo ID.
 * - POST `/api/liturgy/quick-text`: Dispara projeção instantânea de texto livre de emergência (RF-22A).
 */

import { jsonResponse } from '../../../../apps/daemon/src/api/context';
import type { ApiContext } from '../../../../apps/daemon/src/api/context';
import {
  LiturgyFileSchema,
  ReorderLiturgyPayloadSchema,
  LiturgyItemSchema,
  QuickTextPayloadSchema,
} from '../../contracts/liturgy-schema';
import { validateLiturgy } from '../preflight-validator';

type LiturgyRouteHandler = (request: Request, context: ApiContext) => Promise<Response> | Response;

async function handleSaveLiturgy(request: Request, context: ApiContext): Promise<Response> {
  try {
    const body = await request.json();
    const preflight = validateLiturgy(body);

    if (!preflight.valid) {
      return jsonResponse({ ok: false, error: 'Falha de validação no preflight', details: preflight.errors }, 400);
    }

    const validated = LiturgyFileSchema.parse(body);
    const saved = context.liturgyRepo.saveLiturgy(validated);
    return jsonResponse({ ok: true, data: saved });
  } catch (error: unknown) {
    return jsonResponse({ ok: false, error: error instanceof Error ? error.message : 'Falha ao salvar liturgia' }, 400);
  }
}

async function handleReorderLiturgy(request: Request, context: ApiContext): Promise<Response> {
  try {
    const body = await request.json();
    const validated = ReorderLiturgyPayloadSchema.parse(body);
    const updated = context.liturgyRepo.reorderItems(validated.itemIds);
    return jsonResponse({ ok: true, data: updated });
  } catch (error: unknown) {
    return jsonResponse(
      { ok: false, error: error instanceof Error ? error.message : 'Falha ao reordenar liturgia' },
      400,
    );
  }
}

async function handleAddLiturgyItem(request: Request, context: ApiContext): Promise<Response> {
  try {
    const body = await request.json();
    const item = LiturgyItemSchema.parse(body.item ?? body);
    const insertIndex = typeof body.insertIndex === 'number' ? body.insertIndex : undefined;
    const updated = context.liturgyRepo.addItem(item, insertIndex);
    return jsonResponse({ ok: true, data: updated });
  } catch (error: unknown) {
    return jsonResponse(
      { ok: false, error: error instanceof Error ? error.message : 'Falha ao adicionar item na liturgia' },
      400,
    );
  }
}

async function handleUpdateTitle(request: Request, context: ApiContext): Promise<Response> {
  try {
    const body = (await request.json()) as { title?: string };
    if (!body.title || typeof body.title !== 'string') {
      return jsonResponse({ ok: false, error: 'Título inválido' }, 400);
    }
    const updated = context.liturgyRepo.updateTitle(body.title);
    return jsonResponse({ ok: true, data: updated });
  } catch (error: unknown) {
    return jsonResponse(
      { ok: false, error: error instanceof Error ? error.message : 'Falha ao atualizar título' },
      400,
    );
  }
}

async function handleQuickText(request: Request, context: ApiContext): Promise<Response> {
  try {
    const body = await request.json();
    const payload = QuickTextPayloadSchema.parse(body);

    const lines = payload.text
      .split('\n')
      .map(line => line.trim())
      .filter(line => line.length > 0);

    const itemId = `quick_text_${Date.now()}`;

    context.fsm.dispatch({
      type: 'PRESENT_ITEM',
      itemId,
      mode: 'TEXT',
      foreground: {
        title: payload.title,
        content: lines,
        slideIndex: 0,
        totalSlides: 1,
      },
    });

    return jsonResponse({
      ok: true,
      data: {
        itemId,
        title: payload.title,
        lines,
        dispatched: true,
      },
    });
  } catch (error: unknown) {
    return jsonResponse(
      { ok: false, error: error instanceof Error ? error.message : 'Falha na projeção de texto rápido' },
      400,
    );
  }
}

const STATIC_ROUTES = new Map<string, LiturgyRouteHandler>([
  [
    'GET /api/liturgy/current',
    (_request, context) => jsonResponse({ ok: true, data: context.liturgyRepo.getCurrentLiturgy() }),
  ],
  ['POST /api/liturgy/save', handleSaveLiturgy],
  ['POST /api/liturgy/reorder', handleReorderLiturgy],
  ['POST /api/liturgy/item', handleAddLiturgyItem],
  ['POST /api/liturgy/title', handleUpdateTitle],
  ['POST /api/liturgy/quick-text', handleQuickText],
]);

const DELETE_METHOD = 'DELETE' as const;

/**
 * Processa requisições HTTP direcionadas à fatia de liturgia.
 *
 * @param request - Requisição HTTP recebida pelo servidor Bun.
 * @param targetUrl - Objeto URL parseado com parâmetros e rota.
 * @param context - Contexto global com repositórios e instâncias da FSM.
 * @returns Response formatada ou null caso a rota não pertença à fatia.
 */
export async function handleLiturgyRoutes(
  request: Request,
  targetUrl: URL,
  context: ApiContext,
): Promise<Response | null> {
  const pathname = targetUrl.pathname;

  if (!pathname.startsWith('/api/liturgy')) {
    return null;
  }

  const staticHandler = STATIC_ROUTES.get(`${request.method} ${pathname}`);
  if (staticHandler) {
    return staticHandler(request, context);
  }

  if (pathname.startsWith('/api/liturgy/item/') && request.method.toUpperCase() === DELETE_METHOD) {
    const itemId = decodeURIComponent(pathname.replace('/api/liturgy/item/', ''));
    if (!itemId) {
      return jsonResponse({ ok: false, error: 'ID do item obrigatório' }, 400);
    }

    const updated = context.liturgyRepo.removeItem(itemId);
    return jsonResponse({ ok: true, data: updated });
  }

  return null;
}
