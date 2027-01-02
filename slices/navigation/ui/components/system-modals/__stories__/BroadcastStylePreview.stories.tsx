import type { Meta, StoryObj } from '@storybook/react-vite';
import { DEFAULT_BROADCAST_SETTINGS } from '../../../../contracts/broadcast-contracts';
import { BroadcastStylePreview } from '../BroadcastStylePreview';

const meta = {
  title: 'Slices/Navigation/BroadcastStylePreview',
  component: BroadcastStylePreview,
  tags: ['autodocs'],
  decorators: [
    Story => (
      <div className="w-[540px]">
        <Story />
      </div>
    ),
  ],
  args: {
    settings: DEFAULT_BROADCAST_SETTINGS,
  },
} satisfies Meta<typeof BroadcastStylePreview>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const LeftAlignedBold: Story = {
  args: {
    settings: {
      ...DEFAULT_BROADCAST_SETTINGS,
      textAlignment: 'left',
      fontWeight: 'bold',
    },
  },
};
