import type { Meta, StoryObj } from '@storybook/react-vite';
import { useSignal } from '@preact/signals-react';
import { Button } from '../../button';
import { BlurReveal, CollapsibleRegion, PresencePanel } from '../presence-primitives';

const meta = {
  title: 'UI Motion/PresencePrimitives',
  component: PresencePanel,
  tags: ['autodocs'],
  args: {
    contentKey: 'tab-a',
    children: null,
  },
} satisfies Meta<typeof PresencePanel>;

export default meta;
type Story = StoryObj<typeof meta>;

export const TabsEnterOnly: Story = {
  render: function InteractivePresence() {
    const active = useSignal<'a' | 'b'>('a');
    return (
      <div className="flex w-72 flex-col gap-3">
        <div className="flex gap-2">
          <Button
            size="xs"
            variant={active.value === 'a' ? 'accent' : 'secondary'}
            onClick={() => (active.value = 'a')}
          >
            Aba A
          </Button>
          <Button
            size="xs"
            variant={active.value === 'b' ? 'accent' : 'secondary'}
            onClick={() => (active.value = 'b')}
          >
            Aba B
          </Button>
        </div>
        <div className="rounded-xl border border-border bg-surface p-4 text-xs text-foreground-secondary">
          <PresencePanel contentKey={active.value} mode="enter-only" direction="up" distance={6}>
            <div>{active.value === 'a' ? 'Conteúdo da Aba A' : 'Conteúdo da Aba B'}</div>
          </PresencePanel>
        </div>
      </div>
    );
  },
};

export const Collapsible: Story = {
  render: function InteractiveCollapsible() {
    const open = useSignal(true);
    return (
      <div className="flex w-72 flex-col gap-2">
        <Button size="xs" variant="secondary" onClick={() => (open.value = !open.value)}>
          {open.value ? 'Recolher' : 'Expandir'}
        </Button>
        <CollapsibleRegion isOpen={open.value}>
          <div className="rounded-xl border border-border bg-elevated p-3 text-xs text-muted-foreground">
            Seção colapsável sem jank de layout.
          </div>
        </CollapsibleRegion>
      </div>
    );
  },
};

export const BlurSwap: Story = {
  render: function InteractiveBlur() {
    const step = useSignal(1);
    return (
      <div className="flex w-72 flex-col items-start gap-2">
        <Button size="xs" variant="secondary" onClick={() => (step.value = step.value === 1 ? 2 : 1)}>
          Trocar texto
        </Button>
        <BlurReveal contentKey={step.value}>
          <span className="text-sm font-semibold text-foreground-strong">
            {step.value === 1 ? 'João 3:16' : 'Salmos 23:1'}
          </span>
        </BlurReveal>
      </div>
    );
  },
};
