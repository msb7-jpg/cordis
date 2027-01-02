/**
 * @module ui/operator/components/OperatorUtilityModals
 * @description Sub-pilha de modais utilitários do console do operador (diagnósticos, lixeira, CLI, importações e configurações).
 */

import type { ScreenState } from '@cordis/core';
import { DeferredModalMount } from '@ui/components/ui/modal';
import { HolyricsImportModal } from '@slices/holyrics-import/ui/components/HolyricsImportModal';
import { LiturgyNoteModal } from '@slices/liturgy/ui/components/notes/LiturgyNoteModal';
import { CliAccessModal } from '@slices/navigation/ui/components/system-modals/CliAccessModal';
import { DiagnosticsModal } from '@slices/navigation/ui/components/system-modals/DiagnosticsModal';
import type { useAppUpdater } from '@slices/navigation/ui/hooks/useAppUpdater';
import { TrashModal } from '@slices/trash/ui/components/TrashModal';
import type { useOperatorModalsAndLiturgy } from '../hooks/useOperatorModalsAndLiturgy';

/** Propriedades da sub-pilha de modais utilitários do operador. */
interface OperatorUtilityModalsProps {
  state: ScreenState;
  connected: boolean;
  updater: ReturnType<typeof useAppUpdater>;
  modals: ReturnType<typeof useOperatorModalsAndLiturgy>;
}

/**
 * Renderiza modais utilitários com unmount pós-exit automático.
 */
export function OperatorUtilityModals({ state, connected, updater, modals }: OperatorUtilityModalsProps) {
  return (
    <>
      <DeferredModalMount isOpen={modals.isDiagnosticsOpen.value}>
        <DiagnosticsModal
          isOpen={modals.isDiagnosticsOpen.value}
          isConnected={connected}
          state={state}
          updater={updater}
          onClose={() => {
            modals.isDiagnosticsOpen.value = false;
          }}
        />
      </DeferredModalMount>
      <DeferredModalMount isOpen={modals.isNoteModalOpen.value}>
        <LiturgyNoteModal
          isOpen={modals.isNoteModalOpen.value}
          noteToEdit={modals.noteBeingEdited.value}
          onClose={() => {
            modals.isNoteModalOpen.value = false;
            modals.noteBeingEdited.value = null;
          }}
          onSave={modals.handleSaveEditedNote}
        />
      </DeferredModalMount>
      <DeferredModalMount isOpen={modals.isTrashOpen.value}>
        <TrashModal isOpen={modals.isTrashOpen.value} onClose={() => (modals.isTrashOpen.value = false)} />
      </DeferredModalMount>
      <DeferredModalMount isOpen={modals.isHolyricsImportOpen.value}>
        <HolyricsImportModal
          isOpen={modals.isHolyricsImportOpen.value}
          onClose={() => (modals.isHolyricsImportOpen.value = false)}
        />
      </DeferredModalMount>
      <DeferredModalMount isOpen={modals.isCliModalOpen.value}>
        <CliAccessModal isOpen={modals.isCliModalOpen.value} onClose={() => (modals.isCliModalOpen.value = false)} />
      </DeferredModalMount>
    </>
  );
}
