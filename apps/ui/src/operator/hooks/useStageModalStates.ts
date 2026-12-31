/**
 * @module ui/operator/hooks/useStageModalStates
 * @description Estado independente para os modais de Palco & Recados, Cronômetros e Alertas na Tela.
 */

import { useSignal } from '@preact/signals-react';

/**
 * Gerencia sinais de abertura mutuamente exclusivos para os três modais de palco.
 *
 * @returns Sinais de visibilidade e abridores dedicados de Palco, Cronômetro e Alertas.
 */
export function useStageModalStates() {
  const isStageModalOpen = useSignal(false);
  const isTimerModalOpen = useSignal(false);
  const isAlertsModalOpen = useSignal(false);

  return {
    isStageModalOpen,
    isTimerModalOpen,
    isAlertsModalOpen,
    openStageModal: () => {
      isTimerModalOpen.value = false;
      isAlertsModalOpen.value = false;
      isStageModalOpen.value = true;
    },
    openTimerModal: () => {
      isStageModalOpen.value = false;
      isAlertsModalOpen.value = false;
      isTimerModalOpen.value = true;
    },
    openAlertsModal: () => {
      isStageModalOpen.value = false;
      isTimerModalOpen.value = false;
      isAlertsModalOpen.value = true;
    },
  };
}
