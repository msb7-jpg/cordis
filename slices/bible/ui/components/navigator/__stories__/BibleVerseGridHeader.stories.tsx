import type { Meta, StoryObj } from '@storybook/react-vite';
import { BibleVerseGridHeader } from '../BibleVerseGridHeader';

const meta = {
  title: 'Slices/Bible/BibleVerseGridHeader',
  component: BibleVerseGridHeader,
  tags: ['autodocs'],
  decorators: [
    Story => (
      <div className="w-[520px] rounded-xl border border-border bg-surface p-3">
        <Story />
      </div>
    ),
  ],
  args: {
    reference: 'Salmos 23',
    versionBadge: 'NVI',
    targetRef: 'Salmos 23:1-3',
    hasSelectedRange: true,
    version: 'nvi',
    dualVersion: null,
    nextDualVersion: 'arc',
    isDualButtonDisabled: false,
    onAddToLiturgy: () => undefined,
    onChangeDualVersion: () => undefined,
  },
} satisfies Meta<typeof BibleVerseGridHeader>;

export default meta;
type Story = StoryObj<typeof meta>;

export const SingleVersion: Story = {};

export const DualVersionActive: Story = {
  args: {
    dualVersion: 'arc',
  },
};
