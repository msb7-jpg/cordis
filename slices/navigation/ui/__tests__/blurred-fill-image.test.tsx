/**
 * @module @slices/navigation/ui/__tests__/blurred-fill-image.test
 * @description Testes DOM (`happy-dom`) para preenchimento desfocado (estilo Instagram) em fotos e slides no projetor.
 */

import { describe, expect, it } from 'bun:test';
import { renderInHappyDom } from '@ui/core/testing/happy-dom-harness';
import { BackgroundVideoLoop } from '../components/projector/BackgroundVideoLoop';
import { BlurredFillImage } from '../components/projector/BlurredFillImage';
import { ForegroundTextDisplay } from '../components/projector/ForegroundTextDisplay';

describe('BlurredFillImage', () => {
  it('renderiza fundo desfocado em object-cover atrás da imagem principal em object-contain', async () => {
    await renderInHappyDom(<BlurredFillImage src="/api/media/stream/img-1" alt="Foto vertical" />, ({ container }) => {
      const backdrop = container.querySelector('[data-testid="blurred-fill-backdrop"]');
      const foreground = container.querySelector('[data-testid="blurred-fill-foreground"]');

      expect(backdrop?.getAttribute('src')).toBe('/api/media/stream/img-1');
      expect(backdrop?.getAttribute('aria-hidden')).toBe('true');
      expect(backdrop?.className).toContain('blur-2xl');
      expect(backdrop?.className).toContain('object-cover');

      expect(foreground?.getAttribute('src')).toBe('/api/media/stream/img-1');
      expect(foreground?.getAttribute('alt')).toBe('Foto vertical');
      expect(foreground?.className).toContain('object-contain');
    });
  });

  it('aplica BlurredFillImage em BackgroundVideoLoop quando isFullscreenMedia ou useBlurFill estão ativos', async () => {
    await renderInHappyDom(
      <BackgroundVideoLoop
        background={{ type: 'image', source: '/api/media/stream/photo-1', muted: true, loop: false }}
        isFullscreenMedia
      />,
      ({ container }) => {
        expect(container.querySelector('[data-testid="blurred-fill-backdrop"]')).not.toBeNull();
        expect(container.querySelector('[data-testid="blurred-fill-foreground"]')).not.toBeNull();
      },
    );
  });

  it('mantém object-cover simples em BackgroundVideoLoop para fundos atrás de letras/Bíblia', async () => {
    await renderInHappyDom(
      <BackgroundVideoLoop
        background={{ type: 'image', source: '/api/media/stream/bg-1', muted: true, loop: false }}
      />,
      ({ container }) => {
        expect(container.querySelector('[data-testid="blurred-fill-backdrop"]')).toBeNull();
        const img = container.querySelector('img');
        expect(img?.className).toContain('object-cover');
      },
    );
  });

  it('aplica BlurredFillImage em slides PPTX/PDF com imagem no ForegroundTextDisplay', async () => {
    await renderInHappyDom(
      <ForegroundTextDisplay
        foreground={{
          title: 'Apresentação 4:3',
          reference: '',
          content: ['Slide 1'],
          imageUrl: '/api/pptx/slides/deck-1/0',
          slideIndex: 0,
          totalSlides: 2,
        }}
        mode="PPTX"
      />,
      ({ container }) => {
        expect(container.querySelector('[data-testid="blurred-fill-backdrop"]')?.getAttribute('src')).toBe(
          '/api/pptx/slides/deck-1/0',
        );
        expect(container.querySelector('[data-testid="blurred-fill-foreground"]')?.getAttribute('src')).toBe(
          '/api/pptx/slides/deck-1/0',
        );
      },
    );
  });
});
