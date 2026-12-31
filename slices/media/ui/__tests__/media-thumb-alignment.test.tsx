/**
 * @module slices/media/ui/__tests__/media-thumb-alignment.test
 * @description Testes de alinhamento entre `MediaThumbCard` e `FolderCard` e espaçamento de extensão.
 */

import { describe, expect, it } from 'bun:test';
import { MediaThumbCard } from '@ui/components/ui/media-thumb-card';
import { renderInHappyDom } from '@ui/core/testing/happy-dom-harness';

describe('MediaThumbCard alignment and spacing', () => {
  it('remove gap entre nome e extensão quando meta inicia com ponto', async () => {
    await renderInHappyDom(<MediaThumbCard preview={<div />} title="culto-domingo" meta=".webm" />, ({ container }) => {
      const footerRow = container.querySelector('.items-baseline');
      expect(footerRow).not.toBeNull();
      expect(footerRow?.className).not.toContain('gap-1');
    });
  });

  it('mantém gap-1 quando meta não é extensão de arquivo', async () => {
    await renderInHappyDom(<MediaThumbCard preview={<div />} title="Chama" meta="glsl" />, ({ container }) => {
      const footerRow = container.querySelector('.items-baseline');
      expect(footerRow).not.toBeNull();
      expect(footerRow?.className).toContain('gap-1');
    });
  });
});
