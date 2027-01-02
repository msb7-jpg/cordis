import type { Meta, StoryObj } from '@storybook/react-vite';
import { Checkbox } from '../checkbox';

const meta = {
  title: 'UI Primitives/Checkbox',
  component: Checkbox,
  tags: ['autodocs'],
  args: {
    defaultChecked: true,
    disabled: false,
    'aria-label': 'Ativar recurso',
  },
} satisfies Meta<typeof Checkbox>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Checked: Story = {};

export const Unchecked: Story = {
  args: { defaultChecked: false },
};

export const Disabled: Story = {
  args: { disabled: true },
};
