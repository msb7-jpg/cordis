/**
 * @module ui/operator/OperatorView
 * @description Console principal de operação litúrgica do LumenLite (Slate Pro Studio).
 */

import { ResizableSplitPane } from '@ui/components/ui/ResizableSplitPane';
import { Surface } from '@ui/components/ui/surface';
import type { ScreenState, ActionCommand } from '@lumen/core';
import { INITIAL_LIVE_STAGE_STATE, type LiveStageState } from '@slices/stage/contracts/stage-contracts';
import { OperatorTopBar } from '@slices/navigation/ui/components/OperatorTopBar';
import { OutputMonitorPanel } from '@slices/navigation/ui/components/OutputMonitorPanel';
import { LiveSlideStrip } from '@slices/navigation/ui/components/LiveSlideStrip';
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
 * Orquestrador principal do console do operador (TopBar + 3 colunas redimensionáveis + faixa ao vivo + modais).
 */
export function OperatorView(props: OperatorViewProps) {
  const { state, stageState = INITIAL_LIVE_STAGE_STATE, projectorConfig, globalTheme, connected, dispatch } = props;
  const controller = useOperatorController({ state, dispatch });
  const modals = useOperatorModalsAndLiturgy({ dispatch, ...controller });

  return (
    <Surface tone="canvas" overflow="hidden" className="flex h-screen w-screen flex-col select-none">
      <OperatorTopBar
        isConnected={connected}
        hasActivePastorMessage={Boolean(stageState.pastorMessage)}
        hasRunningTimer={stageState.timer.isRunning}
        hasActiveAlert={Boolean(stageState.activeAlert)}
        eventTitle={modals.currentLiturgy?.title || 'Culto de Celebração'}
        onChangeEventTitle={modals.updateLiturgyTitle}
        onExportLiturgy={modals.handleExportLiturgy}
        onImportLiturgy={modals.handleImportLiturgy}
        onNewLiturgy={modals.handleNewLiturgy}
        onOpenSpotlight={() => controller.setIsSpotlightOpen(true)}
        onOpenAutomation={() => (modals.isAutomationOpen.value = true)}
        onOpenKeymap={() => (modals.isKeymapOpen.value = true)}
        onOpenStageControl={modals.openStageControl}
        onOpenRemotePairing={() => (modals.isRemotePairingOpen.value = true)}
        onOpenPptxModal={() => (modals.isPptxOpen.value = true)}
        onOpenBibleDownloads={() => (modals.isBibleDownloadsOpen.value = true)}
        onOpenDiagnostics={() => (modals.isDiagnosticsOpen.value = true)}
      />

      <main className="flex flex-1 min-h-0 overflow-hidden">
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
            selectedLiturgyItemId={modals.selectedLiturgyItemId}
            onSelectItem={modals.handleSelectItemFromRoteiro}
            onProjectItem={modals.handleProjectItemFromRoteiro}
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
            onOpenSongImporter={() => modals.openSongImporter(null)}
            onOpenSongHistory={() => (modals.isSongHistoryOpen.value = true)}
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
            onProjectTextSlide={controller.handleProjectTextSlide}
            onEditSong={modals.openSongImporter}
            onEditNote={modals.openNoteEditor}
            onDeckRerendered={controller.handleInspectPptxDeck}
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

      <LiveSlideStrip state={state} projectorConfig={projectorConfig} globalTheme={globalTheme} dispatch={dispatch} />

      <OperatorModalsStack
        state={state}
        stageState={stageState}
        connected={connected}
        dispatch={dispatch}
        isSpotlightOpen={controller.isSpotlightOpen}
        setIsSpotlightOpen={controller.setIsSpotlightOpen}
        onSelectSong={controller.handleSelectSong}
        onSelectBible={controller.handleSelectBible}
        modals={modals}
      />
    </Surface>
  );
}
