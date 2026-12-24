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
  const hasAnyModalOpen = [
    controller.isSpotlightOpen,
    controller.isBibleStudioOpen,
    modals.isSongImporterOpen.value,
    modals.isSongHistoryOpen.value,
    modals.isAutomationOpen.value,
    modals.isKeymapOpen.value,
    modals.isRemotePairingOpen.value,
    modals.isPptxOpen.value,
    modals.isBibleDownloadsOpen.value,
    modals.isTrashOpen.value,
    modals.isSkillsOpen.value,
    modals.isHolyricsImportOpen.value,
    modals.isDiagnosticsOpen.value,
  ].some(Boolean);
  useTypeToSearch(!hasAnyModalOpen, () => controller.setIsSpotlightOpen(true));

  return (
    <Surface tone="canvas" overflow="hidden" className="flex h-screen w-screen flex-col select-none">
      <OperatorTopBar
        status={{
          isConnected: connected,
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
          onOpenBible: () => controller.setIsBibleStudioOpen(!controller.isBibleStudioOpen),
          onOpenTheme: () => (modals.isThemeModalOpen.value = true),
          onOpenUpdate: () => (modals.isDiagnosticsOpen.value = true),
          onOpenSpotlight: () => controller.setIsSpotlightOpen(true),
          onOpenAutomation: () => (modals.isAutomationOpen.value = true),
          onOpenSkills: () => (modals.isSkillsOpen.value = true),
          onOpenKeymap: () => (modals.isKeymapOpen.value = true),
          onOpenStageControl: modals.openStageControl,
          onOpenRemotePairing: () => (modals.isRemotePairingOpen.value = true),
          onOpenPptxModal: () => (modals.isPptxOpen.value = true),
          onOpenHolyricsImport: () => (modals.isHolyricsImportOpen.value = true),
          onOpenBibleDownloads: () => (modals.isBibleDownloadsOpen.value = true),
          onOpenTrash: () => (modals.isTrashOpen.value = true),
          onOpenDiagnostics: () => (modals.isDiagnosticsOpen.value = true),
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
        connected={connected}
        dispatch={dispatch}
        isSpotlightOpen={controller.isSpotlightOpen}
        setIsSpotlightOpen={controller.setIsSpotlightOpen}
        isBibleStudioOpen={controller.isBibleStudioOpen}
        setIsBibleStudioOpen={controller.setIsBibleStudioOpen}
        onSelectSong={controller.handleSelectSong}
        onSelectBible={controller.handleSelectBible}
        onProjectBibleVerse={controller.handleProjectBibleVerse}
        onAddBibleToLiturgy={controller.handleAddBibleToLiturgy}
        onChangeDualVersion={controller.handleChangeDualVersion}
        activeBible={controller.activeBible}
        dualBibleVersion={controller.dualBibleVersion}
        updater={updater}
        modals={modals}
      />
    </Surface>
  );
}
