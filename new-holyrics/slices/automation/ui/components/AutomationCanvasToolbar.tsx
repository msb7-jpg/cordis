/**
 * @module slices/automation/ui/components/AutomationCanvasToolbar
 * @description Barra superior de status OBS, criação de nós e persistência do editor DAG.
 */

import { Plus, Save, Play, CheckCircle2, AlertCircle, Clock } from 'lucide-react';
import { Badge } from '@ui/components/ui/badge';
import { Button } from '@ui/components/ui/button';
import { Surface } from '@ui/components/ui/surface';
import type { AutomationNode } from '../../contracts/automation-contracts';

/**
 * Propriedades da barra superior do editor visual de automações.
 */
interface AutomationCanvasToolbarProps {
  obsConnected: boolean;
  saveStatus: string | null;
  errorMessage: string | null;
  hasTestTrigger: boolean;
  onAddNode: (kind: AutomationNode['kind']) => void;
  onRunTest: () => void;
  onSave: () => void;
}

/**
 * Barra superior sóbria com status do OBS, criação de nós, teste e ação primária de salvamento.
 */
export function AutomationCanvasToolbar({
  obsConnected,
  saveStatus,
  errorMessage,
  hasTestTrigger,
  onAddNode,
  onRunTest,
  onSave,
}: AutomationCanvasToolbarProps) {
  return (
    <Surface
      tone="base"
      border="bottom"
      padding="bar-md"
      gap="sm"
      className="flex flex-wrap items-center justify-between shrink-0"
    >
      <div className="flex items-center gap-3">
        <Badge variant={obsConnected ? 'positive' : 'default'} size="pill">
          <span
            className={
              obsConnected
                ? 'h-1.5 w-1.5 rounded-full bg-live animate-pulse'
                : 'h-1.5 w-1.5 rounded-full bg-faint-foreground'
            }
          />
          {obsConnected ? 'OBS Conectado (4455)' : 'OBS Desconectado'}
        </Badge>

        {saveStatus && (
          <Badge variant="positive" size="xs">
            <CheckCircle2 className="h-3 w-3" />
            {saveStatus}
          </Badge>
        )}
        {errorMessage && (
          <Badge variant="destructive" size="xs">
            <AlertCircle className="h-3 w-3" />
            {errorMessage}
          </Badge>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        <Button variant="secondary" size="xs" onClick={() => onAddNode('TRIGGER')}>
          <Plus className="h-3 w-3" /> Gatilho
        </Button>
        <Button variant="secondary" size="xs" onClick={() => onAddNode('CONDITION')}>
          <Plus className="h-3 w-3" /> Condição
        </Button>
        <Button variant="secondary" size="xs" onClick={() => onAddNode('ACTION_OBS')}>
          <Plus className="h-3 w-3" /> Ação OBS
        </Button>
        <Button variant="secondary" size="xs" onClick={() => onAddNode('ACTION_HTTP')}>
          <Plus className="h-3 w-3" /> HTTP
        </Button>
        <Button variant="secondary" size="xs" onClick={() => onAddNode('ACTION_DELAY')}>
          <Clock className="h-3 w-3" /> Delay
        </Button>

        {hasTestTrigger && (
          <Button variant="outline" size="xs" onClick={onRunTest} title="Simular disparo deste fluxo">
            <Play className="h-3 w-3" /> Testar Fluxo
          </Button>
        )}

        <Button variant="default" size="sm" onClick={onSave}>
          <Save className="h-3.5 w-3.5" /> Salvar Regras
        </Button>
      </div>
    </Surface>
  );
}
