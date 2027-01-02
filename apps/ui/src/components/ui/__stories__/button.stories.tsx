import type { Meta, StoryObj } from '@storybook/react-vite';
import { Play, Plus, Trash2 } from '../icons';
import { Button } from '../button';

const meta = {
  title: 'UI Primitives/Button',
  component: Button,
  tags: ['autodocs'],
  args: {
    children: 'Projetar slide',
    variant: 'default',
    size: 'default',
    disabled: false,
    pressed: false,
  },
  argTypes: {
    variant: {
      control: 'select',
      options: [
        'default',
        'secondary',
        'outline',
        'overlay',
        'ghost',
        'subtle',
        'accent',
        'accent-subtle',
        'destructive',
        'destructive-solid',
        'positive',
        'warning',
        'menu',
        'menu-destructive',
        'unstyled',
      ],
    },
    size: {
      control: 'select',
      options: [
        'xs',
        'sm',
        'default',
        'lg',
        'touch',
        'tile',
        'xl',
        '2xl',
        'icon-xs',
        'icon-sm',
        'icon',
        'icon-lg',
        'menu',
        'fill',
      ],
    },
  },
} satisfies Meta<typeof Button>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const AllVariants: Story = {
  render: () => (
    <div className="flex flex-wrap items-center gap-2 max-w-2xl">
      <Button variant="default">Default</Button>
      <Button variant="secondary">Secondary</Button>
      <Button variant="outline">Outline</Button>
      <Button variant="overlay">Overlay</Button>
      <Button variant="ghost">Ghost</Button>
      <Button variant="subtle">Subtle</Button>
      <Button variant="accent">Accent</Button>
      <Button variant="accent-subtle">Accent Subtle</Button>
      <Button variant="positive">Positive</Button>
      <Button variant="warning">Warning</Button>
      <Button variant="destructive">Destructive</Button>
      <Button variant="destructive-solid">Destructive Solid</Button>
    </div>
  ),
};

export const Sizes: Story = {
  render: () => (
    <div className="flex flex-wrap items-center gap-2">
      <Button size="xs">XS</Button>
      <Button size="sm">SM</Button>
      <Button size="default">Default</Button>
      <Button size="lg">LG</Button>
      <Button size="touch">Touch</Button>
      <Button size="xl">XL</Button>
      <Button size="2xl">2XL</Button>
      <Button size="tile">
        <Play className="h-4 w-4" />
        Tile
      </Button>
    </div>
  ),
};

export const IconButtons: Story = {
  render: () => (
    <div className="flex items-center gap-2">
      <Button variant="secondary" size="icon-xs" aria-label="Adicionar">
        <Plus className="h-3 w-3" />
      </Button>
      <Button variant="secondary" size="icon-sm" aria-label="Adicionar">
        <Plus className="h-3.5 w-3.5" />
      </Button>
      <Button variant="secondary" size="icon" aria-label="Reproduzir">
        <Play className="h-4 w-4" />
      </Button>
      <Button variant="destructive" size="icon-lg" aria-label="Excluir">
        <Trash2 className="h-4 w-4" />
      </Button>
    </div>
  ),
};
