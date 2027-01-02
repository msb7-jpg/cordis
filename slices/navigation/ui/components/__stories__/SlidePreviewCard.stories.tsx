import type { Meta, StoryObj } from '@storybook/react-vite';
import { SlidePreviewCard } from '../SlidePreviewCard';

const meta = {
  title: 'Slices/Navigation/SlidePreviewCard',
  component: SlidePreviewCard,
  tags: ['autodocs'],
  decorators: [
    Story => (
      <div className="w-60">
        <Story />
      </div>
    ),
  ],
  args: {
    slideNumber: 1,
    lines: ['Santo, Santo, Santo', 'Deus Onipotente'],
    isLive: false,
    isFocused: false,
    isFrozen: false,
    isDimmed: false,
    variant: 'compact',
    onClick: () => undefined,
  },
  argTypes: {
    variant: { control: 'radio', options: ['compact', 'detailed'] },
  },
} satisfies Meta<typeof SlidePreviewCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const LiveSlide: Story = {
  args: {
    slideNumber: 2,
    lines: ['Cedo de manhã', 'Cantaremos Teu louvor'],
    isLive: true,
  },
};

export const FrozenSlide: Story = {
  args: {
    slideNumber: 3,
    lines: ['Deus em três pessoas', 'Bendita Trindade'],
    isFrozen: true,
    isFocused: true,
  },
};

export const DetailedDimmed: Story = {
  args: {
    slideNumber: 4,
    variant: 'detailed',
    isDimmed: true,
  },
};
