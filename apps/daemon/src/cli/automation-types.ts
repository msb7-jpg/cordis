/**
 * @module cordis/daemon/cli/automation-types
 * @description Tipos de resposta HTTP consumidos pelos comandos CLI de automação DAG.
 */

/**
 * Resumo de um fluxo de automação DAG exibido pela CLI.
 */
export interface AutomationFlowSummary {
  id: string;
  name: string;
  enabled: boolean;
}

/**
 * Resumo de um nó de automação DAG retornado por `/api/automation`.
 */
export interface AutomationNodeSummary {
  id: string;
  flowId?: string;
  kind: string;
  label: string;
  triggerConfig?: { type: string; webhookTriggerId?: string };
  conditionConfig?: { field: string; operator: string; value: string };
  actionObsConfig?: Record<string, unknown>;
  actionHttpConfig?: Record<string, unknown>;
  actionFsmConfig?: Record<string, unknown>;
  actionDelayConfig?: Record<string, unknown>;
}

/**
 * Resumo de uma aresta direcionada entre nós de automação.
 */
export interface AutomationEdgeSummary {
  id: string;
  source: string;
  target: string;
  conditionOutcome: string;
}

/**
 * Envelope de resposta de `GET /api/automation`.
 */
export interface AutomationGraphResponse {
  ok: boolean;
  data: {
    graph: {
      enabled: boolean;
      flows?: AutomationFlowSummary[];
      nodes: AutomationNodeSummary[];
      edges: AutomationEdgeSummary[];
    };
    obsStatus: { connected: boolean; host: string; port: number };
  };
}

/**
 * Resumo de um passo executado no trace de automação.
 */
export interface ExecutionStepSummary {
  nodeId: string;
  kind: string;
  label: string;
  status: string;
  durationMs: number;
  summary: string;
  input?: Record<string, unknown>;
  output?: Record<string, unknown>;
  error?: string;
}

interface ExecutionHistoryEntrySummary {
  id: string;
  timestamp: number;
  triggerType: string;
  flowId?: string;
  nodesExecuted: number;
  status: string;
  details: string;
  steps: ExecutionStepSummary[];
}

/**
 * Envelope de resposta de `GET /api/automation/history`.
 */
export interface HistoryResponse {
  ok: boolean;
  data: ExecutionHistoryEntrySummary[];
}

/**
 * Envelope de resposta de `POST /api/automation/test-trigger`.
 */
export interface TestTriggerResponse {
  ok: boolean;
  message: string;
  steps?: ExecutionStepSummary[];
}
