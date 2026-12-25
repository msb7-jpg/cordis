/**
 * @module slices/songs/ui/__tests__/song-search-list.test
 * @description Testes SSR de comportamento observável para `SongSearchList` (estados cheio, vazio e carregando).
 * Interações reais de clique/duplo clique são cobertas pelos testes E2E em `e2e/` para evitar acoplamento à árvore JSX interna.
 */

import { describe, expect, it } from 'bun:test';
import { renderToString } from 'react-dom/server';
import type { SongSearchResult } from '../../contracts/song-contracts';
import { SongSearchList } from '../components/SongSearchList';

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
  it('renderiza títulos, artistas e trechos da lista de músicas', () => {
    const html = renderToString(<SongSearchList songs={mockSongs} isLoading={false} onSelectSong={() => undefined} />);

    expect(html).toContain('Porque Ele Vive');
    expect(html).toContain('Harpa Cristã');
    expect(html).toContain('Deus enviou seu filho amado');
    expect(html).toContain('Grandioso És Tu');
  });

  it('renderiza estado vazio observável quando não há resultados', () => {
    const html = renderToString(<SongSearchList songs={[]} isLoading={false} onSelectSong={() => undefined} />);
    expect(html).not.toContain('Porque Ele Vive');
    expect(html.length).toBeGreaterThan(0);
  });

  it('renderiza skeleton de carregamento quando isLoading=true e lista ainda está vazia', () => {
    const html = renderToString(<SongSearchList songs={[]} isLoading={true} onSelectSong={() => undefined} />);
    expect(html).toContain('data-testid="songs-search-skeleton"');
    expect(html).toContain('aria-busy="true"');
  });

  it('preserva resultados anteriores enquanto recarrega (sem piscar skeleton)', () => {
    const html = renderToString(<SongSearchList songs={mockSongs} isLoading={true} onSelectSong={() => undefined} />);
    expect(html).toContain('Porque Ele Vive');
    expect(html).not.toContain('data-testid="songs-search-skeleton"');
  });
});
