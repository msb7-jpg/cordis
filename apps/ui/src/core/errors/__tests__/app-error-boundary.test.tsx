/**
 * @module ui/core/errors/__tests__/app-error-boundary.test
 * @description Testes DOM (`happy-dom`) para captura de exceções e recuperação no `AppErrorBoundary`.
 */

import { afterEach, beforeEach, describe, expect, it, spyOn } from 'bun:test';
import { act } from 'react';
import { MotionProvider, setSkipAnimations } from '@ui/components/ui/motion/MotionProvider';
import { renderInHappyDom } from '@ui/core/testing/happy-dom-harness';
import { AppErrorBoundary } from '../AppErrorBoundary';

function CrashProbe({ shouldThrow }: { shouldThrow: boolean }) {
  if (shouldThrow) {
    throw new Error('Falha simulada ao renderizar painel de teste');
  }
  return <div data-testid="healthy-content">Conteúdo saudável</div>;
}

describe('AppErrorBoundary', () => {
  let consoleErrorSpy: ReturnType<typeof spyOn>;

  beforeEach(() => {
    setSkipAnimations(true);
    consoleErrorSpy = spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    setSkipAnimations(false);
    consoleErrorSpy.mockRestore();
  });

  it('renderiza os filhos normalmente quando não há erro', async () => {
    await renderInHappyDom(
      <MotionProvider>
        <AppErrorBoundary scope="Teste">
          <CrashProbe shouldThrow={false} />
        </AppErrorBoundary>
      </MotionProvider>,
      ({ container }) => {
        expect(container.querySelector('[data-testid="healthy-content"]')?.textContent).toBe('Conteúdo saudável');
        expect(container.querySelector('[data-testid="app-error-boundary"]')).toBeNull();
      },
    );
  });

  it('captura exceção de renderização, exibe detalhes sob demanda e recupera ao tentar novamente', async () => {
    let shouldThrow = true;
    function DynamicProbe() {
      return <CrashProbe shouldThrow={shouldThrow} />;
    }

    await renderInHappyDom(
      <MotionProvider>
        <AppErrorBoundary scope="Console do Operador">
          <DynamicProbe />
        </AppErrorBoundary>
      </MotionProvider>,
      async ({ container }) => {
        expect(container.querySelector('[data-testid="app-error-boundary"]')).not.toBeNull();
        expect(container.textContent).toContain('Algo deu errado nesta tela');
        expect(container.textContent).toContain('Console do Operador');
        expect(container.textContent).toContain('Falha simulada ao renderizar painel de teste');

        const detailsBtn = [...container.querySelectorAll('button')].find(btn => btn.textContent?.includes('Detalhes'));
        expect(detailsBtn).toBeDefined();
        await act(async () => {
          detailsBtn?.click();
        });
        expect(container.textContent).toContain('Escopo: Console do Operador');

        shouldThrow = false;
        const retryBtn = [...container.querySelectorAll('button')].find(btn =>
          btn.textContent?.includes('Tentar novamente'),
        );
        expect(retryBtn).toBeDefined();
        await act(async () => {
          retryBtn?.click();
        });
        expect(container.querySelector('[data-testid="healthy-content"]')?.textContent).toBe('Conteúdo saudável');
      },
    );
  });
});
