/**
 * @module slices/bible/ui/__tests__/bible-studio-modal.test
 * @description Testes interativos (`happy-dom`) do diálogo `BibleStudioModal` e `BibleVerseGrid`.
 */

import { describe, expect, it, mock } from 'bun:test';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { INITIAL_SCREEN_STATE } from '@cordis/core';
import { renderInHappyDom, withHappyDomGlobals } from '@ui/core/testing/happy-dom-harness';
import { BibleVerseGrid } from '../components/navigator/BibleVerseGrid';

describe('BibleStudioModal', () => {
  it('renderiza modal aberto, fecha ao clicar em fechar e oculta quando isOpen=false', async () => {
    const { BibleStudioModal } = await withHappyDomGlobals(() => import('../components/studio/BibleStudioModal'));
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const onClose = mock(() => undefined);

    await renderInHappyDom(
      <QueryClientProvider client={queryClient}>
        <BibleStudioModal
          isOpen
          state={INITIAL_SCREEN_STATE}
          initialLookup={null}
          dualVersion={null}
          onClose={onClose}
          onSelectWorkspaceLookup={() => undefined}
          onProjectLookup={() => undefined}
          onAddToLiturgy={() => undefined}
          onChangeDualVersion={() => undefined}
          onOpenBibleDownloads={() => undefined}
        />
      </QueryClientProvider>,
      ({ container, click, keyDown }) => {
        expect(container.querySelector('[data-testid="bible-studio-modal"]')).not.toBeNull();
        expect(container.textContent).toContain('Bíblia Sagrada');
        expect(container.textContent).not.toContain('Busca Rápida');
        expect(container.textContent).toContain('Capítulos');
        expect(container.textContent).toContain('Versículos');
        expect(container.textContent).toContain('Shift+Clique');

        const closeButton = container.querySelector('button[title^="Fechar"], button[aria-label^="Fechar"]');
        expect(closeButton).not.toBeNull();
        click(closeButton!);
        expect(onClose).toHaveBeenCalledTimes(1);

        keyDown(container.ownerDocument, 'Escape');
        expect(onClose).toHaveBeenCalledTimes(2);
      },
    );

    await renderInHappyDom(
      <QueryClientProvider client={queryClient}>
        <BibleStudioModal
          isOpen={false}
          state={INITIAL_SCREEN_STATE}
          initialLookup={null}
          dualVersion={null}
          onClose={onClose}
          onSelectWorkspaceLookup={() => undefined}
          onProjectLookup={() => undefined}
          onAddToLiturgy={() => undefined}
          onChangeDualVersion={() => undefined}
          onOpenBibleDownloads={() => undefined}
        />
      </QueryClientProvider>,
      ({ container }) => {
        expect(container.querySelector('[data-testid="bible-studio-modal"]')).toBeNull();
      },
    );
  });

  it('renderiza BibleVerseGrid com ação de roteiro interativa sem botão redundante Abrir Bíblia (Ctrl+B)', async () => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const onAddToLiturgy = mock(() => undefined);

    await renderInHappyDom(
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
          onAddToLiturgy={onAddToLiturgy}
          onOpenBibleStudio={() => undefined}
        />
      </QueryClientProvider>,
      ({ container, click }) => {
        expect(container.textContent).toContain('Jó 3:1-2');
        expect(container.textContent).not.toContain('Abrir Bíblia (Ctrl+B)');

        const roteiroButton = Array.from(container.querySelectorAll('button')).find(button =>
          button.textContent?.includes('Roteiro'),
        );
        expect(roteiroButton?.textContent).toContain('Roteiro');
        click(roteiroButton!);
        expect(onAddToLiturgy).toHaveBeenCalledTimes(1);
      },
    );
  });
});
