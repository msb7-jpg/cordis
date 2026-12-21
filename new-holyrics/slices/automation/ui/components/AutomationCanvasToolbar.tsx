/**
 * @module slices/automation/ui/components/AutomationCanvasToolbar
 * @description Barra superior de status OBS, criação de nós (incluindo FSM), controle de simulação e salvamento.
 */

import { Plus, Save, Play, Square, CheckCircle2, AlertCircle, Clock, Layers } from 'lucide-react';
import { Badge } from '@ui/components/ui/badge';
import { Button } from '@ui/components/ui/button';
import { Surface } from '@ui/components/ui/surface';
import type { AutomationNode } from '../../contracts/automation-contracts';

interface AutomationCanvasToolbarProps {
  obsConnected: boolean;
  saveStatus: string | null;
  errorMessage: string | null;
  hasTestTrigger: boolean;
  isPlaying?: boolean;
  onAddNode: (kind: AutomationNode['kind']) => void;
  onRunTest: () => void;
  onStopTest?: () => void;
  onSave: () => void;
}

const NODE_ADD_ITEMS: readonly { kind: AutomationNode['kind']; label: string; Icon: typeof Plus }[] = [
  { kind: 'TRIGGER', label: 'Gatilho', Icon: Plus },
  { kind: 'CONDITION', label: 'Condição', Icon: Plus },
  { kind: 'ACTION_OBS', label: 'Ação OBS', Icon: Plus },
  { kind: 'ACTION_FSM', label: 'Ação FSM', Icon: Layers },
  { kind: 'ACTION_HTTP', label: 'HTTP', Icon: Plus },
  { kind: 'ACTION_DELAY', label: 'Delay', Icon: Clock },
];

function ToolbarStatusBadges({
  obsConnected,
  isPlaying,
  saveStatus,
  errorMessage,
}: Pick<AutomationCanvasToolbarProps, 'obsConnected' | 'isPlaying' | 'saveStatus' | 'errorMessage'>) {
  return (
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
      {isPlaying && (
        <Badge variant="accent" size="xs">
          Executando...
        </Badge>
      )}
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
  );
}

/**
 * Barra superior sóbria com status do OBS, criação de nós, simulação animada e salvamento.
 */
export function AutomationCanvasToolbar(props: AutomationCanvasToolbarProps) {
  const { hasTestTrigger, isPlaying = false, onAddNode, onRunTest, onStopTest, onSave } = props;
  return (
    <Surface
      tone="base"
      border="bottom"
      padding="bar-md"
      gap="sm"
      className="flex flex-wrap items-center justify-between shrink-0"
    >
      <ToolbarStatusBadges
        obsConnected={props.obsConnected}
        isPlaying={isPlaying}
        saveStatus={props.saveStatus}
        errorMessage={props.errorMessage}
      />

      <div className="flex flex-wrap items-center gap-1.5">
        {NODE_ADD_ITEMS.map(({ kind, label, Icon }) => (
          <Button key={kind} variant="secondary" size="xs" onClick={() => onAddNode(kind)}>
            <Icon className="h-3 w-3" /> {label}
          </Button>
        ))}

        {hasTestTrigger &&
          (isPlaying && onStopTest ? (
            <Button variant="destructive" size="xs" onClick={onStopTest} title="Parar animação da simulação">
              <Square className="h-3 w-3" /> Parar
            </Button>
          ) : (
            <Button variant="outline" size="xs" onClick={onRunTest} title="Simular disparo passo a passo deste fluxo">
              <Play className="h-3 w-3" /> Testar Fluxo
            </Button>
          ))}

        <Button variant="default" size="sm" onClick={onSave}>
          <Save className="h-3.5 w-3.5" /> Salvar Regras
        </Button>
      </div>
    </Surface>
  );
}
