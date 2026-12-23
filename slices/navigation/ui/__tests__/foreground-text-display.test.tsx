/**
 * @module @slices/navigation/ui/__tests__/foreground-text-display.test
 * @description Testes unitários para renderização de texto e Capa (Slide 0) no ForegroundTextDisplay.
 */

import { describe, expect, it } from 'bun:test';
import { renderToString } from 'react-dom/server';
import type { ForegroundLayer } from '@cordis/core';
import { ForegroundTextDisplay } from '../components/ForegroundTextDisplay';

describe('ForegroundTextDisplay', () => {
  it('deve renderizar a Capa da música centralizada com título imponente e artista quando reference for CAPA', () => {
    const coverForeground: ForegroundLayer = {
      title: 'Bondade de Deus',
      reference: 'CAPA',
      content: ['Bondade de Deus'],
      secondaryContent: ['Isaías Saad'],
      slideIndex: 0,
      totalSlides: 5,
    };

    const html = renderToString(<ForegroundTextDisplay foreground={coverForeground} mode="SONG" />);

    expect(html).toContain('Bondade de Deus');
    expect(html).toContain('Isaías Saad');
    expect(html).toContain('text-accent-soft');
    expect(html).toContain('1 / 5');
  });

  it('deve renderizar estrofe normal quando reference não for CAPA', () => {
    const stanzaForeground: ForegroundLayer = {
      title: 'Bondade de Deus',
      reference: '',
      content: ['Te amo, ó Deus', 'Tua graça nunca falha'],
      slideIndex: 1,
      totalSlides: 5,
    };

    const html = renderToString(<ForegroundTextDisplay foreground={stanzaForeground} mode="SONG" />);

    expect(html).toContain('Te amo, ó Deus');
    expect(html).toContain('Tua graça nunca falha');
    expect(html).toContain('2 / 5');
    expect(html).not.toContain('transition-all');
  });

  it('deve renderizar versículo bíblico com assinatura tipográfica limpa abaixo do texto sem pill', () => {
    const bibleForeground: ForegroundLayer = {
      title: 'João 3:8',
      reference: 'João 3:8 · ACF',
      content: ['O vento assopra onde quer'],
      slideIndex: 0,
      totalSlides: 1,
    };

    const html = renderToString(<ForegroundTextDisplay foreground={bibleForeground} mode="BIBLE" />);

    expect(html).toContain('O vento assopra onde quer');
    expect(html).toContain('bible-reference-caption');
    expect(html).toContain('João 3:8');
    expect(html).toContain('ACF');
    expect(html).not.toContain('rounded-full');
  });
});
