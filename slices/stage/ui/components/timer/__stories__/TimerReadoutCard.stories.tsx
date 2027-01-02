import type { Meta, StoryObj } from '@storybook/react-vite';
import { TimerReadoutCard } from '../TimerReadoutCard';

const meta = {
  title: 'Slices/Stage/TimerReadoutCard',
  component: TimerReadoutCard,
  tags: ['autodocs'],
  decorators: [
    Story => (
      <div className="w-80">
        <Story />
      </div>
    ),
  ],
  args: {
    timer: {
      mode: 'DURATION',
      label: 'Culto',
      durationSeconds: 1800,
      startedAt: Date.now() - 1058_000,
      endTime: Date.now() + 742_000,
      pausedRemainingSeconds: null,
      isRunning: true,
      targetTime: undefined,
      zeroFill: true,
      textBefore: 'Culto em',
      textAfter: '',
    },
    liveRemainingSeconds: 742,
    isOvertime: false,
  },
} satisfies Meta<typeof TimerReadoutCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Running: Story = {};

export const Overtime: Story = {
  args: {
    liveRemainingSeconds: -95,
    isOvertime: true,
  },
};

export const Paused: Story = {
  args: {
    timer: {
      mode: 'DURATION',
      label: 'Culto',
      durationSeconds: 1800,
      startedAt: null,
      endTime: null,
      pausedRemainingSeconds: 900,
      isRunning: false,
      targetTime: undefined,
      zeroFill: true,
      textBefore: '',
      textAfter: '',
    },
    liveRemainingSeconds: 900,
  },
};
