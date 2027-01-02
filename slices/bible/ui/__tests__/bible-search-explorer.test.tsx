/**
 * @module slices/bible/ui/__tests__/bible-search-explorer.test
 * @description Testes interativos (`happy-dom`) para o componente compartilhado `BibleSearchExplorer`.
 */

import { describe, expect, it } from 'bun:test';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderInHappyDom, withHappyDomGlobals } from '@ui/core/testing/happy-dom-harness';

describe('BibleSearchExplorer', () => {
  it('renderiza corretamente nas variantes desktop e mobile com campo de busca interativo', async () => {
    const { BibleSearchExplorer } = await withHappyDomGlobals(() => import('../components/search/BibleSearchExplorer'));
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });

    await renderInHappyDom(
      <QueryClientProvider client={queryClient}>
        <BibleSearchExplorer layout="desktop" />
      </QueryClientProvider>,
      ({ container }) => {
        expect(container.querySelector('[data-testid="bible-explorer-desktop"]')).not.toBeNull();
        expect(container.querySelector('[aria-label="Versão bíblica"]')).not.toBeNull();
        expect(container.querySelector('input')).not.toBeNull();
      },
    );

    await renderInHappyDom(
      <QueryClientProvider client={queryClient}>
        <BibleSearchExplorer layout="mobile" />
      </QueryClientProvider>,
      ({ container }) => {
        const mobileExplorer = container.querySelector('[data-testid="bible-explorer-mobile"]');
        expect(mobileExplorer).not.toBeNull();
        expect(mobileExplorer?.tagName).toBe('DIV');
        expect(mobileExplorer?.className).not.toContain('border');
        expect(container.querySelector('input')).not.toBeNull();
      },
    );
  });
});
