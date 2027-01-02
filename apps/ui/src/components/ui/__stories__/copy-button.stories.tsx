import type { Meta, StoryObj } from '@storybook/react-vite';
import { CopyButton } from '../copy-button';

const meta = {
  title: 'UI Primitives/CopyButton',
  component: CopyButton,
  tags: ['autodocs'],
  args: {
    value: 'http://192.168.1.42:4040/remote',
    label: 'Copiar URL',
    copiedLabel: 'Copiado',
    iconOnly: false,
  },
} satisfies Meta<typeof CopyButton>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const IconOnly: Story = {
  args: {
    iconOnly: true,
    'aria-label': 'Copiar endereço',
  },
};
