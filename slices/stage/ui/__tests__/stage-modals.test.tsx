/**
 * @module slices/stage/ui/__tests__/stage-modals.test
 * @description Testes DOM (`happy-dom`) garantindo que os modais de Palco, Cronômetro e Alertas são independentes e sem abas no topo.
 */

import { describe, expect, it } from 'bun:test';
import { renderInHappyDom } from '@ui/core/testing/happy-dom-harness';
import { INITIAL_LIVE_STAGE_STATE } from '../../contracts/stage-contracts';
import { AlertsControlModal } from '../components/alerts/AlertsControlModal';
import { StageMessageModal } from '../components/alerts/StageMessageModal';
import { TimerControlModal } from '../components/timer/TimerControlModal';

describe('Standalone stage control modals', () => {
  it('StageMessageModal renderiza apenas controles de palco e recados sem abas cruzadas', async () => {
    await renderInHappyDom(
      <StageMessageModal isOpen stageState={INITIAL_LIVE_STAGE_STATE} onClose={() => undefined} />,
      ({ container }) => {
        const dialog = container.ownerDocument.body.querySelector('[data-testid="stage-message-modal"]');
        expect(dialog).not.toBeNull();
        expect(dialog?.textContent).toContain('Palco & Recados');
        expect(dialog?.textContent).toContain('Recado ao Pastor');
        expect(dialog?.textContent).not.toContain('Cronômetros & Contagem');
        expect(dialog?.textContent).not.toContain('Alertas na Tela');
        expect(dialog?.textContent).not.toContain('Contagem (Minutos)');
        expect(dialog?.textContent).not.toContain('Categoria / Rótulo');
      },
    );
  });

  it('TimerControlModal renderiza apenas controles de cronômetro sem abas cruzadas', async () => {
    await renderInHappyDom(
      <TimerControlModal isOpen stageState={INITIAL_LIVE_STAGE_STATE} onClose={() => undefined} />,
      ({ container }) => {
        const dialog = container.ownerDocument.body.querySelector('[data-testid="timer-control-modal"]');
        expect(dialog).not.toBeNull();
        expect(dialog?.textContent).toContain('Cronômetros & Contagem');
        expect(dialog?.textContent).toContain('Contagem (Minutos)');
        expect(dialog?.textContent).not.toContain('Palco & Recados');
        expect(dialog?.textContent).not.toContain('Alertas na Tela');
        expect(dialog?.textContent).not.toContain('Recado ao Pastor');
        expect(dialog?.textContent).not.toContain('Categoria / Rótulo');
      },
    );
  });

  it('AlertsControlModal renderiza apenas controles de alertas sem abas cruzadas', async () => {
    await renderInHappyDom(
      <AlertsControlModal isOpen stageState={INITIAL_LIVE_STAGE_STATE} onClose={() => undefined} />,
      ({ container }) => {
        const dialog = container.ownerDocument.body.querySelector('[data-testid="alerts-control-modal"]');
        expect(dialog).not.toBeNull();
        expect(dialog?.textContent).toContain('Alertas na Tela');
        expect(dialog?.textContent).toContain('Categoria / Rótulo');
        expect(dialog?.textContent).not.toContain('Palco & Recados');
        expect(dialog?.textContent).not.toContain('Cronômetros & Contagem');
        expect(dialog?.textContent).not.toContain('Recado ao Pastor');
        expect(dialog?.textContent).not.toContain('Contagem (Minutos)');
      },
    );
  });
});
