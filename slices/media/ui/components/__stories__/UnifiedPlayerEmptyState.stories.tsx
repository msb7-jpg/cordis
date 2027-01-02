import type { Meta, StoryObj } from '@storybook/react-vite';
import { UnifiedPlayerEmptyState } from '../UnifiedPlayerEmptyState';

const meta = {
  title: 'Slices/Media/UnifiedPlayerEmptyState',
  component: UnifiedPlayerEmptyState,
  tags: ['autodocs'],
  decorators: [
    Story => (
      <div className="w-80">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof UnifiedPlayerEmptyState>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
