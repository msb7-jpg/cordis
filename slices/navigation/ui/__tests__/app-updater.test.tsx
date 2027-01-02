/**
 * @module slices/navigation/ui/__tests__/app-updater.test
 * @description Testes interativos (`happy-dom`) do detector de ambiente desktop e do `DiagnosticsModal`.
 */

import { describe, expect, it, mock } from 'bun:test';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { INITIAL_SCREEN_STATE } from '@cordis/core';
import { renderInHappyDom } from '@ui/core/testing/happy-dom-harness';
import { DiagnosticsModal } from '../components/system-modals/DiagnosticsModal';
import { isTauriDesktopRuntime, runUpdateInstallSequence } from '../hooks/useAppUpdater';

describe('useAppUpdater runtime detection & DiagnosticsModal', () => {
  it('retorna false fora do ambiente desktop Tauri sem lançar erros (sem vazamento de happy-dom)', () => {
    expect(isTauriDesktopRuntime()).toBe(false);
  });

  it('renderiza seção de atualizações no DiagnosticsModal e dispara installUpdate ao clicar em Atualizar agora', async () => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const installUpdate = mock(async () => undefined);

    await renderInHappyDom(
      <QueryClientProvider client={queryClient}>
        <DiagnosticsModal
          isOpen
          isConnected
          state={INITIAL_SCREEN_STATE}
          updater={{
            isDesktopApp: true,
            status: 'available',
            availableVersion: '1.1.0',
            progressPercent: null,
            errorMessage: null,
            checkForUpdates: async () => undefined,
            installUpdate,
          }}
          onClose={() => undefined}
        />
      </QueryClientProvider>,
      ({ container, click }) => {
        expect(container.textContent).toContain('Atualizações (GitHub Releases)');
        expect(container.textContent).toContain('Atualização disponível');
        const installButton = Array.from(container.querySelectorAll('button')).find(button =>
          button.textContent?.includes('Atualizar agora'),
        );
        expect(installButton?.textContent).toContain('Atualizar agora');
        click(installButton!);
        expect(installUpdate).toHaveBeenCalledTimes(1);
      },
    );
  });

  it('exibe erro quando atualização falha e oculta seção quando não está em desktop Tauri', async () => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });

    await renderInHappyDom(
      <QueryClientProvider client={queryClient}>
        <DiagnosticsModal
          isOpen
          isConnected
          state={INITIAL_SCREEN_STATE}
          updater={{
            isDesktopApp: true,
            status: 'error',
            availableVersion: null,
            progressPercent: null,
            errorMessage: 'Falha ao consultar GitHub Releases',
            checkForUpdates: async () => undefined,
            installUpdate: async () => undefined,
          }}
          onClose={() => undefined}
        />
      </QueryClientProvider>,
      ({ container }) => {
        expect(container.textContent).toContain('Falha ao consultar GitHub Releases');
      },
    );

    await renderInHappyDom(
      <QueryClientProvider client={queryClient}>
        <DiagnosticsModal
          isOpen
          isConnected
          state={INITIAL_SCREEN_STATE}
          updater={{
            isDesktopApp: false,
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
      ({ container }) => {
        expect(container.textContent).not.toContain('Atualizações (GitHub Releases)');
      },
    );
  });

  it('baixa a atualização antes de encerrar o daemon e instalar', async () => {
    const order: string[] = [];
    await runUpdateInstallSequence(
      {
        download: async () => {
          order.push('download');
        },
        install: async () => {
          order.push('install');
        },
      },
      () => undefined,
      async () => {
        order.push('prepare');
      },
    );
    expect(order).toEqual(['download', 'prepare', 'install']);
  });

  it('não encerra o daemon quando o download falha', async () => {
    let prepareCalled = false;
    await expect(
      runUpdateInstallSequence(
        {
          download: async () => {
            throw new Error('falha de rede');
          },
          install: async () => {
            throw new Error('não deveria instalar');
          },
        },
        () => undefined,
        async () => {
          prepareCalled = true;
        },
      ),
    ).rejects.toThrow('falha de rede');
    expect(prepareCalled).toBe(false);
  });
});
