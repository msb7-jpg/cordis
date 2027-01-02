import type { Meta, StoryObj } from '@storybook/react-vite';
import { BibleShortcutHint } from '../BibleShortcutHint';

const meta = {
  title: 'Slices/Bible/BibleShortcutHint',
  component: BibleShortcutHint,
  tags: ['autodocs'],
  args: {
    shortcut: 'Enter',
    label: 'Projetar versículo',
  },
} satisfies Meta<typeof BibleShortcutHint>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Row: Story = {
  render: () => (
    <div className="flex items-center gap-4 text-xs text-muted-foreground">
      <BibleShortcutHint shortcut="↑↓" label="Navegar" />
      <BibleShortcutHint shortcut="Enter" label="Projetar" />
      <BibleShortcutHint shortcut="Shift+A" label="Roteiro" />
    </div>
  ),
};
