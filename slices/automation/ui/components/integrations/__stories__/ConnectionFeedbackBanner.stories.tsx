import type { Meta, StoryObj } from '@storybook/react-vite';
import { ConnectionFeedbackBanner } from '../ConnectionFeedbackBanner';

const meta = {
  title: 'Slices/Automation/ConnectionFeedbackBanner',
  component: ConnectionFeedbackBanner,
  tags: ['autodocs'],
  decorators: [
    Story => (
      <div className="w-96">
        <Story />
      </div>
    ),
  ],
  args: {
    feedback: {
      type: 'success',
      text: 'Conectado ao OBS Studio 30.2 (latência 4ms).',
    },
  },
} satisfies Meta<typeof ConnectionFeedbackBanner>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Success: Story = {};

export const ErrorState: Story = {
  args: {
    feedback: {
      type: 'error',
      text: 'Falha ao conectar em ws://127.0.0.1:4455.',
    },
  },
};
