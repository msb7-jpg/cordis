/**
 * @module @slices/navigation/ui/__tests__/projector-screen-cleartext.test
 * @description Testes de paridade Holyrics (F9) para `clearText` em slides PPTX no `ProjectorScreen`.
 */

import { describe, expect, it } from 'bun:test';
import { renderToString } from 'react-dom/server';
import { INITIAL_SCREEN_STATE, type ScreenState } from '@cordis/core';
import { ProjectorScreen } from '../components/ProjectorScreen';

describe('ProjectorScreen clearText on PPTX (Holyrics F9 parity)', () => {
  it('mantém a imagem do slide PPTX visível quando clearText está ativo', () => {
    const pptxImageState: ScreenState = {
      ...INITIAL_SCREEN_STATE,
      mode: 'PPTX',
      outputControl: {
        ...INITIAL_SCREEN_STATE.outputControl,
        clearText: true,
      },
      foreground: {
        title: 'Culto Domingo',
        reference: '',
        content: ['Slide 1'],
        imageUrl: '/api/pptx/slides/deck-1/0',
        slideIndex: 0,
        totalSlides: 3,
      },
    };

    const html = renderToString(<ProjectorScreen state={pptxImageState} />);
    expect(html).toContain('/api/pptx/slides/deck-1/0');
    expect(html).not.toContain('BLACKOUT ATIVO');
  });

  it('oculta o texto e restaura o fundo em PPTX text_fallback quando clearText está ativo', () => {
    const fallbackState: ScreenState = {
      ...INITIAL_SCREEN_STATE,
      mode: 'PPTX',
      background: {
        type: 'color',
        source: '#1E293B',
        muted: true,
        loop: false,
      },
      outputControl: {
        ...INITIAL_SCREEN_STATE.outputControl,
        clearText: true,
      },
      foreground: {
        title: 'Aviso',
        reference: '',
        content: ['Texto do slide fallback'],
        slideIndex: 0,
        totalSlides: 1,
      },
    };

    const html = renderToString(<ProjectorScreen state={fallbackState} />);
    expect(html).not.toContain('Texto do slide fallback');
    expect(html).toContain('#1E293B');
  });

  it('ainda exibe tela preta total quando blackout está ativo em PPTX com imagem', () => {
    const blackoutState: ScreenState = {
      ...INITIAL_SCREEN_STATE,
      mode: 'PPTX',
      outputControl: {
        ...INITIAL_SCREEN_STATE.outputControl,
        blackout: true,
      },
      foreground: {
        title: 'Culto Domingo',
        reference: '',
        content: ['Slide 1'],
        imageUrl: '/api/pptx/slides/deck-1/0',
        slideIndex: 0,
        totalSlides: 3,
      },
    };

    const html = renderToString(<ProjectorScreen state={blackoutState} isPreview />);
    expect(html).toContain('BLACKOUT ATIVO');
    expect(html).not.toContain('/api/pptx/slides/deck-1/0');
  });
});
