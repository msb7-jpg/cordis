import type { Meta, StoryObj } from '@storybook/react-vite';
import { Input, SearchInput } from '../input';

const meta = {
  title: 'UI Primitives/Input',
  component: Input,
  tags: ['autodocs'],
  decorators: [
    Story => (
      <div className="w-80">
        <Story />
      </div>
    ),
  ],
  args: {
    placeholder: 'Digite o título da música...',
    disabled: false,
    invalid: false,
  },
} satisfies Meta<typeof Input>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Invalid: Story = {
  args: {
    defaultValue: '999999',
    invalid: true,
  },
};

export const Disabled: Story = {
  args: {
    defaultValue: 'Somente leitura',
    disabled: true,
  },
};

export const Search: Story = {
  render: () => <SearchInput placeholder="Buscar versículo, música ou mídia..." />,
};
