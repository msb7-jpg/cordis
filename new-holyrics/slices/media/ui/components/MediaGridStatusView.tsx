/**
 * @module slices/media/ui/components/MediaGridStatusView
 * @description Estados visuais de carregamento (skeleton), erro com retry e vazio da grade de mídias.
 */

import { AlertCircle, RefreshCw, Upload } from 'lucide-react';
import { Button } from '@ui/components/ui/button';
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
            <div key={slot} className="h-12 w-full animate-pulse rounded-md border border-zinc-800/60 bg-zinc-900/70" />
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
          <div key={slot} className="flex flex-col gap-1.5 rounded-md border border-zinc-800/60 bg-zinc-900/50 p-1.5">
            <div className="aspect-video w-full animate-pulse rounded-sm bg-zinc-800/80" />
            <div className="h-2.5 w-3/4 animate-pulse rounded bg-zinc-800/80" />
          </div>
        ))}
      </div>
    );
  }

  if (mode === 'error') {
    return (
      <div
        data-no-marquee="true"
        data-testid="media-grid-error"
        className="flex flex-col items-center justify-center rounded-lg border border-red-900/40 bg-red-950/20 py-8 px-3 text-center gap-2"
      >
        <AlertCircle className="h-6 w-6 text-red-400" strokeWidth={1.75} />
        <p className="text-xs font-medium text-zinc-200">Falha ao carregar mídias</p>
        <p className="text-[11px] text-zinc-400">Verifique a conexão com o serviço local e tente novamente.</p>
        <Button type="button" variant="outline" size="sm" onClick={onRetry} className="mt-1 gap-1.5">
          <RefreshCw className="h-3.5 w-3.5" />
          <span>Tentar novamente</span>
        </Button>
      </div>
    );
  }

  return (
    <div
      data-no-marquee="true"
      onClick={onImportClick}
      className="flex flex-col items-center justify-center rounded-lg border border-dashed border-zinc-800 py-8 px-3 text-center cursor-pointer hover:border-zinc-700 transition"
    >
      <Upload className="h-6 w-6 text-zinc-500 mb-1.5" />
      <p className="text-xs font-medium text-zinc-300">Nenhuma mídia nesta pasta</p>
      <p className="text-[10px] text-zinc-500 mt-0.5">Arraste arquivos aqui ou clique para importar</p>
      {selectedType === 'VIDEO' && (
        <p className="text-[10px] text-zinc-500/80 mt-2 max-w-[260px]">{RECOMMENDED_VIDEO_FORMAT_HINT}</p>
      )}
    </div>
  );
}
