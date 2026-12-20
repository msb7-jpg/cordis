/**
 * @module slices/bible/ui/components/BibleQuickLookupCard
 * @description Card compacto exibido na Coluna 2 quando uma referência bíblica é reconhecida na busca.
 */

import { BookOpen, CornerDownLeft } from 'lucide-react';
import { Badge } from '@ui/components/ui/badge';
import { Card } from '@ui/components/ui/card';
import type { BibleLookupResponse } from '../../contracts/bible-contracts';

/**
 * Propriedades do card de projeção rápida de referência bíblica.
 */
interface BibleQuickLookupCardProps {
  lookup: BibleLookupResponse;
  onProject: (lookup: BibleLookupResponse) => void;
}

/**
 * Card destacado que permite ao operador projetar a referência bíblica instantaneamente.
 */
export function BibleQuickLookupCard({ lookup, onProject }: BibleQuickLookupCardProps) {
  const firstVerse = lookup.verses[0];
  if (!firstVerse) return null;

  return (
    <Card
      variant="default"
      padding="sm"
      gap="xs"
      interactive
      onClick={() => onProject(lookup)}
      className="mb-2 flex flex-col"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <BookOpen className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
          <span className="truncate text-xs font-semibold text-foreground-strong">{lookup.reference}</span>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <Badge variant="secondary">{lookup.version}</Badge>
          <span className="flex items-center gap-1 font-mono text-2xs text-muted-foreground">
            <span>Projetar</span>
            <CornerDownLeft className="h-2.5 w-2.5" />
          </span>
        </div>
      </div>

      <p className="line-clamp-2 text-caption leading-relaxed text-foreground-soft">
        <span className="mr-1 font-mono font-bold text-muted-foreground">{firstVerse.verse}.</span>
        {firstVerse.text}
      </p>
    </Card>
  );
}
