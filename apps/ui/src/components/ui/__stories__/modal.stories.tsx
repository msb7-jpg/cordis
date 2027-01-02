import type { Meta, StoryObj } from '@storybook/react-vite';
import { useSignal } from '@preact/signals-react';
import { Button } from '../button';
import { Modal, ModalBody, ModalFooter, ModalHeader } from '../modal';

const meta = {
  title: 'UI Primitives/Modal',
  component: Modal,
  tags: ['autodocs'],
  args: {
    isOpen: false,
    onClose: () => undefined,
    children: null,
  },
} satisfies Meta<typeof Modal>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Interactive: Story = {
  render: function InteractiveModal() {
    const open = useSignal(false);
    return (
      <>
        <Button onClick={() => (open.value = true)}>Abrir Modal</Button>
        <Modal isOpen={open.value} onClose={() => (open.value = false)} size="md">
          <ModalHeader title="Configuração de Saída" onClose={() => (open.value = false)} />
          <ModalBody>
            <p className="text-xs text-muted-foreground">
              Este diálogo utiliza o sistema de movimento encapsulado do Cordis com fechamento por Escape e clique
              externo.
            </p>
          </ModalBody>
          <ModalFooter>
            <Button variant="ghost" size="sm" onClick={() => (open.value = false)}>
              Cancelar
            </Button>
            <Button size="sm" onClick={() => (open.value = false)}>
              Confirmar
            </Button>
          </ModalFooter>
        </Modal>
      </>
    );
  },
};
