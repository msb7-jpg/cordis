/**
 * @module slices/navigation/daemon/routes/settings-router
 * @description Rotas HTTP para leitura e atualização do arquivo global `settings.json`.
 */

import { jsonResponse, type ApiContext } from '../../../../apps/daemon/src/api/context';
import {
  buildCordisSettingsJsonSchema,
  CordisSettingsPatchSchema,
  DEFAULT_CORDIS_SETTINGS,
} from '../../contracts/settings-contracts';

const SETTINGS_ENDPOINT = '/api/settings';
const SETTINGS_SCHEMA_ENDPOINT = '/api/settings/schema';
const HttpMethod = {
  GET: 'GET',
  POST: 'POST',
} as const;

/**
 * Trata requisições `GET /api/settings`, `POST /api/settings` e `GET /api/settings/schema`.
 *
 * @param request - Requisição HTTP recebida pelo daemon.
 * @param targetUrl - URL parseada da requisição.
 * @param context - Contexto compartilhado contendo `settingsRepo`.
 * @returns Resposta JSON quando a rota corresponde, ou `null` para delegar.
 */
export async function handleSettingsRoutes(
  request: Request,
  targetUrl: URL,
  context: ApiContext,
): Promise<Response | null> {
  if (targetUrl.pathname === SETTINGS_SCHEMA_ENDPOINT) {
    if (request.method !== HttpMethod.GET) {
      return jsonResponse({ ok: false, error: 'Método HTTP não suportado.' }, 405);
    }
    return jsonResponse({ ok: true, data: buildCordisSettingsJsonSchema() });
  }

  if (targetUrl.pathname !== SETTINGS_ENDPOINT) {
    return null;
  }

  if (request.method === HttpMethod.GET) {
    const data = context.settingsRepo ? context.settingsRepo.getSettings() : DEFAULT_CORDIS_SETTINGS;
    return jsonResponse({ ok: true, data });
  }

  if (request.method === HttpMethod.POST) {
    if (!context.settingsRepo) {
      return jsonResponse({ ok: false, error: 'Repositório de configurações não inicializado.' }, 500);
    }
    try {
      const body: unknown = await request.json();
      const parsed = CordisSettingsPatchSchema.safeParse(body);
      if (!parsed.success) {
        return jsonResponse({ ok: false, error: 'Configurações inválidas.', details: parsed.error.flatten() }, 400);
      }
      const updated = context.settingsRepo.updateSettings(parsed.data);
      return jsonResponse({ ok: true, data: updated });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Corpo JSON inválido.';
      return jsonResponse({ ok: false, error: message }, 400);
    }
  }

  return jsonResponse({ ok: false, error: 'Método HTTP não suportado.' }, 405);
}
