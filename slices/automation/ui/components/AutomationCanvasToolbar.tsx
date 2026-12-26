/**
 * @module slices/automation/ui/components/AutomationCanvasToolbar
 * @description Barra superior de status OBS, criação de nós (incluindo FSM), controle de simulação e salvamento.
 */

import { Play, Save, Square } from '@ui/components/ui/icons';
import { Badge } from '@ui/components/ui/badge';
import { Button } from '@ui/components/ui/button';
import { Separator } from '@ui/components/ui/separator';
import { Surface } from '@ui/components/ui/surface';
import type { AutomationNode } from '../../contracts/automation-contracts';
import { AutomationAddNodeMenu } from './AutomationAddNodeMenu';

interface AutomationCanvasToolbarProps {
  obsConnected: boolean;
  obsPort?: number;
  hasTestTrigger: boolean;
  isPlaying?: boolean;
  isSaving?: boolean;
  isTesting?: boolean;
  onOpenObsConfig?: () => void;
  onAddNode: (kind: AutomationNode['kind']) => void;
  onRunTest: () => void;
  onStopTest?: () => void;
  onSave: () => void;
}

function ToolbarStatusBadges({
  obsConnected,
  obsPort = 4455,
  isPlaying,
  onOpenObsConfig,
}: Pick<AutomationCanvasToolbarProps, 'obsConnected' | 'obsPort' | 'isPlaying' | 'onOpenObsConfig'>) {
  return (
    <div className="flex shrink-0 items-center gap-2">
      <Button
        variant={obsConnected ? 'subtle' : 'outline'}
        size="xs"
        onClick={onOpenObsConfig}
        title="Configurar e testar conexão com OBS Studio"
        data-testid="obs-status-btn"
        className="shrink-0 whitespace-nowrap"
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
    </div>
  );
}

/**
 * Barra superior sóbria com status do OBS, criação de nós, simulação animada e salvamento.
 */
export function AutomationCanvasToolbar(props: AutomationCanvasToolbarProps) {
  const {
    hasTestTrigger,
    isPlaying = false,
    isSaving = false,
    isTesting = false,
    onAddNode,
    onRunTest,
    onStopTest,
    onSave,
  } = props;
  return (
    <Surface
      tone="base"
      border="bottom"
      padding="bar-md"
      gap="sm"
      className="flex flex-nowrap items-center justify-between shrink-0"
    >
      <ToolbarStatusBadges
        obsConnected={props.obsConnected}
        obsPort={props.obsPort}
        isPlaying={isPlaying}
        onOpenObsConfig={props.onOpenObsConfig}
      />

      <div className="flex min-w-0 shrink-0 items-center justify-end gap-1.5">
        <AutomationAddNodeMenu onAddNode={onAddNode} />

        {hasTestTrigger &&
          (isPlaying && onStopTest ? (
            <Button variant="destructive" size="sm" onClick={onStopTest} title="Parar animação da simulação">
              <Square className="h-3.5 w-3.5" /> Parar
            </Button>
          ) : (
            <Button
              variant="outline"
              size="sm"
              disabled={isTesting}
              onClick={onRunTest}
              title="Simular disparo passo a passo deste fluxo"
            >
              <Play className="h-3.5 w-3.5" /> {isTesting ? 'Disparando...' : 'Testar Fluxo'}
            </Button>
          ))}

        <Separator orientation="vertical" spacing="none" className="mx-1 h-4" />

        <Button variant="default" size="sm" disabled={isSaving} onClick={onSave}>
          <Save className="h-3.5 w-3.5" /> {isSaving ? 'Salvando...' : 'Salvar Regras'}
        </Button>
      </div>
    </Surface>
  );
}
