import type { Meta, StoryObj } from '@storybook/react-vite';
import { SongSearchList } from '../SongSearchList';

const meta = {
  title: 'Slices/Songs/SongSearchList',
  component: SongSearchList,
  tags: ['autodocs'],
  decorators: [
    Story => (
      <div className="w-80">
        <Story />
      </div>
    ),
  ],
  args: {
    isLoading: false,
    selectedSongId: 'song-1',
    liveSongId: 'song-2',
    songs: [
      { id: 'song-1', title: 'Grande É o Senhor', artist: 'Adhemar de Campos', snippet: 'Grande é o Senhor...' },
      { id: 'song-2', title: 'Santo, Santo, Santo', artist: 'Harpa Cristã', snippet: 'Deus Onipotente...' },
      { id: 'song-3', title: 'Bondade de Deus', artist: 'Isaías Saad', snippet: 'Te amo, Deus...' },
    ],
    onSelectSong: () => undefined,
    onProjectSong: () => undefined,
  },
} satisfies Meta<typeof SongSearchList>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Loading: Story = {
  args: {
    isLoading: true,
    songs: [],
  },
};

export const Empty: Story = {
  args: {
    isLoading: false,
    songs: [],
  },
};
