import type { Meta, StoryObj } from '@storybook/react-vite';
import { useSignal } from '@preact/signals-react';
import { Button } from '../button';
import { SlideTransitionStage, type SlideTransitionPreset } from './slide-transition-stage';

const PRESETS: readonly SlideTransitionPreset[] = ['none', 'fade', 'slide', 'zoom', 'blur', 'curtain', 'iris', 'cube'];

const meta = {
  title: 'UI Motion/SlideTransitionStage',
  component: SlideTransitionStage,
  tags: ['autodocs'],
  args: {
    contentKey: 'slide-1',
    preset: 'fade',
    durationMs: 320,
    children: null,
  },
  argTypes: {
    preset: { control: 'select', options: [...PRESETS] },
    durationMs: { control: { type: 'range', min: 80, max: 1000, step: 40 } },
  },
} satisfies Meta<typeof SlideTransitionStage>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Interactive: Story = {
  render: function InteractiveStage(args) {
    const index = useSignal(0);
    const slides = [
      { title: 'Santo, Santo, Santo', bg: 'from-slate-900 via-indigo-950 to-slate-900' },
      { title: 'Deus Onipotente', bg: 'from-zinc-900 via-amber-950 to-zinc-900' },
      { title: 'Cedo de manhã', bg: 'from-slate-950 via-emerald-950 to-slate-950' },
    ];
    const current = slides[index.value % slides.length] ?? slides[0]!;
    return (
      <div className="flex w-96 flex-col gap-3">
        <div className="h-48 overflow-hidden rounded-xl border border-border">
          <SlideTransitionStage
            contentKey={`slide-${index.value}`}
            preset={args.preset}
            durationMs={args.durationMs}
            direction={1}
            className="h-full w-full"
          >
            <div
              className={`flex h-full w-full items-center justify-center bg-gradient-to-br ${current.bg} p-6 text-center text-lg font-semibold text-foreground-strong`}
            >
              {current.title}
            </div>
          </SlideTransitionStage>
        </div>
        <div className="flex justify-between">
          <Button
            size="xs"
            variant="secondary"
            onClick={() => (index.value = (index.value + slides.length - 1) % slides.length)}
          >
            Anterior
          </Button>
          <span className="text-caption text-muted-foreground">Preset: {args.preset}</span>
          <Button size="xs" variant="secondary" onClick={() => (index.value = (index.value + 1) % slides.length)}>
            Próximo
          </Button>
        </div>
      </div>
    );
  },
};
