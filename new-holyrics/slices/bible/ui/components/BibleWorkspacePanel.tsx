/**
 * @module slices/bible/ui/components/BibleWorkspacePanel
 * @description Workspace central dedicado à Bíblia Sagrada (busca inteligente + grade de versículos).
 */

import type { BibleLookupResponse } from '../../contracts/bible-contracts';
import { BibleSearchExplorer } from './BibleSearchExplorer';
import { BibleVerseGrid } from './BibleVerseGrid';
import { EmptyState } from '@ui/components/ui/empty-state';
import { Surface } from '@ui/components/ui/surface';
import { BookOpen } from 'lucide-react';

/**
 * Propriedades do painel central dedicado de leitura e projeção bíblica.
 */
interface BibleWorkspacePanelProps {
  activeBible: BibleLookupResponse | null;
  liveItemId: string | null;
  liveSlideIndex: number;
  isBibleLive: boolean;
  focusedIndex: number;
  dualVersion: string | null;
  onChangeDualVersion: (dualVersion: string | null) => void;
  onSelectLookup: (lookup: BibleLookupResponse, focusVerseIndex?: number) => void;
  onProjectVerse: (lookup: BibleLookupResponse, verseIndex: number) => void;
  onSelectVerse: (index: number) => void;
  onAddVerseToLiturgy: (reference: string, version: string) => void;
}

/**
 * Combina o explorador progressivo (livros/capítulos/busca) com o grid de versículos no console desktop.
 */
export function BibleWorkspacePanel({
  activeBible,
  liveItemId,
  liveSlideIndex,
  isBibleLive,
  focusedIndex,
  dualVersion,
  onChangeDualVersion,
  onSelectLookup,
  onProjectVerse,
  onSelectVerse,
  onAddVerseToLiturgy,
}: BibleWorkspacePanelProps) {
  return (
    <Surface as="section" tone="canvas" padding="md" gap="md" overflow="y-auto" className="flex h-full flex-col">
      <BibleSearchExplorer
        layout="desktop"
        liveReference={isBibleLive ? liveItemId : null}
        onSelectLookup={onSelectLookup}
        onProjectLookup={onProjectVerse}
        onAddVerseToLiturgy={onAddVerseToLiturgy}
      />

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
          onAddToLiturgy={() => onAddVerseToLiturgy(activeBible.reference, activeBible.version)}
        />
      ) : (
        <EmptyState
          icon={<BookOpen className="h-7 w-7 text-subtle-foreground" />}
          title="Busque uma referência ou navegue pelos livros acima"
          description="Clique em um versículo para focar, duplo clique para projetar ou use + Roteiro."
          className="flex-1"
        />
      )}
    </Surface>
  );
}
