import type { Meta, StoryObj } from '@storybook/react-vite';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../select';

const meta = {
  title: 'UI Primitives/Select',
  component: Select,
  tags: ['autodocs'],
} satisfies Meta<typeof Select>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: () => (
    <div className="w-56">
      <Select defaultValue="nvi">
        <SelectTrigger>
          <SelectValue placeholder="Versão bíblica" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="nvi">NVI — Nova Versão Internacional</SelectItem>
          <SelectItem value="arc">ARC — Almeida Revista e Corrigida</SelectItem>
          <SelectItem value="acf">ACF — Almeida Corrigida Fiel</SelectItem>
          <SelectItem value="ntlh">NTLH — Nova Tradução</SelectItem>
        </SelectContent>
      </Select>
    </div>
  ),
};
