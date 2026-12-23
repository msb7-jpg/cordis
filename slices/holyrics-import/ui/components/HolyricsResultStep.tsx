/**
 * @module slices/holyrics-import/ui/components/HolyricsResultStep
 * @description Etapa 3 do assistente: resumo claro dos itens importados, ignorados e eventuais erros.
 */

import { AlertTriangle, Ban, CheckCircle2 } from '@ui/components/ui/icons';
import { Badge } from '@ui/components/ui/badge';
import { Card } from '@ui/components/ui/card';
import type { HolyricsApplyResult } from '../../contracts/holyrics-import-contracts';

interface HolyricsResultStepProps {
  result: HolyricsApplyResult;
}

/**
 * Renderiza o relatório final após aplicar a importação do Holyrics.
 */
export function HolyricsResultStep({ result }: HolyricsResultStepProps) {
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto py-1 pr-1">
      <div className="grid grid-cols-3 gap-2">
        <Card variant="muted" padding="sm">
          <div className="flex flex-col gap-0.5">
            <span className="text-caption text-muted-foreground">Registros importados</span>
            <span className="font-mono text-lg font-semibold text-live">{result.totals.importedRecords}</span>
          </div>
        </Card>
        <Card variant="muted" padding="sm">
          <div className="flex flex-col gap-0.5">
            <span className="text-caption text-muted-foreground">Itens ignorados</span>
            <span className="font-mono text-lg font-semibold text-foreground-strong">{result.totals.skippedItems}</span>
          </div>
        </Card>
        <Card variant="muted" padding="sm">
          <div className="flex flex-col gap-0.5">
            <span className="text-caption text-muted-foreground">Erros</span>
            <span className="font-mono text-lg font-semibold text-foreground-strong">{result.totals.errorItems}</span>
          </div>
        </Card>
      </div>

      {result.imported.length > 0 && (
        <div className="flex flex-col gap-1.5">
          <span className="text-caption font-medium text-muted-foreground">Importados</span>
          {result.imported.map(entry => (
            <Card key={entry.itemId} variant="ghost" padding="sm">
              <div className="flex items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2">
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-live" />
                  <span className="truncate text-xs text-foreground">{entry.label}</span>
                </div>
                <Badge variant="positive" size="xs">
                  {entry.count}
                </Badge>
              </div>
            </Card>
          ))}
        </div>
      )}

      {result.skipped.length > 0 && (
        <div className="flex flex-col gap-1.5">
          <span className="text-caption font-medium text-muted-foreground">Ignorados</span>
          {result.skipped.map(entry => (
            <Card key={entry.itemId} variant="ghost" padding="sm">
              <div className="flex flex-col gap-0.5">
                <div className="flex items-center gap-2">
                  <Ban className="h-3.5 w-3.5 shrink-0 text-subtle-foreground" />
                  <span className="truncate text-xs text-foreground">{entry.label}</span>
                </div>
                <span className="text-caption text-subtle-foreground">{entry.reason}</span>
              </div>
            </Card>
          ))}
        </div>
      )}

      {result.errors.length > 0 && (
        <div className="flex flex-col gap-1.5">
          <span className="text-caption font-medium text-destructive-foreground">Erros</span>
          {result.errors.map(entry => (
            <Card key={entry.itemId} variant="destructive" padding="sm">
              <div className="flex flex-col gap-0.5">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-destructive-foreground" />
                  <span className="truncate text-xs font-medium text-destructive-foreground">{entry.label}</span>
                </div>
                <span className="text-caption text-destructive-foreground">{entry.error}</span>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
