/**
 * @module slices/navigation/ui/components/OutputMonitorPanel
 * @description Coluna da direita com header simplificado de monitores, preview 16:9 fiel, controles de saída, player unificado e botão de Tema Global (FEAT-010, FEAT-013).
 */

import { ExternalLink } from '@ui/components/ui/icons';
import type { ScreenState } from '@cordis/core';
import type { LiveStageState } from '@slices/stage/contracts/stage-contracts';
import { UnifiedMediaPlayerPanel } from '@slices/media/ui/components/UnifiedMediaPlayerPanel';
import { AspectFitFrame } from '@ui/components/ui/aspect-fit-frame';
import { Button } from '@ui/components/ui/button';
import { ResizableSplitPane } from '@ui/components/ui/ResizableSplitPane';
import { Surface } from '@ui/components/ui/surface';
import {
  DEFAULT_GLOBAL_THEME,
  DEFAULT_PROJECTOR_CONFIG,
  type GlobalThemeConfig,
  type ProjectorDisplayConfig,
} from '../../contracts/projector-contracts';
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
