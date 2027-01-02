/**
 * @module slices/automation/ui/hooks/canvas-actions
 * @description Operações assíncronas de validação/salvamento e teste de fluxo DAG com feedback por toast.
 */

import type { Edge, Node } from '@xyflow/react';
import { toast } from '@ui/components/ui/sonner';
import type { AutomationGraph, AutomationNode } from '../../contracts/automation-contracts';
import { validateGraphAcyclic } from '../../contracts/automation-contracts';
import type { TestTriggerResponse } from '../services/automation-service';
import { mergeFlowIntoGraph } from './automation-canvas-helpers';
import { formatCompactError } from './automation-error-formatter';

interface SaveFlowParams {
  initialGraph: AutomationGraph;
  activeFlowId: string;
  nodes: Node[];
  edges: Edge[];
  onSaveGraph: (graph: AutomationGraph) => Promise<void>;
}

/**
 * Mescla o fluxo ativo, valida aciclicidade e persiste no daemon exibindo feedback visual.
 *
 * @param params - Grafo inicial, fluxo ativo, nós/arestas atuais e callback de salvamento.
 */
export async function saveAutomationFlow(params: SaveFlowParams): Promise<void> {
  const mergedGraph = mergeFlowIntoGraph(params.initialGraph, params.activeFlowId, params.nodes, params.edges);
  const acyclicCheck = validateGraphAcyclic(mergedGraph.nodes, mergedGraph.edges);
  if (!acyclicCheck.isValid) {
    toast.error('Grafo inválido', { description: acyclicCheck.error || 'Grafo possui ciclos inválidos' });
    return;
  }
  try {
    await params.onSaveGraph(mergedGraph);
    toast.success('Automações salvas', { description: 'As regras foram atualizadas no daemon.' });
  } catch (error) {
    toast.error('Falha ao salvar', { description: formatCompactError(error, 'Falha ao salvar grafo.', params.nodes) });
  }
}

/**
 * Dispara o primeiro gatilho do fluxo ativo e inicia o playback visual em caso de sucesso.
 *
 * @param nodes - Nós atuais do canvas.
 * @param onTestTrigger - Callback de execução remota do gatilho.
 * @param onStartPlayback - Callback para animar as etapas executadas.
 */
export async function runAutomationFlowTest(
  nodes: Node[],
  onTestTrigger: (triggerType: string) => Promise<TestTriggerResponse>,
  onStartPlayback: (steps: TestTriggerResponse['steps']) => void,
): Promise<void> {
  const firstTrigger = nodes.find(node => (node.data as unknown as AutomationNode).kind === 'TRIGGER');
  const triggerType = (firstTrigger?.data as unknown as AutomationNode)?.triggerConfig?.type || 'ON_SLIDE_CHANGE';
  try {
    const result = await onTestTrigger(triggerType);
    if (result.steps.length === 0) {
      toast.info('Nenhum gatilho executado', {
        description: result.message || 'Nenhum gatilho ativo correspondente.',
      });
      return;
    }
    onStartPlayback(result.steps);
    toast.success('Automação Disparada', {
      description: result.message || `${result.steps.length} etapas executadas com sucesso.`,
    });
  } catch (error) {
    toast.error('Falha na Automação', { description: formatCompactError(error, 'Erro ao testar fluxo.') });
  }
}
