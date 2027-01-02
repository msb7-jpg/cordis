import type { Meta, StoryObj } from '@storybook/react-vite';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '../card';
import { Button } from '../button';
import { Badge } from '../badge';

const meta = {
  title: 'UI Primitives/Card',
  component: Card,
  tags: ['autodocs'],
  decorators: [
    Story => (
      <div className="w-80">
        <Story />
      </div>
    ),
  ],
  args: {
    variant: 'default',
    padding: 'md',
    interactive: false,
  },
  argTypes: {
    variant: {
      control: 'select',
      options: [
        'default',
        'elevated',
        'recessed',
        'selected',
        'active',
        'positive',
        'warning',
        'destructive',
        'info',
        'dashed',
        'ghost',
        'muted',
        'strong',
      ],
    },
    padding: { control: 'select', options: ['none', 'xs', 'sm', 'md', 'lg'] },
  },
} satisfies Meta<typeof Card>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: args => (
    <Card {...args}>
      <CardHeader>
        <div className="flex items-center justify-between gap-2">
          <CardTitle>Projeção Principal</CardTitle>
          <Badge variant="positive">AO VIVO</Badge>
        </div>
        <CardDescription>Saída HDMI 2 · 1920×1080 · 60fps</CardDescription>
      </CardHeader>
      <CardContent>
        <p className="text-xs text-muted-foreground">Exibindo estrofe 2 de &ldquo;Grande É o Senhor&rdquo;.</p>
      </CardContent>
      <CardFooter className="flex justify-end gap-2 pt-3">
        <Button size="xs" variant="ghost">
          Ocultar
        </Button>
        <Button size="xs" variant="secondary">
          Configurar
        </Button>
      </CardFooter>
    </Card>
  ),
};

export const SemanticVariants: Story = {
  decorators: [
    Story => (
      <div className="w-[560px]">
        <Story />
      </div>
    ),
  ],
  render: () => (
    <div className="grid grid-cols-2 gap-3">
      {(['default', 'elevated', 'selected', 'positive', 'warning', 'destructive', 'info', 'dashed'] as const).map(
        variant => (
          <Card key={variant} variant={variant} padding="sm">
            <CardTitle className="capitalize">{variant}</CardTitle>
            <CardDescription>Superfície semântica Slate Pro Studio</CardDescription>
          </Card>
        ),
      )}
    </div>
  ),
};
