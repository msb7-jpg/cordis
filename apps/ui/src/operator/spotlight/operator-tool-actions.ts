/**
 * @module ui/operator/spotlight/operator-tool-actions
 * @description Construtor compartilhado dos callbacks do menu Ferramentas para TopBar e Spotlight.
 */

import type { OperatorTopBarToolActions } from '@slices/navigation/ui/types/topbar-types';
import type { useOperatorController } from '../hooks/useOperatorController';
import type { useOperatorModalsAndLiturgy } from '../hooks/useOperatorModalsAndLiturgy';

/** Ações do menu Ferramentas encaminhadas ao `SpotlightDialog`. */
export interface SpotlightToolActions {
  operation: OperatorTopBarToolActions['operation'];
  system: OperatorTopBarToolActions['system'];
}

/**
 * Constrói o mapa compartilhado de callbacks de `Ferramentas` para TopBar e Command Palette.
 *
 * @param controller - Controlador principal do operador.
 * @param modals - Estado e abridores de modais do console.
 * @returns Callbacks agrupados por operação e sistema.
 */
export function buildOperatorToolActions(
  controller: Pick<ReturnType<typeof useOperatorController>, 'setIsBibleStudioOpen'>,
  modals: ReturnType<typeof useOperatorModalsAndLiturgy>,
): SpotlightToolActions {
  return {
    operation: {
      onOpenMonitorConfig: () => {
        modals.isMonitorConfigOpen.value = true;
      },
      onOpenBible: () => controller.setIsBibleStudioOpen(true),
      onOpenTheme: () => {
        modals.isThemeModalOpen.value = true;
      },
      onOpenStageModal: modals.openStageModal,
      onOpenTimerModal: modals.openTimerModal,
      onOpenAlertsModal: modals.openAlertsModal,
      onOpenPptxModal: () => {
        modals.isPptxOpen.value = true;
      },
      onOpenBibleDownloads: () => {
        modals.isBibleDownloadsOpen.value = true;
      },
      onOpenRemotePairing: () => {
        modals.isRemotePairingOpen.value = true;
      },
    },
    system: {
      onOpenSettings: () => {
        modals.isSettingsOpen.value = true;
      },
      onOpenKeymap: () => {
        modals.isKeymapOpen.value = true;
      },
      onOpenAutomation: () => {
        modals.isAutomationOpen.value = true;
      },
      onOpenCli: () => {
        modals.isCliModalOpen.value = true;
      },
      onOpenHolyricsImport: () => {
        modals.isHolyricsImportOpen.value = true;
      },
      onOpenTrash: () => {
        modals.isTrashOpen.value = true;
      },
      onOpenDiagnostics: () => {
        modals.isDiagnosticsOpen.value = true;
      },
    },
  };
}
