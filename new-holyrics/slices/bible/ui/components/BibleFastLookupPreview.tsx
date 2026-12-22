/**
 * @module slices/bible/ui/components/BibleFastLookupPreview
 * @description Prévia ao vivo dos versículos na etapa 3 da Busca Rápida (`João 3:16` aparece enquanto digita).
 */

import { Plus } from '@ui/components/ui/icons';
import { Badge } from '@ui/components/ui/badge';
import { Button } from '@ui/components/ui/button';
import { Card } from '@ui/components/ui/card';
import { Label } from '@ui/components/ui/label';
import { Skeleton } from '@ui/components/ui/skeleton';
import type { BibleVerse } from '../../contracts/bible-contracts';
import type { FastLookupCommitAction } from '../hooks/useBibleFastLookup';

interface BibleFastLookupPreviewProps {
  bookName: string;
  chapter: number;
  verses: readonly BibleVerse[];
  verseStart: number | null;
  verseEnd: number | null;
  isLoading: boolean;
  onPickVerse: (verseNumber: number, action: FastLookupCommitAction) => void;
}

/**
 * Lista compacta dos versículos correspondentes: clique abre, duplo clique projeta e `+` adiciona ao roteiro.
 */
export function BibleFastLookupPreview(props: BibleFastLookupPreviewProps) {
  const { bookName, chapter, verses, verseStart, verseEnd, isLoading, onPickVerse } = props;
  if (isLoading && verses.length === 0) {
    return <Skeleton className="h-14 w-full" />;
  }
  if (verses.length === 0) {
    return (
      <Label size="caption" tone="muted">
        Nenhum versículo correspondente em {bookName} {chapter}.
      </Label>
    );
  }

  const hasRange = verseStart !== null && verseEnd !== null && verseEnd > verseStart;
  return (
    <div className="flex flex-col gap-1.5" data-testid="bible-fast-lookup-preview">
      {hasRange && (
        <Label size="caption" tone="muted">
          Intervalo: {bookName} {chapter}:{verseStart}-{verseEnd} ({verses.length} versículos)
        </Label>
      )}
      <div className="flex max-h-48 flex-col gap-1 overflow-y-auto pr-0.5">
        {verses.map(verseItem => {
          const reference = `${bookName} ${chapter}:${verseItem.verse}`;
          return (
            <Card key={verseItem.id} variant="default" padding="xs" gap="sm" className="flex items-start">
              <Button
                variant="unstyled"
                size="fill"
                onClick={() => onPickVerse(verseItem.verse, 'OPEN')}
                onDoubleClick={() => onPickVerse(verseItem.verse, 'PROJECT')}
                className="min-w-0 flex-1"
              >
                <span className="flex min-w-0 flex-col gap-1 text-left">
                  <Badge variant="secondary" size="xs">
                    {reference}
                  </Badge>
                  <span className="text-sm leading-relaxed text-foreground">{verseItem.text}</span>
                </span>
              </Button>
              <Button
                variant="ghost"
                size="icon-xs"
                aria-label={`Adicionar ${reference} ao roteiro`}
                title={`Adicionar ${reference} ao roteiro`}
                onClick={() => onPickVerse(verseItem.verse, 'ADD_TO_LITURGY')}
                className="shrink-0"
              >
                <Plus className="h-3.5 w-3.5" />
              </Button>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
