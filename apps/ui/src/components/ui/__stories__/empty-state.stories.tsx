import type { Meta, StoryObj } from '@storybook/react-vite';
import { FolderOpen, Plus } from '../icons';
import { Button } from '../button';
import { EmptyState } from '../empty-state';

const meta = {
  title: 'UI Primitives/EmptyState',
  component: EmptyState,
  tags: ['autodocs'],
  args: {
    title: 'Nenhuma mídia encontrada',
    description: 'Arraste vídeos, imagens ou áudios para esta pasta.',
    variant: 'plain',
    size: 'default',
  },
  argTypes: {
    variant: { control: 'select', options: ['plain', 'dashed'] },
    size: { control: 'select', options: ['sm', 'default', 'lg'] },
  },
} satisfies Meta<typeof EmptyState>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Plain: Story = {
  args: {
    icon: <FolderOpen className="h-6 w-6 text-subtle-foreground" />,
  },
};

export const DashedDropzone: Story = {
  args: {
    variant: 'dashed',
    icon: <Plus className="h-5 w-5 text-muted-foreground" />,
    title: 'Clique para adicionar slides',
    description: 'Suporta .pptx, .pdf e imagens em alta resolução',
    onClick: () => undefined,
  },
};

export const WithAction: Story = {
  args: {
    icon: <FolderOpen className="h-7 w-7 text-subtle-foreground" />,
    title: 'Roteiro vazio',
    description: 'Adicione músicas, versículos ou notas ao culto de hoje.',
    action: (
      <Button size="sm" variant="secondary">
        <Plus className="h-3.5 w-3.5" />
        Adicionar item
      </Button>
    ),
  },
};
