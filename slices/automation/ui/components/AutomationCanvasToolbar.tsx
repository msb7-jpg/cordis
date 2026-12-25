/**
 * @module slices/automation/ui/components/AutomationCanvasToolbar
 * @description Barra superior de status OBS, criação de nós (incluindo FSM), controle de simulação e salvamento.
 */

import { Plus, Save, Play, Square, CheckCircle2, AlertCircle, Clock, Layers, Bell } from '@ui/components/ui/icons';
import { Badge } from '@ui/components/ui/badge';
import { Button } from '@ui/components/ui/button';
import { Surface } from '@ui/components/ui/surface';
import type { AutomationNode } from '../../contracts/automation-contracts';

interface AutomationCanvasToolbarProps {
  obsConnected: boolean;
  obsPort?: number;
  saveStatus: string | null;
  errorMessage: string | null;
  hasTestTrigger: boolean;
  isPlaying?: boolean;
  onOpenObsConfig?: () => void;
  onAddNode: (kind: AutomationNode['kind']) => void;
  onRunTest: () => void;
  onStopTest?: () => void;
  onSave: () => void;
}

const NODE_ADD_ITEMS: readonly { kind: AutomationNode['kind']; label: string; Icon: typeof Plus }[] = [
  { kind: 'TRIGGER', label: 'Gatilho', Icon: Plus },
  { kind: 'CONDITION', label: 'Condição', Icon: Plus },
  { kind: 'ACTION_OBS', label: 'OBS Studio', Icon: Plus },
  { kind: 'ACTION_FSM', label: 'Ação no Telão', Icon: Layers },
  { kind: 'ACTION_HTTP', label: 'Requisição HTTP', Icon: Plus },
  { kind: 'ACTION_DELAY', label: 'Aguardar', Icon: Clock },
  { kind: 'NOTIFY_OPERATOR', label: 'Notificar', Icon: Bell },
];

function ToolbarStatusBadges({
  obsConnected,
  obsPort = 4455,
  isPlaying,
  saveStatus,
  errorMessage,
  onOpenObsConfig,
}: Pick<
  AutomationCanvasToolbarProps,
  'obsConnected' | 'obsPort' | 'isPlaying' | 'saveStatus' | 'errorMessage' | 'onOpenObsConfig'
>) {
  return (
    <div className="flex items-center gap-3">
      <Button
        variant={obsConnected ? 'subtle' : 'outline'}
        size="xs"
        onClick={onOpenObsConfig}
        title="Configurar e testar conexão com OBS Studio"
        data-testid="obs-status-btn"
      >
        <span
          className={
            obsConnected
              ? 'h-1.5 w-1.5 rounded-full bg-live animate-pulse'
              : 'h-1.5 w-1.5 rounded-full bg-faint-foreground'
          }
        />
        <span>{obsConnected ? `OBS Conectado (${obsPort})` : `OBS Desconectado · Configurar`}</span>
      </Button>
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
        obsPort={props.obsPort}
        isPlaying={isPlaying}
        saveStatus={props.saveStatus}
        errorMessage={props.errorMessage}
        onOpenObsConfig={props.onOpenObsConfig}
      />

      <div className="flex flex-1 flex-wrap items-center justify-end gap-1.5">
        {NODE_ADD_ITEMS.map(({ kind, label, Icon }) => (
          <Button key={kind} variant="secondary" size="sm" onClick={() => onAddNode(kind)}>
            <Icon className="h-3.5 w-3.5" /> {label}
          </Button>
        ))}

        {hasTestTrigger &&
          (isPlaying && onStopTest ? (
            <Button variant="destructive" size="sm" onClick={onStopTest} title="Parar animação da simulação">
              <Square className="h-3.5 w-3.5" /> Parar
            </Button>
          ) : (
            <Button variant="outline" size="sm" onClick={onRunTest} title="Simular disparo passo a passo deste fluxo">
              <Play className="h-3.5 w-3.5" /> Testar Fluxo
            </Button>
          ))}

        <span aria-hidden="true" className="mx-1 h-4 w-px bg-border" />

        <Button variant="default" size="sm" onClick={onSave}>
          <Save className="h-3.5 w-3.5" /> Salvar Regras
        </Button>
      </div>
    </Surface>
  );
}
