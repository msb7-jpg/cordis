/**
 * @module ui/operator/components/PptxFallbackBanner
 * @description Banner de aviso para apresentações renderizadas em fallback de texto com botão de re-renderização.
 */

import { AlertTriangle, RefreshCw } from '@ui/components/ui/icons';
import { Button } from '@ui/components/ui/button';
import { Surface } from '@ui/components/ui/surface';
import type { WorkspaceItem } from '../hooks/operator-projection-helpers';

/**
 * Propriedades do banner de aviso de fallback PPTX.
 */
interface PptxFallbackBannerProps {
  pptxItem: Extract<WorkspaceItem, { type: 'PPTX' }>;
  isRerendering: boolean;
  rerenderError: string | null;
  onRerender: () => void;
  onDismissError: () => void;
}

/**
 * Renderiza o aviso de fallback de texto e eventuais erros de re-renderização de slides PPTX.
 */
export function PptxFallbackBanner({
  pptxItem,
  isRerendering,
  rerenderError,
  onRerender,
  onDismissError,
}: PptxFallbackBannerProps) {
  const isFallbackDeck = pptxItem.renderEngine === 'text_fallback';
  if (!isFallbackDeck && !rerenderError) return null;

  return (
    <>
      {isFallbackDeck && (
        <Surface
          tone="warning"
          border="warning"
          radius="lg"
          padding="bar-sm"
          gap="sm"
          textSize="caption"
          className="flex items-center justify-between"
        >
          <div className="flex min-w-0 items-start gap-2">
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-warning-foreground" strokeWidth={1.75} />
            <span className="min-w-0">
              {pptxItem.renderWarning ||
                'Apresentação em modo texto sem motor de renderização visual. Instale o LibreOffice Impress ou exporte como PDF.'}
            </span>
          </div>
          {pptxItem.deckId && (
            <Button variant="warning" size="sm" disabled={isRerendering} onClick={onRerender} className="shrink-0">
              <RefreshCw className={isRerendering ? 'h-3 w-3 animate-spin' : 'h-3 w-3'} />
              <span>Re-renderizar</span>
            </Button>
          )}
        </Surface>
      )}

      {rerenderError && (
        <Surface
          tone="destructive"
          border="destructive"
          radius="lg"
          padding="bar-sm"
          gap="sm"
          textSize="caption"
          className="flex items-center justify-between"
        >
          <span>{rerenderError}</span>
          <Button variant="ghost" size="xs" onClick={onDismissError}>
            Fechar
          </Button>
        </Surface>
      )}
    </>
  );
}
