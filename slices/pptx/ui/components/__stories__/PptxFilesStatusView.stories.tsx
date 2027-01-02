import type { Meta, StoryObj } from '@storybook/react-vite';
import { PptxFilesStatusView } from '../PptxFilesStatusView';

const meta = {
  title: 'Slices/PPTX/PptxFilesStatusView',
  component: PptxFilesStatusView,
  tags: ['autodocs'],
  decorators: [
    Story => (
      <div className="w-[420px]">
        <Story />
      </div>
    ),
  ],
  args: {
    mode: 'loading',
    onRetry: () => undefined,
    onImportClick: () => undefined,
  },
  argTypes: {
    mode: { control: 'radio', options: ['loading', 'error', 'empty'] },
  },
} satisfies Meta<typeof PptxFilesStatusView>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Loading: Story = {};

export const ErrorState: Story = {
  args: { mode: 'error' },
};

export const Empty: Story = {
  args: { mode: 'empty' },
};
