/**
 * @module slices/pptx/ui/components/PptxFilesStatusView
 * @description Estados visuais de carregamento (skeleton), erro com retry e vazio do painel de arquivos PPTX/PDF.
 */

import { AlertCircle, Presentation, RefreshCw } from '@ui/components/ui/icons';
import { Button } from '@ui/components/ui/button';
import { Card } from '@ui/components/ui/card';
import { EmptyState } from '@ui/components/ui/empty-state';
import { Skeleton } from '@ui/components/ui/skeleton';
import { Surface } from '@ui/components/ui/surface';

/**
 * Propriedades da visualização de status (loading, erro ou vazio) do painel de apresentações.
 */
interface PptxFilesStatusViewProps {
  mode: 'loading' | 'error' | 'empty';
  onRetry: () => void;
  onImportClick: () => void;
}

const SKELETON_ROWS = [0, 1, 2, 3, 4] as const;

/**
 * Renderiza skeletons de lista, estado de erro com retry ou dropzone vazia para arquivos PPTX/PDF.
 */
export function PptxFilesStatusView({ mode, onRetry, onImportClick }: PptxFilesStatusViewProps) {
  if (mode === 'loading') {
    return (
      <div
        data-no-marquee="true"
        data-testid="pptx-files-skeleton"
        aria-busy="true"
        aria-label="Carregando apresentações"
        className="flex flex-col gap-1.5"
      >
        {SKELETON_ROWS.map(row => (
          <Card key={row} variant="default" padding="sm" className="flex items-center justify-between">
            <div className="flex flex-1 flex-col gap-1.5 pr-4">
              <Skeleton className="h-3 w-2/3" />
              <Skeleton className="h-2.5 w-1/3" />
            </div>
            <Skeleton className="h-5 w-16" />
          </Card>
        ))}
      </div>
    );
  }

  if (mode === 'error') {
    return (
      <Surface
        tone="destructive"
        border="destructive"
        radius="lg"
        padding="lg"
        gap="sm"
        data-no-marquee="true"
        data-testid="pptx-files-error"
        className="flex flex-col items-center justify-center text-center"
      >
        <AlertCircle className="h-6 w-6 text-destructive-foreground" strokeWidth={1.75} />
        <p className="text-xs font-medium text-foreground-secondary">Falha ao carregar apresentações</p>
        <p className="text-caption text-muted-foreground">Verifique a conexão com o serviço local e tente novamente.</p>
        <Button variant="outline" size="sm" onClick={onRetry} className="mt-1">
          <RefreshCw className="h-3.5 w-3.5" />
          <span>Tentar novamente</span>
        </Button>
      </Surface>
    );
  }

  return (
    <EmptyState
      variant="dashed"
      dataNoMarquee
      onClick={onImportClick}
      icon={<Presentation className="h-6 w-6 text-subtle-foreground" />}
      title="Nenhum arquivo nesta pasta"
      description="Arraste arquivos .pptx ou .pdf aqui ou clique para importar"
    />
  );
}
