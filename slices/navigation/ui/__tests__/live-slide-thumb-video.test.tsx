/**
 * @module slices/navigation/ui/__tests__/live-slide-thumb-video.test
 * @description Testes unitários garantindo miniatura de vídeo/WebM no `LiveSlideThumbCard`.
 */

import { describe, expect, it } from 'bun:test';
import { DEFAULT_PROJECTOR_CONFIG } from '../../contracts/projector-contracts';
import { renderInHappyDom } from '@ui/core/testing/happy-dom-harness';
import { LiveSlideThumbCard } from '../components/live-strip/LiveSlideThumbCard';

describe('LiveSlideThumbCard video background thumbnails', () => {
  it('renderiza img apontando para /api/media/thumb/:id para fundos de vídeo (.webm)', async () => {
    await renderInHappyDom(
      <LiveSlideThumbCard
        slide={{ content: ['Aleluia'] }}
        slideIndex={0}
        mode="SONG"
        label="1"
        isActive={false}
        cardWidthPx={160}
        background={{
          type: 'video',
          source: '/api/media/stream/vid-webm-1',
          muted: true,
          loop: true,
        }}
        config={DEFAULT_PROJECTOR_CONFIG}
        onSelect={() => undefined}
      />,
      ({ container }) => {
        const img = container.querySelector('img');
        expect(img).not.toBeNull();
        expect(img?.getAttribute('src')).toContain('/api/media/thumb/vid-webm-1');
      },
    );
  });
});
