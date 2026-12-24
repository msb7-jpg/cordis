/**
 * @module ui/operator/components/OperatorModalsStack
 * @description Pilha consolidada de modais secundários e diagnósticos do console do operador.
 */

import { useQueryClient } from '@tanstack/react-query';
import type { ActionCommand, ScreenState } from '@cordis/core';
import type { BibleLookupResponse } from '@slices/bible/contracts/bible-contracts';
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
  isBibleStudioOpen: boolean;
  setIsBibleStudioOpen: (open: boolean) => void;
  onSelectSong: (songId: string) => void;
  onSelectBible: (lookup: BibleLookupResponse, focusVerseIndex?: number) => void;
  onProjectBibleVerse: (lookup: BibleLookupResponse, verseIndex: number) => void;
  onAddBibleToLiturgy: (reference: string, version: string, dualVersion?: string) => void;
  onChangeDualVersion: (nextDualVersion: string | null) => Promise<void>;
  activeBible: BibleLookupResponse | null;
  dualBibleVersion: string | null;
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
  isSpotlightOpen,
  setIsSpotlightOpen,
  isBibleStudioOpen,
  setIsBibleStudioOpen,
  onSelectSong,
  onSelectBible,
  onProjectBibleVerse,
  onAddBibleToLiturgy,
  onChangeDualVersion,
  activeBible,
  dualBibleVersion,
  updater,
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
        isOpen={isBibleStudioOpen}
        state={state}
        initialLookup={activeBible}
        dualVersion={dualBibleVersion}
        onClose={() => setIsBibleStudioOpen(false)}
        onSelectWorkspaceLookup={onSelectBible}
        onProjectLookup={onProjectBibleVerse}
        onAddToLiturgy={onAddBibleToLiturgy}
        onChangeDualVersion={nextDual => {
          void onChangeDualVersion(nextDual);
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
