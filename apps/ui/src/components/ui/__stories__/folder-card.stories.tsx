import type { Meta, StoryObj } from '@storybook/react-vite';
import { FolderCard } from '../folder-card';

const meta = {
  title: 'UI Primitives/FolderCard',
  component: FolderCard,
  tags: ['autodocs'],
  decorators: [
    Story => (
      <div className="w-48 pt-2">
        <Story />
      </div>
    ),
  ],
  args: {
    name: 'Culto Domingo',
    count: 14,
    isDropTarget: false,
    previews: [
      { key: 'a', content: <div className="h-full w-full bg-gradient-to-br from-indigo-900 to-sky-600" /> },
      { key: 'b', content: <div className="h-full w-full bg-gradient-to-br from-amber-900 to-orange-600" /> },
      { key: 'c', content: <div className="h-full w-full bg-gradient-to-br from-emerald-900 to-teal-600" /> },
    ],
  },
} satisfies Meta<typeof FolderCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const ThreePreviews: Story = {};

export const EmptyFolder: Story = {
  args: {
    name: 'Nova Pasta',
    count: 0,
    previews: [],
  },
};

export const SinglePreview: Story = {
  args: {
    name: 'Avisos',
    count: 1,
    previews: [
      { key: 'one', content: <div className="h-full w-full bg-gradient-to-br from-violet-900 to-fuchsia-600" /> },
    ],
  },
};

export const FourPreviews: Story = {
  args: {
    name: 'Loops 4K',
    count: 28,
    previews: [
      { key: '1', content: <div className="h-full w-full bg-gradient-to-br from-rose-900 to-pink-600" /> },
      { key: '2', content: <div className="h-full w-full bg-gradient-to-br from-sky-900 to-cyan-600" /> },
      { key: '3', content: <div className="h-full w-full bg-gradient-to-br from-amber-900 to-yellow-600" /> },
      { key: '4', content: <div className="h-full w-full bg-gradient-to-br from-emerald-900 to-lime-600" /> },
    ],
  },
};

export const DropTarget: Story = {
  args: {
    name: 'Solte aqui',
    count: 6,
    isDropTarget: true,
  },
};
