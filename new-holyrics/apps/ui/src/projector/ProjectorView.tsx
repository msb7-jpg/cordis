/**
 * @module ui/projector/ProjectorView
 * @description Janela dedicada de saída de projeção para o telão HDMI (`/projector`).
 */

import type { ScreenState, ActionCommand } from '@lumen/core';
import type { GlobalThemeConfig, ProjectorDisplayConfig } from '@slices/navigation/contracts/projector-contracts';
import type { LiveStageState } from '@slices/stage/contracts/stage-contracts';
import { ProjectorScreen } from '@slices/navigation/ui/components/ProjectorScreen';
import { Surface } from '@ui/components/ui/surface';
import { useProjectorShortcuts } from './hooks/useProjectorShortcuts';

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

  return (
    <Surface tone="scrim" overflow="hidden" className="h-screen w-screen cursor-none select-none">
      <ProjectorScreen
        state={state}
        stageState={stageState}
        activeAlert={stageState?.activeAlert ?? null}
        config={projectorConfig}
        globalTheme={globalTheme}
        isPreview={false}
      />
    </Surface>
  );
}
