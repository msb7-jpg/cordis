import type { Meta, StoryObj } from '@storybook/react-vite';
import { Field, Label } from '../label';
import { Input } from '../input';

const meta = {
  title: 'UI Primitives/Label & Field',
  component: Field,
  tags: ['autodocs'],
  decorators: [
    Story => (
      <div className="w-80">
        <Story />
      </div>
    ),
  ],
  args: {
    label: 'Nome da cena',
    hint: 'Exibido no painel de automações.',
    children: <Input placeholder="Entrada de Louvor" />,
  },
} satisfies Meta<typeof Field>;

export default meta;
type Story = StoryObj<typeof meta>;

export const DefaultField: Story = {};

export const WithError: Story = {
  args: {
    label: 'Porta HTTP',
    error: 'Use uma porta entre 1024 e 65535.',
    children: <Input defaultValue="80" invalid />,
  },
};

export const LabelTones: Story = {
  render: () => (
    <div className="flex flex-col gap-2">
      <Label tone="default">Default Label</Label>
      <Label tone="muted">Muted Label</Label>
      <Label tone="subtle">Subtle Label</Label>
      <Label tone="muted" size="caption" uppercase>
        Uppercase Section Label
      </Label>
    </div>
  ),
};
