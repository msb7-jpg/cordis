/**
 * @module slices/navigation/daemon/routes/settings-router
 * @description Rotas HTTP para leitura/escrita de `settings.json` (estruturado e JSONC bruto), template e JSON Schema.
 */

import { jsonResponse, type ApiContext } from '../../../../apps/daemon/src/api/context';
import {
  CordisSettingsPatchSchema,
  DEFAULT_CORDIS_SETTINGS,
  RawSettingsPayloadSchema,
} from '../../contracts/settings-contracts';
import { buildCordisSettingsJsonSchema, buildCordisSettingsTemplate } from '../../contracts/settings-template';

const SettingsRoute = {
  ROOT: '/api/settings',
  RAW: '/api/settings/raw',
  TEMPLATE: '/api/settings/template',
  SCHEMA: '/api/settings/schema',
} as const;

const HttpMethod = {
  GET: 'GET',
  POST: 'POST',
} as const;

async function handleRawSettings(request: Request, context: ApiContext): Promise<Response> {
  if (!context.settingsRepo) {
    return jsonResponse({ ok: false, error: 'Repositório de configurações não inicializado.' }, 500);
  }
  if (request.method === HttpMethod.GET) {
    return jsonResponse({ ok: true, data: { content: context.settingsRepo.getRawText() } });
  }
  if (request.method === HttpMethod.POST) {
    try {
      const body: unknown = await request.json();
      const parsed = RawSettingsPayloadSchema.safeParse(body);
      if (!parsed.success) {
        return jsonResponse({ ok: false, error: 'Payload inválido. Envie { content: string }.' }, 400);
      }
      const settings = context.settingsRepo.saveRawText(parsed.data.content);
      return jsonResponse({ ok: true, data: { content: context.settingsRepo.getRawText(), settings } });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Conteúdo JSONC inválido.';
      return jsonResponse({ ok: false, error: message }, 400);
    }
  }
  return jsonResponse({ ok: false, error: 'Método HTTP não suportado.' }, 405);
}

async function handleRootSettings(request: Request, context: ApiContext): Promise<Response> {
  if (request.method === HttpMethod.GET) {
    const data = context.settingsRepo ? context.settingsRepo.getSettings() : DEFAULT_CORDIS_SETTINGS;
    return jsonResponse({ ok: true, data });
  }
  if (request.method !== HttpMethod.POST) {
    return jsonResponse({ ok: false, error: 'Método HTTP não suportado.' }, 405);
  }
  if (!context.settingsRepo) {
    return jsonResponse({ ok: false, error: 'Repositório de configurações não inicializado.' }, 500);
  }
  try {
    const parsed = CordisSettingsPatchSchema.safeParse(await request.json());
    if (!parsed.success) {
      return jsonResponse({ ok: false, error: 'Configurações inválidas.', details: parsed.error.flatten() }, 400);
    }
    return jsonResponse({ ok: true, data: context.settingsRepo.updateSettings(parsed.data) });
  } catch (error: unknown) {
    return jsonResponse({ ok: false, error: error instanceof Error ? error.message : 'Corpo JSON inválido.' }, 400);
  }
}

/**
 * Trata requisições `/api/settings`, `/api/settings/raw`, `/api/settings/template` e `/api/settings/schema`.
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
  if (targetUrl.pathname === SettingsRoute.SCHEMA) {
    return request.method === HttpMethod.GET
      ? jsonResponse({ ok: true, data: buildCordisSettingsJsonSchema() })
      : jsonResponse({ ok: false, error: 'Método HTTP não suportado.' }, 405);
  }
  if (targetUrl.pathname === SettingsRoute.TEMPLATE) {
    return request.method === HttpMethod.GET
      ? jsonResponse({ ok: true, data: { content: buildCordisSettingsTemplate() } })
      : jsonResponse({ ok: false, error: 'Método HTTP não suportado.' }, 405);
  }
  if (targetUrl.pathname === SettingsRoute.RAW) {
    return handleRawSettings(request, context);
  }
  if (targetUrl.pathname === SettingsRoute.ROOT) {
    return handleRootSettings(request, context);
  }
  return null;
}
