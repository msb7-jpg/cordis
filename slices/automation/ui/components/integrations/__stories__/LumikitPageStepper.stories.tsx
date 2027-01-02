import type { Meta, StoryObj } from '@storybook/react-vite';
import { useSignal } from '@preact/signals-react';
import { LumikitPageStepper } from '../LumikitPageStepper';

const meta = {
  title: 'Slices/Automation/LumikitPageStepper',
  component: LumikitPageStepper,
  tags: ['autodocs'],
  args: {
    page: 1,
    isLoading: false,
    onChangePage: () => undefined,
    onReload: () => undefined,
  },
} satisfies Meta<typeof LumikitPageStepper>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Interactive: Story = {
  render: function InteractiveStepper() {
    const page = useSignal(1);
    return (
      <div className="w-64">
        <LumikitPageStepper
          page={page.value}
          isLoading={false}
          onChangePage={next => (page.value = next)}
          onReload={() => undefined}
        />
      </div>
    );
  },
};

export const Loading: Story = {
  args: {
    isLoading: true,
    page: 2,
  },
};
