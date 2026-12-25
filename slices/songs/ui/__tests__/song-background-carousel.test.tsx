/**
 * @module slices/songs/ui/__tests__/song-background-carousel.test
 * @description Testes interativos (`happy-dom`) para o carrossel visual de fundos e limpeza no editor de músicas.
 */

import { describe, expect, it, mock } from 'bun:test';
import type { MediaItem } from '@slices/media/contracts/media-contracts';
import { renderInHappyDom } from '@ui/core/testing/happy-dom-harness';
import { SongBackgroundCarousel } from '../components/SongBackgroundCarousel';
import { buildEditorSongPayload } from '../utils/song-importer-helpers';

const sampleMediaItems: MediaItem[] = [
  {
    id: 'bg-worship-1',
    name: 'Céu Azul Loop',
    path: '/assets/media/backgrounds/worship/ceu.mp4',
    type: 'VIDEO',
    scope: 'WORSHIP_BG',
    sizeBytes: 1024,
    mimeType: 'video/mp4',
    tags: [],
  },
  {
    id: 'bg-worship-2',
    name: 'Montanhas',
    path: '/assets/media/backgrounds/worship/montanhas.jpg',
    type: 'IMAGE',
    scope: 'WORSHIP_BG',
    sizeBytes: 512,
    mimeType: 'image/jpeg',
    tags: [],
  },
];

describe('SongBackgroundCarousel', () => {
  it('seleciona mídia e limpa para Nenhum ao clicar nos cartões do carrossel', async () => {
    const onSelectBgId = mock((_bgId: string) => undefined);

    await renderInHappyDom(
      <SongBackgroundCarousel mediaItems={sampleMediaItems} selectedBgId="bg-worship-1" onSelectBgId={onSelectBgId} />,
      ({ container, click }) => {
        expect(container.querySelector('[data-testid="song-bg-carousel"]')).not.toBeNull();
        expect(container.querySelector('[aria-selected="true"]')?.textContent).toContain('Céu Azul Loop');

        const options = Array.from(container.querySelectorAll('[role="option"]'));
        const mountainsOption = options.find(option => option.textContent?.includes('Montanhas'));
        const noneOption = options.find(option => option.textContent?.includes('Nenhum'));
        expect(mountainsOption?.textContent).toContain('Montanhas');
        expect(noneOption?.textContent).toContain('Nenhum');

        click(mountainsOption!);
        expect(onSelectBgId).toHaveBeenCalledWith('bg-worship-2');

        click(noneOption!);
        expect(onSelectBgId).toHaveBeenCalledWith('');
      },
    );
  });

  it('limpa defaultBackground ao salvar edição com chosenBg null', () => {
    const payload = buildEditorSongPayload({
      title: 'Bondade de Deus',
      artist: 'Isaías Saad',
      slides: [['Te amo, ó Deus']],
      chosenBg: null,
      songToEdit: {
        id: 'song-1',
        title: 'Bondade de Deus',
        sections: [{ id: 'sec-1', index: 1, lines: ['Te amo, ó Deus'] }],
        defaultBackground: {
          type: 'video',
          source: '/api/media/stream/bg-worship-1',
          loop: true,
          muted: true,
        },
      },
    });

    expect(payload.defaultBackground).toBeUndefined();
  });
});
