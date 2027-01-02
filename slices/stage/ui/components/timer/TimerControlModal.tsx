/**
 * @module slices/stage/ui/components/TimerControlModal
 * @description Modal dedicado no Console do Operador para Cronômetros e Contagem Regressiva.
 */

import { Timer } from '@ui/components/ui/icons';
import { Modal, ModalBody, ModalHeader } from '@ui/components/ui/modal';
import type { LiveStageState } from '../../../contracts/stage-contracts';
import { TimerTabPanel } from './TimerTabPanel';

/**
 * Propriedades do modal independente de Cronômetros & Contagem.
 */
interface TimerControlModalProps {
  isOpen: boolean;
  stageState: LiveStageState;
  onClose: () => void;
}

/**
 * Modal independente exibindo apenas controles de cronômetro e contagem regressiva.
 */
export function TimerControlModal({ isOpen, stageState, onClose }: TimerControlModalProps) {
  return (
    <Modal isOpen={isOpen} onClose={onClose} size="lg" height="content" align="top" testId="timer-control-modal">
      <ModalHeader icon={<Timer className="h-4 w-4" />} title="Cronômetros & Contagem" onClose={onClose} />
      <ModalBody padding="lg">
        <TimerTabPanel stageState={stageState} />
      </ModalBody>
    </Modal>
  );
}
