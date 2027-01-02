/**
 * @module slices/automation/ui/components/AutomationCanvasToolbar
 * @description Barra superior de status OBS, criação de nós (incluindo FSM), controle de simulação e salvamento.
 */

import { Lightbulb, Play, Redo2, Save, Square, Undo2, Video } from '@ui/components/ui/icons';
import { Badge } from '@ui/components/ui/badge';
import { Button } from '@ui/components/ui/button';
import { LiveIndicator, type LiveIndicatorStatus } from '@ui/components/ui/live-indicator';
import { StatefulButton } from '@ui/components/ui/stateful-button';
import { Surface } from '@ui/components/ui/surface';
import type { AutomationNode } from '../../../contracts/automation-contracts';
import { AutomationAddNodeMenu } from './AutomationAddNodeMenu';

interface ToolbarIntegrationConfig {
  connected: boolean;
  status?: LiveIndicatorStatus;
  port?: number;
  onOpenConfig?: () => void;
}

interface ToolbarHistoryControls {
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
}

interface AutomationCanvasToolbarProps {
  obs?: ToolbarIntegrationConfig;
  lumikit?: ToolbarIntegrationConfig;
  history?: ToolbarHistoryControls;
  hasTestTrigger: boolean;
  isPlaying?: boolean;
  isSaving?: boolean;
  isTesting?: boolean;
  onAddNode: (kind: AutomationNode['kind']) => void;
  onRunTest: () => void;
  onStopTest?: () => void;
  onSave: () => void;
}

function resolveIntegrationMeta(name: string, config?: ToolbarIntegrationConfig) {
  const status: LiveIndicatorStatus = config?.status ?? (config?.connected ? 'online' : 'unconfigured');
  const portSuffix = config?.port ? ` (porta ${config.port})` : '';
  const text =
    status === 'online'
      ? `${name} online${portSuffix}`
      : status === 'offline'
        ? `${name} offline${portSuffix}`
        : `${name} não configurado`;
  return { status, text };
}

function ToolbarStatusBadges({
  obs,
  lumikit,
  isPlaying,
}: Pick<AutomationCanvasToolbarProps, 'obs' | 'lumikit' | 'isPlaying'>) {
  const obsMeta = resolveIntegrationMeta('OBS Studio', obs);
  const lumikitMeta = resolveIntegrationMeta('Lumikit SHOW', lumikit);
  return (
    <div className="flex shrink-0 items-center gap-1.5">
      <Button
        variant="ghost"
        size="sm"
        onClick={obs?.onOpenConfig}
        title={obsMeta.text}
        data-testid="obs-status-btn"
        className="shrink-0 whitespace-nowrap"
      >
        <Video className="h-3.5 w-3.5" />
        <span>OBS</span>
        <LiveIndicator variant="dot" status={obsMeta.status} label={obsMeta.text} title={obsMeta.text} />
      </Button>
      {lumikit && (
        <Button
          variant="ghost"
          size="sm"
          onClick={lumikit.onOpenConfig}
          title={lumikitMeta.text}
          data-testid="lumikit-status-btn"
          className="shrink-0 whitespace-nowrap"
        >
          <Lightbulb className="h-3.5 w-3.5" />
          <span>Lumikit</span>
          <LiveIndicator variant="dot" status={lumikitMeta.status} label={lumikitMeta.text} title={lumikitMeta.text} />
        </Button>
      )}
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
    <div className="relative flex shrink-0 flex-nowrap items-center justify-between gap-3 px-3 py-2">
      <Surface glass="liquid" border="subtle" radius="xl" className="pointer-events-none absolute inset-0 -z-10" />
      <ToolbarStatusBadges obs={props.obs} lumikit={props.lumikit} isPlaying={isPlaying} />

      <div className="flex min-w-0 shrink-0 items-center justify-end gap-1.5">
        {props.history && (
          <div className="flex shrink-0 items-center gap-0.5">
            <Button
              variant="ghost"
              size="icon-sm"
              disabled={!props.history.canUndo}
              onClick={props.history.onUndo}
              aria-label="Desfazer"
              title="Desfazer (Ctrl+Z)"
              data-testid="automation-undo-btn"
            >
              <Undo2 className="h-3.5 w-3.5" />
            </Button>
            <Button
              variant="ghost"
              size="icon-sm"
              disabled={!props.history.canRedo}
              onClick={props.history.onRedo}
              aria-label="Refazer"
              title="Refazer (Ctrl+Shift+Z)"
              data-testid="automation-redo-btn"
            >
              <Redo2 className="h-3.5 w-3.5" />
            </Button>
          </div>
        )}
        <AutomationAddNodeMenu onAddNode={onAddNode} />

        {hasTestTrigger &&
          (isPlaying && onStopTest ? (
            <Button variant="destructive" size="sm" onClick={onStopTest}>
              <Square className="h-3.5 w-3.5" /> Parar
            </Button>
          ) : (
            <Button variant="ghost" size="sm" disabled={isTesting} onClick={onRunTest}>
              <Play className="h-3.5 w-3.5" /> {isTesting ? 'Disparando...' : 'Testar Fluxo'}
            </Button>
          ))}

        <StatefulButton
          variant="default"
          size="sm"
          status={isSaving ? 'pending' : 'idle'}
          pendingLabel="Salvando..."
          onClick={onSave}
        >
          <Save className="h-3.5 w-3.5" />
          <span>Salvar Regras</span>
        </StatefulButton>
      </div>
    </div>
  );
}
