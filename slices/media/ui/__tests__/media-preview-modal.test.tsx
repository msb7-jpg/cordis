/**
 * @module slices/media/ui/__tests__/media-preview-modal.test
 * @description Testes de segurança de prévia (`VIDEO` inicia mutado, `AUDIO` sem autoplay) para `MediaPreviewModal`.
 */

import { describe, expect, it } from 'bun:test';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderInHappyDom } from '@ui/core/testing/happy-dom-harness';
import type { MediaItem } from '../../contracts/media-contracts';
import { MediaPreviewModal } from '../components/preview/MediaPreviewModal';

function renderPreview(item: MediaItem, onAssert: Parameters<typeof renderInHappyDom>[1]) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return renderInHappyDom(
    <QueryClientProvider client={client}>
      <MediaPreviewModal item={item} onClose={() => undefined} onApplyBackground={() => undefined} />
    </QueryClientProvider>,
    onAssert,
  );
}

const BASE_ITEM: Omit<MediaItem, 'id' | 'name' | 'type' | 'mimeType'> = {
  path: '/tmp/sample',
  folder: '',
  scope: 'MEDIA',
  sizeBytes: 100,
  tags: [],
};

describe('MediaPreviewModal preview safety', () => {
  it('renders VIDEO preview muted by default', async () => {
    const videoItem: MediaItem = {
      ...BASE_ITEM,
      id: 'media-video-1',
      name: 'Loop Culto',
      type: 'VIDEO',
      mimeType: 'video/mp4',
    };

    await renderPreview(videoItem, ({ container }) => {
      const video = container.querySelector('video');
      expect(video).not.toBeNull();
      expect(video?.muted).toBe(true);
    });
  });

  it('renders AUDIO preview without autoplay', async () => {
    const audioItem: MediaItem = {
      ...BASE_ITEM,
      id: 'media-audio-1',
      name: 'Pad Ambiente',
      type: 'AUDIO',
      mimeType: 'audio/mpeg',
    };

    await renderPreview(audioItem, ({ container }) => {
      const audio = container.querySelector('audio');
      expect(audio).not.toBeNull();
      expect(audio?.autoplay).toBe(false);
    });
  });

  it('renders IMAGE preview inside borderless lightbox', async () => {
    const imageItem: MediaItem = {
      ...BASE_ITEM,
      id: 'media-image-1',
      name: 'Banner',
      type: 'IMAGE',
      mimeType: 'image/png',
    };

    await renderPreview(imageItem, ({ container }) => {
      expect(container.querySelector('[data-slot="lightbox"]')).not.toBeNull();
      expect(container.querySelector('img')).not.toBeNull();
    });
  });
});
