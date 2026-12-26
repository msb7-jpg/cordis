/**
 * @module @slices/songs/ui/__tests__/song-stanza-grid.test
 * @description Testes interativos (`happy-dom`) para `SongStanzaGrid` minimalista (FEAT-014).
 */

import { describe, expect, it, mock } from 'bun:test';
import { renderInHappyDom } from '@ui/core/testing/happy-dom-harness';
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
  it('renderiza o cabeçalho em 2 linhas sem rótulo Título, sem travessão, sem 00 e sem contagem de estrofes', async () => {
    await renderInHappyDom(<SongStanzaGrid song={mockSong} />, ({ container }) => {
      expect(container.querySelector('[data-testid="song-cover-card"]')).not.toBeNull();
      expect(container.textContent).not.toContain('Título');
      expect(container.textContent).not.toContain('—');
      expect(container.textContent).toContain('Maranata');
      expect(container.textContent).toContain('Ministério Avivah');
      expect(container.innerHTML).not.toContain('>00<');
      expect(container.textContent).not.toContain('estrofes');
    });
  });

  it('renderiza o texto das estrofes sem numeração 01 e 02', async () => {
    await renderInHappyDom(<SongStanzaGrid song={mockSong} />, ({ container }) => {
      expect(container.textContent).toContain('Tu és a minha luz');
      expect(container.textContent).toContain('Maranata, vem, Senhor Jesus');
      expect(container.innerHTML).not.toContain('>01<');
      expect(container.innerHTML).not.toContain('>02<');
    });
  });

  it('destaca a estrofe focada e o card ao vivo sem LiveIndicator redundante', async () => {
    await renderInHappyDom(<SongStanzaGrid song={mockSong} focusedIndex={1} />, ({ container }) => {
      expect(container.innerHTML).toContain('bg-elevated/80');
    });

    await renderInHappyDom(
      <SongStanzaGrid song={mockSong} activeSlideIndex={1} isLiveOnScreen={true} />,
      ({ container }) => {
        expect(container.innerHTML).toContain('border-live/75');
        expect(container.querySelector('[data-testid="live-indicator"]')).toBeNull();
      },
    );
  });

  it('aciona callbacks reais ao clicar no botão Editar e ao clicar/duplo-clicar na capa e estrofes', async () => {
    const onEditSong = mock(() => undefined);
    const onSelectStanza = mock((_slideIndex: number) => undefined);
    const onProjectStanza = mock((_slideIndex: number) => undefined);

    await renderInHappyDom(
      <SongStanzaGrid
        song={mockSong}
        onEditSong={onEditSong}
        onSelectStanza={onSelectStanza}
        onProjectStanza={onProjectStanza}
      />,
      ({ container, click, doubleClick }) => {
        const editButton = container.querySelector('button[title="Editar letra, título e fundo desta música"]');
        expect(editButton?.textContent).toContain('Editar');
        click(editButton!);
        expect(onEditSong).toHaveBeenCalledTimes(1);
        expect(onEditSong).toHaveBeenCalledWith(mockSong);

        const coverCard = container.querySelector('[data-testid="song-cover-card"]');
        click(coverCard!);
        expect(onSelectStanza).toHaveBeenCalledWith(0);

        doubleClick(coverCard!);
        expect(onProjectStanza).toHaveBeenCalledWith(0);

        const stanzaCards = container.querySelectorAll('[role="button"]');
        const firstStanza = stanzaCards[0];
        expect(firstStanza?.textContent).toContain('Tu és a minha luz');
        click(firstStanza!);
        expect(onSelectStanza).toHaveBeenCalledWith(1);
        doubleClick(firstStanza!);
        expect(onProjectStanza).toHaveBeenCalledWith(1);
      },
    );
  });
});
