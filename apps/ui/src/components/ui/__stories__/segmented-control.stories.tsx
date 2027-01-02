import type { Meta, StoryObj } from '@storybook/react-vite';
import { useSignal } from '@preact/signals-react';
import { SegmentedControl, SegmentedControlItem } from '../segmented-control';

const meta = {
  title: 'UI Primitives/SegmentedControl',
  component: SegmentedControl,
  tags: ['autodocs'],
} satisfies Meta<typeof SegmentedControl>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Interactive: Story = {
  render: function InteractiveSegmented() {
    const activeTab = useSignal<'bible' | 'songs' | 'media'>('songs');
    return (
      <SegmentedControl>
        <SegmentedControlItem active={activeTab.value === 'bible'} onClick={() => (activeTab.value = 'bible')}>
          Bíblia
        </SegmentedControlItem>
        <SegmentedControlItem active={activeTab.value === 'songs'} onClick={() => (activeTab.value = 'songs')}>
          Músicas
        </SegmentedControlItem>
        <SegmentedControlItem active={activeTab.value === 'media'} onClick={() => (activeTab.value = 'media')}>
          Mídia
        </SegmentedControlItem>
      </SegmentedControl>
    );
  },
};
