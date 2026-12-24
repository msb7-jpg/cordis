/**
 * @module slices/navigation/ui/components/OutputMonitorPanel
 * @description Coluna da direita com header simplificado de monitores, preview 16:9 fiel, controles de saída, player unificado e botão de Tema Global (FEAT-010, FEAT-013).
 */

import { ExternalLink, Monitor, Clock } from '@ui/components/ui/icons';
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
import { useSignal } from '@preact/signals-react';
import { ProjectorScreen } from './ProjectorScreen';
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
  isThemeModalOpen?: boolean;
  onCloseThemeModal?: () => void;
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
  isThemeModalOpen = false,
  onCloseThemeModal,
}: OutputMonitorPanelProps) {
  const isMonitorModalOpen = useSignal(false);
  const { monitors, openProjectorWindow } = useMultiMonitor();
  const elapsedSeconds = useElapsedClock(state.projectedAt, state.mode);

  const isOutputLive = state.mode !== 'EMPTY' && !state.outputControl.blackout;
  const monitorCountLabel = monitors.length === 1 ? '1 Monitor' : `${monitors.length} Monitores`;

  return (
    <Surface as="section" tone="canvas" border="left" padding="sm" overflow="hidden" className="flex h-full flex-col">
      <ResizableSplitPane
        direction="vertical"
        initialSizes={[35, 65]}
        minSizes={[25, 25]}
        storageKey="cordis-split-output-vertical"
        className="flex-1"
      >
        <div
          data-testid="output-monitor-top-pane"
          className="flex h-full min-h-0 flex-1 flex-col gap-1 overflow-hidden pb-2"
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
              <span className="font-mono text-2xs tabular-nums text-muted-foreground">{monitors.length}</span>
            </Button>

            {state.mode !== 'EMPTY' && state.projectedAt && (
              <Badge variant="default" size="xs" title="Tempo decorrido de projeção do item atual">
                <Clock className="h-2.5 w-2.5" />
                <span className="tabular-nums">{formatElapsedProjection(elapsedSeconds)}</span>
              </Badge>
            )}
          </div>

          <AspectFitFrame ratio="16/9" frameTestId="output-monitor-canvas" frameClassName="group">
            <ProjectorScreen
              state={state}
              stageState={stageState}
              config={projectorConfig}
              globalTheme={globalTheme}
              isPreview={true}
            />
            <div className="pointer-events-none absolute inset-0 z-20 opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100">
              <Surface tone="scrim-soft" className="absolute inset-0" />
            </div>
            <div className="absolute right-2 top-2 z-30 opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100">
              <Button
                variant="overlay"
                size="icon-sm"
                onClick={() => openProjectorWindow(projectorConfig.targetMonitorId)}
                aria-label="Abrir Telão"
                title="Abrir janela externa de projeção para o monitor configurado"
              >
                <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.75} />
              </Button>
            </div>
          </AspectFitFrame>
        </div>

        <div className="flex h-full flex-col gap-2 overflow-hidden pt-2">
          <div className="flex-1 min-h-0 overflow-y-auto">
            <UnifiedMediaPlayerPanel state={state} />
          </div>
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

      <ProjectionThemeModal isOpen={isThemeModalOpen} onClose={() => onCloseThemeModal?.()} globalTheme={globalTheme} />
    </Surface>
  );
}
