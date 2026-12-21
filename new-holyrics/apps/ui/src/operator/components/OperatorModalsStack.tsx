/**
 * @module ui/operator/components/OperatorModalsStack
 * @description Pilha consolidada de modais secundários e diagnósticos do console do operador.
 */

import { useQueryClient } from '@tanstack/react-query';
import type { ActionCommand, ScreenState } from '@lumen/core';
import type { BibleLookupResponse } from '@slices/bible/contracts/bible-contracts';
import { BibleDownloadModal } from '@slices/bible/ui/components/BibleDownloadModal';
import { AutomationModal } from '@slices/automation/ui/components/AutomationModal';
import { KeymapModal } from '@slices/keymap/ui/components/KeymapModal';
import { LiturgyNoteModal } from '@slices/liturgy/ui/components/LiturgyNoteModal';
import { DiagnosticsModal } from '@slices/navigation/ui/components/DiagnosticsModal';
import { PptxDeckModal } from '@slices/pptx/ui/components/PptxDeckModal';
import { RemotePairingModal } from '@slices/remote/ui/components/RemotePairingModal';
import { SongHistoryModal } from '@slices/songs/ui/components/SongHistoryModal';
import { SongImporterModal } from '@slices/songs/ui/components/SongImporterModal';
import { songKeys } from '@slices/songs/ui/queries/songs-query-keys';
import type { LiveStageState } from '@slices/stage/contracts/stage-contracts';
import { StageControlModal } from '@slices/stage/ui/components/StageControlModal';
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
  isSpotlightOpen: boolean;
  setIsSpotlightOpen: (open: boolean) => void;
  onSelectSong: (songId: string) => void;
  onSelectBible: (lookup: BibleLookupResponse) => void;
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
  isSpotlightOpen,
  setIsSpotlightOpen,
  onSelectSong,
  onSelectBible,
  modals,
}: OperatorModalsStackProps) {
  const queryClient = useQueryClient();

  return (
    <>
      <SpotlightDialog
        isOpen={isSpotlightOpen}
        onClose={() => setIsSpotlightOpen(false)}
        onSelectSong={onSelectSong}
        onSelectBible={onSelectBible}
        onToggleOutputControl={target => dispatch({ type: 'TOGGLE_OUTPUT_CONTROL', target })}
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
        onSelectSong={onSelectSong}
      />
      <SongImporterModal
        isOpen={modals.isSongImporterOpen.value}
        songToEdit={modals.songBeingEdited.value}
        onClose={() => {
          modals.isSongImporterOpen.value = false;
          modals.songBeingEdited.value = null;
        }}
        onImported={() => {
          void queryClient.invalidateQueries({ queryKey: songKeys.all });
        }}
      />
      <DiagnosticsModal
        isOpen={modals.isDiagnosticsOpen.value}
        isConnected={connected}
        state={state}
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
    </>
  );
}
