/**
 * @module slices/stage/ui/components/StageControlModal
 * @description Modal dedicado no Console do Operador para Palco/Recados, Cronômetros ou Alertas Lower Thirds.
 */

import { Tv, Timer, Bell } from 'lucide-react';
import { Modal, ModalBody, ModalHeader } from '@ui/components/ui/modal';
import type { LiveStageState, StageModalTab } from '../../contracts/stage-contracts';
import { StageTabPanel } from './StageTabPanel';
import { TimerTabPanel } from './TimerTabPanel';
import { AlertsTabPanel } from './AlertsTabPanel';

/**
 * Propriedades do modal contextual de controle de palco, cronômetros e alertas.
 */
export interface StageControlModalProps {
  isOpen: boolean;
  initialTab?: StageModalTab;
  stageState: LiveStageState;
  onClose: () => void;
}

const SECTION_META: Record<StageModalTab, { title: string; icon: typeof Tv }> = {
  stage: { title: 'Palco & Recados', icon: Tv },
  timer: { title: 'Cronômetros & Contagem', icon: Timer },
  alerts: { title: 'Alertas Lower Third', icon: Bell },
};

/**
 * Modal contextual exibindo diretamente a seção selecionada (Palco, Cronômetros ou Alertas).
 */
export function StageControlModal({ isOpen, initialTab = 'stage', stageState, onClose }: StageControlModalProps) {
  const { title, icon: HeaderIcon } = SECTION_META[initialTab];

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="lg" testId="stage-control-modal">
      <ModalHeader icon={<HeaderIcon className="h-4 w-4" strokeWidth={1.75} />} title={title} onClose={onClose} />
      <ModalBody padding="lg">
        {initialTab === 'stage' && <StageTabPanel stageState={stageState} />}
        {initialTab === 'timer' && <TimerTabPanel stageState={stageState} />}
        {initialTab === 'alerts' && <AlertsTabPanel stageState={stageState} />}
      </ModalBody>
    </Modal>
  );
}
