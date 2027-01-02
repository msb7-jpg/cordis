import type { Meta, StoryObj } from '@storybook/react-vite';
import { AutomationNodeExecBadge } from '../AutomationNodeExecBadge';

const meta = {
  title: 'Slices/Automation/AutomationNodeExecBadge',
  component: AutomationNodeExecBadge,
  tags: ['autodocs'],
  args: {
    execState: {
      status: 'running',
    },
  },
} satisfies Meta<typeof AutomationNodeExecBadge>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Running: Story = {};

export const Succeeded: Story = {
  args: {
    execState: {
      status: 'success',
      summary: 'Cena OBS alterada',
      durationMs: 120,
    },
  },
};

export const Failed: Story = {
  args: {
    execState: {
      status: 'error',
      summary: 'OBS WebSocket offline',
      durationMs: 80,
    },
  },
};
