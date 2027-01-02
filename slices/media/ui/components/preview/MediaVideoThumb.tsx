/**
 * @module slices/media/ui/components/MediaVideoThumb
 * @description Miniatura compartilhada de vídeo com cache server-side e fallback client-side (`useVideoThumbnailFallback`).
 */

import { useSignal } from '@preact/signals-react';
import { Film } from '@ui/components/ui/icons';
import { cn } from '@ui/lib/utils';
import { useVideoThumbnailFallback } from '../../hooks/useVideoThumbnailFallback';
import { getMediaThumbUrl } from '../../services/media-urls';

/** Propriedades da miniatura reutilizável de vídeo com fallback automático. */
interface MediaVideoThumbProps {
  /** Identificador da mídia no daemon. */
  mediaId: string;
  /** Texto alternativo da imagem. */
  alt?: string;
  /** Classes CSS aplicadas ao elemento `<img>`. */
  className?: string;
  /** Classes CSS aplicadas ao ícone `<Film>` quando nenhuma miniatura está disponível. */
  fallbackIconClassName?: string;
}

/**
 * Renderiza o poster server-side de um vídeo, aciona extração local em caso de erro/204 e exibe `<Film>` como último recurso.
 */
export function MediaVideoThumb({
  mediaId,
  alt = '',
  className,
  fallbackIconClassName = 'h-5 w-5 text-muted-foreground',
}: MediaVideoThumbProps) {
  const hasServerError = useSignal(false);
  const isLoaded = useSignal(false);
  const thumbUrl = getMediaThumbUrl(mediaId);
  const fallbackThumbUrl = useVideoThumbnailFallback(mediaId, true, hasServerError.value);

  if (!hasServerError.value) {
    return (
      <img
        src={thumbUrl}
        alt={alt}
        draggable={false}
        loading="lazy"
        decoding="async"
        data-loaded={isLoaded.value ? 'true' : 'false'}
        onLoad={() => {
          isLoaded.value = true;
        }}
        onError={() => {
          hasServerError.value = true;
        }}
        className={cn(
          'h-full w-full object-cover opacity-0 transition-opacity duration-150 data-[loaded=true]:opacity-100',
          className,
        )}
      />
    );
  }

  if (fallbackThumbUrl) {
    return (
      <img
        src={fallbackThumbUrl}
        alt={alt}
        draggable={false}
        data-loaded={isLoaded.value ? 'true' : 'false'}
        onLoad={() => {
          isLoaded.value = true;
        }}
        className={cn(
          'h-full w-full object-cover opacity-0 transition-opacity duration-150 data-[loaded=true]:opacity-100',
          className,
        )}
      />
    );
  }

  return <Film className={fallbackIconClassName} />;
}
