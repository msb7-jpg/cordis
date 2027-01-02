/**
 * @module slices/navigation/ui/__tests__/theme-background-picker.test
 * @description Testes DOM garantindo layout padronizado sem strip de presets e miniatura real de vídeo com fallback no `ThemeBackgroundPicker`.
 */

import { describe, expect, it } from 'bun:test';
import { createRef } from 'react';
import type { MediaItem } from '@slices/media/contracts/media-contracts';
import { renderInHappyDom } from '@ui/core/testing/happy-dom-harness';
import { ThemeBackgroundPicker } from '../components/theme-studio/ThemeBackgroundPicker';

const SAMPLE_VIDEO_ITEM: MediaItem = {
  id: 'vid-bg-1',
  name: 'loop-azul.webm',
  path: 'worship-bg/loop-azul.webm',
  type: 'VIDEO',
  scope: 'WORSHIP_BG',
  sizeBytes: 1024,
  mimeType: 'video/webm',
  tags: [],
};

describe('ThemeBackgroundPicker', () => {
  it('remove strip de presets e solicita miniatura real para fundos de vídeo', async () => {
    const uploadRef = createRef<HTMLInputElement | null>();

    await renderInHappyDom(
      <ThemeBackgroundPicker
        label="Fundo Padrão"
        value={{ type: 'none', source: '', muted: true, loop: false }}
        mediaItems={[SAMPLE_VIDEO_ITEM]}
        allowNoneLabel="Padrão Escuro"
        uploadInputRef={uploadRef}
        onChange={() => undefined}
        onUploadFiles={() => undefined}
        onDeleteItem={() => undefined}
        onOpenFolder={() => undefined}
      />,
      ({ container }) => {
        expect(container.textContent).not.toContain('Presets:');
        expect(container.textContent).not.toContain('Ardósia');
        expect(container.textContent).not.toContain('Marinho');
        expect(container.textContent).toContain('Padrão Escuro');

        const img = container.querySelector('img');
        expect(img).not.toBeNull();
        expect(img?.getAttribute('src')).toContain('/api/media/thumb/vid-bg-1');
        expect(img?.getAttribute('alt')).toBe('loop-azul.webm');
      },
    );
  });
});
