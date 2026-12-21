/**
 * @module slices/automation/ui/components/AutomationHistoryPanel
 * @description Painel de histórico de execuções do motor DAG dentro do modal de automações.
 */

import { Trash2, RefreshCw } from 'lucide-react';
import { Badge } from '@ui/components/ui/badge';
import { Button } from '@ui/components/ui/button';
import { Card } from '@ui/components/ui/card';
import { EmptyState } from '@ui/components/ui/empty-state';
import type { ExecutionHistoryItem } from '../services/automation-service';

/**
 * Propriedades do painel de histórico de execuções DAG.
 */
interface AutomationHistoryPanelProps {
  history: ExecutionHistoryItem[];
  onRefresh: () => void;
  onClear: () => void;
}

/**
 * Exibe a lista cronológica de execuções recentes do motor de automação.
 */
export function AutomationHistoryPanel({ history, onRefresh, onClear }: AutomationHistoryPanelProps) {
  return (
    <div className="flex flex-1 flex-col gap-3 overflow-y-auto p-5 text-xs">
      <div className="flex items-center justify-between">
        <span className="font-semibold text-foreground-soft">Últimas Execuções ({history.length})</span>
        <div className="flex items-center gap-2">
          <Button variant="secondary" size="xs" onClick={onRefresh}>
            <RefreshCw className="h-3 w-3" /> Atualizar
          </Button>
          <Button variant="destructive" size="xs" onClick={onClear}>
            <Trash2 className="h-3 w-3" /> Limpar
          </Button>
        </div>
      </div>

      {history.length === 0 ? (
        <EmptyState
          title="Nenhuma execução registrada nesta sessão."
          description='Clique em "Testar Fluxo" ou projete um slide.'
          className="flex-1"
        />
      ) : (
        <div className="flex flex-col gap-2">
          {history.map(entry => (
            <Card key={entry.id} variant="default" padding="sm" gap="md" className="flex items-center justify-between">
              <div className="flex items-center gap-3 min-w-0">
                <Badge
                  variant={
                    entry.status === 'success' ? 'positive' : entry.status === 'error' ? 'destructive' : 'secondary'
                  }
                  size="xs"
                >
                  {entry.status}
                </Badge>
                <div className="min-w-0">
                  <p className="truncate font-semibold text-foreground">{entry.triggerType}</p>
                  <p className="truncate text-caption text-muted-foreground">{entry.details}</p>
                </div>
              </div>
              <span className="shrink-0 font-mono text-2xs text-subtle-foreground tabular-nums">
                {new Date(entry.timestamp).toLocaleTimeString()}
              </span>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
