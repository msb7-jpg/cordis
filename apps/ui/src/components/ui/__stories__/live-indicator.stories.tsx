import type { Meta, StoryObj } from '@storybook/react-vite';
import { LiveIndicator } from '../live-indicator';

const meta = {
  title: 'UI Primitives/LiveIndicator',
  component: LiveIndicator,
  tags: ['autodocs'],
  args: {
    variant: 'icon',
    status: 'online',
  },
  argTypes: {
    variant: { control: 'radio', options: ['icon', 'dot'] },
    status: { control: 'select', options: ['online', 'offline', 'unconfigured'] },
  },
} satisfies Meta<typeof LiveIndicator>;

export default meta;
type Story = StoryObj<typeof meta>;

export const IconOnline: Story = {};

export const AllStates: Story = {
  render: () => (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-4">
        <LiveIndicator variant="icon" status="online" />
        <LiveIndicator variant="icon" status="offline" />
        <LiveIndicator variant="icon" status="unconfigured" />
      </div>
      <div className="flex items-center gap-4">
        <LiveIndicator variant="dot" status="online" />
        <LiveIndicator variant="dot" status="offline" />
        <LiveIndicator variant="dot" status="unconfigured" />
      </div>
    </div>
  ),
};
