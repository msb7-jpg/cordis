import type { Meta, StoryObj } from '@storybook/react-vite';
import { StatefulButton } from '../stateful-button';

const meta = {
  title: 'UI Primitives/StatefulButton',
  component: StatefulButton,
  tags: ['autodocs'],
  args: {
    children: 'Salvar alterações',
    pendingLabel: 'Salvando...',
    successLabel: 'Salvo',
    errorLabel: 'Falhou',
    status: 'idle',
  },
  argTypes: {
    status: { control: 'select', options: ['idle', 'pending', 'success', 'error'] },
  },
} satisfies Meta<typeof StatefulButton>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Idle: Story = {};

export const AllStates: Story = {
  render: () => (
    <div className="flex flex-wrap items-center gap-2">
      <StatefulButton status="idle">Salvar</StatefulButton>
      <StatefulButton status="pending" pendingLabel="Salvando...">
        Salvar
      </StatefulButton>
      <StatefulButton status="success" successLabel="Salvo">
        Salvar
      </StatefulButton>
      <StatefulButton status="error" errorLabel="Erro ao salvar">
        Salvar
      </StatefulButton>
    </div>
  ),
};
