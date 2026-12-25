/**
 * @module slices/navigation/ui/components/OutputMonitorPanel
 * @description Coluna da direita com header simplificado de monitores, preview 16:9 fiel, controles de saída, player unificado e botão de Tema Global (FEAT-010, FEAT-013).
 */

import { ExternalLink, Clock } from '@ui/components/ui/icons';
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
import { useElapsedClock } from '../hooks/useElapsedClock';
import { ProjectorScreen } from './ProjectorScreen';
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
  onOpenProjectorWindow?: (targetMonitorId?: string) => void;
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
  onOpenProjectorWindow,
}: OutputMonitorPanelProps) {
  const elapsedSeconds = useElapsedClock(state.projectedAt, state.mode);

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
          {state.mode !== 'EMPTY' && state.projectedAt && (
            <div className="flex shrink-0 items-center justify-end gap-2">
              <Badge variant="default" size="xs" title="Tempo decorrido de projeção do item atual">
                <Clock className="h-2.5 w-2.5" />
                <span className="tabular-nums">{formatElapsedProjection(elapsedSeconds)}</span>
              </Badge>
            </div>
          )}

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
            {onOpenProjectorWindow && (
              <div className="absolute right-2 top-2 z-30 opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100">
                <Button
                  variant="overlay"
                  size="icon-sm"
                  onClick={() => onOpenProjectorWindow(projectorConfig.targetMonitorId)}
                  aria-label="Abrir Telão"
                  title="Abrir janela externa de projeção para o monitor configurado"
                >
                  <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.75} />
                </Button>
              </div>
            )}
          </AspectFitFrame>
        </div>

        <div className="flex h-full flex-col gap-2 overflow-hidden pt-2">
          <div className="flex-1 min-h-0 overflow-y-auto">
            <UnifiedMediaPlayerPanel state={state} />
          </div>
        </div>
      </ResizableSplitPane>

      <ProjectionThemeModal isOpen={isThemeModalOpen} onClose={() => onCloseThemeModal?.()} globalTheme={globalTheme} />
    </Surface>
  );
}
