/**
 * @module @slices/navigation/ui/__tests__/projector-screen-cleartext.test
 * @description Testes DOM (`happy-dom`) de paridade Holyrics (F9) para `clearText` e `blackout` em slides PPTX.
 */

import { describe, expect, it } from 'bun:test';
import { INITIAL_SCREEN_STATE, type ScreenState } from '@cordis/core';
import { renderInHappyDom } from '@ui/core/testing/happy-dom-harness';
import { ProjectorScreen } from '../components/projector/ProjectorScreen';

describe('ProjectorScreen clearText on PPTX (Holyrics F9 parity)', () => {
  it('mantém a imagem do slide PPTX visível quando clearText está ativo', async () => {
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

    await renderInHappyDom(<ProjectorScreen state={pptxImageState} />, ({ container }) => {
      expect(container.innerHTML).toContain('/api/pptx/slides/deck-1/0');
      expect(container.textContent).not.toContain('BLACKOUT ATIVO');
    });
  });

  it('oculta o texto e restaura o fundo em PPTX text_fallback quando clearText está ativo', async () => {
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

    await renderInHappyDom(<ProjectorScreen state={fallbackState} />, ({ container }) => {
      expect(container.textContent).not.toContain('Texto do slide fallback');
      expect(container.innerHTML).toContain('#1E293B');
    });
  });

  it('ainda exibe tela preta total quando blackout está ativo em PPTX com imagem', async () => {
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

    await renderInHappyDom(<ProjectorScreen state={blackoutState} isPreview />, ({ container }) => {
      expect(container.textContent).toContain('BLACKOUT ATIVO');
      expect(container.innerHTML).not.toContain('/api/pptx/slides/deck-1/0');
    });
  });
});
