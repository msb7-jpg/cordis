import type { Meta, StoryObj } from '@storybook/react-vite';
import { MediaGridStatusView } from '../MediaGridStatusView';

const meta = {
  title: 'Slices/Media/MediaGridStatusView',
  component: MediaGridStatusView,
  tags: ['autodocs'],
  decorators: [
    Story => (
      <div className="w-[460px]">
        <Story />
      </div>
    ),
  ],
  args: {
    mode: 'loading',
    selectedType: 'IMAGE',
    onRetry: () => undefined,
    onImportClick: () => undefined,
  },
  argTypes: {
    mode: { control: 'radio', options: ['loading', 'error', 'empty'] },
    selectedType: { control: 'select', options: ['ALL', 'IMAGE', 'VIDEO', 'AUDIO'] },
  },
} satisfies Meta<typeof MediaGridStatusView>;

export default meta;
type Story = StoryObj<typeof meta>;

export const LoadingImages: Story = {};

export const LoadingAudio: Story = {
  args: { mode: 'loading', selectedType: 'AUDIO' },
};

export const ErrorState: Story = {
  args: { mode: 'error' },
};

export const EmptyState: Story = {
  args: { mode: 'empty', selectedType: 'VIDEO' },
};
