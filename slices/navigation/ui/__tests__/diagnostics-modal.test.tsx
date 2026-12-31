/**
 * @module slices/navigation/ui/__tests__/diagnostics-modal.test
 * @description Testes unitários do modal de diagnóstico, ícones padronizados e gate de DevTools no desktop.
 */

import { describe, expect, it } from 'bun:test';
import { INITIAL_SCREEN_STATE } from '@cordis/core';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderInHappyDom } from '@ui/core/testing/happy-dom-harness';
import { DiagnosticsModal } from '../components/DiagnosticsModal';

describe('DiagnosticsModal', () => {
  it('exibe ícones no rodapé e desabilita Inspecionar quando DevTools não está disponível', async () => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const targetWindow = window as unknown as {
      __TAURI_INTERNALS__?: { invoke: (cmd: string) => Promise<unknown> };
    };
    const hadInternals = Object.prototype.hasOwnProperty.call(targetWindow, '__TAURI_INTERNALS__');
    const previousInternals = targetWindow.__TAURI_INTERNALS__;
    targetWindow.__TAURI_INTERNALS__ = {
      invoke: async (cmd: string) => {
        if (cmd === 'is_devtools_available') return false;
        return null;
      },
    };

    try {
      await renderInHappyDom(
        <QueryClientProvider client={queryClient}>
          <DiagnosticsModal
            isOpen
            isConnected
            state={INITIAL_SCREEN_STATE}
            updater={{
              isDesktopApp: true,
              status: 'idle',
              availableVersion: null,
              progressPercent: null,
              errorMessage: null,
              checkForUpdates: async () => undefined,
              installUpdate: async () => undefined,
            }}
            onClose={() => undefined}
          />
        </QueryClientProvider>,
        async ({ container }) => {
          await new Promise(resolve => setTimeout(resolve, 40));
          const buttons = Array.from(container.querySelectorAll('button'));
          const logsButton = buttons.find(btn => btn.textContent?.includes('Abrir pasta de logs'));
          const inspectButton = buttons.find(btn => btn.textContent?.includes('Inspecionar'));

          expect(logsButton?.querySelector('svg')).not.toBeNull();
          expect(inspectButton?.querySelector('svg')).not.toBeNull();
          expect(inspectButton?.hasAttribute('disabled')).toBe(true);
          expect(inspectButton?.getAttribute('title')).toContain('indisponível');
        },
      );
    } finally {
      if (hadInternals) {
        targetWindow.__TAURI_INTERNALS__ = previousInternals;
      } else {
        delete targetWindow.__TAURI_INTERNALS__;
      }
    }
  });
});
