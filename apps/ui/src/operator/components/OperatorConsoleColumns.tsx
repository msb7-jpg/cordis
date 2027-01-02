/**
 * @module ui/operator/components/OperatorConsoleColumns
 * @description Layout de 3 colunas redimensionáveis do console do operador (Navegação | Workspace | Saída).
 */

import type { ActionCommand, ScreenState } from '@cordis/core';
import { LiturgyScheduleColumn } from '@slices/liturgy/ui/components/schedule/LiturgyScheduleColumn';
import type { GlobalThemeConfig, ProjectorDisplayConfig } from '@slices/navigation/contracts/projector-contracts';
import { OutputMonitorPanel } from '@slices/navigation/ui/components/live-strip/OutputMonitorPanel';
import type { LiveStageState } from '@slices/stage/contracts/stage-contracts';
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from '@ui/components/ui/resizable';
import type { useOperatorController } from '../hooks/useOperatorController';
import type { useOperatorModalsAndLiturgy } from '../hooks/useOperatorModalsAndLiturgy';
import { OperatorWorkspacePanel } from './OperatorWorkspacePanel';

/**
 * Propriedades das três colunas principais do console do operador.
 */
interface OperatorConsoleColumnsProps {
  state: ScreenState;
  stageState: LiveStageState;
  projectorConfig?: ProjectorDisplayConfig;
  globalTheme?: GlobalThemeConfig;
  dispatch: (cmd: ActionCommand) => void;
  controller: ReturnType<typeof useOperatorController>;
  modals: ReturnType<typeof useOperatorModalsAndLiturgy>;
}

/**
 * Renderiza o split-pane horizontal com Coluna 1 (Liturgia/Mídias), Coluna 2 (Workspace) e Coluna 3 (Monitor/Player).
 */
export function OperatorConsoleColumns({
  state,
  stageState,
  projectorConfig,
  globalTheme,
  dispatch,
  controller,
  modals,
}: OperatorConsoleColumnsProps) {
  return (
    <main className="flex flex-1 min-h-0 overflow-hidden">
      <ResizablePanelGroup orientation="horizontal" id="cordis-split-operator-cols" className="h-full w-full">
        <ResizablePanel id="operator-col-liturgy" defaultSize="27%" minSize="24%" className="min-w-0 min-h-0">
          <LiturgyScheduleColumn
            projection={{
              state,
              selectedLiturgyItemId: modals.selectedLiturgyItemId,
              onSelectItem: modals.handleSelectItemFromRoteiro,
              onProjectItem: modals.handleProjectItemFromRoteiro,
              onProjectMedia: controller.handleProjectMediaFullscreen,
              onSelectBackground: background => dispatch({ type: 'SET_BACKGROUND', background }),
              onSelectPptxDeck: controller.handleInspectPptxDeck,
              onProjectPptxDeck: controller.handleProjectPptxDeck,
            }}
            songs={{
              selectedSong: controller.currentSong,
              songs: controller.songs,
              songQuery: controller.query,
              onChangeSongQuery: controller.setQuery,
              isLoadingSongs: controller.isLoadingSongs,
              selectedSongId: controller.selectedSongId,
              onSelectSong: controller.handleSelectSong,
              onProjectSong: controller.handleProjectSongById,
              onOpenSongImporter: () => modals.openSongImporter(null),
              onOpenSongHistory: () => (modals.isSongHistoryOpen.value = true),
            }}
            bible={{
              activeBible: controller.activeBible,
              bibleLookupResult: controller.bibleLookupResult,
              onSelectBible: controller.handleSelectBible,
              onOpenBibleExplorer: () => controller.setIsBibleStudioOpen(true),
            }}
          />
        </ResizablePanel>
        <ResizableHandle />
        <ResizablePanel id="operator-col-workspace" defaultSize="47%" minSize="34%" className="min-w-0 min-h-0">
          <OperatorWorkspacePanel
            state={state}
            workspaceItem={controller.workspaceItem}
            workspaceFocusedIndex={controller.workspaceFocusedIndex}
            setWorkspaceFocusedIndex={controller.setWorkspaceFocusedIndex}
            dispatch={dispatch}
            songs={{
              currentSong: controller.currentSong,
              isLoadingSongDetail: controller.isLoadingSongDetail,
              onProjectSongStanza: controller.handleProjectSongStanza,
              onEditSong: modals.openSongImporter,
            }}
            bible={{
              activeBible: controller.activeBible,
              dualBibleVersion: controller.dualBibleVersion,
              onChangeDualVersion: controller.handleChangeDualVersion,
              onSelectBible: controller.handleSelectBible,
              onProjectBibleVerse: controller.handleProjectBibleVerse,
              onAddBibleToLiturgy: controller.handleAddBibleToLiturgy,
              onOpenBibleStudio: () => controller.setIsBibleStudioOpen(true),
            }}
            handlers={{
              onProjectTextSlide: controller.handleProjectTextSlide,
              onEditNote: modals.openNoteEditor,
              onDeckRerendered: controller.handleInspectPptxDeck,
            }}
          />
        </ResizablePanel>
        <ResizableHandle />
        <ResizablePanel id="operator-col-output" defaultSize="26%" minSize="22%" className="min-w-0 min-h-0">
          <OutputMonitorPanel
            state={state}
            stageState={stageState}
            projectorConfig={projectorConfig}
            globalTheme={globalTheme}
            isThemeModalOpen={modals.isThemeModalOpen.value}
            onCloseThemeModal={() => {
              modals.isThemeModalOpen.value = false;
            }}
            onOpenProjectorWindow={modals.openProjectorWindow}
            onToggleOutputControl={target => dispatch({ type: 'TOGGLE_OUTPUT_CONTROL', target })}
            onClearScreen={() => dispatch({ type: 'CLEAR_SCREEN' })}
          />
        </ResizablePanel>
      </ResizablePanelGroup>
    </main>
  );
}
