import type { Meta, StoryObj } from '@storybook/react-vite';
import { Badge } from '../badge';

const meta = {
  title: 'UI Primitives/Badge',
  component: Badge,
  tags: ['autodocs'],
  args: {
    children: 'AO VIVO',
    variant: 'positive',
    size: 'xs',
  },
  argTypes: {
    variant: {
      control: 'select',
      options: ['default', 'secondary', 'outline', 'accent', 'positive', 'warning', 'destructive', 'info'],
    },
    size: {
      control: 'select',
      options: ['xs', 'sm', 'pill'],
    },
  },
} satisfies Meta<typeof Badge>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const AllVariants: Story = {
  render: () => (
    <div className="flex flex-wrap items-center gap-2">
      <Badge variant="default">Default</Badge>
      <Badge variant="secondary">Secondary</Badge>
      <Badge variant="outline">Outline</Badge>
      <Badge variant="accent">NVI</Badge>
      <Badge variant="positive">AO VIVO</Badge>
      <Badge variant="warning">AGUARDANDO</Badge>
      <Badge variant="destructive">ERRO</Badge>
      <Badge variant="info">MIDI</Badge>
    </div>
  ),
};

export const Sizes: Story = {
  render: () => (
    <div className="flex items-center gap-2">
      <Badge size="xs" variant="accent">
        XS 16:9
      </Badge>
      <Badge size="sm" variant="accent">
        SM 16:9
      </Badge>
      <Badge size="pill" variant="positive">
        PILL ONLINE
      </Badge>
    </div>
  ),
};
