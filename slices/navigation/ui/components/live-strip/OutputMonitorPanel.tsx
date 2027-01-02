/**
 * @module slices/navigation/ui/components/OutputMonitorPanel
 * @description Coluna da direita com header simplificado de monitores, preview 16:9 fiel, controles de saída, player unificado e botão de Tema Global (FEAT-010, FEAT-013).
 */

import { ExternalLink } from '@ui/components/ui/icons';
import type { ScreenState } from '@cordis/core';
import type { LiveStageState } from '@slices/stage/contracts/stage-contracts';
import { UnifiedMediaPlayerPanel } from '@slices/media/ui/components/player/UnifiedMediaPlayerPanel';
import { AspectFitFrame } from '@ui/components/ui/aspect-fit-frame';
import { Button } from '@ui/components/ui/button';
import { tourStore } from '@ui/core/tour/tour-store';
import { LiveIndicator } from '@ui/components/ui/live-indicator';
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from '@ui/components/ui/resizable';
import { ScrollArea } from '@ui/components/ui/scroll-area';
import { Surface } from '@ui/components/ui/surface';
import {
  DEFAULT_GLOBAL_THEME,
  DEFAULT_PROJECTOR_CONFIG,
  type GlobalThemeConfig,
  type ProjectorDisplayConfig,
} from '../../../contracts/projector-contracts';
import { OutputControlsToolbar } from './OutputControlsToolbar';
import { BackgroundTaskStatusHint } from './BackgroundTaskStatusHint';
import { PreviewAmbientGlow } from '../projector/PreviewAmbientGlow';
import { ProjectorScreen } from '../projector/ProjectorScreen';
import { ProjectionThemeModal } from '../theme-studio/ProjectionThemeModal';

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
  onToggleOutputControl?: (target: 'blackout' | 'clearText' | 'showWallpaper' | 'freeze') => void;
  onClearScreen?: () => void;
}

const TOUR_DEMO_PREVIEW_LINES = ['Bem-vindo ao Cordis', 'Teste os botões F1 a F4 abaixo'] as const;
const OUTPUT_CONTROLS_TOUR_STEP_ID = 'output-controls' as const;

