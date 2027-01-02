import type { Meta, StoryObj } from '@storybook/react-vite';
import { TopBarElapsedClock } from '../TopBarElapsedClock';

const meta = {
  title: 'Slices/Navigation/TopBarElapsedClock',
  component: TopBarElapsedClock,
  tags: ['autodocs'],
  args: {
    projectedAt: Date.now() - 185_000,
    mode: 'SONG',
  },
} satisfies Meta<typeof TopBarElapsedClock>;

export default meta;
type Story = StoryObj<typeof meta>;

export const ActiveSong: Story = {};

export const Idle: Story = {
  args: {
    projectedAt: null,
    mode: 'EMPTY',
  },
};
