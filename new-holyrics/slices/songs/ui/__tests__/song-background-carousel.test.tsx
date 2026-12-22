/**
 * @module slices/songs/ui/__tests__/song-background-carousel.test
 * @description Testes unitários para o carrossel visual de fundos e limpeza de fundo no editor de músicas.
 */

import { describe, expect, it } from 'bun:test';
import { renderToString } from 'react-dom/server';
import type { MediaItem } from '@slices/media/contracts/media-contracts';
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
  it('renderiza opção Nenhum e cartões de mídia com destaque no item selecionado', () => {
    const html = renderToString(
      <SongBackgroundCarousel mediaItems={sampleMediaItems} selectedBgId="bg-worship-1" onSelectBgId={() => {}} />,
    );

    expect(html).toContain('song-bg-carousel');
    expect(html).toContain('Nenhum');
    expect(html).toContain('Céu Azul Loop');
    expect(html).toContain('Montanhas');
    expect(html).toContain('aria-selected="true"');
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
