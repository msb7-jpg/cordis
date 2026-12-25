/**
 * @module ui/operator/components/OperatorModalsStack
 * @description Pilha consolidada de modais secundários e diagnósticos do console do operador.
 */

import { useQueryClient } from '@tanstack/react-query';
import type { ActionCommand, ScreenState } from '@cordis/core';
import { BibleDownloadModal } from '@slices/bible/ui/components/BibleDownloadModal';
import { BibleStudioModal } from '@slices/bible/ui/components/BibleStudioModal';
import { AutomationModal } from '@slices/automation/ui/components/AutomationModal';
import { KeymapModal } from '@slices/keymap/ui/components/KeymapModal';
import { LiturgyNoteModal } from '@slices/liturgy/ui/components/LiturgyNoteModal';
import { AgentSkillsModal } from '@slices/navigation/ui/components/AgentSkillsModal';
import { DiagnosticsModal } from '@slices/navigation/ui/components/DiagnosticsModal';
import type { useAppUpdater } from '@slices/navigation/ui/hooks/useAppUpdater';
import { PptxDeckModal } from '@slices/pptx/ui/components/PptxDeckModal';
import { RemotePairingModal } from '@slices/remote/ui/components/RemotePairingModal';
import { SongHistoryModal } from '@slices/songs/ui/components/SongHistoryModal';
import { SongImporterModal } from '@slices/songs/ui/components/SongImporterModal';
import { songKeys } from '@slices/songs/ui/queries/songs-query-keys';
import type { LiveStageState } from '@slices/stage/contracts/stage-contracts';
import { StageControlModal } from '@slices/stage/ui/components/StageControlModal';
import { TrashModal } from '@slices/trash/ui/components/TrashModal';
import { HolyricsImportModal } from '@slices/holyrics-import/ui/components/HolyricsImportModal';
import type { useOperatorController } from '../hooks/useOperatorController';
import type { useOperatorModalsAndLiturgy } from '../hooks/useOperatorModalsAndLiturgy';
import { SpotlightDialog } from './SpotlightDialog';

/**
 * Propriedades da pilha de modais do console do operador.
 */
interface OperatorModalsStackProps {
  state: ScreenState;
  stageState: LiveStageState;
  connected: boolean;
  dispatch: (cmd: ActionCommand) => void;
  controller: ReturnType<typeof useOperatorController>;
  updater: ReturnType<typeof useAppUpdater>;
  modals: ReturnType<typeof useOperatorModalsAndLiturgy>;
}

/**
 * Renderiza todos os modais secundários do console do operador.
 */
export function OperatorModalsStack({
  state,
  stageState,
  connected,
  dispatch,
  controller,
  updater,
  modals,
}: OperatorModalsStackProps) {
  const queryClient = useQueryClient();

  return (
    <>
      <SpotlightDialog
        isOpen={controller.isSpotlightOpen}
        onClose={() => controller.setIsSpotlightOpen(false)}
        onSelectSong={controller.handleSelectSong}
        onSelectBible={controller.handleSelectBible}
        onToggleOutputControl={target => dispatch({ type: 'TOGGLE_OUTPUT_CONTROL', target })}
        onOpenTrash={() => {
          modals.isTrashOpen.value = true;
        }}
      />
      <AutomationModal
        isOpen={modals.isAutomationOpen.value}
        onClose={() => {
          modals.isAutomationOpen.value = false;
        }}
      />
      <KeymapModal
        isOpen={modals.isKeymapOpen.value}
        onClose={() => {
          modals.isKeymapOpen.value = false;
        }}
      />
      <StageControlModal
        isOpen={modals.isStageControlOpen.value}
        initialTab={modals.stageControlTab.value}
        stageState={stageState}
        onClose={() => {
          modals.isStageControlOpen.value = false;
        }}
      />
      <RemotePairingModal
        isOpen={modals.isRemotePairingOpen.value}
        onClose={() => {
          modals.isRemotePairingOpen.value = false;
        }}
      />
      <PptxDeckModal
        isOpen={modals.isPptxOpen.value}
        state={state}
        onClose={() => {
          modals.isPptxOpen.value = false;
        }}
        dispatch={dispatch}
      />
      <BibleStudioModal
        isOpen={controller.isBibleStudioOpen}
        state={state}
        initialLookup={controller.activeBible}
        dualVersion={controller.dualBibleVersion}
        onClose={() => controller.setIsBibleStudioOpen(false)}
        onSelectWorkspaceLookup={controller.handleSelectBible}
        onProjectLookup={controller.handleProjectBibleVerse}
        onAddToLiturgy={controller.handleAddBibleToLiturgy}
        onChangeDualVersion={nextDual => {
          void controller.handleChangeDualVersion(nextDual);
        }}
        onOpenBibleDownloads={() => {
          modals.isBibleDownloadsOpen.value = true;
        }}
      />
      <BibleDownloadModal
        isOpen={modals.isBibleDownloadsOpen.value}
        onClose={() => {
          modals.isBibleDownloadsOpen.value = false;
        }}
      />
      <SongHistoryModal
        isOpen={modals.isSongHistoryOpen.value}
        onClose={() => {
          modals.isSongHistoryOpen.value = false;
        }}
        onSelectSong={controller.handleSelectSong}
      />
      <SongImporterModal
        isOpen={modals.isSongImporterOpen.value}
        songToEdit={modals.songBeingEdited.value}
        onClose={() => {
          modals.isSongImporterOpen.value = false;
          modals.songBeingEdited.value = null;
        }}
        onImported={savedSong => {
          if (savedSong) {
            queryClient.setQueryData(songKeys.detail(savedSong.id), savedSong);
            if (state.mode === 'SONG' && state.activeItemId === savedSong.id) {
              dispatch({
                type: 'SET_BACKGROUND',
                background: savedSong.defaultBackground ?? { type: 'color', source: '#0F172A' },
              });
            }
          }
          void queryClient.invalidateQueries({ queryKey: songKeys.all });
          void queryClient.refetchQueries({ queryKey: songKeys.all });
          modals.isSongImporterOpen.value = false;
          modals.songBeingEdited.value = null;
        }}
      />
      <DiagnosticsModal
        isOpen={modals.isDiagnosticsOpen.value}
        isConnected={connected}
        state={state}
        updater={updater}
        onClose={() => {
          modals.isDiagnosticsOpen.value = false;
        }}
      />
      <LiturgyNoteModal
        isOpen={modals.isNoteModalOpen.value}
        noteToEdit={modals.noteBeingEdited.value}
        onClose={() => {
          modals.isNoteModalOpen.value = false;
          modals.noteBeingEdited.value = null;
        }}
        onSave={modals.handleSaveEditedNote}
      />
      <TrashModal
        isOpen={modals.isTrashOpen.value}
        onClose={() => {
          modals.isTrashOpen.value = false;
        }}
      />
      <HolyricsImportModal
        isOpen={modals.isHolyricsImportOpen.value}
        onClose={() => {
          modals.isHolyricsImportOpen.value = false;
        }}
      />
      <AgentSkillsModal
        isOpen={modals.isSkillsOpen.value}
        onClose={() => {
          modals.isSkillsOpen.value = false;
        }}
      />
    </>
  );
}
