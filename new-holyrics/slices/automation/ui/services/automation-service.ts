/**
 * @module slices/automation/ui/services/automation-service
 * @description Serviço cliente HTTP tipado (Ky + Zod v4) para gestão e teste de fluxos de automação DAG.
 */

import { z } from 'zod';
import { httpClient, rawKy } from '@ui/core/network/http-client';
import {
  AutomationGraphSchema,
  ExecutionTraceStepSchema,
  type AutomationGraph,
  type ExecutionTraceStep,
} from '../../contracts/automation-contracts';

const HistoryItemSchema = z.object({
  id: z.string(),
  timestamp: z.number(),
  triggerType: z.string(),
  nodesExecuted: z.number(),
  status: z.enum(['success', 'error', 'skipped']),
  details: z.string(),
});

/**
 * Entrada de histórico de execução exibida na aba de histórico de automações.
 */
export type ExecutionHistoryItem = z.infer<typeof HistoryItemSchema>;

const AutomationStatePayloadSchema = z.object({
  graph: AutomationGraphSchema,
  obsStatus: z.object({ connected: z.boolean() }),
});

/**
 * Resposta completa do teste de gatilho incluindo trace passo a passo.
 */
export interface TestTriggerResponse {
  message: string;
  steps: ExecutionTraceStep[];
  history: ExecutionHistoryItem[];
}

export const automationService = {
  /**
   * Carrega o grafo de automações ativo e o status de conexão do OBS Studio.
   *
   * @param signal - Sinal de cancelamento opcional.
   * @returns Grafo validado e status do OBS.
   */
  async loadState(signal?: AbortSignal): Promise<{ graph: AutomationGraph; obsStatus: { connected: boolean } }> {
    return httpClient.get('/api/automation', { signal, schema: AutomationStatePayloadSchema });
  },

  /**
   * Persiste o grafo completo de automações no disco (`automation.json`).
   *
   * @param graph - Grafo validado e acíclico.
   * @returns Grafo persistido pelo daemon.
   */
  async saveGraph(graph: AutomationGraph): Promise<AutomationGraph> {
    const response = await rawKy.put('api/automation', { json: graph, throwHttpErrors: false });
    const json = (await response.json()) as { ok: boolean; data?: unknown; error?: string };
    if (!response.ok || !json.ok) {
      throw new Error(json.error || 'Erro ao salvar automações');
    }
    return AutomationGraphSchema.parse(json.data ?? graph);
  },

  /**
   * Lista o histórico recente de execuções do motor DAG.
   *
   * @param signal - Sinal de cancelamento opcional.
   * @returns Lista de execuções recentes.
   */
  async getHistory(signal?: AbortSignal): Promise<ExecutionHistoryItem[]> {
    return httpClient.get('/api/automation/history', { signal, schema: z.array(HistoryItemSchema) });
  },

  /**
   * Limpa o histórico de execuções armazenado em memória no daemon.
   */
  async clearHistory(): Promise<void> {
    await httpClient.delete('/api/automation/history');
  },

  /**
   * Executa um gatilho de teste e retorna os passos rastreados para animação no canvas.
   *
   * @param triggerType - Tipo do gatilho a disparar.
   * @param flowId - Identificador opcional do fluxo ativo.
   * @returns Mensagem resumida, passos executados e histórico atualizado.
   */
  async testTrigger(triggerType: string, flowId?: string): Promise<TestTriggerResponse> {
    const response = await rawKy.post('api/automation/test-trigger', {
      json: { triggerType, flowId },
      throwHttpErrors: false,
    });
    const json = (await response.json()) as {
      ok: boolean;
      error?: string;
      message?: string;
      steps?: unknown[];
      history?: unknown[];
    };
    if (!response.ok || !json.ok) {
      throw new Error(json.error || 'Erro ao testar fluxo');
    }
    const steps = z.array(ExecutionTraceStepSchema).safeParse(json.steps ?? []);
    const history = z.array(HistoryItemSchema).safeParse(json.history ?? []);
    return {
      message: json.message || `Gatilho ${triggerType} testado!`,
      steps: steps.success ? steps.data : [],
      history: history.success ? history.data : [],
    };
  },
};
