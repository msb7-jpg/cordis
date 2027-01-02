import type { Meta, StoryObj } from '@storybook/react-vite';
import { Button } from '../button';
import { Tooltip, TooltipContent, TooltipTrigger } from '../tooltip';

const meta = {
  title: 'UI Primitives/Tooltip',
  component: Tooltip,
  tags: ['autodocs'],
} satisfies Meta<typeof Tooltip>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: () => (
    <Tooltip defaultOpen>
      <TooltipTrigger asChild>
        <Button variant="secondary" size="sm">
          Passe o mouse (F9)
        </Button>
      </TooltipTrigger>
      <TooltipContent>Alterna tela preta no telão</TooltipContent>
    </Tooltip>
  ),
};
