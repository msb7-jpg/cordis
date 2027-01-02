import type { Meta, StoryObj } from '@storybook/react-vite';
import { DEFAULT_PROJECTOR_CONFIG } from '../../../../contracts/projector-contracts';
import { LiveSlideThumbCard } from '../LiveSlideThumbCard';

const meta = {
  title: 'Slices/Navigation/LiveSlideThumbCard',
  component: LiveSlideThumbCard,
  tags: ['autodocs'],
  args: {
    slide: {
      content: ['Grande É o Senhor', 'E mui digno de louvor'],
      reference: 'Verso 1',
    },
    slideIndex: 0,
    mode: 'SONG',
    title: 'Grande É o Senhor',
    label: 'Verso 1',
    isActive: true,
    isFrozen: false,
    cardWidthPx: 180,
    background: {
      type: 'color',
      source: '#0f172a',
      muted: true,
    },
    config: DEFAULT_PROJECTOR_CONFIG,
    onSelect: () => undefined,
  },
} satisfies Meta<typeof LiveSlideThumbCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Active: Story = {};

export const Inactive: Story = {
  args: {
    isActive: false,
    slideIndex: 1,
    label: 'Refrão',
    slide: {
      content: ['Na cidade do nosso Deus', 'No Seu santo monte'],
      reference: 'Refrão',
    },
  },
};

export const Frozen: Story = {
  args: {
    isFrozen: true,
    isActive: true,
  },
};
