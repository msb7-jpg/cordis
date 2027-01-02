import type { Meta, StoryObj } from '@storybook/react-vite';
import { Card } from '../card';
import { LibraryGrid } from '../library-grid';

const meta: Meta<typeof LibraryGrid> = {
  title: 'UI/LibraryGrid',
  component: LibraryGrid,
};

export default meta;
type Story = StoryObj<typeof LibraryGrid>;

export const Default: Story = {
  render: () => (
    <div className="w-64">
      <LibraryGrid>
        <Card className="flex h-20 items-center justify-center text-xs">Item 1</Card>
        <Card className="flex h-20 items-center justify-center text-xs">Item 2</Card>
        <Card className="flex h-20 items-center justify-center text-xs">Item 3</Card>
        <Card className="flex h-20 items-center justify-center text-xs">Item 4</Card>
      </LibraryGrid>
    </div>
  ),
};
