/**
 * @module slices/bible/ui/hooks/useScrollToSelectedVerse
 * @description Rola o painel de leitura até o versículo selecionado (ex: `João 3:16` fica visível ao abrir o capítulo).
 */

import { useEffect, useRef } from 'react';

/**
 * Centraliza suavemente o cartão `[data-verse-number]` do versículo alvo dentro do contêiner rolável.
 *
 * @param targetVerse - Número do versículo inicial da seleção (ou null para não rolar).
 * @param chapterKey - Chave do capítulo carregado (re-rola ao trocar de livro/capítulo/versão).
 * @returns Ref a ser anexada ao contêiner rolável dos versículos.
 */
export function useScrollToSelectedVerse(targetVerse: number | null, chapterKey: string) {
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (targetVerse === null || !chapterKey) return;
    const target = containerRef.current?.querySelector<HTMLElement>(`[data-verse-number="${targetVerse}"]`);
    if (typeof target?.scrollIntoView === 'function') {
      target.scrollIntoView({ block: 'center', behavior: 'smooth' });
    }
  }, [targetVerse, chapterKey]);

  return containerRef;
}
