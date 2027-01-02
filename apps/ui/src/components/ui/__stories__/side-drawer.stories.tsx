import type { Meta, StoryObj } from '@storybook/react-vite';
import { useSignal } from '@preact/signals-react';
import { Button } from '../button';
import { SideDrawer } from '../side-drawer';

const meta = {
  title: 'UI Primitives/SideDrawer',
  component: SideDrawer,
  tags: ['autodocs'],
  args: {
    isOpen: false,
    onClose: () => undefined,
    children: null,
  },
} satisfies Meta<typeof SideDrawer>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Interactive: Story = {
  render: function InteractiveDrawer() {
    const open = useSignal(true);
    return (
      <div className="relative h-64 w-[480px] overflow-hidden rounded-xl border border-border bg-canvas p-4">
        <Button size="sm" onClick={() => (open.value = !open.value)}>
          {open.value ? 'Fechar Drawer' : 'Abrir Drawer'}
        </Button>
        <SideDrawer isOpen={open.value} onClose={() => (open.value = false)} side="right" className="w-60 p-4">
          <p className="text-xs font-semibold text-foreground-strong">Inspetor</p>
          <p className="mt-1 text-caption text-muted-foreground">Painel lateral não-modal com animação direcional.</p>
        </SideDrawer>
      </div>
    );
  },
};
