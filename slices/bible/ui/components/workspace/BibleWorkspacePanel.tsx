/**
 * @module slices/bible/ui/components/BibleWorkspacePanel
 * @description Workspace central enxuto dedicado à exibição de leituras bíblicas do Roteiro.
 */

import { BookOpen } from '@ui/components/ui/icons';
import { Button } from '@ui/components/ui/button';
import { EmptyState } from '@ui/components/ui/empty-state';
import { ScrollArea } from '@ui/components/ui/scroll-area';
import { Surface } from '@ui/components/ui/surface';
import type { BibleLookupResponse } from '../../../contracts/bible-contracts';
import { BibleVerseGrid } from '../navigator/BibleVerseGrid';

/**
 * Propriedades do painel central enxuto de leitura bíblica.
 */
interface BibleWorkspacePanelProps {
  activeBible: BibleLookupResponse | null;
  liveItemId: string | null;
  liveSlideIndex: number;
  isBibleLive: boolean;
  focusedIndex: number;
  dualVersion: string | null;
  onChangeDualVersion: (dualVersion: string | null) => void;
  onProjectVerse: (lookup: BibleLookupResponse, verseIndex: number) => void;
  onSelectVerse: (index: number) => void;
  onAddVerseToLiturgy: (reference: string, version: string, dualVersion?: string) => void;
  onOpenBibleStudio?: () => void;
}

/**
 * Exibe apenas a passagem bíblica selecionada no Roteiro ou convida a abrir o `BibleStudioModal (Ctrl+B)`.
 */
export function BibleWorkspacePanel({
  activeBible,
  liveItemId,
  liveSlideIndex,
  isBibleLive,
  focusedIndex,
  dualVersion,
  onChangeDualVersion,
  onProjectVerse,
  onSelectVerse,
  onAddVerseToLiturgy,
  onOpenBibleStudio,
}: BibleWorkspacePanelProps) {
  return (
    <Surface as="section" tone="canvas" overflow="hidden" className="flex h-full min-h-0 flex-col">
      <ScrollArea className="min-h-0 flex-1">
        <div className="flex flex-col gap-3 p-4">
          {activeBible ? (
            <BibleVerseGrid
              activeBible={activeBible}
              activeSlideIndex={liveSlideIndex}
              isLiveOnScreen={isBibleLive && liveItemId === `bible_${activeBible.reference}`}
              focusedIndex={focusedIndex}
              dualVersion={dualVersion}
              onChangeDualVersion={onChangeDualVersion}
              onSelectVerse={onSelectVerse}
              onProjectVerse={index => onProjectVerse(activeBible, index)}
              onAddToLiturgy={onAddVerseToLiturgy}
              onOpenBibleStudio={onOpenBibleStudio}
            />
          ) : (
            <EmptyState
              icon={<BookOpen className="h-7 w-7 text-subtle-foreground" />}
              title="Nenhuma leitura bíblica selecionada"
              description="Use o botão abaixo ou pressione Ctrl+B para pesquisar, navegar em 3 cliques ou adicionar intervalos ao roteiro."
              action={
                onOpenBibleStudio ? (
                  <Button variant="default" size="lg" onClick={onOpenBibleStudio}>
                    <BookOpen className="h-4 w-4" strokeWidth={1.75} />
                    <span>Abrir Bíblia (Ctrl+B)</span>
                  </Button>
                ) : undefined
              }
              className="flex-1"
            />
          )}
        </div>
      </ScrollArea>
    </Surface>
  );
}
