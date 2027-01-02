/**
 * @module slices/stage/ui/components/AlertsControlModal
 * @description Modal dedicado no Console do Operador para Alertas Lower Third na tela.
 */

import { Bell } from '@ui/components/ui/icons';
import { Modal, ModalBody, ModalHeader } from '@ui/components/ui/modal';
import type { LiveStageState } from '../../../contracts/stage-contracts';
import { AlertsTabPanel } from './AlertsTabPanel';

/**
 * Propriedades do modal independente de Alertas na Tela.
 */
interface AlertsControlModalProps {
  isOpen: boolean;
  stageState: LiveStageState;
  onClose: () => void;
}

/**
 * Modal independente exibindo apenas composição e fila de alertas Lower Third.
 */
export function AlertsControlModal({ isOpen, stageState, onClose }: AlertsControlModalProps) {
  return (
    <Modal isOpen={isOpen} onClose={onClose} size="lg" height="content" align="top" testId="alerts-control-modal">
      <ModalHeader icon={<Bell className="h-4 w-4" />} title="Alertas na Tela" onClose={onClose} />
      <ModalBody padding="lg">
        <AlertsTabPanel stageState={stageState} />
      </ModalBody>
    </Modal>
  );
}
