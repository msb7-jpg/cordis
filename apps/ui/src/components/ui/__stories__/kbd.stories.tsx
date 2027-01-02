import type { Meta, StoryObj } from '@storybook/react-vite';
import { Kbd, KbdGroup } from '../kbd';

const meta = {
  title: 'UI Primitives/Kbd',
  component: Kbd,
  tags: ['autodocs'],
  args: {
    children: 'Space',
  },
} satisfies Meta<typeof Kbd>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const ShortcutGroups: Story = {
  render: () => (
    <div className="flex flex-col gap-3">
      <KbdGroup>
        <Kbd>Ctrl</Kbd>
        <Kbd>K</Kbd>
      </KbdGroup>
      <KbdGroup>
        <Kbd>Shift</Kbd>
        <Kbd>B</Kbd>
      </KbdGroup>
      <KbdGroup>
        <Kbd>F9</Kbd>
      </KbdGroup>
    </div>
  ),
};
