import type { Meta, StoryObj } from '@storybook/react-vite';
import { Container, Stack, Surface } from '../surface';

const meta = {
  title: 'UI Primitives/Surface',
  component: Surface,
  tags: ['autodocs'],
} satisfies Meta<typeof Surface>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Tones: Story = {
  render: () => (
    <Container maxWidth="lg" gap="sm">
      <Stack direction="row" gap="sm" wrap>
        {(['canvas', 'base', 'elevated', 'glass-card', 'well'] as const).map(tone => (
          <Surface key={tone} tone={tone} radius="lg" padding="md" border="all" className="w-36 text-center text-xs">
            {tone}
          </Surface>
        ))}
      </Stack>
    </Container>
  ),
};
