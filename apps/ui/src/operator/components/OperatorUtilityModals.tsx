/**
 * @module ui/operator/components/OperatorUtilityModals
 * @description Sub-pilha de modais utilitários do console do operador (diagnósticos, lixeira, CLI, importações e configurações).
 */

import type { Signal } from '@preact/signals-react';
import type { ScreenState } from '@cordis/core';
import { DeferredModalMount } from '@ui/components/ui/modal';
import { HolyricsImportModal } from '@slices/holyrics-import/ui/components/HolyricsImportModal';
import { LiturgyNoteModal } from '@slices/liturgy/ui/components/LiturgyNoteModal';
import { CliAccessModal } from '@slices/navigation/ui/components/CliAccessModal';
import { DiagnosticsModal } from '@slices/navigation/ui/components/DiagnosticsModal';
import { SettingsModal } from '@slices/navigation/ui/components/SettingsModal';
import type { useAppUpdater } from '@slices/navigation/ui/hooks/useAppUpdater';
import { TrashModal } from '@slices/trash/ui/components/TrashModal';
import type { useOperatorModalsAndLiturgy } from '../hooks/useOperatorModalsAndLiturgy';

/** Propriedades da sub-pilha de modais utilitários do operador. */
interface OperatorUtilityModalsProps {
  state: ScreenState;
  connected: boolean;
  updater: ReturnType<typeof useAppUpdater>;
  modals: ReturnType<typeof useOperatorModalsAndLiturgy>;
  settingsInitialTab: Signal<'settings' | 'keymap'>;
}

/**
 * Renderiza modais utilitários com unmount pós-exit automático.
 */
export function OperatorUtilityModals({
  state,
  connected,
  updater,
  modals,
  settingsInitialTab,
}: OperatorUtilityModalsProps) {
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
      <DeferredModalMount isOpen={modals.isSettingsOpen.value}>
        <SettingsModal
          key={settingsInitialTab.value}
          isOpen={modals.isSettingsOpen.value}
          initialTab={settingsInitialTab.value}
          onClose={() => {
            modals.isSettingsOpen.value = false;
            settingsInitialTab.value = 'settings';
          }}
        />
      </DeferredModalMount>
    </>
  );
}
