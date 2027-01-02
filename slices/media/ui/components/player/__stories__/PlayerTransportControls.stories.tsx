import type { Meta, StoryObj } from '@storybook/react-vite';
import { PlayerTransportControls } from '../PlayerTransportControls';

const noop = () => undefined;

const meta = {
  title: 'Slices/Media/PlayerTransportControls',
  component: PlayerTransportControls,
  tags: ['autodocs'],
  decorators: [
    Story => (
      <div className="w-[520px] rounded-xl border border-border bg-surface p-3">
        <Story />
      </div>
    ),
  ],
  args: {
    state: {
      isPlaying: true,
      isVideoMode: false,
      hasTrack: true,
      hasQueue: true,
      videoLoop: false,
      repeatMode: 'all',
      shuffle: false,
      volume: 0.72,
      isMuted: false,
    },
    actions: {
      onToggleVideoLoop: noop,
      onCycleRepeat: noop,
      onToggleShuffle: noop,
      onPrevTrack: noop,
      onNextTrack: noop,
      onTogglePlay: noop,
      onStop: noop,
      onToggleMute: noop,
      onVolumeChange: noop,
    },
  },
} satisfies Meta<typeof PlayerTransportControls>;

export default meta;
type Story = StoryObj<typeof meta>;

export const AudioPlaying: Story = {};

export const VideoLoopMode: Story = {
  args: {
    state: {
      isPlaying: true,
      isVideoMode: true,
      hasTrack: true,
      hasQueue: false,
      videoLoop: true,
      repeatMode: 'off',
      shuffle: false,
      volume: 0.5,
      isMuted: true,
    },
  },
};
