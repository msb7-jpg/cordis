/**
 * @module slices/stage/ui/__tests__/stage-header.test
 * @description Testes DOM (`happy-dom`) para o cronômetro de tempo decorrido da apresentação no `StageHeader`.
 */

import { describe, expect, it } from 'bun:test';
import { renderInHappyDom } from '@ui/core/testing/happy-dom-harness';
import { StageHeader } from '../components/shell/StageHeader';

describe('StageHeader', () => {
  it('oculta cronômetro quando nenhuma apresentação está ativa (sem 30:00 parado)', async () => {
    await renderInHappyDom(
      <StageHeader
        blackout={false}
        clearText={false}
        isPresenting={false}
        elapsedSeconds={1800}
        clockText="21:27:34"
      />,
      ({ container }) => {
        expect(container.querySelector('[data-testid="stage-elapsed-clock"]')).toBeNull();
        expect(container.textContent).not.toContain('30:00');
        expect(container.textContent).not.toContain('Pregação');
        expect(container.textContent).toContain('HORA LOCAL');
        expect(container.textContent).toContain('21:27:34');
      },
    );
  });

  it('exibe tempo decorrido formatado quando há apresentação ativa', async () => {
    await renderInHappyDom(
      <StageHeader
        title="Na Eternidade"
        blackout={false}
        clearText={false}
        isPresenting={true}
        elapsedSeconds={125}
        clockText="21:29:39"
      />,
      ({ container }) => {
        const elapsedClock = container.querySelector('[data-testid="stage-elapsed-clock"]');
        expect(elapsedClock?.textContent).toContain('APRESENTAÇÃO');
        expect(elapsedClock?.textContent).toContain('02:05');
      },
    );
  });

  it('normaliza tempo negativo para 00:00', async () => {
    await renderInHappyDom(
      <StageHeader blackout={false} clearText={false} isPresenting={true} elapsedSeconds={-15} clockText="21:29:39" />,
      ({ container }) => {
        expect(container.querySelector('[data-testid="stage-elapsed-clock"]')?.textContent).toContain('00:00');
      },
    );
  });
});
