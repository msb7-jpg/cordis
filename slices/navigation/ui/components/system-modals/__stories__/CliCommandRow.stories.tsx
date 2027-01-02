import type { Meta, StoryObj } from '@storybook/react-vite';
import { CliCommandRow } from '../CliCommandRow';

const meta = {
  title: 'Slices/Navigation/CliCommandRow',
  component: CliCommandRow,
  tags: ['autodocs'],
  decorators: [
    Story => (
      <div className="w-[540px] rounded-xl border border-border bg-surface px-4">
        <Story />
      </div>
    ),
  ],
  args: {
    isCliEnabled: true,
    group: {
      id: 'stage',
      title: 'Controle de Projeção',
      description: 'Avance, volte ou oculte o slide atual no telão principal.',
      commands: 'cordis-cli next\ncordis-cli prev\ncordis-cli blackout',
      agentPrompt: 'Use cordis-cli next para avançar o slide.',
    },
  },
} satisfies Meta<typeof CliCommandRow>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Enabled: Story = {};

export const Disabled: Story = {
  args: {
    isCliEnabled: false,
  },
};
