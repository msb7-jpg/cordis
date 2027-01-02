/**
 * @module @slices/navigation/ui/__tests__/projector-screen-overlays.test
 * @description Testes DOM (`happy-dom`) para os overlays animados de congelamento (`FrostBorderOverlay`) e blackout (`BlackoutOverlay`).
 */

import { describe, expect, it } from 'bun:test';
import { INITIAL_SCREEN_STATE, type ScreenState } from '@cordis/core';
import { renderInHappyDom } from '@ui/core/testing/happy-dom-harness';
import { ProjectorScreen } from '../components/projector/ProjectorScreen';

function buildActiveSongState(overrides: Partial<ScreenState['outputControl']> = {}): ScreenState {
  return {
    ...INITIAL_SCREEN_STATE,
    mode: 'SONG',
    outputControl: {
      ...INITIAL_SCREEN_STATE.outputControl,
      ...overrides,
    },
    foreground: {
      title: 'Hino Teste',
      reference: '',
      content: ['Linha principal da projeção'],
      slideIndex: 0,
      totalSlides: 1,
    },
  };
}

describe('ProjectorScreen freeze and blackout overlays', () => {
  it('renderiza o overlay de borda congelada apenas no preview do operador, sem pill CONGELADO', async () => {
    const frozenState = buildActiveSongState({ freeze: true });

    await renderInHappyDom(<ProjectorScreen state={frozenState} isPreview />, ({ container }) => {
      const frostOverlay = container.querySelector('[data-testid="frost-border-overlay"]');
      expect(frostOverlay).not.toBeNull();
      expect(frostOverlay?.getAttribute('data-frozen')).toBe('true');
      expect(container.textContent).not.toContain('CONGELADO');
    });

    await renderInHappyDom(<ProjectorScreen state={frozenState} isPreview={false} />, ({ container }) => {
      expect(container.querySelector('[data-testid="frost-border-overlay"]')).toBeNull();
    });
  });

  it('renderiza o overlay de blackout em ambos os modos e exibe o selo central apenas para o operador', async () => {
    const blackoutState = buildActiveSongState({ blackout: true });

    await renderInHappyDom(<ProjectorScreen state={blackoutState} isPreview />, ({ container }) => {
      const blackoutOverlay = container.querySelector('[data-testid="blackout-overlay"]');
      expect(blackoutOverlay).not.toBeNull();
      expect(blackoutOverlay?.getAttribute('data-blackout')).toBe('true');
      expect(container.textContent).toContain('BLACKOUT ATIVO');
      expect(container.textContent).not.toContain('Linha principal da projeção');
    });

    await renderInHappyDom(<ProjectorScreen state={blackoutState} isPreview={false} />, ({ container }) => {
      const blackoutOverlay = container.querySelector('[data-testid="blackout-overlay"]');
      expect(blackoutOverlay).not.toBeNull();
      expect(blackoutOverlay?.getAttribute('data-blackout')).toBe('true');
      expect(container.textContent).not.toContain('BLACKOUT ATIVO');
    });
  });
});
