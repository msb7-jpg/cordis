import type { Meta, StoryObj } from '@storybook/react-vite';
import { FolderPreviewCard } from '../FolderPreviewCard';

const meta = {
  title: 'Slices/Media/FolderPreviewCard',
  component: FolderPreviewCard,
  tags: ['autodocs'],
  decorators: [
    Story => (
      <div className="w-48 pt-2">
        <Story />
      </div>
    ),
  ],
  args: {
    name: 'Fundos Adoração',
    itemCount: 12,
    isDropTarget: false,
    previews: [
      { key: '1', kind: 'image' },
      { key: '2', kind: 'audio' },
      { key: '3', kind: 'slide' },
    ],
    onSelect: () => undefined,
    onDragOver: () => undefined,
    onDragLeave: () => undefined,
    onDrop: () => undefined,
    onContextMenu: () => undefined,
  },
} satisfies Meta<typeof FolderPreviewCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const DropTarget: Story = {
  args: {
    isDropTarget: true,
    name: 'Mover para cá',
  },
};
