/**
 * @module slices/bible/ui/components/BibleQuickLookupCard
 * @description Card compacto exibido na Coluna 2 quando uma referência bíblica é reconhecida na busca.
 */

import { BookOpen, CornerDownLeft, Plus } from '@ui/components/ui/icons';
import { Badge } from '@ui/components/ui/badge';
import { Button } from '@ui/components/ui/button';
import { Card } from '@ui/components/ui/card';
import type { BibleLookupResponse } from '../../contracts/bible-contracts';

/**
 * Propriedades do card de projeção rápida de referência bíblica.
 */
interface BibleQuickLookupCardProps {
  lookup: BibleLookupResponse;
  onProject: (lookup: BibleLookupResponse) => void;
  onAddToLiturgy?: (lookup: BibleLookupResponse) => void;
}

/**
 * Card destacado que permite ao operador projetar ou adicionar a referência bíblica ao roteiro.
 */
export function BibleQuickLookupCard({ lookup, onProject, onAddToLiturgy }: BibleQuickLookupCardProps) {
  const firstVerse = lookup.verses[0];
  if (!firstVerse) return null;

  return (
    <Card variant="default" padding="sm" gap="xs" className="mb-2 flex flex-col">
      <div className="flex items-center justify-between gap-2">
        <Button variant="unstyled" size="fill" onClick={() => onProject(lookup)} className="min-w-0 flex-1">
          <span className="flex min-w-0 items-center gap-1.5">
            <BookOpen className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
            <span className="truncate text-xs font-semibold text-foreground-strong">{lookup.reference}</span>
          </span>
        </Button>
        <div className="flex items-center gap-1.5 shrink-0">
          <Badge variant="secondary">{lookup.version}</Badge>
          {onAddToLiturgy && (
            <Button
              variant="ghost"
              size="icon-xs"
              aria-label={`Adicionar ${lookup.reference} ao roteiro`}
              title="Adicionar ao Roteiro"
              onClick={() => onAddToLiturgy(lookup)}
            >
              <Plus className="h-3 w-3" />
            </Button>
          )}
          <Button variant="ghost" size="icon-xs" aria-label="Projetar passagem" onClick={() => onProject(lookup)}>
            <CornerDownLeft className="h-3 w-3" />
          </Button>
        </div>
      </div>

      <p className="line-clamp-2 text-caption leading-relaxed text-foreground-soft">
        <span className="mr-1 font-mono font-bold text-muted-foreground">{firstVerse.verse}.</span>
        {firstVerse.text}
      </p>
    </Card>
  );
}
