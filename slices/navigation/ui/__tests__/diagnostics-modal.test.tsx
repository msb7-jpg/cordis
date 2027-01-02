/**
 * @module slices/navigation/ui/__tests__/diagnostics-modal.test
 * @description Testes unitários do modal de diagnóstico, ícones padronizados e ocultação de DevTools no desktop.
 */

import { act } from 'react';
import { describe, expect, it } from 'bun:test';
import { INITIAL_SCREEN_STATE } from '@cordis/core';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderInHappyDom } from '@ui/core/testing/happy-dom-harness';
import { DiagnosticsModal } from '../components/system-modals/DiagnosticsModal';

const desktopUpdater = {
  isDesktopApp: true,
  status: 'idle' as const,
  availableVersion: null,
  progressPercent: null,
  errorMessage: null,
  checkForUpdates: async () => undefined,
  installUpdate: async () => undefined,
};

async function renderWithDevtoolsAvailability(available: boolean, assertFn: (container: HTMLElement) => void) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });

  await renderInHappyDom(
    <QueryClientProvider client={queryClient}>
      <DiagnosticsModal
        isOpen
        isConnected
        state={INITIAL_SCREEN_STATE}
        updater={desktopUpdater}
        onClose={() => undefined}
      />
    </QueryClientProvider>,
    async ({ container }) => {
      const targetWindow = window as unknown as {
        __TAURI_INTERNALS__?: { invoke: (cmd: string) => Promise<unknown> };
      };
      targetWindow.__TAURI_INTERNALS__ = {
        invoke: async (cmd: string) => {
          if (cmd === 'is_devtools_available') return available;
          return null;
        },
      };

      await act(async () => {
        await queryClient.invalidateQueries({ queryKey: ['desktop', 'is-devtools-available'] });
        await new Promise(resolve => setTimeout(resolve, 40));
      });
      assertFn(container);
    },
  );
}

describe('DiagnosticsModal', () => {
  it('oculta o botão Inspecionar quando DevTools não está disponível', async () => {
    await renderWithDevtoolsAvailability(false, container => {
      const buttons = Array.from(container.querySelectorAll('button'));
      const logsButton = buttons.find(btn => btn.textContent?.includes('Abrir pasta de logs'));
      const inspectButton = buttons.find(btn => btn.textContent?.includes('Inspecionar'));

      expect(logsButton?.querySelector('svg')).not.toBeNull();
      expect(inspectButton).toBeUndefined();
    });
  });

  it('exibe o botão Inspecionar habilitado quando DevTools está disponível', async () => {
    await renderWithDevtoolsAvailability(true, container => {
      const buttons = Array.from(container.querySelectorAll('button'));
      const inspectButton = buttons.find(btn => btn.textContent?.includes('Inspecionar'));

      expect(inspectButton).toBeDefined();
      expect(inspectButton?.querySelector('svg')).not.toBeNull();
      expect(inspectButton?.hasAttribute('disabled')).toBe(false);
    });
  });
});
