/**
 * @module slices/automation/daemon/dag-http-action
 * @description Executor isolado para nós de ação HTTP REST (`ACTION_HTTP`) do motor DAG.
 */

import type { ActionCommand } from '@cordis/core';
import { createLogger } from '@cordis/core';
import type { AutomationNode } from '../contracts/automation-contracts';
import { truncateTraceText } from './dag-trace-helpers';

const logger = createLogger('dag-http-action');

function resolveBackgroundLayer(source: string) {
  const trimmed = source.trim();
  if (trimmed.startsWith('#')) return { type: 'color' as const, source: trimmed };
  if (/\.(mp4|webm|mov|mkv)$/i.test(trimmed))
    return { type: 'video' as const, source: trimmed, loop: true, muted: true };
  return { type: 'image' as const, source: trimmed };
}

/**
 * Executa uma ação interna da FSM (`ACTION_FSM`) disparando o comando correspondente.
 *
 * @param node - Nó contendo `actionFsmConfig`.
 * @param fsmDispatch - Despachante opcional de comandos da FSM.
 * @returns Objeto serializável de saída para o trace de execução.
 */
export function executeFsmNodeAction(
  node: AutomationNode,
  fsmDispatch: ((command: ActionCommand) => void) | null,
): Record<string, unknown> {
  const config = node.actionFsmConfig;
  if (!fsmDispatch || !config) return { skipped: true, reason: 'Despachante ou configuração ausente' };
  if (config.commandType === 'TOGGLE_OUTPUT_CONTROL' && config.outputControlTarget) {
    fsmDispatch({ type: 'TOGGLE_OUTPUT_CONTROL', target: config.outputControlTarget });
  } else if (config.commandType === 'SET_BACKGROUND' && config.backgroundSource) {
    fsmDispatch({ type: 'SET_BACKGROUND', background: resolveBackgroundLayer(config.backgroundSource) });
  } else if (
    config.commandType === 'NAV_NEXT' ||
    config.commandType === 'NAV_PREV' ||
    config.commandType === 'CLEAR_SCREEN'
  ) {
    fsmDispatch({ type: config.commandType });
  }
  return { dispatched: true, commandType: config.commandType, target: config.outputControlTarget ?? null };
}

/**
 * Executa uma requisição HTTP REST definida em um nó `ACTION_HTTP` com timeout estrito.
 *
 * @param node - Nó contendo `actionHttpConfig`.
 * @returns Objeto serializável de saída para o trace de execução.
 */
export async function executeHttpNodeAction(node: AutomationNode): Promise<Record<string, unknown>> {
  const config = node.actionHttpConfig;
  if (!config) return { skipped: true, reason: 'Configuração HTTP ausente' };
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), config.timeoutMs || 500);
  try {
    const response = await fetch(config.url, {
      method: config.method,
      headers: { 'Content-Type': 'application/json', ...(config.headers || {}) },
      body: config.body && config.method !== 'GET' ? config.body : undefined,
      signal: controller.signal,
    });
    const responseText = await response.text().catch(() => '');
    logger.debug({ status: response.status }, 'Resposta do webhook HTTP recebida');
    if (!response.ok) {
      const detail = responseText ? `: ${truncateTraceText(responseText)}` : '';
      throw new Error(`HTTP ${response.status}${detail}`);
    }
    return { status: response.status, ok: response.ok, body: responseText ? truncateTraceText(responseText) : '' };
  } finally {
    clearTimeout(timer);
  }
}
