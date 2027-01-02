/**
 * @module slices/songs/ui/__tests__/song-search-list.test
 * @description Testes interativos de comportamento observável para `SongSearchList` usando `happy-dom` isolado.
 */

import { describe, expect, it, mock } from 'bun:test';
import { renderInHappyDom } from '@ui/core/testing/happy-dom-harness';
import type { SongSearchResult } from '../../contracts/song-contracts';
import { SongSearchList } from '../components/editor/SongSearchList';

const mockSongs: SongSearchResult[] = [
  {
    id: 'song-1',
    title: 'Porque Ele Vive',
    artist: 'Harpa Cristã',
    snippet: 'Deus enviou seu filho amado',
  },
  {
    id: 'song-2',
    title: 'Grandioso És Tu',
    artist: 'Harpa Cristã',
  },
];

describe('SongSearchList', () => {
  it('renderiza títulos, artistas e trechos da lista de músicas', async () => {
    await renderInHappyDom(
      <SongSearchList songs={mockSongs} isLoading={false} onSelectSong={() => undefined} />,
      ({ container }) => {
        expect(container.textContent).toContain('Porque Ele Vive');
        expect(container.textContent).toContain('Harpa Cristã');
        expect(container.textContent).toContain('Deus enviou seu filho amado');
        expect(container.textContent).toContain('Grandioso És Tu');
      },
    );
  });

  it('dispara onSelectSong no clique simples e onProjectSong no duplo clique via eventos DOM reais', async () => {
    const onSelect = mock((_songId: string) => undefined);
    const onProject = mock((_songId: string) => undefined);

    await renderInHappyDom(
      <SongSearchList songs={mockSongs} isLoading={false} onSelectSong={onSelect} onProjectSong={onProject} />,
      ({ container, click, doubleClick }) => {
        const cards = container.querySelectorAll('[role="button"]');
        expect(cards.length).toBe(2);
        const firstCard = cards[0];
        expect(firstCard?.textContent).toContain('Porque Ele Vive');

        click(firstCard!);
        expect(onSelect).toHaveBeenCalledTimes(1);
        expect(onSelect).toHaveBeenCalledWith('song-1');

        doubleClick(firstCard!);
        expect(onProject).toHaveBeenCalledTimes(1);
        expect(onProject).toHaveBeenCalledWith('song-1');
      },
    );
  });

  it('renderiza estado vazio observável quando não há resultados', async () => {
    await renderInHappyDom(
      <SongSearchList songs={[]} isLoading={false} onSelectSong={() => undefined} />,
      ({ container }) => {
        expect(container.textContent).toContain('Nenhuma música encontrada');
        expect(container.textContent).not.toContain('Porque Ele Vive');
      },
    );
  });

  it('renderiza skeleton de carregamento quando isLoading=true e lista ainda está vazia', async () => {
    await renderInHappyDom(
      <SongSearchList songs={[]} isLoading={true} onSelectSong={() => undefined} />,
      ({ container }) => {
        const skeleton = container.querySelector('[data-testid="songs-search-skeleton"]');
        expect(skeleton?.getAttribute('aria-busy')).toBe('true');
      },
    );
  });

  it('preserva resultados anteriores enquanto recarrega (sem piscar skeleton)', async () => {
    await renderInHappyDom(
      <SongSearchList songs={mockSongs} isLoading={true} onSelectSong={() => undefined} />,
      ({ container }) => {
        expect(container.textContent).toContain('Porque Ele Vive');
        expect(container.querySelector('[data-testid="songs-search-skeleton"]')).toBeNull();
      },
    );
  });
});
