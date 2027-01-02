/**
 * @module slices/navigation/ui/components/live-strip/BackgroundTaskStatusHint
 * @description Indicador compacto estilo barra de status do VS Code para tarefas contínuas em background (ex.: renderização PPTX/PDF).
 */

import { useSyncExternalStore } from 'react';
import { Loader2 } from '@ui/components/ui/icons';
import { pptxRenderProgressStore } from '@slices/pptx/ui/store/pptx-render-progress-store';

/**
 * Exibe um resumo truncado da tarefa de renderização em background na barra inferior do monitor de saída.
 * Oculta-se automaticamente quando não há fila ativa.
 */
export function BackgroundTaskStatusHint() {
  const progress = useSyncExternalStore(pptxRenderProgressStore.subscribe, pptxRenderProgressStore.getSnapshot);
  if (progress.status !== 'rendering' || progress.totalDecks <= 0) {
    return null;
  }

  const deckIndex = Math.min(progress.totalDecks, progress.completedDecks + 1);
  const label = `Renderizando ${deckIndex}/${progress.totalDecks}`;

  return (
    <span
      data-testid="background-task-status-hint"
      title={progress.activeDeckTitle ? `${label} — ${progress.activeDeckTitle}` : label}
      className="flex min-w-0 max-w-36 items-center gap-1 text-2xs text-muted-foreground"
    >
      <Loader2 className="h-2.5 w-2.5 shrink-0 animate-spin" aria-hidden="true" />
      <span className="truncate tabular-nums">{label}</span>
    </span>
  );
}
