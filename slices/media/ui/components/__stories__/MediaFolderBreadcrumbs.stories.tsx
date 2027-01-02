import type { Meta, StoryObj } from '@storybook/react-vite';
import { MediaFolderBreadcrumbs } from '../MediaFolderBreadcrumbs';

const meta = {
  title: 'Slices/Media/MediaFolderBreadcrumbs',
  component: MediaFolderBreadcrumbs,
  tags: ['autodocs'],
  args: {
    currentFolder: 'Culto Domingo/Loops 4K/Adoração',
    rootLabel: 'Mídias',
    dropTargetFolder: null,
    onSelectFolder: () => undefined,
    onDropTargetChange: () => undefined,
    onFolderDropMove: () => undefined,
  },
} satisfies Meta<typeof MediaFolderBreadcrumbs>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Nested: Story = {};

export const Root: Story = {
  args: {
    currentFolder: '',
  },
};
