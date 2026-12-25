/**
 * @module slices/bible/ui/components/BibleVerseGridHeader
 * @description Cabeçalho de ação do `BibleVerseGrid` com referência, versão ativa, `+ Roteiro` e comparação de tradução.
 */

import { BookOpen, Columns2, Plus } from '@ui/components/ui/icons';
import { Badge } from '@ui/components/ui/badge';
import { Button } from '@ui/components/ui/button';

/**
 * Propriedades do cabeçalho de referência e ações da passagem bíblica ativa.
 */
interface BibleVerseGridHeaderProps {
  reference: string;
  versionBadge: string;
  targetRef: string;
  hasSelectedRange: boolean;
  version: string;
  dualVersion?: string | null;
  nextDualVersion: string | null;
  isDualButtonDisabled: boolean;
  onAddToLiturgy?: (reference: string, version: string, dualVersion?: string) => void;
  onChangeDualVersion?: (dualVersion: string | null) => void;
}

/**
 * Renderiza título da passagem, selo de versão, ação `+ Roteiro` e botão de 2ª tradução.
 */
export function BibleVerseGridHeader(props: BibleVerseGridHeaderProps) {
  const { dualVersion, isDualButtonDisabled, nextDualVersion, onAddToLiturgy, onChangeDualVersion } = props;
  const dualTitle = isDualButtonDisabled
    ? 'Instale uma 2ª tradução em Ferramentas → Traduções Bíblicas Offline'
    : 'Exibir duas traduções bíblicas lado a lado no telão';

  return (
    <div className="mb-1 flex flex-wrap items-center justify-between gap-2 text-xs font-semibold">
      <span className="flex min-w-0 items-center gap-2 uppercase text-foreground">
        <BookOpen className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
        <span className="truncate">{props.reference}</span>
        <Badge variant="secondary" size="xs">
          {props.versionBadge}
        </Badge>
      </span>
      <div className="flex shrink-0 items-center gap-1.5">
        {onAddToLiturgy && (
          <Button
            size="sm"
            variant="secondary"
            onClick={() => onAddToLiturgy(props.targetRef, props.version, dualVersion || undefined)}
            title={`Adicionar ${props.targetRef} ao Roteiro de Culto`}
          >
            <Plus className="h-3.5 w-3.5" />
            <span>{props.hasSelectedRange ? `Roteiro · ${props.targetRef}` : 'Roteiro'}</span>
          </Button>
        )}
        {onChangeDualVersion && (
          <Button
            size="sm"
            variant={dualVersion ? 'subtle' : 'secondary'}
            disabled={isDualButtonDisabled}
            onClick={() => onChangeDualVersion(dualVersion ? null : nextDualVersion)}
            title={dualTitle}
          >
            <Columns2 className="h-3.5 w-3.5" />
            <span>{dualVersion ? `2ª: ${dualVersion}` : 'Comparar'}</span>
          </Button>
        )}
      </div>
    </div>
  );
}
