/**
 * @module slices/bible/ui/__tests__/bible-search-explorer.test
 * @description Testes unitários SSR para o componente compartilhado `BibleSearchExplorer`.
 */

import { describe, expect, it } from 'bun:test';
import { renderToString } from 'react-dom/server';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BibleSearchExplorer } from '../components/BibleSearchExplorer';

describe('BibleSearchExplorer', () => {
  it('renderiza corretamente nas variantes desktop e mobile', () => {
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });

    const desktopHtml = renderToString(
      <QueryClientProvider client={queryClient}>
        <BibleSearchExplorer layout="desktop" />
      </QueryClientProvider>,
    );
    expect(desktopHtml).toContain('data-testid="bible-explorer-desktop"');
    expect(desktopHtml).toContain('Versão bíblica');

    const mobileHtml = renderToString(
      <QueryClientProvider client={queryClient}>
        <BibleSearchExplorer layout="mobile" />
      </QueryClientProvider>,
    );
    expect(mobileHtml).toContain('data-testid="bible-explorer-mobile"');
  });
});
