import type { Meta, StoryObj } from '@storybook/react-vite';
import { FrostBorderOverlay } from '../FrostBorderOverlay';

const meta = {
  title: 'Slices/Navigation/FrostBorderOverlay',
  component: FrostBorderOverlay,
  tags: ['autodocs'],
  decorators: [
    Story => (
      <div className="relative h-44 w-80 overflow-hidden rounded-xl border border-border bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900">
        <div className="flex h-full w-full items-center justify-center text-sm font-medium text-foreground-strong">
          Slide Congelado
        </div>
        <Story />
      </div>
    ),
  ],
  args: {
    isFrozen: true,
  },
} satisfies Meta<typeof FrostBorderOverlay>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Frozen: Story = {};

export const Clear: Story = {
  args: {
    isFrozen: false,
  },
};
