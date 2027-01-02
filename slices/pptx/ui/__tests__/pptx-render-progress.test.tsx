/**
 * @module slices/pptx/ui/__tests__/pptx-render-progress.test
 * @description Testes da barra contínua de progresso PPTX, do indicador compacto estilo VS Code e da hidratação da store.
 */

import { afterEach, describe, expect, it } from 'bun:test';
import { renderInHappyDom } from '@ui/core/testing/happy-dom-harness';
import { BackgroundTaskStatusHint } from '@slices/navigation/ui/components/live-strip/BackgroundTaskStatusHint';
import type { PptxRenderProgress } from '../../contracts/pptx-contracts';
import { PptxRenderProgressBar } from '../components/files/PptxRenderProgressBar';
import { pptxRenderProgressStore } from '../store/pptx-render-progress-store';

const IDLE_SNAPSHOT: PptxRenderProgress = {
  status: 'idle',
  activeDeckId: null,
  activeDeckTitle: null,
  currentSlide: 0,
  totalSlides: 0,
  completedDecks: 0,
  totalDecks: 0,
  queueRemaining: 0,
  queuedDeckIds: [],
};

describe('PPTX Render Progress Store & UI', () => {
  afterEach(() => {
    pptxRenderProgressStore.setProgressSnapshot(IDLE_SNAPSHOT);
  });

  it('notifica inscritos ao hidratar snapshot via setProgressSnapshot', () => {
    let notifiedCount = 0;
    const unsubscribe = pptxRenderProgressStore.subscribe(() => {
      notifiedCount += 1;
    });

    pptxRenderProgressStore.setProgressSnapshot({
      ...IDLE_SNAPSHOT,
      status: 'rendering',
      activeDeckId: 'deck-1',
      activeDeckTitle: 'Culto Domingo',
      currentSlide: 3,
      totalSlides: 10,
      completedDecks: 1,
      totalDecks: 4,
      queueRemaining: 2,
      queuedDeckIds: ['deck-2', 'deck-3'],
    });

    expect(notifiedCount).toBe(1);
    expect(pptxRenderProgressStore.getSnapshot().activeDeckTitle).toBe('Culto Domingo');
    unsubscribe();
  });

  it('renderiza barra contínua com texto e progresso fracionado quando rendering está ativo', async () => {
    pptxRenderProgressStore.setProgressSnapshot({
      ...IDLE_SNAPSHOT,
      status: 'rendering',
      activeDeckId: 'deck-1',
      activeDeckTitle: 'Culto Domingo',
      currentSlide: 3,
      totalSlides: 10,
      completedDecks: 1,
      totalDecks: 4,
      queueRemaining: 2,
      queuedDeckIds: ['deck-2', 'deck-3'],
    });

    await renderInHappyDom(<PptxRenderProgressBar />, ({ container }) => {
      const bar = container.querySelector('[data-testid="pptx-render-progress-bar"]');
      expect(bar).not.toBeNull();
      expect(bar?.textContent).toContain('Renderizando 2 de 4');
      expect(bar?.textContent).toContain('Slide 3/10');
      expect(bar?.textContent).toContain('Culto Domingo');

      const progressbar = container.querySelector('[role="progressbar"]');
      expect(progressbar?.getAttribute('aria-valuenow')).toBe('1');
      expect(progressbar?.getAttribute('aria-valuemax')).toBe('4');
      const indicator = container.querySelector<HTMLElement>('[data-slot="progress-indicator"]');
      expect(indicator?.style.transform).toBe('scaleX(0.325)');
    });
  });

  it('não quebra quando totalSlides é 0 (edge)', async () => {
    pptxRenderProgressStore.setProgressSnapshot({
      ...IDLE_SNAPSHOT,
      status: 'rendering',
      activeDeckId: 'deck-empty',
      activeDeckTitle: 'Sem Contagem',
      currentSlide: 0,
      totalSlides: 0,
      completedDecks: 0,
      totalDecks: 1,
      queueRemaining: 0,
      queuedDeckIds: [],
    });

    await renderInHappyDom(<PptxRenderProgressBar />, ({ container }) => {
      const bar = container.querySelector('[data-testid="pptx-render-progress-bar"]');
      expect(bar?.textContent).toContain('Renderizando 1 de 1');
      expect(bar?.textContent).not.toContain('Slide');
      expect(bar?.textContent).not.toContain('NaN');
      const indicator = container.querySelector<HTMLElement>('[data-slot="progress-indicator"]');
      expect(indicator?.getAttribute('data-indeterminate')).toBe('true');
    });
  });

  it('oculta BackgroundTaskStatusHint em idle e exibe resumo quando ativo', async () => {
    await renderInHappyDom(<BackgroundTaskStatusHint />, ({ container }) => {
      expect(container.querySelector('[data-testid="background-task-status-hint"]')).toBeNull();
    });

    pptxRenderProgressStore.setProgressSnapshot({
      ...IDLE_SNAPSHOT,
      status: 'rendering',
      activeDeckId: 'deck-1',
      activeDeckTitle: 'Avisos Semana',
      completedDecks: 1,
      totalDecks: 3,
      queueRemaining: 1,
      queuedDeckIds: ['deck-2'],
    });

    await renderInHappyDom(<BackgroundTaskStatusHint />, ({ container }) => {
      const hint = container.querySelector('[data-testid="background-task-status-hint"]');
      expect(hint).not.toBeNull();
      expect(hint?.textContent).toContain('Renderizando 2/3');
      expect(hint?.getAttribute('title')).toContain('Avisos Semana');
    });
  });
});
