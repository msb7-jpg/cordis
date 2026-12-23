/**
 * @module slices/holyrics-import/ui/components/HolyricsReviewStep
 * @description Etapa 2 do assistente: revisão transparente do que pode ser importado, adaptado parcialmente ou ignorado.
 */

import { AlertTriangle, Ban, CheckCircle2 } from '@ui/components/ui/icons';
import { Badge } from '@ui/components/ui/badge';
import { Button } from '@ui/components/ui/button';
import { Card } from '@ui/components/ui/card';
import { Checkbox } from '@ui/components/ui/checkbox';
import { EmptyState } from '@ui/components/ui/empty-state';
import { SegmentedControl, SegmentedControlItem } from '@ui/components/ui/segmented-control';
import {
  IMPORT_CATEGORY_META,
  type ImportItemPreview,
  type ImportSupportStatus,
} from '../../contracts/holyrics-import-contracts';
import type { HolyricsReviewFilter } from '../hooks/useHolyricsImportController';

interface HolyricsReviewStepProps {
  sourceName: string;
  items: ImportItemPreview[];
  selectedIds: Set<string>;
  activeFilter: HolyricsReviewFilter;
  counts: { total: number; importable: number; partial: number; unsupported: number };
  warnings: string[];
  onChangeFilter: (nextFilter: HolyricsReviewFilter) => void;
  onToggleItem: (itemId: string) => void;
  onSelectAllSupported: () => void;
  onClearSelection: () => void;
}

const STATUS_BADGE: Record<ImportSupportStatus, { variant: 'positive' | 'warning' | 'default'; label: string }> = {
  importable: { variant: 'positive', label: 'Importável' },
  partial: { variant: 'warning', label: 'Parcial' },
  unsupported: { variant: 'default', label: 'Não suportado' },
};

function StatusIcon({ status }: { status: ImportSupportStatus }) {
  if (status === 'importable') return <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-live" />;
  if (status === 'partial') return <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-warning-foreground" />;
  return <Ban className="h-3.5 w-3.5 shrink-0 text-subtle-foreground" />;
}

/**
 * Renderiza a lista filtrável de itens analisados, destacando claramente o suporte de cada recurso.
 */
export function HolyricsReviewStep({
  sourceName,
  items,
  selectedIds,
  activeFilter,
  counts,
  warnings,
  onChangeFilter,
  onToggleItem,
  onSelectAllSupported,
  onClearSelection,
}: HolyricsReviewStepProps) {
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <SegmentedControl>
          <SegmentedControlItem active={activeFilter === 'all'} onClick={() => onChangeFilter('all')}>
            Todos ({counts.total})
          </SegmentedControlItem>
          <SegmentedControlItem active={activeFilter === 'importable'} onClick={() => onChangeFilter('importable')}>
            Importáveis ({counts.importable})
          </SegmentedControlItem>
          <SegmentedControlItem active={activeFilter === 'partial'} onClick={() => onChangeFilter('partial')}>
            Parciais ({counts.partial})
          </SegmentedControlItem>
          <SegmentedControlItem active={activeFilter === 'unsupported'} onClick={() => onChangeFilter('unsupported')}>
            Não suportados ({counts.unsupported})
          </SegmentedControlItem>
        </SegmentedControl>

        <div className="flex items-center gap-1.5">
          <Button variant="ghost" size="sm" onClick={onSelectAllSupported}>
            Marcar compatíveis
          </Button>
          <Button variant="ghost" size="sm" onClick={onClearSelection}>
            Limpar
          </Button>
        </div>
      </div>

      <p className="truncate text-caption text-subtle-foreground">
        Origem: <span className="font-mono text-muted-foreground">{sourceName}</span>
      </p>

      {warnings.length > 0 && (
        <Card variant="muted" padding="sm">
          <p className="text-caption text-warning-foreground">{warnings[0]}</p>
        </Card>
      )}

      {items.length === 0 ? (
        <EmptyState
          title="Nenhum item neste filtro"
          description="Altere o filtro acima para visualizar os demais recursos encontrados."
        />
      ) : (
        <div className="flex min-h-0 flex-1 flex-col gap-1.5 overflow-y-auto pr-1">
          {items.map(item => {
            const isUnsupported = item.status === 'unsupported';
            const badgeMeta = STATUS_BADGE[item.status];
            const checked = !isUnsupported && selectedIds.has(item.id);
            const categoryTitle = IMPORT_CATEGORY_META[item.category].title;

            return (
              <Card key={item.id} variant={checked ? 'muted' : 'ghost'} padding="sm">
                <div className="flex items-start gap-3">
                  <Checkbox
                    checked={checked}
                    disabled={isUnsupported}
                    aria-label={`Selecionar ${item.label}`}
                    onChange={() => {
                      if (!isUnsupported) onToggleItem(item.id);
                    }}
                  />
                  <div className="flex min-w-0 flex-1 flex-col gap-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusIcon status={item.status} />
                      <span className="truncate text-xs font-medium text-foreground-strong">{item.label}</span>
                      <Badge variant={badgeMeta.variant} size="xs">
                        {badgeMeta.label}
                      </Badge>
                      <Badge variant="default" size="xs">
                        {categoryTitle}
                      </Badge>
                    </div>
                    <p className="text-caption text-muted-foreground">{item.detail}</p>
                    {item.warning && <p className="text-caption text-subtle-foreground">{item.warning}</p>}
                    <p className="truncate font-mono text-2xs text-subtle-foreground">{item.sourcePath}</p>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
