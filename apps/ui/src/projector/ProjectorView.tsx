/**
 * @module ui/projector/ProjectorView
 * @description Janela dedicada de saída de projeção para o telão HDMI (`/projector`).
 */

import { Maximize2 } from '@ui/components/ui/icons';
import type { ScreenState, ActionCommand } from '@cordis/core';
import type { GlobalThemeConfig, ProjectorDisplayConfig } from '@slices/navigation/contracts/projector-contracts';
import type { LiveStageState } from '@slices/stage/contracts/stage-contracts';
import { ProjectorScreen } from '@slices/navigation/ui/components/projector/ProjectorScreen';
import { Button } from '@ui/components/ui/button';
import { Surface } from '@ui/components/ui/surface';
import { useProjectorShortcuts } from './hooks/useProjectorShortcuts';
import { useProjectorFullscreen } from './hooks/useProjectorFullscreen';

/**
 * Propriedades da janela dedicada do Projetor HDMI.
 */
interface ProjectorViewProps {
  state: ScreenState;
  stageState?: LiveStageState;
  projectorConfig?: ProjectorDisplayConfig;
  globalTheme?: GlobalThemeConfig;
  dispatch?: (command: ActionCommand) => void;
}

/**
 * Visualização pública do Projetor HDMI (`/projector`).
 *
 * @param props - Propriedades do estado de projeção e configurações do projetor.
 * @returns Elemento JSX em tela cheia do projetor.
 */
export function ProjectorView(props: ProjectorViewProps) {
  const { state, stageState, projectorConfig, globalTheme, dispatch } = props;
  useProjectorShortcuts(dispatch);
  const { isFullscreen, showFullscreenHint, toggleFullscreen } = useProjectorFullscreen();

  return (
    <Surface
      tone="scrim"
      overflow="hidden"
      onDoubleClick={toggleFullscreen}
      className={`relative h-screen w-screen select-none ${isFullscreen ? 'cursor-none' : 'cursor-pointer'}`}
    >
      <ProjectorScreen
        state={state}
        stageState={stageState}
        activeAlert={stageState?.activeAlert ?? null}
        config={projectorConfig}
        globalTheme={globalTheme}
        isPreview={false}
      />
      {showFullscreenHint && (
        <div className="fixed right-4 bottom-4 z-50">
          <Button variant="secondary" size="xs" onClick={toggleFullscreen} data-testid="projector-fullscreen-btn">
            <Maximize2 className="h-3 w-3" />
            <span>Tela cheia</span>
          </Button>
        </div>
      )}
    </Surface>
  );
}
