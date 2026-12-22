/**
 * @module slices/media/daemon/routes/media-player-state-handlers
 * @description Manipuladores REST `GET/PUT /api/media/player-state` para persistência do player de mídia.
 */

import { jsonResponse, type ApiContext } from '../../../../apps/daemon/src/api/context';
import { MediaPlayerStateSchema } from '../../contracts/media-contracts';

function resolveErrorMessage(error: unknown, fallback: string): string {
  return error instanceof Error ? error.message : fallback;
}

/**
 * Retorna o último estado persistido do player de mídia (`media-player-state.json`).
 *
 * @param _request - Requisição HTTP recebida.
 * @param _targetUrl - URL alvo da requisição.
 * @param context - Contexto global da API.
 * @returns Resposta JSON com `{ ok: true, data }`.
 */
export function handleGetPlayerState(_request: Request, _targetUrl: URL, context: ApiContext): Response {
  if (!context.playerStateRepo) {
    return jsonResponse({ ok: false, error: 'Persistência do player indisponível' }, 503);
  }
  return jsonResponse({ ok: true, data: context.playerStateRepo.load() });
}

/**
 * Valida com Zod v4 e persiste atomicamente o estado atual do player de mídia.
 *
 * @param request - Requisição HTTP contendo o JSON do estado do player.
 * @param _targetUrl - URL alvo da requisição.
 * @param context - Contexto global da API.
 * @returns Resposta JSON com `{ ok: true, data }`.
 */
export async function handleSavePlayerState(request: Request, _targetUrl: URL, context: ApiContext): Promise<Response> {
  if (!context.playerStateRepo) {
    return jsonResponse({ ok: false, error: 'Persistência do player indisponível' }, 503);
  }

  try {
    const rawBody: unknown = await request.json();
    const candidate =
      typeof rawBody === 'object' && rawBody !== null ? { ...rawBody, updatedAt: new Date().toISOString() } : rawBody;
    const validated = MediaPlayerStateSchema.parse(candidate);
    const saved = context.playerStateRepo.save(validated);
    return jsonResponse({ ok: true, data: saved });
  } catch (error: unknown) {
    return jsonResponse({ ok: false, error: resolveErrorMessage(error, 'Estado do player inválido') }, 400);
  }
}
