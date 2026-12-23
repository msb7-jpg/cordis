/**
 * @module slices/navigation/ui/components/OutputMonitorPanel
 * @description Coluna da direita com header simplificado de monitores, preview 16:9 fiel, controles de saída, player unificado e botão de Tema Global (FEAT-010, FEAT-013).
 */

import { useSignal } from '@preact/signals-react';
import { ExternalLink, Monitor, Clock, Palette } from '@ui/components/ui/icons';
import type { ScreenState } from '@cordis/core';
import type { LiveStageState } from '@slices/stage/contracts/stage-contracts';
import { UnifiedMediaPlayerPanel } from '@slices/media/ui/components/UnifiedMediaPlayerPanel';
import { AspectFitFrame } from '@ui/components/ui/aspect-fit-frame';
import { Badge } from '@ui/components/ui/badge';
import { Button } from '@ui/components/ui/button';
import { ResizableSplitPane } from '@ui/components/ui/ResizableSplitPane';
import { Surface } from '@ui/components/ui/surface';
import {
  DEFAULT_GLOBAL_THEME,
  DEFAULT_PROJECTOR_CONFIG,
  type GlobalThemeConfig,
  type ProjectorDisplayConfig,
} from '../../contracts/projector-contracts';
import { useMultiMonitor } from '../hooks/useMultiMonitor';
import { useElapsedClock } from '../hooks/useElapsedClock';
import { ProjectorScreen } from './ProjectorScreen';
import { OutputControlsToolbar } from './OutputControlsToolbar';
import { MonitorConfigModal } from './MonitorConfigModal';
import { ProjectionThemeModal } from './ProjectionThemeModal';

/**
 * Propriedades do painel lateral direito de saída e monitoramento ao vivo.
 */
interface OutputMonitorPanelProps {
  state: ScreenState;
  stageState?: LiveStageState;
  projectorConfig?: ProjectorDisplayConfig;
  globalTheme?: GlobalThemeConfig;
  onToggleOutputControl: (target: 'blackout' | 'clearText' | 'freeze') => void;
}

function formatElapsedProjection(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const hours = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  if (hours > 0) {
    return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

/**
 * Painel direito do console com monitor de saída 16:9, player unificado e atalhos de configuração.
 */
export function OutputMonitorPanel({
  state,
  stageState,
  projectorConfig = DEFAULT_PROJECTOR_CONFIG,
  globalTheme = DEFAULT_GLOBAL_THEME,
  onToggleOutputControl,
}: OutputMonitorPanelProps) {
  const isMonitorModalOpen = useSignal(false);
  const isThemeModalOpen = useSignal(false);
  const { monitors, openProjectorWindow } = useMultiMonitor();
  const elapsedSeconds = useElapsedClock(state.projectedAt, state.mode);

  const isOutputLive = state.mode !== 'EMPTY' && !state.outputControl.blackout;
  const monitorCountLabel = monitors.length === 1 ? '1 Monitor' : `${monitors.length} Monitores`;

  return (
    <Surface as="section" tone="canvas" border="left" padding="md" overflow="hidden" className="flex h-full flex-col">
      <ResizableSplitPane
        direction="vertical"
        initialSizes={[42, 58]}
        minSizes={[25, 25]}
        storageKey="cordis-split-output-vertical"
        className="flex-1"
      >
        <div
          data-testid="output-monitor-top-pane"
          className="flex h-full min-h-0 flex-1 flex-col gap-2.5 overflow-hidden pb-1.5"
        >
          <div className="flex shrink-0 items-center justify-between gap-2">
            <Button
              variant="ghost"
              size="default"
              data-testid="monitor-config-button"
              onClick={() => {
                isMonitorModalOpen.value = true;
              }}
              aria-label={monitorCountLabel}
              title={`Configurar monitores (${monitorCountLabel}), resolução e calibração física do projetor`}
              className="shrink-0"
            >
              <span
                className={
                  state.outputControl.blackout
                    ? 'h-1.5 w-1.5 shrink-0 rounded-full bg-destructive'
                    : isOutputLive
                      ? 'h-1.5 w-1.5 shrink-0 animate-pulse rounded-full bg-live'
                      : 'h-1.5 w-1.5 shrink-0 rounded-full bg-faint-foreground'
                }
              />
              <Monitor className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
            </Button>

            <div className="flex shrink-0 items-center gap-1.5">
              {state.mode !== 'EMPTY' && state.projectedAt && (
                <Badge variant="default" size="xs" title="Tempo decorrido de projeção do item atual">
                  <Clock className="h-2.5 w-2.5" />
                  <span className="tabular-nums">{formatElapsedProjection(elapsedSeconds)}</span>
                </Badge>
              )}
              <Button
                variant="secondary"
                size="default"
                onClick={() => openProjectorWindow(projectorConfig.targetMonitorId)}
                title="Abrir janela externa de projeção para o monitor configurado"
                className="shrink-0"
              >
                <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.75} />
                <span>Abrir Telão</span>
              </Button>
            </div>
          </div>

          <AspectFitFrame ratio="16/9" frameTestId="output-monitor-canvas">
            <ProjectorScreen
              state={state}
              stageState={stageState}
              config={projectorConfig}
              globalTheme={globalTheme}
              isPreview={true}
            />
          </AspectFitFrame>

          <div className="flex shrink-0 items-center justify-start pt-0.5">
            <OutputControlsToolbar outputControl={state.outputControl} onToggleOutputControl={onToggleOutputControl} />
          </div>
        </div>

        <div className="flex h-full flex-col gap-2 overflow-hidden pt-1">
          <div className="flex-1 min-h-0 overflow-y-auto">
            <UnifiedMediaPlayerPanel state={state} />
          </div>

          <Surface border="top" padding="t-sm" className="flex shrink-0 items-center justify-between">
            <Button
              variant="secondary"
              size="default"
              data-testid="projection-theme-button"
              onClick={() => {
                isThemeModalOpen.value = true;
              }}
              title="Configurar Tema Global da Projeção (fundo padrão, Bíblia e tipografia)"
            >
              <Palette className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span>Tema</span>
              {globalTheme.defaultBackground.type !== 'none' && (
                <span className="h-1.5 w-1.5 rounded-full bg-live" title="Tema global ativo" />
              )}
            </Button>
          </Surface>
        </div>
      </ResizableSplitPane>

      <MonitorConfigModal
        isOpen={isMonitorModalOpen.value}
        onClose={() => {
          isMonitorModalOpen.value = false;
        }}
        config={projectorConfig}
        monitors={monitors}
        onOpenProjectorWindow={openProjectorWindow}
      />

      <ProjectionThemeModal
        isOpen={isThemeModalOpen.value}
        onClose={() => {
          isThemeModalOpen.value = false;
        }}
        globalTheme={globalTheme}
      />
    </Surface>
  );
}
