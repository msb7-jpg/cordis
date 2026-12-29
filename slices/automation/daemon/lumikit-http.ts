/**
 * @module slices/automation/daemon/lumikit-http
 * @description Utilitários HTTP com decodificação `windows-1252` e busca em lote de ícones RLE para o Lumikit SHOW.
 */

import type { LumikitConnectionConfig } from '../contracts/lumikit-contracts';

/** Envelope JSON padrão retornado pelo WebRemote do Lumikit SHOW. */
export interface LumikitRawEnvelope {
  data?: unknown[];
}

interface LumikitRawIconEntry {
  id?: number | string;
  on?: string;
  img?: string;
  off?: string;
}

const ABORT_ERROR_NAME: string = 'AbortError';
const ICON_BATCH_SIZE = 12;
const SCENES_PER_PAGE = 16;

/**
 * Executa uma chamada `GET` ao WebRemote do Lumikit decodificando a resposta em `windows-1252`.
 *
 * @param config - Host e porta do servidor Lumikit.
 * @param path - Caminho do serviço (ex.: `/services/show_get_status`).
 * @param timeoutMs - Tempo limite da requisição em ms.
 * @returns Envelope JSON decodificado.
 */
export async function fetchLumikitJson(
  config: LumikitConnectionConfig,
  path: string,
  timeoutMs: number,
): Promise<LumikitRawEnvelope> {
  const url = `http://${config.host}:${config.port}${path}`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, { method: 'GET', signal: controller.signal });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status} ao consultar Lumikit (${path})`);
    }
    const decoded = new TextDecoder('windows-1252').decode(await response.arrayBuffer());
    return JSON.parse(decoded) as LumikitRawEnvelope;
  } catch (error: unknown) {
    if (error instanceof DOMException && error.name === ABORT_ERROR_NAME) {
      throw new Error(`Timeout de ${timeoutMs}ms aguardando Lumikit (${config.host}:${config.port})`, { cause: error });
    }
    throw error;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Busca os ícones bitmap RLE das cenas de uma página em lotes de 12 itens.
 *
 * @param config - Host e porta do servidor Lumikit.
 * @param page - Índice base-0 da página.
 * @param count - Quantidade de cenas na página.
 * @param timeoutMs - Tempo limite por lote em ms.
 * @returns Mapa `sceneIndex -> iconRle`.
 */
export async function fetchSceneIconsMap(
  config: LumikitConnectionConfig,
  page: number,
  count: number,
  timeoutMs: number,
): Promise<Map<number, string>> {
  const iconsByScene = new Map<number, string>();
  const total = Math.max(0, Math.min(SCENES_PER_PAGE, count));
  for (let start = 0; start < total; start += ICON_BATCH_SIZE) {
    const batchCount = Math.min(ICON_BATCH_SIZE, total - start);
    const envelope = await fetchLumikitJson(
      config,
      `/services/edmx_get_icons/${page}/${start}/${batchCount}`,
      timeoutMs,
    ).catch(() => null);
    const wrapper = envelope?.data?.[0] as { icons?: LumikitRawIconEntry[] } | undefined;
    for (const entry of wrapper?.icons ?? []) {
      const id = Number.parseInt(String(entry.id ?? ''), 10);
      const rle = entry.on || entry.img || entry.off || '';
      if (!Number.isNaN(id) && rle) iconsByScene.set(id, rle);
    }
  }
  return iconsByScene;
}
