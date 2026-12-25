/**
 * @module slices/navigation/ui/__tests__/app-updater.test
 * @description Testes unitários do detector de ambiente desktop e renderização do `DiagnosticsModal`.
 */

import { describe, expect, it } from 'bun:test';
import { renderToString } from 'react-dom/server';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { INITIAL_SCREEN_STATE } from '@cordis/core';
import { DiagnosticsModal } from '../components/DiagnosticsModal';
import { isTauriDesktopRuntime, runUpdateInstallSequence } from '../hooks/useAppUpdater';

describe('useAppUpdater runtime detection & DiagnosticsModal', () => {
  it('retorna false fora do ambiente desktop Tauri sem lançar erros', () => {
    expect(isTauriDesktopRuntime()).toBe(false);
  });

  it('renderiza seção de atualizações no DiagnosticsModal quando em desktop Tauri', () => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const html = renderToString(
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
            installUpdate: async () => undefined,
          }}
          onClose={() => undefined}
        />
      </QueryClientProvider>,
    );
    expect(html).toContain('Atualizações (GitHub Releases)');
    expect(html).toContain('Atualização disponível');
    expect(html).toContain('Atualizar agora');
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
