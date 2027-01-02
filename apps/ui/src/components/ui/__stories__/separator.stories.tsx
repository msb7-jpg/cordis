import type { Meta, StoryObj } from '@storybook/react-vite';
import { Separator } from '../separator';

const meta = {
  title: 'UI Primitives/Separator',
  component: Separator,
  tags: ['autodocs'],
} satisfies Meta<typeof Separator>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Horizontal: Story = {
  render: () => (
    <div className="flex w-64 flex-col gap-2 text-xs text-foreground-secondary">
      <span>Projeção Principal</span>
      <Separator />
      <span>Monitor de Palco</span>
    </div>
  ),
};

export const Vertical: Story = {
  render: () => (
    <div className="flex h-6 items-center gap-3 text-xs text-foreground-secondary">
      <span>Bíblia</span>
      <Separator orientation="vertical" />
      <span>Músicas</span>
      <Separator orientation="vertical" />
      <span>Mídia</span>
    </div>
  ),
};
