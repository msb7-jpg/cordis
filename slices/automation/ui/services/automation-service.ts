/**
 * @module slices/automation/ui/services/automation-service
 * @description Serviço cliente HTTP tipado (Ky + Zod v4) para gestão e teste de fluxos de automação DAG.
 */

import { z } from 'zod';
import { httpClient, rawKy } from '@ui/core/network/http-client';
import {
  AutomationGraphSchema,
  ExecutionHistoryEntrySchema,
  ExecutionTraceStepSchema,
  type AutomationGraph,
  type ExecutionHistoryEntry,
  type ExecutionTraceStep,
  type LumikitConnectionConfig,
  type LumikitScene,
  type ObsConnectionConfig,
} from '../../contracts/automation-contracts';
import { LumikitSceneSchema } from '../../contracts/lumikit-contracts';

/**
 * Entrada de histórico de execução exibida na aba de histórico de automações.
 */
export type ExecutionHistoryItem = ExecutionHistoryEntry;

/** Status detalhado da conexão com OBS Studio. */
export interface ObsStatusPayload {
  connected: boolean;
  host: string;
  port: number;
  version?: string;
  lastError?: string;
}

const ObsStatusSchema = z.object({
  connected: z.boolean(),
  host: z.string().default('localhost'),
  port: z.number().default(4455),
  version: z.string().optional(),
  lastError: z.string().optional(),
});

/** Status detalhado da conexão com Lumikit SHOW WebRemote. */
export interface LumikitStatusPayload {
  connected: boolean;
  host: string;
  port: number;
  showName?: string;
  locked?: boolean;
  blackout?: boolean;
  lastError?: string;
}

const LumikitStatusSchema = z.object({
  connected: z.boolean(),
  host: z.string().default('localhost'),
  port: z.number().default(5000),
  showName: z.string().optional(),
  locked: z.boolean().optional(),
  blackout: z.boolean().optional(),
  lastError: z.string().optional(),
});

const LumikitTestResultSchema = z.object({
  ok: z.boolean(),
  showName: z.string().optional(),
  locked: z.boolean().optional(),
  blackout: z.boolean().optional(),
  sceneCount: z.number().optional(),
  namedSceneCount: z.number().optional(),
  error: z.string().optional(),
});

const LumikitScenesResponseSchema = z.object({
  page: z.number(),
  scenes: z.array(LumikitSceneSchema),
  activeScene: z.object({ activePage: z.number(), activeScene: z.number() }).nullable(),
  blackout: z.boolean().nullable().optional(),
});

const ObsTestResultSchema = z.object({
  ok: z.boolean(),
  version: z.string().optional(),
  sceneCount: z.number().optional(),
  error: z.string().optional(),
});

const AutomationStatePayloadSchema = z.object({
  graph: AutomationGraphSchema,
  obsStatus: ObsStatusSchema,
  lumikitStatus: LumikitStatusSchema.optional(),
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
  async loadState(
    signal?: AbortSignal,
  ): Promise<{ graph: AutomationGraph; obsStatus: ObsStatusPayload; lumikitStatus?: LumikitStatusPayload }> {
    return httpClient.get('/api/automation', { signal, schema: AutomationStatePayloadSchema });
  },

  /**
   * Testa conexão HTTP com o WebRemote do Lumikit SHOW sem salvar alterações.
   *
   * @param config - Parâmetros de host e porta.
   * @returns Resultado do teste de conexão.
   */
  async testLumikitConnection(config: LumikitConnectionConfig): Promise<{
    ok: boolean;
    showName?: string;
    locked?: boolean;
    blackout?: boolean;
    sceneCount?: number;
    namedSceneCount?: number;
    error?: string;
  }> {
    return httpClient.post('/api/automation/lumikit/test', config, { schema: LumikitTestResultSchema });
  },

  /**
   * Reconfigura e consulta o status do Lumikit SHOW com os dados salvos.
   *
   * @returns Status atualizado da conexão Lumikit.
   */
  async reconnectLumikit(): Promise<LumikitStatusPayload> {
    return httpClient.post('/api/automation/lumikit/reconnect', {}, { schema: LumikitStatusSchema });
  },

  /**
   * Lista as 16 cenas (nome, cor RGB/hex e ícone RLE) e estado de blackout de uma página.
   *
   * @param page - Índice base-0 da página.
   * @param signal - Sinal de cancelamento opcional.
   * @returns Payload com cenas, cena ativa e blackout.
   */
  async listLumikitScenes(
    page = 0,
    signal?: AbortSignal,
  ): Promise<{
    page: number;
    scenes: LumikitScene[];
    activeScene: { activePage: number; activeScene: number } | null;
    blackout?: boolean | null;
  }> {
    return httpClient.get(`/api/automation/lumikit/scenes?page=${page}`, {
      signal,
      schema: LumikitScenesResponseSchema,
    });
  },

  /**
   * Testa conexão e autenticação com OBS Studio sem salvar alterações.
   *
   * @param config - Parâmetros de host, porta e senha.
   * @returns Resultado do handshake de teste.
   */
  async testObsConnection(
    config: ObsConnectionConfig,
  ): Promise<{ ok: boolean; version?: string; sceneCount?: number; error?: string }> {
    return httpClient.post('/api/automation/obs/test', config, { schema: ObsTestResultSchema });
  },

  /**
   * Força reconexão do daemon ao OBS Studio com a configuração salva.
   *
   * @returns Status atualizado da conexão OBS.
   */
  async reconnectObs(): Promise<ObsStatusPayload> {
    return httpClient.post('/api/automation/obs/reconnect', {}, { schema: ObsStatusSchema });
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
    return httpClient.get('/api/automation/history', { signal, schema: z.array(ExecutionHistoryEntrySchema) });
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
    const history = z.array(ExecutionHistoryEntrySchema).safeParse(json.history ?? []);
    return {
      message: json.message || `Gatilho ${triggerType} testado!`,
      steps: steps.success ? steps.data : [],
      history: history.success ? history.data : [],
    };
  },
};
