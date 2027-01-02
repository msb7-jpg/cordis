import type { Meta, StoryObj } from '@storybook/react-vite';
import { FrozenIndicatorIcon } from '../FrozenIndicatorIcon';

const meta = {
  title: 'Slices/Navigation/FrozenIndicatorIcon',
  component: FrozenIndicatorIcon,
  tags: ['autodocs'],
} satisfies Meta<typeof FrozenIndicatorIcon>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
