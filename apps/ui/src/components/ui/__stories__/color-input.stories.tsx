import type { Meta, StoryObj } from '@storybook/react-vite';
import { ColorInput } from '../color-input';

const meta = {
  title: 'UI Primitives/ColorInput',
  component: ColorInput,
  tags: ['autodocs'],
  args: {
    defaultValue: '#3b82f6',
    'aria-label': 'Cor de destaque',
  },
} satisfies Meta<typeof ColorInput>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const PaletteSamples: Story = {
  render: () => (
    <div className="flex items-center gap-3">
      <ColorInput defaultValue="#10b981" aria-label="Verde live" />
      <ColorInput defaultValue="#3b82f6" aria-label="Azul accent" />
      <ColorInput defaultValue="#f59e0b" aria-label="Âmbar warning" />
      <ColorInput defaultValue="#ef4444" aria-label="Vermelho destructive" />
    </div>
  ),
};
