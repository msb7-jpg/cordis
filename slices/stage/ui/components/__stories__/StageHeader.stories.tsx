import type { Meta, StoryObj } from '@storybook/react-vite';
import { StageHeader } from '../StageHeader';

const meta = {
  title: 'Slices/Stage/StageHeader',
  component: StageHeader,
  tags: ['autodocs'],
  decorators: [
    Story => (
      <div className="w-[720px]">
        <Story />
      </div>
    ),
  ],
  args: {
    title: 'Grande É o Senhor',
    reference: 'Salmos 48:1',
    blackout: false,
    clearText: false,
    freeze: false,
    isPresenting: true,
    elapsedSeconds: 245,
    clockText: '19:42',
  },
} satisfies Meta<typeof StageHeader>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Presenting: Story = {};

export const BlackoutAndFreeze: Story = {
  args: {
    blackout: true,
    freeze: true,
  },
};
