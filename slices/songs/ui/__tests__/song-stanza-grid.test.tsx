/**
 * @module @slices/songs/ui/__tests__/song-stanza-grid.test
 * @description Testes unitários para SongStanzaGrid minimalista (FEAT-014).
 */

import { describe, expect, it } from 'bun:test';
import { renderToString } from 'react-dom/server';
import type { Song } from '../../contracts/song-contracts';
import { SongStanzaGrid } from '../components/SongStanzaGrid';

const mockSong: Song = {
  id: 'song-maranata',
  title: 'Maranata',
  artist: 'Ministério Avivah',
  sections: [
    {
      id: 'sec-1',
      index: 1,
      lines: ['Tu és a minha luz', 'A minha salvação'],
    },
    {
      id: 'sec-2',
      index: 2,
      lines: ['Maranata, vem, Senhor Jesus'],
    },
  ],
};

describe('SongStanzaGrid', () => {
  it('deve renderizar a capa minimalista sem rótulo Título, sem travessão duplicado, sem 00 e sem contagem de estrofes', () => {
    const html = renderToString(<SongStanzaGrid song={mockSong} />);

    expect(html).toContain('data-testid="song-cover-card"');
    expect(html).not.toContain('Título');
    expect(html).not.toContain('—');
    expect(html).toContain('Maranata');
    expect(html).toContain('Ministério Avivah');
    expect(html).not.toContain('>00<');
    expect(html).not.toContain('estrofes');
  });

  it('deve renderizar o texto das estrofes sem numeração 01 e 02', () => {
    const html = renderToString(<SongStanzaGrid song={mockSong} />);

    expect(html).toContain('Tu és a minha luz');
    expect(html).toContain('Maranata, vem, Senhor Jesus');
    expect(html).not.toContain('>01<');
    expect(html).not.toContain('>02<');
  });

  it('deve destacar a estrofe focada apenas com fundo cinza semitransparente', () => {
    const html = renderToString(<SongStanzaGrid song={mockSong} focusedIndex={1} />);

    expect(html).toContain('bg-elevated/80');
  });

  it('deve renderizar o botão minimalista de Editar com texto e título corretos', () => {
    const html = renderToString(<SongStanzaGrid song={mockSong} />);

    expect(html).toContain('Editar');
    expect(html).toContain('Editar letra, título e fundo desta música');
  });

  it('deve destacar o card da capa com borda verde sem LiveIndicator redundante quando activeSlideIndex for 0 e isLiveOnScreen for true', () => {
    const html = renderToString(<SongStanzaGrid song={mockSong} activeSlideIndex={0} isLiveOnScreen={true} />);

    expect(html).toContain('border-live/55');
    expect(html).not.toContain('data-testid="live-indicator"');
  });

  it('deve destacar o card da estrofe com borda verde sem LiveIndicator redundante quando activeSlideIndex for 1 e isLiveOnScreen for true', () => {
    const html = renderToString(<SongStanzaGrid song={mockSong} activeSlideIndex={1} isLiveOnScreen={true} />);

    expect(html).toContain('border-live/55');
    expect(html).not.toContain('data-testid="live-indicator"');
  });
});
