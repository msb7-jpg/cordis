/**
 * @module slices/media/ui/components/MediaGridStatusView
 * @description Estados visuais de carregamento (skeleton), erro com retry e vazio da grade de mídias.
 */

import { AlertCircle, RefreshCw, Upload } from '@ui/components/ui/icons';
import { Button } from '@ui/components/ui/button';
import { Card } from '@ui/components/ui/card';
import { EmptyState } from '@ui/components/ui/empty-state';
import { Skeleton } from '@ui/components/ui/skeleton';
import { Surface } from '@ui/components/ui/surface';
import { RECOMMENDED_VIDEO_FORMAT_HINT } from '../../contracts/media-contracts';
import type { MediaGridFilterType } from '../hooks/media-grid-helpers';

/**
 * Propriedades da visualização de status (loading, erro ou vazio) da grade de mídias.
 */
interface MediaGridStatusViewProps {
  mode: 'loading' | 'error' | 'empty';
  selectedType: MediaGridFilterType;
  onRetry: () => void;
  onImportClick: () => void;
}

const SKELETON_SLOTS = [0, 1, 2, 3, 4, 5] as const;

/**
 * Renderiza skeletons compatíveis com a aba, estado de erro com retry ou dropzone vazia.
 */
export function MediaGridStatusView({ mode, selectedType, onRetry, onImportClick }: MediaGridStatusViewProps) {
  if (mode === 'loading') {
    if (selectedType === 'AUDIO') {
      return (
        <div
          data-no-marquee="true"
          data-testid="media-grid-skeleton"
          aria-busy="true"
          aria-label="Carregando áudios"
          className="flex flex-col gap-2"
        >
          {SKELETON_SLOTS.map(slot => (
            <Skeleton key={slot} className="h-12 w-full" />
          ))}
        </div>
      );
    }

    return (
      <div
        data-no-marquee="true"
        data-testid="media-grid-skeleton"
        aria-busy="true"
        aria-label="Carregando mídias"
        className="grid grid-cols-2 gap-2"
      >
        {SKELETON_SLOTS.map(slot => (
          <Card key={slot} variant="default" padding="xs" gap="xs" className="flex flex-col">
            <Skeleton className="aspect-video w-full" />
            <Skeleton className="h-2.5 w-3/4" />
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
        data-testid="media-grid-error"
        className="flex flex-col items-center justify-center text-center"
      >
        <AlertCircle className="h-6 w-6 text-destructive-foreground" strokeWidth={1.75} />
        <p className="text-xs font-medium text-foreground-secondary">Falha ao carregar mídias</p>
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
      icon={<Upload className="h-6 w-6 text-subtle-foreground" />}
      title="Nenhuma mídia nesta pasta"
      description={
        selectedType === 'VIDEO'
          ? `Arraste arquivos aqui ou clique para importar. ${RECOMMENDED_VIDEO_FORMAT_HINT}`
          : 'Arraste arquivos aqui ou clique para importar'
      }
    />
  );
}
