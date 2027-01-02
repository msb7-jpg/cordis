import type { Meta, StoryObj } from '@storybook/react-vite';
import { Badge } from '../badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../table';

const meta = {
  title: 'UI Primitives/Table',
  component: Table,
  tags: ['autodocs'],
  decorators: [
    Story => (
      <div className="w-[520px]">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof Table>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: () => (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Comando</TableHead>
          <TableHead>Atalho</TableHead>
          <TableHead>Status</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        <TableRow>
          <TableCell>Próximo slide</TableCell>
          <TableCell mono>ArrowRight</TableCell>
          <TableCell>
            <Badge variant="positive">Ativo</Badge>
          </TableCell>
        </TableRow>
        <TableRow>
          <TableCell>Tela preta (F9)</TableCell>
          <TableCell mono>F9</TableCell>
          <TableCell>
            <Badge variant="default">Global</Badge>
          </TableCell>
        </TableRow>
      </TableBody>
    </Table>
  ),
};
