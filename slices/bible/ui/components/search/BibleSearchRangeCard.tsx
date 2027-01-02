/**
 * @module slices/bible/ui/components/BibleSearchRangeCard
 * @description Card compacto de intervalo resolvido (ex: `Jó 3:1-10`) no explorador bíblico móvel.
 */

import { Plus, Tv } from '@ui/components/ui/icons';
import { Button } from '@ui/components/ui/button';
import { Card } from '@ui/components/ui/card';
import type { BibleLookupResponse } from '../../../contracts/bible-contracts';

/**
 * Propriedades do card de intervalo resolvido no explorador móvel.
 */
interface BibleSearchRangeCardProps {
  lookup: BibleLookupResponse;
  version: string;
  isMobile?: boolean;
  onAddToLiturgy?: (reference: string, version: string) => void;
  onProject?: (lookup: BibleLookupResponse, verseIndex: number) => void;
}

/**
 * Exibe atalhos de projeção e adição ao roteiro quando um intervalo `X–Y` é digitado no remoto móvel.
 */
export function BibleSearchRangeCard({
  lookup,
  version,
  isMobile = false,
  onAddToLiturgy,
  onProject,
}: BibleSearchRangeCardProps) {
  const actionSize = isMobile ? 'touch' : 'xs';
  return (
    <Card variant="active" padding="sm" gap="xs" className="flex items-center justify-between">
      <div className="flex min-w-0 flex-col gap-0.5">
        <span className="truncate text-xs font-semibold text-foreground">{lookup.reference}</span>
        <span className="text-2xs text-muted-foreground">{lookup.verses.length} versículos no intervalo</span>
      </div>
      <div className="flex shrink-0 items-center gap-1">
        {onAddToLiturgy && (
          <Button variant="secondary" size={actionSize} onClick={() => onAddToLiturgy(lookup.reference, version)}>
            <Plus className="h-3.5 w-3.5" />
            <span>Roteiro</span>
          </Button>
        )}
        {onProject && (
          <Button variant="default" size={actionSize} onClick={() => onProject(lookup, 0)}>
            <Tv className="h-3.5 w-3.5" />
            <span>Projetar</span>
          </Button>
        )}
      </div>
    </Card>
  );
}
