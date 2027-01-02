import type { Meta, StoryObj } from '@storybook/react-vite';
import { Slider } from '../slider';

const meta = {
  title: 'UI Primitives/Slider',
  component: Slider,
  tags: ['autodocs'],
  decorators: [
    Story => (
      <div className="w-64">
        <Story />
      </div>
    ),
  ],
  args: {
    defaultValue: [65],
    min: 0,
    max: 100,
    size: 'default',
    disabled: false,
  },
  argTypes: {
    size: { control: 'radio', options: ['sm', 'default'] },
  },
} satisfies Meta<typeof Slider>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Small: Story = {
  args: {
    size: 'sm',
    defaultValue: [40],
  },
};

export const Range: Story = {
  args: {
    defaultValue: [20, 80],
  },
};
