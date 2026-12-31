/**
 * @module ui/operator/components/OperatorStageModals
 * @description Renderiza os três modais independentes de Palco & Recados, Cronômetros e Alertas na Tela.
 */

import { DeferredModalMount } from '@ui/components/ui/modal';
import type { LiveStageState } from '@slices/stage/contracts/stage-contracts';
import { AlertsControlModal } from '@slices/stage/ui/components/AlertsControlModal';
import { StageMessageModal } from '@slices/stage/ui/components/StageMessageModal';
import { TimerControlModal } from '@slices/stage/ui/components/TimerControlModal';
import type { useOperatorModalsAndLiturgy } from '../hooks/useOperatorModalsAndLiturgy';

/** Propriedades do grupo de modais de palco. */
interface OperatorStageModalsProps {
  stageState: LiveStageState;
  modals: ReturnType<typeof useOperatorModalsAndLiturgy>;
}

/**
 * Monta os modais independentes de palco, cronômetro e alertas.
 */
export function OperatorStageModals({ stageState, modals }: OperatorStageModalsProps) {
  return (
    <>
      <DeferredModalMount isOpen={modals.isStageModalOpen.value}>
        <StageMessageModal
          isOpen={modals.isStageModalOpen.value}
          stageState={stageState}
          onClose={() => (modals.isStageModalOpen.value = false)}
        />
      </DeferredModalMount>
      <DeferredModalMount isOpen={modals.isTimerModalOpen.value}>
        <TimerControlModal
          isOpen={modals.isTimerModalOpen.value}
          stageState={stageState}
          onClose={() => (modals.isTimerModalOpen.value = false)}
        />
      </DeferredModalMount>
      <DeferredModalMount isOpen={modals.isAlertsModalOpen.value}>
        <AlertsControlModal
          isOpen={modals.isAlertsModalOpen.value}
          stageState={stageState}
          onClose={() => (modals.isAlertsModalOpen.value = false)}
        />
      </DeferredModalMount>
    </>
  );
}
