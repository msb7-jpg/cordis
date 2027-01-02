import type { Meta, StoryObj } from '@storybook/react-vite';
import { ScrollArea } from '../scroll-area';

const meta = {
  title: 'UI Primitives/ScrollArea',
  component: ScrollArea,
  tags: ['autodocs'],
} satisfies Meta<typeof ScrollArea>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: () => (
    <ScrollArea className="h-44 w-64 rounded-xl border border-border bg-surface p-3">
      <div className="flex flex-col gap-2">
        {Array.from({ length: 14 }, (_, idx) => (
          <div key={idx} className="rounded-md bg-elevated px-2.5 py-1.5 text-xs text-foreground-secondary">
            Versículo {idx + 1} — Salmos 23
          </div>
        ))}
      </div>
    </ScrollArea>
  ),
};
