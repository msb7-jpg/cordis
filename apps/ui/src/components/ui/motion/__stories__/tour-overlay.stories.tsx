import type { Meta, StoryObj } from '@storybook/react-vite';
import { useSignal } from '@preact/signals-react';
import { TourProgressDots } from '../tour-overlay';

const SAMPLE_STEPS = [
  { id: 'intro', title: 'Introdução' },
  { id: 'bible', title: 'Bíblia' },
  { id: 'songs', title: 'Músicas' },
  { id: 'media', title: 'Mídia' },
  { id: 'stage', title: 'Palco' },
];

const meta = {
  title: 'UI Motion/TourProgressDots',
  component: TourProgressDots,
  tags: ['autodocs'],
  args: {
    items: SAMPLE_STEPS,
    currentIndex: 1,
    onSelect: () => undefined,
  },
} satisfies Meta<typeof TourProgressDots>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Interactive: Story = {
  render: function InteractiveDots() {
    const idx = useSignal(1);
    return <TourProgressDots items={SAMPLE_STEPS} currentIndex={idx.value} onSelect={next => (idx.value = next)} />;
  },
};