const TOUR_DEFAULT_WALLPAPER_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1280 720"><defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#0b0f17"/><stop offset="58%" stop-color="#141923"/><stop offset="100%" stop-color="#3a2a18"/></linearGradient><radialGradient id="glow" cx="50%" cy="88%" r="48%"><stop offset="0%" stop-color="#f59e0b" stop-opacity="0.38"/><stop offset="100%" stop-color="#0b0f17" stop-opacity="0"/></radialGradient></defs><rect width="1280" height="720" fill="url(#sky)"/><rect width="1280" height="720" fill="url(#glow)"/><path d="M0 640 L210 560 L430 620 L690 540 L940 605 L1140 565 L1280 615 L1280 720 L0 720 Z" fill="#0d1118" fill-opacity="0.88"/></svg>`;
const TOUR_DEFAULT_WALLPAPER: ScreenState['background'] & GlobalThemeConfig['defaultBackground'] = {
  type: 'image',
  source: `data:image/svg+xml;utf8,${encodeURIComponent(TOUR_DEFAULT_WALLPAPER_SVG)}`,
  muted: true,
  loop: true,
};

function FreezeToggleOverlay({ isFrozen, onToggle }: { isFrozen: boolean; onToggle: () => void }) {
  return (
    <div className="absolute inset-0 z-25">
      <Button
        variant="unstyled"
        size="fill"
        onClick={onToggle}
        aria-label={isFrozen ? 'Descongelar projeção' : 'Congelar projeção'}
        aria-pressed={isFrozen}
        title={isFrozen ? 'Clique para descongelar (F4)' : 'Clique para congelar (F4)'}
        className="h-full w-full"
      />
    </div>
  );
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
  onToggleOutputControl,
  onClearScreen,
}: OutputMonitorPanelProps) {
  const isOutputControlsTourStep =
    tourStore.isOpen.value && (tourStore.currentStep.value?.id as string | undefined) === OUTPUT_CONTROLS_TOUR_STEP_ID;

  // Prévia puramente local durante o passo F1–F4 usando wallpaper padrão embutido (sobrescreve o fundo ativo)
  const previewGlobalTheme: GlobalThemeConfig = isOutputControlsTourStep
    ? { ...globalTheme, defaultBackground: TOUR_DEFAULT_WALLPAPER, wallpaper: TOUR_DEFAULT_WALLPAPER }
    : globalTheme;
  const previewState: ScreenState = isOutputControlsTourStep
    ? {
        ...state,
        mode: 'SONG',
        background: TOUR_DEFAULT_WALLPAPER,
        foreground: {
          ...state.foreground,
          title: 'Guia Rápido · Cordis',
          content: [...TOUR_DEMO_PREVIEW_LINES],
          slideIndex: 0,
          totalSlides: 1,
        },
      }
    : state;

  return (
    <Surface as="section" tone="canvas" border="left" padding="sm" overflow="hidden" className="flex h-full flex-col">
      <ResizablePanelGroup orientation="vertical" id="cordis-split-output-vertical" className="min-h-0 flex-1">
        <ResizablePanel id="output-monitor-top" defaultSize="38%" minSize="25%" className="min-h-0 min-w-0">
          <div
            data-testid="output-monitor-top-pane"
            className="relative flex h-full min-h-0 flex-1 flex-col gap-1.5 overflow-hidden pb-2"
          >
            <PreviewAmbientGlow state={previewState} globalTheme={previewGlobalTheme} />
            <AspectFitFrame ratio="16/9" bezel="studio" frameTestId="output-monitor-canvas" frameClassName="group">
              <ProjectorScreen
                state={previewState}
                stageState={stageState}
                config={projectorConfig}
                globalTheme={previewGlobalTheme}
                isPreview={true}
              />
              {onToggleOutputControl && (
                <FreezeToggleOverlay
                  isFrozen={previewState.outputControl.freeze}
                  onToggle={() => onToggleOutputControl('freeze')}
                />
              )}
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
                    <ExternalLink className="h-3.5 w-3.5" />
                  </Button>
                </div>
              )}
            </AspectFitFrame>
            {onToggleOutputControl && (
              <OutputControlsToolbar
                outputControl={state.outputControl}
                isLive={state.mode !== 'EMPTY'}
                onToggleOutputControl={onToggleOutputControl}
                onClearScreen={onClearScreen}
              />
            )}
          </div>
        </ResizablePanel>
        <ResizableHandle />
        <ResizablePanel id="output-monitor-bottom" defaultSize="62%" minSize="25%" className="min-h-0 min-w-0">
          <div className="flex h-full flex-col justify-between gap-2 overflow-hidden pt-2">
            <ScrollArea className="min-h-0 flex-1">
              <UnifiedMediaPlayerPanel state={state} />
            </ScrollArea>
            <Surface
              tone="transparent"
              border="top"
              padding="t-sm"
              textSize="2xs"
              textTone="subtle"
              data-testid="output-monitor-status-bar"
              className="shrink-0"
            >
              <div className="flex w-full items-center justify-between gap-2 px-1">
                <span className="flex min-w-0 items-center gap-1.5">
                  {state.mode !== 'EMPTY' && !state.outputControl.blackout && <LiveIndicator variant="dot" />}
                  <span className="truncate font-mono uppercase tracking-wider">
                    {state.outputControl.blackout
                      ? 'Blackout ativo'
                      : state.mode !== 'EMPTY'
                        ? 'Ao vivo'
                        : 'Aguardando projeção'}
                  </span>
                </span>
                <span className="flex shrink-0 items-center gap-2">
                  <BackgroundTaskStatusHint />
                  <span className="font-mono tabular-nums">
                    {projectorConfig.resolution.width}×{projectorConfig.resolution.height}
                  </span>
                </span>
              </div>
            </Surface>
          </div>
        </ResizablePanel>
      </ResizablePanelGroup>

      <ProjectionThemeModal isOpen={isThemeModalOpen} onClose={() => onCloseThemeModal?.()} globalTheme={globalTheme} />
    </Surface>
  );
}
