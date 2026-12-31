import type { Meta, StoryObj } from '@storybook/react-vite';
import { AspectFitFrame } from './aspect-fit-frame';

const meta = {
  title: 'UI Primitives/AspectFitFrame',
  component: AspectFitFrame,
  tags: ['autodocs'],
  args: {
    ratio: '16/9',
    bezel: 'studio',
    children: (
      <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 text-sm font-semibold text-foreground-strong">
        Prévia 16:9
      </div>
    ),
  },
  argTypes: {
    ratio: { control: 'radio', options: ['16/9', '4/3', '1/1'] },
    bezel: { control: 'radio', options: ['default', 'studio'] },
  },
  decorators: [
    Story => (
      <div className="h-64 w-96 flex items-center justify-center">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof AspectFitFrame>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Studio16x9: Story = {};

export const Square1x1: Story = {
  args: {
    ratio: '1/1',
    children: (
      <div className="flex h-full w-full items-center justify-center bg-elevated text-xs font-medium text-foreground-secondary">
        1:1
      </div>
    ),
  },
};

export const Classic4x3: Story = {
  args: {
    ratio: '4/3',
    bezel: 'default',
    children: (
      <div className="flex h-full w-full items-center justify-center bg-elevated text-xs font-medium text-foreground-secondary">
        4:3
      </div>
    ),
  },
};
