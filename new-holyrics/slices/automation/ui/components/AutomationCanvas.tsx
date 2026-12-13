/**
 * @module slices/automation/ui/components/AutomationCanvas
 * @description Canvas visual interativo de automações (`@xyflow/react`) com menu de contexto,
 * Painel Inspector de propriedades dos nós, suporte a múltiplos fluxos e feedback de teste.
 */

import { ReactFlow, Controls, Background, BackgroundVariant } from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { Trash2, Copy, Sliders } from 'lucide-react';
import type { AutomationGraph } from '../../contracts/automation-contracts';
import { TriggerNode } from './TriggerNode';
import { ConditionNode } from './ConditionNode';
import { ActionNode } from './ActionNode';
import { AutomationCanvasToolbar } from './AutomationCanvasToolbar';
import { AutomationNodeInspector } from './AutomationNodeInspector';
import { useAutomationCanvas } from '../hooks/useAutomationCanvas';

const AUTOMATION_NODE_TYPES = {
  triggerNode: TriggerNode,
  conditionNode: ConditionNode,
  actionNode: ActionNode,
};

/**
 * Propriedades do editor gráfico de regras de automação DAG.
 */
interface AutomationCanvasProps {
  initialGraph: AutomationGraph;
  activeFlowId?: string;
  obsConnected?: boolean;
  onSaveGraph: (graph: AutomationGraph) => Promise<void>;
  onTestTrigger?: (triggerType: string) => Promise<string | void>;
}

/**
 * Editor gráfico de nós para regras de automação litúrgica.
 */
export function AutomationCanvas({
  initialGraph,
  activeFlowId = 'default',
  obsConnected = false,
  onSaveGraph,
  onTestTrigger,
}: AutomationCanvasProps) {
  const {
    nodes,
    edges,
    selectedNodeData,
    contextMenu,
    saveStatus,
    errorMessage,
    setSelectedNodeId,
    setContextMenu,
    onNodesChange,
    onEdgesChange,
    onConnect,
    updateNodeData,
    handleAddNode,
    handleDuplicateNode,
    handleDeleteNode,
    handleDeleteEdge,
    handleSave,
    handleRunTest,
  } = useAutomationCanvas({
    initialGraph,
    activeFlowId,
    onSaveGraph,
    onTestTrigger,
  });

  return (
    <div className="flex h-full w-full flex-col bg-zinc-950 text-zinc-100 select-none">
      <AutomationCanvasToolbar
        obsConnected={obsConnected}
        saveStatus={saveStatus}
        errorMessage={errorMessage}
        hasTestTrigger={Boolean(onTestTrigger)}
        onAddNode={handleAddNode}
        onRunTest={() => void handleRunTest()}
        onSave={() => void handleSave()}
      />

      <div className="flex flex-1 min-h-0 relative">
        <div className="flex-1 h-full relative bg-zinc-950">
          <ReactFlow
            nodes={nodes}
            edges={edges}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onConnect={onConnect}
            onNodeClick={(_event, node) => setSelectedNodeId(node.id)}
            onPaneClick={() => {
              setSelectedNodeId(null);
              setContextMenu(null);
            }}
            onNodeContextMenu={(event, node) => {
              event.preventDefault();
              setContextMenu({ posX: event.clientX, posY: event.clientY, nodeId: node.id });
            }}
            onEdgeContextMenu={(event, edge) => {
              event.preventDefault();
              setContextMenu({ posX: event.clientX, posY: event.clientY, edgeId: edge.id });
            }}
            nodeTypes={AUTOMATION_NODE_TYPES}
            fitView
            className="bg-zinc-950"
          >
            <Background variant={BackgroundVariant.Dots} color="#334155" gap={16} size={1} />
            <Controls className="!bg-zinc-950 !border-zinc-800 !text-zinc-300" />
          </ReactFlow>
        </div>

        {selectedNodeData && (
          <AutomationNodeInspector
            node={selectedNodeData}
            onUpdateNode={updateNodeData}
            onDuplicateNode={handleDuplicateNode}
            onDeleteNode={handleDeleteNode}
            onClose={() => setSelectedNodeId(null)}
          />
        )}
      </div>

      {contextMenu && (
        <div
          style={{ left: contextMenu.posX, top: contextMenu.posY }}
          className="fixed z-50 w-44 rounded-lg border border-zinc-800 bg-zinc-950 py-1 text-xs shadow-2xl"
        >
          {contextMenu.nodeId && (
            <>
              <button
                type="button"
                onClick={() => setSelectedNodeId(contextMenu.nodeId ?? null)}
                className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-zinc-200 hover:bg-zinc-800"
              >
                <Sliders className="h-3.5 w-3.5 text-zinc-400" />
                <span>Editar Propriedades</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  if (contextMenu.nodeId) handleDuplicateNode(contextMenu.nodeId);
                }}
                className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-zinc-200 hover:bg-zinc-800"
              >
                <Copy className="h-3.5 w-3.5 text-amber-400" />
                <span>Duplicar Nó</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  if (contextMenu.nodeId) handleDeleteNode(contextMenu.nodeId);
                }}
                className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-rose-300 hover:bg-rose-500/10"
              >
                <Trash2 className="h-3.5 w-3.5 text-rose-400" />
                <span>Excluir Nó</span>
              </button>
            </>
          )}
          {contextMenu.edgeId && (
            <button
              type="button"
              onClick={() => {
                if (contextMenu.edgeId) handleDeleteEdge(contextMenu.edgeId);
              }}
              className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-rose-300 hover:bg-rose-500/10"
            >
              <Trash2 className="h-3.5 w-3.5 text-rose-400" />
              <span>Excluir Conexão</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}
