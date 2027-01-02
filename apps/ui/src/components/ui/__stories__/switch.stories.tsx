import type { Meta, StoryObj } from '@storybook/react-vite';
import { useSignal } from '@preact/signals-react';
import { Switch } from '../switch';

const meta = {
  title: 'UI Primitives/Switch',
  component: Switch,
  tags: ['autodocs'],
  args: {
    checked: false,
    disabled: false,
  },
} satisfies Meta<typeof Switch>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Off: Story = {
  args: {
    checked: false,
    'aria-label': 'Alternar transmissão',
  },
};

export const On: Story = {
  args: {
    checked: true,
    'aria-label': 'Alternar transmissão',
  },
};

export const Interactive: Story = {
  render: function InteractiveSwitch() {
    const enabled = useSignal(true);
    return (
      <div className="flex items-center gap-3">
        <Switch checked={enabled.value} onCheckedChange={next => (enabled.value = next)} aria-label="Loop automático" />
        <span className="text-xs text-foreground-secondary">{enabled.value ? 'Ativado' : 'Desativado'}</span>
      </div>
    );
  },
};
