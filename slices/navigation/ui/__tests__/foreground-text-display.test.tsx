/**
 * @module @slices/navigation/ui/__tests__/foreground-text-display.test
 * @description Testes DOM (`happy-dom`) para renderização de texto e Capa (Slide 0) no `ForegroundTextDisplay`.
 */

import { describe, expect, it } from 'bun:test';
import type { ForegroundLayer } from '@cordis/core';
import { renderInHappyDom } from '@ui/core/testing/happy-dom-harness';
import { ForegroundTextDisplay } from '../components/projector/ForegroundTextDisplay';

describe('ForegroundTextDisplay', () => {
  it('renderiza a Capa da música centralizada com título imponente e artista quando reference for CAPA', async () => {
    const coverForeground: ForegroundLayer = {
      title: 'Bondade de Deus',
      reference: 'CAPA',
      content: ['Bondade de Deus'],
      secondaryContent: ['Isaías Saad'],
      slideIndex: 0,
      totalSlides: 5,
    };

    await renderInHappyDom(<ForegroundTextDisplay foreground={coverForeground} mode="SONG" />, ({ container }) => {
      expect(container.textContent).toContain('Bondade de Deus');
      expect(container.textContent).toContain('Isaías Saad');
      expect(container.innerHTML).toContain('text-accent-soft');
      expect(container.textContent).toContain('1 / 5');
    });
  });

  it('renderiza estrofe normal quando reference não for CAPA', async () => {
    const stanzaForeground: ForegroundLayer = {
      title: 'Bondade de Deus',
      reference: '',
      content: ['Te amo, ó Deus', 'Tua graça nunca falha'],
      slideIndex: 1,
      totalSlides: 5,
    };

    await renderInHappyDom(<ForegroundTextDisplay foreground={stanzaForeground} mode="SONG" />, ({ container }) => {
      expect(container.textContent).toContain('Te amo, ó Deus');
      expect(container.textContent).toContain('Tua graça nunca falha');
      expect(container.textContent).toContain('2 / 5');
      expect(container.innerHTML).not.toContain('transition-all');
    });
  });

  it('renderiza versículo bíblico com assinatura tipográfica limpa abaixo do texto sem pill', async () => {
    const bibleForeground: ForegroundLayer = {
      title: 'João 3:8',
      reference: 'João 3:8 · ACF',
      content: ['O vento assopra onde quer'],
      slideIndex: 0,
      totalSlides: 1,
    };

    await renderInHappyDom(<ForegroundTextDisplay foreground={bibleForeground} mode="BIBLE" />, ({ container }) => {
      expect(container.textContent).toContain('O vento assopra onde quer');
      expect(container.querySelector('[data-testid="bible-reference-caption"]')?.textContent).toContain('João 3:8');
      expect(container.textContent).toContain('ACF');
      expect(container.innerHTML).not.toContain('rounded-full');
    });
  });
});
