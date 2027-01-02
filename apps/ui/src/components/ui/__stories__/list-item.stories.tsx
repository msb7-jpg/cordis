import type { Meta, StoryObj } from '@storybook/react-vite';
import { Music, Play } from '../icons';
import { Badge } from '../badge';
import { Button } from '../button';
import { ListItem } from '../list-item';

const meta = {
  title: 'UI Primitives/ListItem',
  component: ListItem,
  tags: ['autodocs'],
  decorators: [
    Story => (
      <div className="w-80 flex flex-col gap-1">
        <Story />
      </div>
    ),
  ],
  args: {
    active: false,
    children: 'Grande É o Senhor',
    leading: <Music className="h-3.5 w-3.5 text-muted-foreground" />,
    onSelect: () => undefined,
  },
} satisfies Meta<typeof ListItem>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const ActiveWithTrailing: Story = {
  args: {
    active: true,
    children: 'Santo, Santo, Santo',
    trailing: (
      <div className="flex items-center gap-1">
        <Badge variant="positive">LIVE</Badge>
        <Button size="icon-xs" variant="ghost" aria-label="Tocar">
          <Play className="h-3 w-3" />
        </Button>
      </div>
    ),
  },
};
