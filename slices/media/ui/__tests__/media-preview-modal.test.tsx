/**
 * @module slices/media/ui/__tests__/media-preview-modal.test
 * @description Testes de segurança de prévia (`VIDEO` inicia mutado, `AUDIO` sem autoplay) para `MediaPreviewModal`.
 */

import { describe, expect, it } from 'bun:test';
import { renderInHappyDom } from '@ui/core/testing/happy-dom-harness';
import type { MediaItem } from '../../contracts/media-contracts';
import { MediaPreviewModal } from '../components/MediaPreviewModal';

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

    await renderInHappyDom(
      <MediaPreviewModal item={videoItem} onClose={() => undefined} onApplyBackground={() => undefined} />,
      ({ container }) => {
        const video = container.querySelector('video');
        expect(video).not.toBeNull();
        expect(video?.muted).toBe(true);
      },
    );
  });

  it('renders AUDIO preview without autoplay', async () => {
    const audioItem: MediaItem = {
      ...BASE_ITEM,
      id: 'media-audio-1',
      name: 'Pad Ambiente',
      type: 'AUDIO',
      mimeType: 'audio/mpeg',
    };

    await renderInHappyDom(
      <MediaPreviewModal item={audioItem} onClose={() => undefined} onApplyBackground={() => undefined} />,
      ({ container }) => {
        const audio = container.querySelector('audio');
        expect(audio).not.toBeNull();
        expect(audio?.autoplay).toBe(false);
      },
    );
  });

  it('renders IMAGE preview inside borderless lightbox', async () => {
    const imageItem: MediaItem = {
      ...BASE_ITEM,
      id: 'media-image-1',
      name: 'Banner',
      type: 'IMAGE',
      mimeType: 'image/png',
    };

    await renderInHappyDom(
      <MediaPreviewModal item={imageItem} onClose={() => undefined} onApplyBackground={() => undefined} />,
      ({ container }) => {
        expect(container.querySelector('[data-slot="lightbox"]')).not.toBeNull();
        expect(container.querySelector('img')).not.toBeNull();
      },
    );
  });
});
