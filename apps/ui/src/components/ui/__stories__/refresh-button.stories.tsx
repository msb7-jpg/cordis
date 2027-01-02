import type { Meta, StoryObj } from '@storybook/react-vite';
import { RefreshButton } from '../refresh-button';

const meta = {
  title: 'UI Primitives/RefreshButton',
  component: RefreshButton,
  tags: ['autodocs'],
  args: {
    variant: 'secondary',
    size: 'sm',
    iconVariant: 'refresh',
    isLoading: false,
    children: 'Atualizar',
  },
  argTypes: {
    iconVariant: { control: 'radio', options: ['refresh', 'reset'] },
  },
} satisfies Meta<typeof RefreshButton>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Loading: Story = {
  args: {
    isLoading: true,
    children: 'Sincronizando...',
  },
};

export const ResetIcon: Story = {
  args: {
    iconVariant: 'reset',
    children: 'Restaurar padrão',
  },
};
