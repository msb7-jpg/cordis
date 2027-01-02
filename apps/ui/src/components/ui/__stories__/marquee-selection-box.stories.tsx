import type { Meta, StoryObj } from '@storybook/react-vite';
import { MarqueeSelectionBox } from '../marquee-selection-box';

const meta = {
  title: 'UI Primitives/MarqueeSelectionBox',
  component: MarqueeSelectionBox,
  tags: ['autodocs'],
  args: {
    rect: { left: 24, top: 20, width: 180, height: 96 },
  },
  decorators: [
    Story => (
      <div className="relative h-40 w-80 overflow-hidden rounded-xl border border-border bg-canvas">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof MarqueeSelectionBox>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
