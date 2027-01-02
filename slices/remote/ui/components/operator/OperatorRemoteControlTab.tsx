/**
 * @module slices/remote/ui/components/OperatorRemoteControlTab
 * @description Aba principal de visualização do telão ao vivo com carrossel 16:9 unificado e arte real.
 */

import type { ActionCommand, ScreenState } from '@cordis/core';
import type { GlobalThemeConfig, ProjectorDisplayConfig } from '@slices/navigation/contracts/projector-contracts';
import type { LiveStageState } from '@slices/stage/contracts/stage-contracts';
import { SlideStageCarousel } from '../preacher/SlideStageCarousel';

/** Propriedades da aba de saída do console móvel do operador. */
interface OperatorRemoteControlTabProps {
  state: ScreenState;
  stageState?: LiveStageState;
  projectorConfig?: ProjectorDisplayConfig;
  globalTheme?: GlobalThemeConfig;
  dispatch: (command: ActionCommand) => void;
}

/**
 * Exibe o carrossel 16:9 unificado com arte real dos slides e indicador de status ao vivo.
 */
export function OperatorRemoteControlTab({
  state,
  stageState,
  projectorConfig,
  globalTheme,
  dispatch,
}: OperatorRemoteControlTabProps) {
  const statusLabel = state.outputControl.blackout
    ? 'Blackout'
    : state.outputControl.freeze
      ? 'Congelado'
      : state.outputControl.showWallpaper
        ? 'Papel de parede'
        : state.outputControl.clearText
          ? 'Texto oculto'
          : 'Ao vivo';
  const statusClass =
    state.outputControl.blackout || state.outputControl.clearText
      ? 'font-mono text-muted-foreground'
      : state.outputControl.freeze
        ? 'font-mono text-warning-foreground'
        : 'font-mono text-live-foreground';

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between text-caption text-muted-foreground">
        <span className="font-mono uppercase">Telão ao vivo</span>
        <span className={statusClass}>● {statusLabel}</span>
      </div>
      <SlideStageCarousel
        state={state}
        stageState={stageState}
        projectorConfig={projectorConfig}
        globalTheme={globalTheme}
        dispatch={dispatch}
      />
      <p className="text-center text-caption text-subtle-foreground">
        Arraste para inspecionar · Toque para projetar · Segure para ampliar
      </p>
    </div>
  );
}
