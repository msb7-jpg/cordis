/**
 * @module ui/operator/OperatorView
 * @description Console principal de operação litúrgica do Cordis (Slate Pro Studio).
 */

import { Surface } from '@ui/components/ui/surface';
import type { ScreenState, ActionCommand } from '@cordis/core';
import { INITIAL_LIVE_STAGE_STATE, type LiveStageState } from '@slices/stage/contracts/stage-contracts';
import { OperatorTopBar } from '@slices/navigation/ui/components/OperatorTopBar';
import { LiveSlideStrip } from '@slices/navigation/ui/components/LiveSlideStrip';
import type { GlobalThemeConfig, ProjectorDisplayConfig } from '@slices/navigation/contracts/projector-contracts';
import { useAppUpdater } from '@slices/navigation/ui/hooks/useAppUpdater';
import { OperatorConsoleColumns } from './components/OperatorConsoleColumns';
import { OperatorModalsStack } from './components/OperatorModalsStack';
import { buildOperatorToolActions } from './spotlight/operator-tool-actions';
import { useOperatorController } from './hooks/useOperatorController';
import { useOperatorModalsAndLiturgy } from './hooks/useOperatorModalsAndLiturgy';
import { useTypeToSearch } from './hooks/useTypeToSearch';

interface OperatorViewProps {
  state: ScreenState;
  stageState?: LiveStageState;
  projectorConfig?: ProjectorDisplayConfig;
  globalTheme?: GlobalThemeConfig;
  connected: boolean;
  dispatch: (cmd: ActionCommand) => void;
}

/**
 * Orquestrador principal do console do operador (TopBar + 3 colunas + faixa ao vivo + modais).
 */
export function OperatorView(props: OperatorViewProps) {
  const { state, stageState = INITIAL_LIVE_STAGE_STATE, projectorConfig, globalTheme, connected, dispatch } = props;
  const controller = useOperatorController({ state, dispatch });
  const modals = useOperatorModalsAndLiturgy({ dispatch, ...controller });
  const updater = useAppUpdater();
  const toolActions = buildOperatorToolActions(controller, modals);
  const hasAnyModalOpen = [
    controller.isSpotlightOpen,
    controller.isBibleStudioOpen,
    modals.isMonitorConfigOpen.value,
    modals.isSongImporterOpen.value,
    modals.isSongHistoryOpen.value,
    modals.isAutomationOpen.value,
    modals.isKeymapOpen.value,
    modals.isRemotePairingOpen.value,
    modals.isPptxOpen.value,
    modals.isBibleDownloadsOpen.value,
    modals.isTrashOpen.value,
    modals.isCliModalOpen.value,
    modals.isHolyricsImportOpen.value,
    modals.isDiagnosticsOpen.value,
    modals.isSettingsOpen.value,
  ].some(Boolean);
  useTypeToSearch(!hasAnyModalOpen, () => controller.setIsSpotlightOpen(true));

  return (
    <div className="h-screen w-screen overflow-auto">
      <Surface tone="canvas" overflow="hidden" className="flex h-full min-h-140 w-full min-w-240 flex-col select-none">
        <OperatorTopBar
          status={{
            isConnected: connected,
            monitorCount: modals.monitors.length,
            isOutputLive: state.mode !== 'EMPTY' && !state.outputControl.blackout,
            isBlackout: state.outputControl.blackout,
            projectedAt: state.projectedAt,
            projectionMode: state.mode,
            hasActivePastorMessage: Boolean(stageState.pastorMessage),
            hasRunningTimer: stageState.timer.isRunning,
            hasActiveAlert: Boolean(stageState.activeAlert),
            isBibleActive: controller.isBibleStudioOpen,
            availableUpdateVersion: updater.availableVersion,
          }}
          event={{
            eventTitle: modals.currentLiturgy?.title || 'Culto de Celebração',
            onChangeEventTitle: modals.updateLiturgyTitle,
            onExportLiturgy: modals.handleExportLiturgy,
            onImportLiturgy: modals.handleImportLiturgy,
            onNewLiturgy: modals.handleNewLiturgy,
          }}
          tools={{
            onOpenSpotlight: () => controller.setIsSpotlightOpen(true),
            onOpenUpdate: () => (modals.isDiagnosticsOpen.value = true),
            ...toolActions,
            operation: {
              ...toolActions.operation,
              onOpenBible: () => controller.setIsBibleStudioOpen(!controller.isBibleStudioOpen),
            },
          }}
        />

        <OperatorConsoleColumns
          state={state}
          stageState={stageState}
          projectorConfig={projectorConfig}
          globalTheme={globalTheme}
          dispatch={dispatch}
          controller={controller}
          modals={modals}
        />

        <LiveSlideStrip state={state} projectorConfig={projectorConfig} globalTheme={globalTheme} dispatch={dispatch} />

        <OperatorModalsStack
          state={state}
          stageState={stageState}
          projectorConfig={projectorConfig}
          globalTheme={globalTheme}
          connected={connected}
          dispatch={dispatch}
          controller={controller}
          updater={updater}
          modals={modals}
        />
      </Surface>
    </div>
  );
}
