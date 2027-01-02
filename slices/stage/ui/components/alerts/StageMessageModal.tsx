/**
 * @module slices/stage/ui/components/StageMessageModal
 * @description Modal dedicado no Console do Operador para Monitor de Palco e Recados ao Púlpito.
 */

import { Tv } from '@ui/components/ui/icons';
import { Modal, ModalBody, ModalHeader } from '@ui/components/ui/modal';
import type { LiveStageState } from '../../../contracts/stage-contracts';
import { StageTabPanel } from '../shell/StageTabPanel';

/**
 * Propriedades do modal independente de Palco & Recados.
 */
interface StageMessageModalProps {
  isOpen: boolean;
  stageState: LiveStageState;
  onClose: () => void;
}

/**
 * Modal independente exibindo apenas controles do Monitor de Palco e recados privados ao púlpito.
 */
export function StageMessageModal({ isOpen, stageState, onClose }: StageMessageModalProps) {
  return (
    <Modal isOpen={isOpen} onClose={onClose} size="lg" height="content" align="top" testId="stage-message-modal">
      <ModalHeader icon={<Tv className="h-4 w-4" />} title="Palco & Recados" onClose={onClose} />
      <ModalBody padding="lg">
        <StageTabPanel stageState={stageState} />
      </ModalBody>
    </Modal>
  );
}
