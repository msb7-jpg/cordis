/**
 * @module ui/operator/OperatorView
 * @description Console principal de operação litúrgica do LumenLite (Slate Pro Studio).
 */

import { ResizableSplitPane } from '@ui/components/ui/ResizableSplitPane';
import type { ScreenState, ActionCommand } from '@lumen/core';
import { INITIAL_LIVE_STAGE_STATE, type LiveStageState } from '@slices/stage/contracts/stage-contracts';
import { OperatorTopBar } from '@slices/navigation/ui/components/OperatorTopBar';
import { OutputMonitorPanel } from '@slices/navigation/ui/components/OutputMonitorPanel';
import type { GlobalThemeConfig, ProjectorDisplayConfig } from '@slices/navigation/contracts/projector-contracts';
import { LiturgyScheduleColumn } from '@slices/liturgy/ui/components/LiturgyScheduleColumn';
import { OperatorWorkspacePanel } from './components/OperatorWorkspacePanel';
import { OperatorModalsStack } from './components/OperatorModalsStack';
import { useOperatorController } from './hooks/useOperatorController';
import { useOperatorModalsAndLiturgy } from './hooks/useOperatorModalsAndLiturgy';

/**
 * Propriedades do console principal do operador.
 */
interface OperatorViewProps {
  state: ScreenState;
  stageState?: LiveStageState;
  projectorConfig?: ProjectorDisplayConfig;
  globalTheme?: GlobalThemeConfig;
  connected: boolean;
  dispatch: (cmd: ActionCommand) => void;
}

/**
 * Orquestrador principal do console do operador (TopBar + 3 colunas redimensionáveis + modais).
 */
export function OperatorView({
  state,
  stageState = INITIAL_LIVE_STAGE_STATE,
  projectorConfig,
  globalTheme,
  connected,
  dispatch,
}: OperatorViewProps) {
  const controller = useOperatorController({ state, dispatch });
  const uiState = useOperatorModalsAndLiturgy({ dispatch, ...controller });

  return (
    <div className="flex h-screen w-screen flex-col bg-zinc-950 text-zinc-50 select-none overflow-hidden">
      <OperatorTopBar
        isConnected={connected}
        hasActivePastorMessage={Boolean(stageState.pastorMessage)}
        hasRunningTimer={stageState.timer.isRunning}
        hasActiveAlert={Boolean(stageState.activeAlert)}
        eventTitle={uiState.currentLiturgy?.title || 'Culto de Celebração'}
        onChangeEventTitle={nextTitle => uiState.updateLiturgyTitle(nextTitle)}
        onExportLiturgy={uiState.handleExportLiturgy}
        onImportLiturgy={uiState.handleImportLiturgy}
        onNewLiturgy={uiState.handleNewLiturgy}
        onOpenSpotlight={() => controller.setIsSpotlightOpen(true)}
        onOpenAutomation={() => (uiState.isAutomationOpen.value = true)}
        onOpenKeymap={() => (uiState.isKeymapOpen.value = true)}
        onOpenStageControl={uiState.openStageControl}
        onOpenRemotePairing={() => (uiState.isRemotePairingOpen.value = true)}
        onOpenPptxModal={() => (uiState.isPptxOpen.value = true)}
        onOpenBibleDownloads={() => (uiState.isBibleDownloadsOpen.value = true)}
        onOpenDiagnostics={() => (uiState.isDiagnosticsOpen.value = true)}
      />

      <main className="flex flex-1 overflow-hidden">
        <ResizableSplitPane
          direction="horizontal"
          initialSizes={[27, 47, 26]}
          minSizes={[18, 28, 18]}
          storageKey="lumen-split-operator-cols"
          className="h-full w-full"
        >
          <LiturgyScheduleColumn
            state={state}
            selectedSong={controller.currentSong}
            activeBible={controller.activeBible}
            selectedLiturgyItemId={uiState.selectedLiturgyItemId}
            onSelectItem={uiState.handleSelectItemFromRoteiro}
            onProjectItem={uiState.handleProjectItemFromRoteiro}
            onProjectMedia={controller.handleProjectMediaFullscreen}
            onSelectBackground={background => dispatch({ type: 'SET_BACKGROUND', background })}
            onSelectPptxDeck={controller.handleInspectPptxDeck}
            songs={controller.songs}
            songQuery={controller.query}
            onChangeSongQuery={controller.setQuery}
            isLoadingSongs={controller.isLoadingSongs}
            selectedSongId={controller.selectedSongId}
            bibleLookupResult={controller.bibleLookupResult}
            onSelectSong={controller.handleSelectSong}
            onProjectSong={controller.handleProjectSongById}
            onSelectBible={controller.handleSelectBible}
            onOpenSongImporter={() => uiState.openSongImporter(null)}
            onOpenSongHistory={() => (uiState.isSongHistoryOpen.value = true)}
          />

          <OperatorWorkspacePanel
            state={state}
            workspaceItem={controller.workspaceItem}
            workspaceFocusedIndex={controller.workspaceFocusedIndex}
            setWorkspaceFocusedIndex={controller.setWorkspaceFocusedIndex}
            activeBible={controller.activeBible}
            dualBibleVersion={controller.dualBibleVersion}
            currentSong={controller.currentSong}
            isLoadingSongDetail={controller.isLoadingSongDetail}
            dispatch={dispatch}
            onChangeDualVersion={controller.handleChangeDualVersion}
            onProjectBibleVerse={controller.handleProjectBibleVerse}
            onProjectSongStanza={controller.handleProjectSongStanza}
            onEditSong={uiState.openSongImporter}
          />

          <OutputMonitorPanel
            state={state}
            stageState={stageState}
            projectorConfig={projectorConfig}
            globalTheme={globalTheme}
            onToggleOutputControl={target => dispatch({ type: 'TOGGLE_OUTPUT_CONTROL', target })}
          />
        </ResizableSplitPane>
      </main>

      <OperatorModalsStack
        state={state}
        stageState={stageState}
        connected={connected}
        dispatch={dispatch}
        isSpotlightOpen={controller.isSpotlightOpen}
        setIsSpotlightOpen={controller.setIsSpotlightOpen}
        onSelectSong={controller.handleSelectSong}
        onSelectBible={controller.handleSelectBible}
        modals={uiState}
      />
    </div>
  );
}
