/**
 * @module slices/automation/daemon/dag-trace-helpers
 * @description Helpers puros para captura segura de entradas e saídas de nós DAG (inspeção estilo Power Automate).
 */

import type { ScreenState } from '@cordis/core';
import type { AutomationNode, TriggerType } from '../contracts/automation-contracts';

const MAX_TRACE_TEXT_LENGTH = 4096;

/**
 * Trunca textos longos em payloads de execução para evitar consumo excessivo de memória.
 *
 * @param rawText - Texto bruto retornado por HTTP ou erro.
 * @returns Texto limitado a 4 KB.
 */
export function truncateTraceText(rawText: string): string {
  if (rawText.length <= MAX_TRACE_TEXT_LENGTH) return rawText;
  return `${rawText.slice(0, MAX_TRACE_TEXT_LENGTH)}… [truncado]`;
}

/**
 * Constrói o snapshot estruturado de entrada entregue a um nó DAG antes da execução.
 *
 * @param node - Nó em execução.
 * @param triggerType - Tipo do gatilho que iniciou o fluxo.
 * @param state - Estado atual da projeção.
 * @returns Objeto serializável para exibição no inspetor de execução.
 */
export function buildNodeInputSnapshot(
  node: AutomationNode,
  triggerType: TriggerType,
  state: ScreenState,
): Record<string, unknown> {
  if (node.kind === 'TRIGGER') {
    return {
      triggerType,
      mode: state.mode,
      slideIndex: state.foreground.slideIndex,
      totalSlides: state.foreground.totalSlides,
      title: state.foreground.title,
      reference: state.foreground.reference,
    };
  }
  if (node.kind === 'CONDITION' && node.conditionConfig) {
    return {
      field: node.conditionConfig.field,
      operator: node.conditionConfig.operator,
      expectedValue: node.conditionConfig.value,
      mode: state.mode,
      title: state.foreground.title,
      reference: state.foreground.reference,
      outputControl: state.outputControl,
    };
  }
  if (node.kind === 'ACTION_OBS' && node.actionObsConfig) {
    return { ...node.actionObsConfig };
  }
  if (node.kind === 'ACTION_HTTP' && node.actionHttpConfig) {
    return {
      method: node.actionHttpConfig.method,
      url: node.actionHttpConfig.url,
      timeoutMs: node.actionHttpConfig.timeoutMs,
      body: node.actionHttpConfig.body ? truncateTraceText(node.actionHttpConfig.body) : undefined,
    };
  }
  if (node.kind === 'ACTION_FSM' && node.actionFsmConfig) {
    return { ...node.actionFsmConfig };
  }
  if (node.kind === 'ACTION_DELAY' && node.actionDelayConfig) {
    return { durationMs: node.actionDelayConfig.durationMs };
  }
  if (node.kind === 'NOTIFY_OPERATOR' && node.actionNotifyConfig) {
    return { ...node.actionNotifyConfig };
  }
  return {};
}

const NODE_SUMMARIZERS: Record<
  AutomationNode['kind'],
  (node: AutomationNode, conditionResult: boolean | null) => string
> = {
  TRIGGER: () => 'Gatilho disparado',
  CONDITION: (node, conditionResult) =>
    node.conditionConfig
      ? `${node.conditionConfig.field} ${node.conditionConfig.operator} "${node.conditionConfig.value}" → ${conditionResult ? 'Verdadeiro' : 'Falso'}`
      : 'Condição avaliada',
  ACTION_OBS: node =>
    node.actionObsConfig?.sceneName ??
    node.actionObsConfig?.inputName ??
    node.actionObsConfig?.requestType ??
    'Ação OBS',
  ACTION_HTTP: node => (node.actionHttpConfig ? `${node.actionHttpConfig.method} enviado` : 'Requisição HTTP'),
  ACTION_FSM: node => node.actionFsmConfig?.outputControlTarget ?? node.actionFsmConfig?.commandType ?? 'Ação Telão',
  ACTION_DELAY: node => (node.actionDelayConfig ? `Aguardou ${node.actionDelayConfig.durationMs}ms` : 'Aguardou'),
  NOTIFY_OPERATOR: node =>
    node.actionNotifyConfig
      ? `[${node.actionNotifyConfig.variant}] ${node.actionNotifyConfig.title}`
      : 'Notificação enviada',
};

/**
 * Gera resumo legível do resultado de execução de um nó DAG para o histórico e playback.
 *
 * @param node - Nó executado.
 * @param conditionResult - Veredito booleano para nós `CONDITION`.
 * @returns Descrição concisa do desfecho da etapa.
 */
export function summarizeNodeResult(node: AutomationNode, conditionResult: boolean | null): string {
  return NODE_SUMMARIZERS[node.kind](node, conditionResult);
}
