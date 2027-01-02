/**
 * @module slices/automation/ui/components/AutomationFlowsDrawer
 * @description Painel lateral retrátil animado com lista de fluxos, switch ativo/pausado e última execução.
 */

import { CheckCircle2, ChevronLeft, Clock, Plus, Trash2, XCircle } from '@ui/components/ui/icons';
import { Button } from '@ui/components/ui/button';
import { Card } from '@ui/components/ui/card';
import { Label } from '@ui/components/ui/label';
import { ScrollArea } from '@ui/components/ui/scroll-area';
import { SideDrawer } from '@ui/components/ui/side-drawer';
import { Surface } from '@ui/components/ui/surface';
import { Switch } from '@ui/components/ui/switch';
import { confirmDialog } from '@ui/core/dialog/dialog-store';
import type { AutomationFlow } from '../../../contracts/automation-contracts';
import type { ExecutionHistoryItem } from '../../services/automation-service';

interface AutomationFlowsDrawerProps {
  isOpen: boolean;
  flows: AutomationFlow[];
  activeFlowId: string;
  history: ExecutionHistoryItem[];
  onClose: () => void;
  onSelectFlow: (flowId: string) => void;
  onCreateFlow: () => void;
  onToggleFlow: (flowId: string) => void;
  onDeleteFlow: (flowId: string) => void;
}

const RUN_STATUS = {
  SUCCESS: 'success',
  ERROR: 'error',
  SKIPPED: 'skipped',
} as const;

function formatExecutionTime(timestamp: number): string {
  return new Date(timestamp).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
}

function findLastRunForFlow(
  flowId: string,
  history: ExecutionHistoryItem[],
  isOnlyFlow: boolean,
): ExecutionHistoryItem | undefined {
  return history.find(entry => (entry.flowId ?? (isOnlyFlow ? flowId : 'default')) === flowId);
}

function FlowLastRunBadge({ lastRun }: { lastRun?: ExecutionHistoryItem }) {
  if (!lastRun) {
    return (
      <span className="flex items-center gap-1 text-2xs text-subtle-foreground">
        <Clock className="h-3 w-3 shrink-0" />
        <span>Sem execuções</span>
      </span>
    );
  }

  const timeText = formatExecutionTime(lastRun.timestamp);
  if (lastRun.status === RUN_STATUS.SUCCESS) {
    return (
      <span className="flex items-center gap-1 text-2xs text-live-foreground">
        <CheckCircle2 className="h-3 w-3 shrink-0" />
        <span>Sucesso · {timeText}</span>
      </span>
    );
  }
  if (lastRun.status === RUN_STATUS.ERROR) {
    return (
      <span className="flex items-center gap-1 text-2xs text-destructive-foreground">
        <XCircle className="h-3 w-3 shrink-0" />
        <span>Falha · {timeText}</span>
      </span>
    );
  }
  return (
    <span className="flex items-center gap-1 text-2xs text-muted-foreground">
      <Clock className="h-3 w-3 shrink-0" />
      <span>Ignorado · {timeText}</span>
    </span>
  );
}

/**
 * Drawer lateral esquerdo animado para alternar, ativar/pausar e inspecionar última execução dos fluxos DAG.
 */
export function AutomationFlowsDrawer({
  isOpen,
  flows,
  activeFlowId,
  history,
  onClose,
  onSelectFlow,
  onCreateFlow,
  onToggleFlow,
  onDeleteFlow,
}: AutomationFlowsDrawerProps) {
  const isOnlyFlow = flows.length === 1;

  return (
    <SideDrawer isOpen={isOpen} onClose={onClose} side="left" testId="automation-flows-drawer">
      <Surface
        as="aside"
        tone="surface-float"
        glass="xl"
        border="right"
        textSize="xs"
        className="flex h-full w-64 flex-col"
      >
        <div className="flex items-center justify-between px-3.5 pt-3 pb-2">
          <Label size="2xs" tone="muted" uppercase>
            Fluxos ({flows.length})
          </Label>
          <div className="flex items-center gap-1">
            <Button variant="ghost" size="xs" onClick={onCreateFlow} title="Novo Fluxo">
              <Plus className="h-3 w-3" />
              <span>Novo</span>
            </Button>
            <Button variant="ghost" size="icon-xs" onClick={onClose} aria-label="Recolher fluxos" title="Recolher">
              <ChevronLeft className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>

        <ScrollArea className="min-h-0 flex-1">
          <div className="flex flex-col gap-1 px-2.5 pb-3" role="list">
            {flows.map(flow => {
              const isActive = flow.id === activeFlowId;
              const lastRun = findLastRunForFlow(flow.id, history, isOnlyFlow);
              return (
                <Card
                  key={flow.id}
                  role="listitem"
                  variant={isActive ? 'active' : 'ghost'}
                  padding="sm"
                  gap="sm"
                  className="group flex flex-col"
                >
                  <div className="flex items-center justify-between gap-2">
                    <Button
                      variant="unstyled"
                      size="fill"
                      onClick={() => onSelectFlow(flow.id)}
                      className="min-w-0 flex-1"
                      title={flow.name}
                    >
                      <span className="block truncate text-xs font-medium text-foreground">{flow.name}</span>
                    </Button>
                    <div className="flex shrink-0 items-center gap-1.5">
                      {flows.length > 1 && (
                        <Button
                          variant="ghost"
                          size="icon-xs"
                          reveal="hover"
                          onClick={() => {
                            void confirmDialog({
                              title: 'Excluir Fluxo',
                              description: `Deseja excluir o fluxo "${flow.name}"?`,
                              confirmLabel: 'Excluir',
                              destructive: true,
                            }).then(confirmed => {
                              if (confirmed) onDeleteFlow(flow.id);
                            });
                          }}
                          aria-label={`Excluir ${flow.name}`}
                          title="Excluir Fluxo"
                        >
                          <Trash2 className="h-3 w-3" />
                        </Button>
                      )}
                      <Switch
                        checked={flow.enabled}
                        onCheckedChange={() => onToggleFlow(flow.id)}
                        aria-label={flow.enabled ? `Pausar ${flow.name}` : `Ativar ${flow.name}`}
                      />
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <FlowLastRunBadge lastRun={lastRun} />
                    <span className="text-2xs text-subtle-foreground">{flow.enabled ? 'Ativo' : 'Pausado'}</span>
                  </div>
                </Card>
              );
            })}
          </div>
        </ScrollArea>
      </Surface>
    </SideDrawer>
  );
}
