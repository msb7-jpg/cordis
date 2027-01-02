import type { Meta, StoryObj } from '@storybook/react-vite';
import { Textarea } from '../textarea';

const meta = {
  title: 'UI Primitives/Textarea',
  component: Textarea,
  tags: ['autodocs'],
  decorators: [
    Story => (
      <div className="w-80">
        <Story />
      </div>
    ),
  ],
  args: {
    placeholder: 'Cole a letra ou digite a nota do culto...',
    rows: 4,
    invalid: false,
    disabled: false,
  },
} satisfies Meta<typeof Textarea>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const WithContent: Story = {
  args: {
    defaultValue: 'Santo, Santo, Santo\nDeus Onipotente\nCedo de manhã\nCantaremos Teu louvor',
  },
};

export const Invalid: Story = {
  args: {
    invalid: true,
    defaultValue: 'Texto obrigatório ausente',
  },
};
