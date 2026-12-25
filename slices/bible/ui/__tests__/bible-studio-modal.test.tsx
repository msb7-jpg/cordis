/**
 * @module slices/bible/ui/__tests__/bible-studio-modal.test
 * @description Smoke test SSR do diálogo `BibleStudioModal`.
 */

import { describe, expect, it } from 'bun:test';
import { renderToString } from 'react-dom/server';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { INITIAL_SCREEN_STATE } from '@cordis/core';
import { BibleStudioModal } from '../components/BibleStudioModal';
import { BibleVerseGrid } from '../components/BibleVerseGrid';

describe('BibleStudioModal', () => {
  it('renderiza modal dedicado com busca, navegador 3 cliques e rodapé ao vivo', () => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const html = renderToString(
      <QueryClientProvider client={queryClient}>
        <BibleStudioModal
          isOpen
          state={INITIAL_SCREEN_STATE}
          initialLookup={null}
          dualVersion={null}
          onClose={() => undefined}
          onSelectWorkspaceLookup={() => undefined}
          onProjectLookup={() => undefined}
          onAddToLiturgy={() => undefined}
          onChangeDualVersion={() => undefined}
          onOpenBibleDownloads={() => undefined}
        />
      </QueryClientProvider>,
    );

    expect(html).toContain('data-testid="bible-studio-modal"');
    expect(html).toContain('Bíblia Sagrada');
    expect(html).not.toContain('Busca Rápida');
    expect(html).toContain('Capítulos');
    expect(html).toContain('Versículos');
    expect(html).toContain('Shift+Clique');
  });

  it('renderiza BibleVerseGrid com ação de roteiro sem botão redundante Abrir Bíblia (Ctrl+B)', () => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const html = renderToString(
      <QueryClientProvider client={queryClient}>
        <BibleVerseGrid
          activeBible={{
            reference: 'Jó 3:1-2',
            book: 'Jó',
            chapter: 3,
            verseStart: 1,
            verseEnd: 2,
            version: 'ACF',
            verses: [
              {
                id: 'ACF_18_3_1',
                bibleId: 'ACF',
                bookNumber: 18,
                bookName: 'Jó',
                bookAbbrev: 'Jó',
                chapter: 3,
                verse: 1,
                text: 'Depois disto abriu Jó a sua boca.',
              },
            ],
          }}
          onAddToLiturgy={() => undefined}
          onOpenBibleStudio={() => undefined}
        />
      </QueryClientProvider>,
    );
    expect(html).toContain('Jó 3:1-2');
    expect(html).not.toContain('Abrir Bíblia (Ctrl+B)');
    expect(html).toContain('Roteiro');
  });
});
