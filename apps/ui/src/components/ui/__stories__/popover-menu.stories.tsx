import type { Meta, StoryObj } from '@storybook/react-vite';
import { Button } from '../button';
import { PopoverMenu } from '../popover-menu';

const meta = {
  title: 'UI Primitives/PopoverMenu',
  component: PopoverMenu,
  tags: ['autodocs'],
  decorators: [
    Story => (
      <div className="relative h-36 w-64">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof PopoverMenu>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: () => (
    <PopoverMenu align="left" width="md">
      <Button variant="menu" size="menu">
        Duplicar item
      </Button>
      <Button variant="menu" size="menu">
        Renomear
      </Button>
      <Button variant="menu-destructive" size="menu">
        Excluir
      </Button>
    </PopoverMenu>
  ),
};
