import type { Meta, StoryObj } from '@storybook/react-vite';
import { Activity, Film, Image, Snowflake } from '../icons';
import { MediaThumbCard } from '../media-thumb-card';

const meta = {
  title: 'UI Primitives/MediaThumbCard',
  component: MediaThumbCard,
  tags: ['autodocs'],
  decorators: [
    Story => (
      <div className="w-48">
        <Story />
      </div>
    ),
  ],
  args: {
    title: 'Aurora Boreal',
    meta: '.mp4',
    thumbHeight: 'default',
    aspectRatio: 'fixed',
    variant: 'default',
    interactive: true,
    preview: <div className="h-full w-full bg-gradient-to-br from-indigo-900 via-sky-800 to-emerald-700" />,
  },
  argTypes: {
    thumbHeight: { control: 'radio', options: ['default', 'compact'] },
    aspectRatio: { control: 'select', options: ['fixed', '16/9', '4/3', '1/1'] },
    variant: {
      control: 'select',
      options: ['default', 'elevated', 'recessed', 'selected', 'active', 'positive', 'warning', 'destructive', 'info'],
    },
  },
} satisfies Meta<typeof MediaThumbCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const VideoWithBadges: Story = {
  args: {
    title: 'Louvor Nocturno Loop 4K com Titulo Longo',
    meta: '.webm',
    topLeft: <Film className="h-3 w-3 text-foreground-strong" />,
    topRight: <Snowflake className="h-3 w-3 text-info-foreground" />,
    aspectRatio: '16/9',
    preview: <div className="h-full w-full bg-gradient-to-tr from-slate-950 via-violet-900 to-amber-600" />,
  },
};

export const ShaderPreset: Story = {
  args: {
    title: 'Chama Cromática',
    meta: 'glsl',
    topLeft: <Activity className="h-3 w-3 text-accent" />,
    preview: <div className="h-full w-full bg-gradient-to-r from-rose-900 via-orange-700 to-yellow-500" />,
  },
};

export const CompactImage: Story = {
  args: {
    title: 'Fundo Ceia',
    meta: '.jpg',
    thumbHeight: 'compact',
    topLeft: <Image className="h-3 w-3 text-foreground-strong" />,
    preview: <div className="h-full w-full bg-gradient-to-bl from-zinc-800 via-stone-700 to-amber-900" />,
  },
};

export const GalleryGrid: Story = {
  decorators: [
    Story => (
      <div className="w-[540px]">
        <Story />
      </div>
    ),
  ],
  render: () => (
    <div className="grid grid-cols-3 gap-2">
      <MediaThumbCard
        title="Ceia 2026"
        meta=".jpg"
        topLeft={<Image className="h-3 w-3 text-foreground-strong" />}
        preview={<div className="h-full w-full bg-gradient-to-br from-amber-950 via-amber-800 to-stone-900" />}
      />
      <MediaThumbCard
        title="Adoração"
        meta=".mp4"
        topLeft={<Film className="h-3 w-3 text-foreground-strong" />}
        topRight={<Snowflake className="h-3 w-3 text-info-foreground" />}
        preview={<div className="h-full w-full bg-gradient-to-br from-indigo-950 via-blue-800 to-cyan-700" />}
      />
      <MediaThumbCard
        title="Nebulosa"
        meta="glsl"
        topLeft={<Activity className="h-3 w-3 text-accent" />}
        preview={<div className="h-full w-full bg-gradient-to-br from-fuchsia-950 via-purple-800 to-rose-700" />}
      />
    </div>
  ),
};
