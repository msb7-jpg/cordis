/**
 * @module slices/navigation/ui/__tests__/output-controls-toolbar.test
 * @description Testes unitários da barra compacta de controles de saída (`F1–F4` e `Sair ESC`).
 */

import { describe, expect, it, mock } from 'bun:test';
import { INITIAL_SCREEN_STATE } from '@cordis/core';
import { renderInHappyDom } from '@ui/core/testing/happy-dom-harness';
import { OutputControlsToolbar } from '../components/live-strip/OutputControlsToolbar';

describe('OutputControlsToolbar', () => {
  it('exibe os quatro botões F1–F4 com atalhos Kbd visíveis e oculta Sair quando não está ao vivo', async () => {
    const onToggle = mock((_target: 'blackout' | 'clearText' | 'showWallpaper' | 'freeze') => undefined);
    const onClear = mock(() => undefined);

    await renderInHappyDom(
      <OutputControlsToolbar
        outputControl={INITIAL_SCREEN_STATE.outputControl}
        isLive={false}
        onToggleOutputControl={onToggle}
        onClearScreen={onClear}
      />,
      ({ container, click }) => {
        const kbds = Array.from(container.querySelectorAll('[data-slot="kbd"]')).map(node => node.textContent?.trim());
        expect(kbds).toEqual(['F1', 'F2', 'F3', 'F4']);
        expect(Boolean(container.querySelector('button[aria-label="Sair da projeção"]'))).toBe(false);

        const blackoutButton = container.querySelector('button[aria-label="Blackout"]')!;
        const clearTextButton = container.querySelector('button[aria-label="Ocultar Letra"]')!;
        const wallpaperButton = container.querySelector('button[aria-label="Papel de Parede"]')!;
        const freezeButton = container.querySelector('button[aria-label="Congelar"]')!;

        click(blackoutButton);
        click(clearTextButton);
        click(wallpaperButton);
        click(freezeButton);

        expect(onToggle.mock.calls).toEqual([['blackout'], ['clearText'], ['showWallpaper'], ['freeze']]);
      },
    );
  });

  it('exibe o botão Sair com atalho ESC quando ao vivo e reflete aria-pressed ativo', async () => {
    const onToggle = mock(() => undefined);
    const onClear = mock(() => undefined);

    await renderInHappyDom(
      <OutputControlsToolbar
        outputControl={{ ...INITIAL_SCREEN_STATE.outputControl, blackout: true, freeze: true }}
        isLive
        onToggleOutputControl={onToggle}
        onClearScreen={onClear}
      />,
      ({ container, click }) => {
        const kbds = Array.from(container.querySelectorAll('[data-slot="kbd"]')).map(node => node.textContent?.trim());
        expect(kbds).toEqual(['F1', 'F2', 'F3', 'F4', 'ESC']);

        expect(container.querySelector('button[aria-label="Blackout"]')?.getAttribute('aria-pressed')).toBe('true');
        expect(container.querySelector('button[aria-label="Ocultar Letra"]')?.getAttribute('aria-pressed')).toBe(
          'false',
        );
        expect(container.querySelector('button[aria-label="Congelar"]')?.getAttribute('aria-pressed')).toBe('true');

        const exitButton = container.querySelector('button[aria-label="Sair da projeção"]')!;
        click(exitButton);
        expect(onClear).toHaveBeenCalledTimes(1);
      },
    );
  });
});
