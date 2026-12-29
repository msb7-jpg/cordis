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

type InputSnapshotBuilder = (
  node: AutomationNode,
  triggerType: TriggerType,
  state: ScreenState,
) => Record<string, unknown>;

const INPUT_SNAPSHOT_BUILDERS: Readonly<Record<AutomationNode['kind'], InputSnapshotBuilder>> = {
  TRIGGER: (_node, triggerType, state) => ({
    triggerType,
    mode: state.mode,
    slideIndex: state.foreground.slideIndex,
    totalSlides: state.foreground.totalSlides,
    title: state.foreground.title,
    reference: state.foreground.reference,
  }),
  MERGE: (_node, triggerType, state) => ({
    triggerType,
    mode: state.mode,
  }),
  CONDITION: (node, _triggerType, state) =>
    node.conditionConfig
      ? {
          field: node.conditionConfig.field,
          operator: node.conditionConfig.operator,
          expectedValue: node.conditionConfig.value,
          mode: state.mode,
          title: state.foreground.title,
          reference: state.foreground.reference,
          background: state.background,
          outputControl: state.outputControl,
        }
      : {},
  SWITCH: (node, _triggerType, state) =>
    node.switchConfig
      ? {
          field: node.switchConfig.field,
          casesCount: node.switchConfig.cases.length,
          mode: state.mode,
          title: state.foreground.title,
          background: state.background,
        }
      : {},
  ACTION_OBS: node => (node.actionObsConfig ? { ...node.actionObsConfig } : {}),
  ACTION_LUMIKIT: node => (node.actionLumikitConfig ? { ...node.actionLumikitConfig } : {}),
  ACTION_HTTP: node =>
    node.actionHttpConfig
      ? {
          method: node.actionHttpConfig.method,
          url: node.actionHttpConfig.url,
          timeoutMs: node.actionHttpConfig.timeoutMs,
          body: node.actionHttpConfig.body ? truncateTraceText(node.actionHttpConfig.body) : undefined,
        }
      : {},
  ACTION_FSM: node => (node.actionFsmConfig ? { ...node.actionFsmConfig } : {}),
  ACTION_DELAY: node => (node.actionDelayConfig ? { durationMs: node.actionDelayConfig.durationMs } : {}),
  NOTIFY_OPERATOR: node => (node.actionNotifyConfig ? { ...node.actionNotifyConfig } : {}),
};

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
  return INPUT_SNAPSHOT_BUILDERS[node.kind](node, triggerType, state);
}

const DEFAULT_SWITCH_CASE = 'default' as const;

const NODE_SUMMARIZERS: Record<
  AutomationNode['kind'],
  (node: AutomationNode, conditionResult: boolean | null, matchedCaseId?: string) => string
> = {
  TRIGGER: () => 'Gatilho disparado',
  MERGE: () => 'Fluxos convergidos (OR)',
  CONDITION: (node, conditionResult) =>
    node.conditionConfig
      ? `${node.conditionConfig.field} ${node.conditionConfig.operator} "${node.conditionConfig.value}" → ${conditionResult ? 'Verdadeiro' : 'Falso'}`
      : 'Condição avaliada',
  SWITCH: (node, _conditionResult, matchedCaseId) => {
    if (!matchedCaseId || matchedCaseId === DEFAULT_SWITCH_CASE) return 'Roteado para padrão (default)';
    const matched = node.switchConfig?.cases.find(entry => entry.id === matchedCaseId);
    const label = matched?.label || matched?.value || matchedCaseId;
    return `Regra "${label}" acionada`;
  },
  ACTION_OBS: node =>
    node.actionObsConfig?.sceneName ??
    node.actionObsConfig?.inputName ??
    node.actionObsConfig?.requestType ??
    'Ação OBS',
  ACTION_LUMIKIT: node => {
    const config = node.actionLumikitConfig;
    if (!config) return 'Lumikit SHOW';
    if (config.action === 'SET_BLACKOUT') return config.blackout ? 'Blackout ON' : 'Blackout OFF';
    return config.sceneName?.trim() || `Página ${config.page + 1} · Cena ${config.scene + 1}`;
  },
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
 * @param matchedCaseId - Caso vencedor para nós `SWITCH`.
 * @returns Descrição concisa do desfecho da etapa.
 */
export function summarizeNodeResult(
  node: AutomationNode,
  conditionResult: boolean | null,
  matchedCaseId?: string,
): string {
  return NODE_SUMMARIZERS[node.kind](node, conditionResult, matchedCaseId);
}
