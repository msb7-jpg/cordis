import type { Meta, StoryObj } from '@storybook/react-vite';
import { LowerThirdOverlay } from '../LowerThirdOverlay';

const meta = {
  title: 'Slices/Stage/LowerThirdOverlay',
  component: LowerThirdOverlay,
  tags: ['autodocs'],
  decorators: [
    Story => (
      <div className="relative h-48 w-[640px] overflow-hidden rounded-xl border border-border bg-projector">
        <Story />
      </div>
    ),
  ],
  args: {
    alert: {
      id: 'alert-1',
      label: 'Berçário',
      message: 'Pais do berçário: favor dirigir-se à sala infantil.',
      durationSeconds: 15,
      position: 'bottom',
      style: 'classic',
      createdAt: Date.now(),
      expiresAt: Date.now() + 15_000,
    },
  },
} satisfies Meta<typeof LowerThirdOverlay>;

export default meta;
type Story = StoryObj<typeof meta>;

export const ClassicBottom: Story = {};

export const UrgentTop: Story = {
  args: {
    alert: {
      id: 'alert-2',
      label: 'Aviso Urgente',
      message: 'Atenção: carro placa ABC-1234 está bloqueando a saída.',
      durationSeconds: 20,
      position: 'top',
      style: 'urgent',
      createdAt: Date.now(),
      expiresAt: Date.now() + 20_000,
    },
  },
};
