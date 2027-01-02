/**
 * @module slices/automation/ui/components/AutomationCanvas
 * @description Canvas visual interativo de automações (`@xyflow/react`) com menu de contexto,
 * Painel Inspector de propriedades dos nós, suporte a múltiplos fluxos e feedback de teste.
 */

import { ReactFlow, Controls, Background, BackgroundVariant } from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { Trash2, Copy, Sliders } from '@ui/components/ui/icons';
import { ContextMenu, ContextMenuItem } from '@ui/components/ui/context-menu';
import { SideDrawer } from '@ui/components/ui/side-drawer';
import { Surface } from '@ui/components/ui/surface';
import type { LiveIndicatorStatus } from '@ui/components/ui/live-indicator';
import type { AutomationGraph } from '../../../contracts/automation-contracts';
import type { TestTriggerResponse } from '../../services/automation-service';
import { TriggerNode } from '../nodes/TriggerNode';
import { ConditionNode } from '../nodes/ConditionNode';
import { MergeNode } from '../nodes/MergeNode';
import { SwitchNode } from '../nodes/SwitchNode';
import { ActionNode } from '../nodes/ActionNode';
import { AutomationCanvasToolbar } from './AutomationCanvasToolbar';
import { AutomationNodeInspector } from '../inspectors/AutomationNodeInspector';
import { useAutomationCanvas } from '../../hooks/useAutomationCanvas';

const AUTOMATION_NODE_TYPES = {
  triggerNode: TriggerNode,
  mergeNode: MergeNode,
  conditionNode: ConditionNode,
  switchNode: SwitchNode,
  actionNode: ActionNode,
};

/**
 * Propriedades do editor gráfico de regras de automação DAG.
 */
interface AutomationCanvasProps {
  initialGraph: AutomationGraph;
  activeFlowId?: string;
  obsConnected?: boolean;
  obsStatus?: LiveIndicatorStatus;
  obsPort?: number;
  lumikit?: { connected: boolean; status?: LiveIndicatorStatus; port?: number; onOpenConfig?: () => void };
  onOpenObsConfig?: () => void;
  onSaveGraph: (graph: AutomationGraph) => Promise<void>;
  onTestTrigger?: (triggerType: string) => Promise<TestTriggerResponse>;
}

/**
 * Editor gráfico de nós para regras de automação litúrgica.
 */
export function AutomationCanvas({
  initialGraph,
  activeFlowId = 'default',
  obsConnected = false,
  obsStatus,
  obsPort,
  lumikit,
  onOpenObsConfig,
  onSaveGraph,
  onTestTrigger,
}: AutomationCanvasProps) {
  const {
    nodes,
    edges,
    isPlaying,
    isSaving,
    isTesting,
    stopPlayback,
    selectedNodeData,
    contextMenu,
    history,
    setSelectedNodeId,
    setContextMenu,
    onNodesChange,
    onEdgesChange,
    onConnect,
    handleNodeDragStop,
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
    <Surface tone="well" className="relative flex h-full w-full flex-col select-none">
      <div className="relative flex flex-1 min-h-0">
        <Surface tone="well" className="relative h-full flex-1 min-w-0">
          <div className="pointer-events-none absolute top-3 right-3 left-3 z-10 flex justify-center">
            <div className="pointer-events-auto w-full max-w-2xl">
              <AutomationCanvasToolbar
                obs={{ connected: obsConnected, status: obsStatus, port: obsPort, onOpenConfig: onOpenObsConfig }}
                lumikit={lumikit}
                history={history}
                hasTestTrigger={Boolean(onTestTrigger)}
                isPlaying={isPlaying}
                isSaving={isSaving}
                isTesting={isTesting}
                onAddNode={handleAddNode}
                onRunTest={() => void handleRunTest()}
                onStopTest={stopPlayback}
                onSave={() => void handleSave()}
              />
            </div>
          </div>
          <ReactFlow
            nodes={nodes}
            edges={edges}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onConnect={onConnect}
            onNodeDragStop={handleNodeDragStop}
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
          >
            <Background variant={BackgroundVariant.Dots} color="var(--color-border-strong)" gap={16} size={1} />
            <Controls />
          </ReactFlow>
        </Surface>

        <SideDrawer
          isOpen={Boolean(selectedNodeData)}
          onClose={() => setSelectedNodeId(null)}
          testId="automation-inspector-drawer"
        >
          {selectedNodeData && (
            <AutomationNodeInspector
              node={selectedNodeData}
              onUpdateNode={updateNodeData}
              onDuplicateNode={handleDuplicateNode}
              onDeleteNode={handleDeleteNode}
              onClose={() => setSelectedNodeId(null)}
            />
          )}
        </SideDrawer>
      </div>

      {contextMenu && (
        <ContextMenu
          left={contextMenu.posX}
          top={contextMenu.posY}
          width="sm"
          portal
          onClose={() => setContextMenu(null)}
        >
          {contextMenu.nodeId && (
            <>
              <ContextMenuItem
                icon={<Sliders className="h-3.5 w-3.5 text-muted-foreground" />}
                onClick={() => {
                  setSelectedNodeId(contextMenu.nodeId ?? null);
                  setContextMenu(null);
                }}
              >
                Editar Propriedades
              </ContextMenuItem>
              <ContextMenuItem
                icon={<Copy className="h-3.5 w-3.5 text-muted-foreground" />}
                onClick={() => {
                  if (contextMenu.nodeId) handleDuplicateNode(contextMenu.nodeId);
                  setContextMenu(null);
                }}
              >
                Duplicar Nó
              </ContextMenuItem>
              <ContextMenuItem
                destructive
                icon={<Trash2 className="h-3.5 w-3.5" />}
                onClick={() => {
                  if (contextMenu.nodeId) handleDeleteNode(contextMenu.nodeId);
                  setContextMenu(null);
                }}
              >
                Excluir Nó
              </ContextMenuItem>
            </>
          )}
          {contextMenu.edgeId && (
            <ContextMenuItem
              destructive
              icon={<Trash2 className="h-3.5 w-3.5" />}
              onClick={() => {
                if (contextMenu.edgeId) handleDeleteEdge(contextMenu.edgeId);
                setContextMenu(null);
              }}
            >
              Excluir Conexão
            </ContextMenuItem>
          )}
        </ContextMenu>
      )}
    </Surface>
  );
}
