/**
 * @module slices/navigation/ui/__tests__/output-controls-toolbar.test
 * @description Testes unitários da barra de controles de saída (`F1–F4`).
 */

import { describe, expect, it, mock } from 'bun:test';
import { INITIAL_SCREEN_STATE } from '@cordis/core';
import { renderInHappyDom } from '@ui/core/testing/happy-dom-harness';
import { OutputControlsToolbar } from '../components/live-strip/OutputControlsToolbar';

describe('OutputControlsToolbar', () => {
  it('exibe os quatro botões F1–F4 com atalhos Kbd visíveis e dispara onToggleOutputControl', async () => {
    const onToggle = mock((_target: 'blackout' | 'clearText' | 'showWallpaper' | 'freeze') => undefined);

    await renderInHappyDom(
      <OutputControlsToolbar outputControl={INITIAL_SCREEN_STATE.outputControl} onToggleOutputControl={onToggle} />,
      ({ container, click }) => {
        const kbds = Array.from(container.querySelectorAll('[data-slot="kbd"]')).map(node => node.textContent?.trim());
        expect(kbds).toEqual(['F1', 'F2', 'F3', 'F4']);
        expect(Boolean(container.querySelector('button[aria-label="Sair da projeção"]'))).toBe(false);

        click(container.querySelector('button[aria-label="Blackout"]')!);
        click(container.querySelector('button[aria-label="Ocultar Letra"]')!);
        click(container.querySelector('button[aria-label="Papel de Parede"]')!);
        click(container.querySelector('button[aria-label="Congelar"]')!);

        expect(onToggle.mock.calls).toEqual([['blackout'], ['clearText'], ['showWallpaper'], ['freeze']]);
      },
    );
  });

  it('reflete aria-pressed ativo para blackout e freeze', async () => {
    const onToggle = mock((_target: 'blackout' | 'clearText' | 'showWallpaper' | 'freeze') => undefined);

    await renderInHappyDom(
      <OutputControlsToolbar
        outputControl={{ ...INITIAL_SCREEN_STATE.outputControl, blackout: true, freeze: true }}
        onToggleOutputControl={onToggle}
      />,
      ({ container }) => {
        expect(container.querySelector('button[aria-label="Blackout"]')?.getAttribute('aria-pressed')).toBe('true');
        expect(container.querySelector('button[aria-label="Ocultar Letra"]')?.getAttribute('aria-pressed')).toBe(
          'false',
        );
        expect(container.querySelector('button[aria-label="Papel de Parede"]')?.getAttribute('aria-pressed')).toBe(
          'false',
        );
        expect(container.querySelector('button[aria-label="Congelar"]')?.getAttribute('aria-pressed')).toBe('true');
      },
    );
  });
});
