/**
 * @module slices/automation/ui/hooks/automation-node-template
 * @description Factory de templates padrão para criação de novos nós no editor DAG.
 */

import type { AutomationNode } from '../../contracts/automation-contracts';

/**
 * Cria um nó padrão preenchido conforme o tipo escolhido na barra de ferramentas.
 *
 * @param kind - Categoria do nó a ser criado.
 * @param newId - Identificador único gerado para o novo nó.
 * @param activeFlowId - Identificador do fluxo lógico atual.
 * @returns Novo nó pronto para inclusão no grafo.
 */
export function createNodeTemplate(kind: AutomationNode['kind'], newId: string, activeFlowId: string): AutomationNode {
  if (kind === 'TRIGGER') {
    return {
      id: newId,
      flowId: activeFlowId,
      kind: 'TRIGGER',
      label: 'Troca de Slide',
      position: { x: 80, y: 150 },
      triggerConfig: { type: 'ON_SLIDE_CHANGE' },
    };
  }
  if (kind === 'MERGE') {
    return {
      id: newId,
      flowId: activeFlowId,
      kind: 'MERGE',
      label: 'Unir (OR)',
      position: { x: 240, y: 150 },
    };
  }
  if (kind === 'CONDITION') {
    return {
      id: newId,
      flowId: activeFlowId,
      kind: 'CONDITION',
      label: 'Verificar Modo',
      position: { x: 280, y: 150 },
      conditionConfig: { field: 'mode', operator: 'equals', value: 'SONG' },
    };
  }
  if (kind === 'SWITCH') {
    return {
      id: newId,
      flowId: activeFlowId,
      kind: 'SWITCH',
      label: 'Switch: Cor do Fundo',
      position: { x: 280, y: 150 },
      switchConfig: {
        field: 'backgroundName',
        cases: [
          { id: `${newId}-blue`, operator: 'contains', value: 'azul' },
          { id: `${newId}-gold`, operator: 'contains', value: 'dourado' },
        ],
      },
    };
  }
  if (kind === 'ACTION_OBS') {
    return {
      id: newId,
      flowId: activeFlowId,
      kind: 'ACTION_OBS',
      label: 'Trocar Cena OBS',
      position: { x: 500, y: 120 },
      actionObsConfig: { requestType: 'SetCurrentProgramScene', sceneName: 'Cena Louvor' },
    };
  }
  if (kind === 'ACTION_LUMIKIT') {
    return {
      id: newId,
      flowId: activeFlowId,
      kind: 'ACTION_LUMIKIT',
      label: 'Lumikit: Cena',
      position: { x: 500, y: 180 },
      actionLumikitConfig: { action: 'CHANGE_SCENE', page: 0, scene: 0, timeoutMs: 1000 },
    };
  }
  if (kind === 'ACTION_FSM') {
    return {
      id: newId,
      flowId: activeFlowId,
      kind: 'ACTION_FSM',
      label: 'Ação Projeção',
      position: { x: 500, y: 200 },
      actionFsmConfig: { commandType: 'TOGGLE_OUTPUT_CONTROL', outputControlTarget: 'clearText' },
    };
  }
  if (kind === 'ACTION_DELAY') {
    return {
      id: newId,
      flowId: activeFlowId,
      kind: 'ACTION_DELAY',
      label: 'Aguardar (Delay)',
      position: { x: 420, y: 260 },
      actionDelayConfig: { durationMs: 500 },
    };
  }
  if (kind === 'NOTIFY_OPERATOR') {
    return {
      id: newId,
      flowId: activeFlowId,
      kind: 'NOTIFY_OPERATOR',
      label: 'Notificar Operador',
      position: { x: 500, y: 260 },
      actionNotifyConfig: { title: 'Alerta de Automação', description: '', variant: 'info' },
    };
  }
  return {
    id: newId,
    flowId: activeFlowId,
    kind: 'ACTION_HTTP',
    label: 'Webhook DMX',
    position: { x: 500, y: 220 },
    actionHttpConfig: { url: 'http://localhost:8080/api/scene', method: 'POST', timeoutMs: 500 },
  };
}
